import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useApp } from '@/app/store';

/** The word ULTRA stands behind the phone at 6.9 times its height, so the phone really occludes it. */
export function HeroWord() {
  const ref = useRef<THREE.Mesh>(null!);
  const camera = useThree((s) => s.camera);
  const { tex, draw } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 640;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const paint = (): void => {
      const g = c.getContext('2d')!;
      g.clearRect(0, 0, c.width, c.height);
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      if ('fontStretch' in g) (g as unknown as { fontStretch: string }).fontStretch = 'ultra-expanded';
      g.font = '640 470px "Roboto Flex Variable", sans-serif';
      const w = g.measureText('ULTRA').width;
      g.save();
      g.translate(1024, 500);
      g.scale(1980 / w, 1.12);
      g.fillText('ULTRA', 0, 0);
      g.restore();
      t.needsUpdate = true;
    };
    return { tex: t, draw: paint };
  }, []);
  useEffect(() => {
    draw();
    void document.fonts.load('640 470px "Roboto Flex Variable"').then(draw);
  }, [draw]);
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, color: '#c9d6e4', toneMapped: false }), [tex]);
  useFrame((s, dt) => {
    const on = useApp.getState().section === 'overview';
    mat.opacity = THREE.MathUtils.damp(mat.opacity, on ? 0.2 : 0, on ? 1.4 : 7, dt);
    const m = ref.current;
    m.visible = mat.opacity > 0.004;
    if (!m.visible) return;
    const cam = camera as THREE.PerspectiveCamera;
    const back = 22;
    // The list of rooms stands on the left; the word starts after it.
    const { width, height } = s.size;
    const share = width > 820 && height > 500 ? Math.min(0.76, (0.5 - (width <= 1180 ? 205 : 228) / width) / 0.455) : 0.76;
    const d = cam.position.length() + back;
    const w = Math.min(2 * d * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * share, 74);
    m.scale.set(w, (w * 640) / 2048, 1);
    m.quaternion.copy(cam.quaternion);
    m.position.set(0, 2.6, 0).addScaledVector(cam.getWorldDirection(new THREE.Vector3()), back);
    m.position.x += w * 0.045 - s.pointer.x * 0.8;
  });
  return <mesh ref={ref} material={mat} renderOrder={-10}><planeGeometry /></mesh>;
}
