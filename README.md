# Galaxy S20 Ultra: The Ultra Experience

[Русская версия](README.ru.md)

An interactive 3D museum of one phone, the Samsung Galaxy S20 Ultra 5G (SM-G988B), running in the browser. The model is built from 178 separate parts by Blender scripts. You can take it apart, X-ray it, cut it open and put it back together.

**[Open the live site](https://s20-ultra-experience.dinikxi.workers.dev/)** (interface in English and Russian)

![Overview](docs/images/overview.webp)
![Disassembly](docs/images/disassemble.webp)

## What is inside

- 11 rooms: the device, level-by-level teardown, camera, display and engineering labs, infinite zoom, build it yourself, photo studio, timeline and comparison.
- Infinite zoom from the whole phone down to a single pixel of the 108 MP sensor.
- No downloaded textures from photographs: every texture is drawn by code, and every sound is synthesised.
- Mouse and touch, with separate layouts for phones in portrait and landscape.
- Three quality profiles and a strict Content Security Policy.

## Stack

React, TypeScript, Three.js, React Three Fiber, Vite, Zustand. Model pipeline: Blender (bpy), glTF Transform, KTX2, Meshopt. Tests: Vitest and Playwright.

## Running it

You need Node.js and npm. The built models are in the repository, so Blender is not required.

    npm install
    npm run dev

| Command | Purpose |
|---|---|
| `npm run build` | Type check and production build into `dist` |
| `npm run preview` | Serve the build with the same headers as the hosting |
| `npm test` | Unit tests |
| `npm run test:e2e` | Browser scenarios in Chrome, after `npm run build` |
| `npm run model` | Rebuild the model from the Blender scripts |

## Deployment

Upload the contents of `dist` to a static host. `public/_headers` sets the security headers and is copied into the build. The Basis texture decoder needs `unsafe-eval`, so the build moves it into its own worker, `basis/ktx2-worker.js`, with a separate policy. The page itself stays strict (`scripts/basis-worker.ts`).

## How accurate is the model

110 parts are confirmed by a source, 41 are approximated and 27 are schematic. See [sources](docs/REFERENCE_CATALOG.md) and [checks and limitations](docs/STATUS.md). The detailed documents are in Russian.

## License

Code: [MIT](LICENSE). Models, textures and images: [CC BY-NC 4.0](ASSETS.md). Third-party components: [THIRD_PARTY.md](THIRD_PARTY.md).

This is an unofficial educational project, not affiliated with or endorsed by Samsung Electronics. See [TRADEMARKS.md](TRADEMARKS.md).
