// Full model pipeline: Blender build (both tiers) -> optimisation.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const py = existsSync('.venv/Scripts/python.exe') ? '.venv/Scripts/python.exe' : existsSync('.venv/bin/python') ? '.venv/bin/python' : 'python';
for (const args of [['blender/build.py', 'high'], ['blender/build.py', 'low']]) { // high writes the textures and registry that low reuses
  const r = spawnSync(py, args, { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
}
await import('./optimize.mjs');
