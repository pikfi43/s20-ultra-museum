import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { live } from '@/animations/live';
import { useApp, type CamModule } from '@/app/store';
import { shared } from '@/device/materials';
import { worldCentre } from '@/device/pose';

const RAYS = 9;
const JOINTS = 14;
const up = new THREE.Vector3(0, 1, 0);

/** Traces schematic rays through whatever position the opened lens elements currently have. */
function trace(m: CamModule, u: number, v: number, out: THREE.Vector3[]): number {
  let n = 0;
  const push = (x: number, y: number, z: number): void => { out[n++]!.set(x, y, z); };
  if (m === 'tele') {
    const pr = worldCentre('tele-prism');
    const s = worldCentre('tele-sensor');
    const r = 0.19;
    push(pr.x + u * r, pr.y + v * r, pr.z + 5);
    push(pr.x + u * r, pr.y + v * r, pr.z + u * r); // folds on the 45 degree face
    let k = 1;
    for (let i = 1; i <= 5; i++) {
      const l = worldCentre(`tele-lens-${i}`);
      push(l.x, l.y + v * r * k, l.z + u * r * k);
      k *= i < 3 ? 0.9 : 0.8;
    }
    push(s.x - 0.03, s.y + v * 0.02, s.z + u * 0.02);
    return n;
  }
  const count = m === 'wide' ? 7 : m === 'uw' ? 5 : 0;
  const s = worldCentre(`${m}-sensor`);
  if (m === 'tof') {
    const e = worldCentre('tof-emitter');
    push(e.x, e.y, e.z + 0.1);
    push(e.x + u * 1.4, e.y - 0.4 + v * 0.8, e.z + 4.6);
    const l = worldCentre('tof-lens');
    push(l.x, l.y, l.z + 0.1);
    push(s.x + u * 0.05, s.y + v * 0.05, s.z + 0.03);
    return n;
  }
  const top = worldCentre(`${m}-lens-1`);
  const r = m === 'wide' ? 0.25 : 0.12;
  const spread = m === 'uw' ? 1.35 : 0.1;
  push(top.x + u * (r + spread), top.y + v * (r + spread), top.z + (m === 'uw' ? 1.1 : 4));
  for (let i = 1; i <= count; i++) {
    const l = worldCentre(`${m}-lens-${i}`);
    const f = 1 - 0.93 * (i / (count + 1)) ** 1.5;
    push(l.x + u * r * f, l.y + v * r * f, l.z);
  }
  push(s.x + u * 0.015, s.y + v * 0.015, s.z + 0.03);
  return n;
}

export function LightPath() {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const on = useApp((s) => s.section === 'camera' && s.camRays && !s.camCompare);
  const module = useApp((s) => s.camModule);
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
    g.setAttribute('span', new THREE.InstancedBufferAttribute(new Float32Array(RAYS * JOINTS * 3), 3));
    return g;
  }, []);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { t: shared.time, tint: { value: new THREE.Color('#9fd4ff') } },
    vertexShader: 'attribute vec3 span; varying float s; varying float id; void main(){ s = mix(span.x, span.y, position.y+.5); id = span.z; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float t; uniform vec3 tint; varying float s; varying float id; void main(){ float p = fract(s*.42 - t*.55 + id*.07); float pulse = exp(-p*7.) + exp(-(1.-p)*40.); gl_FragColor = vec4(tint*(.22+1.9*pulse), 1.); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }), []);
  const pts = useMemo(() => Array.from({ length: JOINTS + 1 }, () => new THREE.Vector3()), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), d: new THREE.Vector3(), c: new THREE.Vector3(), s: new THREE.Vector3() }), []);

  useFrame(() => {
    const im = mesh.current;
    if (!im || !on) return;
    (mat.uniforms.tint!.value as THREE.Color).set(module === 'tof' ? '#ff5d6e' : '#9fd4ff');
    const span = geo.getAttribute('span') as THREE.InstancedBufferAttribute;
    const w = module === 'tele' || module === 'wide' ? 0.0085 : 0.006;
    let k = 0;
    for (let r = 0; r < RAYS; r++) {
      const a = (r / (RAYS - 1)) * Math.PI * 2;
      const u = r === RAYS - 1 ? 0 : Math.cos(a);
      const v = r === RAYS - 1 ? 0 : Math.sin(a);
      const n = trace(module, u, v, pts);
      let len = 0;
      for (let i = 0; i < n - 1; i++) {
        tmp.d.subVectors(pts[i + 1]!, pts[i]!);
        const l = tmp.d.length();
        tmp.c.addVectors(pts[i]!, pts[i + 1]!).multiplyScalar(0.5);
        tmp.q.setFromUnitVectors(up, tmp.d.normalize());
        im.setMatrixAt(k, tmp.m.compose(tmp.c, tmp.q, tmp.s.set(w, l, w)));
        span.setXYZ(k++, len, len + l, r);
        len += l;
      }
    }
    im.count = k;
    im.instanceMatrix.needsUpdate = true;
    span.needsUpdate = true;
  });
  if (!on) return null;
  return <instancedMesh ref={mesh} args={[geo, mat, RAYS * JOINTS]} frustumCulled={false} renderOrder={8} visible={live !== undefined} />;
}
