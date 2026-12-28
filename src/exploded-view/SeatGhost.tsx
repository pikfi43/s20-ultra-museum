import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useApp } from '@/app/store';
import { unitsOf } from '@/device/DeviceModel';
import { carry, SCALE } from '@/device/pose';
import type { GroupId } from '@/device/registry';
import { judge } from './assembly';

const IDLE = new THREE.Color('#2f9bff');
const FITS = new THREE.Color('#1fbf6b');
const EARLY = new THREE.Color('#e2574c');

const vertexShader = 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }';
// Depth first, colour second: only the nearest surface is painted, so a board with a hundred parts gets one even tint.
const depth = new THREE.ShaderMaterial({ vertexShader, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }', colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
const material = new THREE.ShaderMaterial({
  uniforms: { tint: { value: IDLE.clone() }, amount: { value: 0.5 } },
  vertexShader,
  fragmentShader: 'uniform vec3 tint; uniform float amount; varying vec3 vN; varying vec3 vV; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(tint, mix(.95, amount, smoothstep(.15, .6, f))); }',
  transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
});

/** Where the carried piece belongs: blue while you look for it, green when letting go would seat it, red if something has to go in first. */
export function SeatGhost() {
  const carrying = useApp((s) => (s.section === 'build' ? (s.carrying as GroupId | null) : null));
  const ghost = useMemo(() => {
    if (!carrying) return null;
    const root = new THREE.Group();
    for (const u of unitsOf(carrying)) {
      const toHolder = u.group.matrixWorld.clone().invert();
      const seat = new THREE.Matrix4().makeTranslation(...(u.part.pivot as [number, number, number])).multiply(toHolder);
      if (carrying === 'display' && u.part.part_id !== 'display-glass') continue; // seats behind the chassis: its outline is enough
      for (const m of u.meshes) for (const [i, mat] of (carrying === 'display' ? [material] : [depth, material]).entries()) {
        const g = new THREE.Mesh(m.geometry, mat);
        g.matrixAutoUpdate = false;
        g.matrix.multiplyMatrices(seat, m.matrixWorld);
        g.renderOrder = 8 + i;
        g.raycast = () => undefined;
        root.add(g);
      }
    }
    return root;
  }, [carrying]);
  useFrame(({ clock }, dt) => {
    if (!carrying || !ghost) return;
    const held = carry.group === carrying;
    const v = judge(carrying, useApp.getState().installed, held ? carry.x : 1e3, held ? carry.y : 1e3);
    const fits = v.ok;
    (window as unknown as { __fits: boolean }).__fits = fits; // read by the automated checks
    (material.uniforms.tint!.value as THREE.Color).lerp(fits ? FITS : v.ok === false && v.reason === 'order' ? EARLY : IDLE, 1 - Math.exp(-14 * dt));
    material.uniforms.amount!.value = fits ? 0.62 : 0.4 + 0.12 * Math.sin(clock.elapsedTime * 3.2);
    material.depthTest = carrying !== 'display';
    // In place, the piece itself hides its seat, so the green moves onto the piece.
    if (fits) ghost.position.set(carry.x / 10, carry.y / 10, carry.z / 10); else ghost.position.set(0, 0, 0);
  });
  return ghost ? <primitive object={ghost} scale={SCALE} /> : null;
}
