import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useState } from 'react';
import * as THREE from 'three';
import { TOUCH } from '@/app/input';
import { useApp } from '@/app/store';
import { DeviceModel, dressed } from '@/device/DeviceModel';
import { BuildDrag } from '@/exploded-view/BuildDrag';
import { SeatGhost } from '@/exploded-view/SeatGhost';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { HeroWord } from './HeroWord';
import { LightPath } from './LightPath';
import { PixelPlane } from './PixelPlane';
import { Stage } from './Stage';
import { Warmup } from './Warmup';
import { Waves } from './Waves';

/** Read by the on-page meter and by the automated checks. */
export const stats = { fps: 0, calls: 0, triangles: 0, geometries: 0, textures: 0 };

const SMALL = TOUCH && Math.min(screen.width, screen.height) < 820;

/** Phones take graphics memory back from background tabs. Reflections and textures do not survive that, so open the same room afresh, lighter. */
function watchContext(canvas: HTMLCanvasElement): void {
  canvas.addEventListener('webglcontextrestored', () => {
    if (!canvas.isConnected) return;
    if (TOUCH) useApp.getState().set({ quality: 'performance' });
    location.reload();
  });
}

/** Until the visitor picks a quality themselves, a phone that cannot keep up gets the light profile. */
const slow = { count: 0, auto: TOUCH && !localStorageHas('s20u.quality') };
function localStorageHas(key: string): boolean { try { return localStorage.getItem(key) !== null; } catch { return false; } }
useApp.subscribe((s, p) => { if (s.quality !== p.quality) slow.auto = false; });

function Meter() {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    gl.info.autoReset = false;
    (window as unknown as { __stats: typeof stats }).__stats = stats;
  }, [gl]);
  let acc = 0;
  let n = 0;
  useFrame((_, dt) => {
    acc += dt;
    n++;
    if (acc > 0.5) {
      stats.fps = Math.round(n / acc);
      // Eight slow readings in a row are about four seconds; a single long pause is a tab coming back.
      slow.count = stats.fps < 25 && acc < 1.5 && document.querySelector('.ui-in') ? slow.count + 1 : 0;
      if (slow.auto && slow.count >= 8) useApp.getState().set({ quality: 'performance' });
      acc = 0;
      n = 0;
    }
    stats.calls = gl.info.render.calls;
    stats.triangles = gl.info.render.triangles;
    stats.geometries = gl.info.memory.geometries;
    stats.textures = gl.info.memory.textures;
    gl.info.reset();
  });
  return null;
}

export function Experience({ onShell }: { onShell: () => void }) {
  const quality = useApp((s) => s.quality);
  // Fixed for the visit: some WebKit builds stop showing a canvas whose buffer changes size, so a phone changes effects only.
  const [phoneDpr] = useState<[number, number]>(() => [1, quality === 'performance' ? 1.5 : 2]);
  return (
    <Canvas
      className="stage"
      dpr={SMALL ? phoneDpr : { performance: 1, balanced: [1, 1.5], ultra: [1, 2] }[quality] as number | [number, number]}
      camera={{ fov: 28, position: [0, 1, 60], near: 0.5, far: 400 }}
      gl={{ antialias: quality === 'performance' || TOUCH, powerPreference: 'high-performance', preserveDrawingBuffer: false, toneMapping: THREE.ACESFilmicToneMapping }}
      onCreated={({ gl }) => { gl.localClippingEnabled = true; watchContext(gl.domElement); }}
      onPointerMissed={(e) => { if (e.type === 'click') useApp.getState().select(null); }}
    >
      <Meter />
      <Suspense fallback={null}><Stage /></Suspense>
      <HeroWord />
      <DeviceModel onShell={onShell} />
      <LightPath />
      <Waves />
      <PixelPlane />
      <BuildDrag />
      <SeatGhost />
      <Warmup materials={() => dressed.set} />
      <CameraRig />
      <Effects />
    </Canvas>
  );
}
