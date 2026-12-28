// Contact sheet: node scripts/sheet.mjs out.png a.png b.png ...
import sharp from 'sharp';
const [out, ...f] = process.argv.slice(2);
const m = await sharp(f[0]).metadata();
const cols = m.width > m.height ? 2 : 4;
const W = cols === 2 ? 1000 : 480;
const H = Math.round((W * m.height) / m.width);
await sharp({ create: { width: W * cols, height: H * Math.ceil(f.length / cols), channels: 3, background: '#000' } }).composite(await Promise.all(f.map(async (x, i) => ({ input: await sharp(x).resize(W, H).toBuffer(), left: (i % cols) * W, top: Math.floor(i / cols) * H })))).png().toFile(out);
