import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useApp } from '@/app/store';
import { shared } from '@/device/materials';
import { atmosphereFor, type Atmosphere } from './atmospheres';

/** Renders the softboxes into a prefiltered reflection map. */
function lightRoom(pmrem: THREE.PMREMGenerator, atm: Atmosphere, size: number): THREE.WebGLRenderTarget {
  const room = new THREE.Scene();
  const plane = new THREE.PlaneGeometry();
  const ball = new THREE.SphereGeometry(40, 32, 24);
  const made: THREE.Material[] = [];
  // Walls fall from a lit ceiling to a dark floor, so metal shows its curvature between the lamps.
  const [ceiling, wall, floor] = atm.ink === 'dark' ? ['#b9c0c6', '#858c93', '#454b52'] : ['#343b44', '#1f242a', '#0b0c0f'];
  const walls = new THREE.ShaderMaterial({
    uniforms: { ceiling: { value: new THREE.Color(ceiling) }, wall: { value: new THREE.Color(wall) }, ground: { value: new THREE.Color(floor) } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 ceiling, wall, ground; varying vec3 d; void main(){ float y = normalize(d).y; gl_FragColor = vec4(y > 0. ? mix(wall, ceiling, smoothstep(0.,.9,y)) : mix(wall, ground, smoothstep(0.,.8,-y)), 1.); }',
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
  });
  made.push(walls);
  room.add(new THREE.Mesh(ball, walls));
  for (const p of atm.panels) {
    // Real softboxes fade towards the cloth's edge. A hard edge also shows up as steps in the reflection map.
    const m = new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(p.color ?? '#ffffff').multiplyScalar(p.power * 1.18) }, size: { value: new THREE.Vector2(...p.size) } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 tint; uniform vec2 size; varying vec2 u; void main(){ vec2 e = min(u, 1.-u)*size; vec2 f = smoothstep(vec2(0.), min(vec2(.55,1.6), size*.42), e); gl_FragColor = vec4(tint, f.x*f.y); }',
      side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false,
    });
    const box = new THREE.Mesh(plane, m);
    box.position.set(...p.pos);
    box.scale.set(p.size[0], p.size[1], 1);
    box.lookAt(0, 0, 0);
    made.push(m);
    room.add(box);
  }
  const target = pmrem.fromScene(room, 0, 0.1, 100, { size });
  plane.dispose();
  ball.dispose();
  made.forEach((m) => m.dispose());
  return target;
}

/** Backdrop, softbox environment and one shadow light. Colours drift between scenes so the phone never cuts to black. */
export function Stage() {
  const atm = useApp(atmosphereFor);
  const quality = useApp((s) => s.quality);
  const scene = useThree((s) => s.scene);
  const gl = useThree((s) => s.gl);
  const dome = useRef<THREE.Mesh>(null!);
  const target = useMemo(() => ({ top: new THREE.Color(atm.top), bottom: new THREE.Color(atm.bottom), glow: new THREE.Color(atm.glow), ink: new THREE.Color(atm.ink === 'light' ? '#d6e6f5' : '#26323c') }), [atm]);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { top: { value: target.top.clone() }, bottom: { value: target.bottom.clone() }, glow: { value: target.glow.clone() }, res: { value: new THREE.Vector2(1, 1) }, lean: { value: new THREE.Vector2() } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: /* glsl */ `
      uniform vec3 top, bottom, glow; uniform vec2 res, lean;
      float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 u = gl_FragCoord.xy/res; float a = res.x/res.y; vec2 c = (u - vec2(.5 + lean.x*.03, .54 + lean.y*.03))*vec2(a,1.);
        vec3 col = mix(bottom, top, smoothstep(-.05,1.05,u.y)); col = mix(col, glow, .62*exp(-dot(c,c)*4.2));
        col += (n(gl_FragCoord.xy)-.5)/170.; gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false, toneMapped: false,
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // One map per lighting setup, kept for the next visit, so moving between rooms allocates nothing new.
  const size = quality === 'performance' ? 128 : 256;
  const pmrem = useMemo(() => new THREE.PMREMGenerator(gl), [gl]); // kept: its shaders take longer to build than a map
  useEffect(() => () => pmrem.dispose(), [pmrem]);
  const maps = useRef(new Map<Atmosphere, THREE.WebGLRenderTarget>());
  useEffect(() => {
    const cache = maps.current;
    return () => { cache.forEach((t) => t.dispose()); cache.clear(); scene.environment = null; };
  }, [size, scene]);
  useEffect(() => {
    let t = maps.current.get(atm);
    if (!t) {
      t = lightRoom(pmrem, atm, size);
      maps.current.set(atm, t);
    }
    scene.environment = t.texture;
  }, [atm, size, pmrem, scene]);

  useEffect(() => { document.documentElement.dataset.ink = atm.ink; }, [atm]);

  useFrame((s, dt) => {
    const k = 1 - Math.exp(-3.2 * Math.min(dt, 0.05));
    (mat.uniforms.top!.value as THREE.Color).lerp(target.top, k);
    (mat.uniforms.bottom!.value as THREE.Color).lerp(target.bottom, k);
    (mat.uniforms.glow!.value as THREE.Color).lerp(target.glow, k);
    shared.ink.value.lerp(target.ink, k);
    s.gl.getDrawingBufferSize(mat.uniforms.res!.value as THREE.Vector2);
    const lean = mat.uniforms.lean!.value as THREE.Vector2;
    lean.lerp(s.pointer, k * 0.6);
    gl.toneMappingExposure += (atm.exposure - gl.toneMappingExposure) * k;
    // Reflections slide with the cursor, as if you tilted a real phone under the lamps.
    scene.environmentRotation.set(lean.y * 0.18, lean.x * 0.45, 0);
  });

  return (
    <>
      <mesh ref={dome} renderOrder={-1000} frustumCulled={false} material={mat}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <directionalLight position={[-9, 14, 16]} intensity={0.55} />
    </>
  );
}
