import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import type { Plugin } from 'vite';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FILE = 'basis/ktx2-worker.js';
const NEEDLE = 'URL.createObjectURL( new Blob( [ body ] ) )';

/** The texture decoder as a file of its own. Same content that KTX2Loader would otherwise put into a blob. */
export function workerSource(): string {
  const constants = (['EngineFormat', 'EngineType', 'TranscoderFormat', 'BasisFormat'] as const).map((k) => {
    const value = (KTX2Loader as unknown as Record<string, unknown>)[k];
    if (!value) throw new Error(`KTX2Loader.${k} is gone: check scripts/basis-worker.ts against this version of three`);
    return `let _${k} = ${JSON.stringify(value)};`;
  });
  const body = (KTX2Loader as unknown as { BasisWorker: () => void }).BasisWorker.toString();
  return [...constants, readFileSync(`${ROOT}public/basis/basis_transcoder.js`, 'utf8'), body.slice(body.indexOf('{') + 1, body.lastIndexOf('}'))].join('\n');
}

/** Reads the hosting's _headers format: a path, then indented headers. "! Name" drops one set by an earlier rule. */
export function headersFor(rules: string, path: string): Record<string, string> {
  const found: Record<string, string> = {};
  let on = false;
  for (const line of rules.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) { on = line.endsWith('*') ? path.startsWith(line.slice(0, -1)) : line.trim() === path; continue; }
    if (!on) continue;
    const text = line.trim();
    if (text.startsWith('!')) { delete found[text.slice(1).trim().toLowerCase()]; continue; }
    const at = text.indexOf(':');
    found[text.slice(0, at).trim().toLowerCase()] = text.slice(at + 1).trim();
  }
  return found;
}

/**
 * The Basis decoder needs unsafe-eval. A blob worker inherits the page's policy, a worker with its own address has its own,
 * so only the decoder gets that permission (see public/_headers) and the page stays strict.
 */
export function basisWorker(): Plugin[] {
  let replaced = false;
  return [
    {
      name: 'basis-worker', apply: 'build', enforce: 'pre',
      buildStart() { replaced = false; },
      transform(code, id) {
        if (!/three[\\/]examples[\\/]jsm[\\/]loaders[\\/]KTX2Loader\.js/.test(id)) return null;
        if (code.split(NEEDLE).length !== 2) this.error('KTX2Loader builds its worker differently now: update scripts/basis-worker.ts');
        replaced = true;
        return { code: code.replace(NEEDLE, "this.transcoderPath + 'ktx2-worker.js'"), map: null };
      },
      generateBundle() {
        if (!replaced) this.error('KTX2Loader was not in the build, so textures would break under the strict policy');
        this.emitFile({ type: 'asset', fileName: FILE, source: workerSource() });
      },
    },
    {
      // The local build answers with the same headers as the hosting, so the tests see what visitors see.
      name: 'hosting-headers',
      configurePreviewServer(server) {
        const rules = readFileSync(`${ROOT}public/_headers`, 'utf8');
        server.middlewares.use((req, res, next) => {
          for (const [k, v] of Object.entries(headersFor(rules, (req.url ?? '/').split('?')[0]!))) res.setHeader(k, v);
          next();
        });
      },
    },
  ];
}
