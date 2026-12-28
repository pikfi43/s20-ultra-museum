import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { live } from '@/animations/live';
import { useApp } from '@/app/store';
import { RADIOS } from '@/device/looks';
import { shared } from '@/device/materials';
import { worldCentre } from '@/device/pose';

const N = 12;
/** Expanding fronts for radio, sound and vibration. They show where energy leaves the phone, not its real shape. */
export function Waves() {
  const topic = useApp((s) => (s.section === 'engineering' ? s.topic : null));
  const radio = useApp((s) => s.radio);
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { ink: shared.ink },
    vertexShader: 'attribute float life; varying float l; varying vec3 n; varying vec3 v; void main(){ l = life; vec4 m = modelViewMatrix*instanceMatrix*vec4(position,1.); n = normalize(normalMatrix*mat3(instanceMatrix)*normal); v = -m.xyz; gl_Position = projectionMatrix*m; }',
    fragmentShader: 'uniform vec3 ink; varying float l; varying vec3 n; varying vec3 v; void main(){ float f = pow(max(0.,1.-abs(dot(normalize(n),normalize(v)))),3.5); gl_FragColor = vec4(mix(ink, vec3(.31,.7,1.), .7), f*.8*(1.-l)*smoothstep(0.,.12,l)); }',
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }), []);
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 40, 28);
    g.setAttribute('life', new THREE.InstancedBufferAttribute(new Float32Array(N), 1));
    return g;
  }, []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => {
    const im = mesh.current;
    if (!im) return;
    const t = clock.elapsedTime;
    let src: { p: THREE.Vector3; hz: number; r: number; flat: number }[] = [];
    if (topic === 'radio') {
      const r = RADIOS.find((q) => q.id === radio)!;
      const near = r.id === 'nfc' || r.id === 'qi';
      src = r.parts.filter((p) => p.includes('antenna') || p.includes('coil')).map((p) => ({ p: worldCentre(p), hz: r.hz * 0.35, r: near ? 4.4 : 11, flat: near ? 0.55 : 1 }));
    } else if (topic === 'audio' && live.tone > 0.02) {
      src = [{ p: new THREE.Vector3(-1.86, -8.4, 0), hz: 1.4, r: 5, flat: 1 }, { p: new THREE.Vector3(0.5, 7.9, -0.45), hz: 1.4, r: 3.2, flat: 1 }];
    } else if (topic === 'audio' && live.buzz > 0.02) src = [{ p: worldCentre('haptic-housing'), hz: 2.4, r: 3, flat: 1 }];
    const life = geo.getAttribute('life') as THREE.InstancedBufferAttribute;
    let k = 0;
    const per = src.length ? Math.floor(N / src.length) : 0;
    for (const s of src) for (let i = 0; i < per; i++) {
      const l = (t * s.hz + i / per) % 1;
      const r = 0.2 + l * s.r;
      m4.makeScale(r, r, r * s.flat).setPosition(s.p);
      im.setMatrixAt(k, m4);
      life.setX(k++, l);
    }
    im.count = k;
    im.instanceMatrix.needsUpdate = true;
    life.needsUpdate = true;
  });
  if (topic !== 'radio' && topic !== 'audio') return null;
  return <instancedMesh ref={mesh} args={[geo, mat, N]} frustumCulled={false} renderOrder={9} />;
}
