// GLB optimisation: dedupe, KTX2 (UASTC) textures, meshopt geometry. One process per bundle; encoded textures are cached by content hash.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import { dedup, prune, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { encodeToKTX2 } from 'ktx2-encoder';
import sharp from 'sharp';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CACHE = 'blender/out/ktx2';
const say = console.log;

async function ktx(png, linear) {
  const key = createHash('sha1').update(png).update(linear ? 'l1' : 's1').digest('hex');
  const file = `${CACHE}/${key}.ktx2`;
  if (existsSync(file)) return new Uint8Array(readFileSync(file));
  const out = await encodeToKTX2(png, {
    isUASTC: true, enableRDO: true, rdoQualityLevel: 1.2, uastcLDRQualityLevel: 1, needSupercompression: true, generateMipmap: true,
    isPerceptual: !linear, isSetKTX2SRGBTransferFunc: !linear,
    imageDecoder: async (buf) => {
      const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      return { width: info.width, height: info.height, data: new Uint8Array(data) };
    },
  });
  writeFileSync(file, out);
  return out;
}

async function run(bundle, quality) {
  console.log = () => {}; // the wasm encoder prints every mip slice
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read(`blender/out/${bundle}.${quality}.glb`);
  await doc.transform(dedup(), prune({ keepExtras: true, keepLeaves: true }));
  const linear = new Set(doc.getRoot().listMaterials().map((m) => m.getMetallicRoughnessTexture()).filter(Boolean));
  const textures = doc.getRoot().listTextures();
  if (textures.length) doc.createExtension(KHRTextureBasisu).setRequired(true);
  for (const t of textures) {
    const [w, h] = t.getSize();
    const k = quality === 'low' ? 0.5 : 1; // low tier: half resolution. Block formats need multiples of four.
    const r4 = (v) => Math.max(4, Math.round((v * k) / 4) * 4);
    const png = new Uint8Array(await sharp(t.getImage()).resize(r4(w), r4(h), { fit: 'fill' }).png().toBuffer());
    t.setImage(await ktx(png, linear.has(t))).setMimeType('image/ktx2');
  }
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }));
  const registry = JSON.parse(readFileSync('src/data/PART_REGISTRY.json', 'utf8'));
  const names = new Set(doc.getRoot().listNodes().map((n) => n.getName()));
  const want = registry.parts.filter((p) => p.bundle === bundle).map((p) => p.part_id);
  const lost = want.filter((n) => !names.has(n));
  if (lost.length) throw new Error(`${bundle}: nodes lost in optimisation: ${lost.join(', ')}`);
  const out = `public/models/${bundle}.${quality}.glb`;
  await io.write(out, doc);
  const kb = (f) => Math.round(statSync(f).size / 1024);
  say(`${bundle}.${quality}: ${kb(`blender/out/${bundle}.${quality}.glb`)} KB -> ${kb(out)} KB, ${want.length} parts`);
}

mkdirSync('public/models', { recursive: true });
mkdirSync(CACHE, { recursive: true });
if (process.env.BUNDLE) {
  await run(process.env.BUNDLE, process.env.TIER);
} else {
  const jobs = ['high', 'low'].flatMap((TIER) => ['internals', 'shell', 'optics'].map((BUNDLE) => ({ BUNDLE, TIER })));
  const codes = await Promise.all(jobs.map((env) => new Promise((ok) => spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, ...env }, stdio: 'inherit' }).on('exit', ok))));
  if (codes.some(Boolean)) process.exit(1);
}
