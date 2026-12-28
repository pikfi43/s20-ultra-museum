import * as THREE from 'three';
import type { Finish } from '@/app/store';
import { createScreenMaterial } from './screen';

/** Uniforms shared by every special material, updated once per frame. */
export const shared = {
  time: { value: 0 },
  ink: { value: new THREE.Color('#dfe6ee') },
  ghost: { value: 0.5 },
  absorb: { value: 1 },
  heat: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 1)) },
  ambient: { value: 26 },
  /** World to device space (metres), so heat sources can be given in board coordinates. */
  deviceInverse: { value: new THREE.Matrix4() },
  cutPlane: new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1000),
};

export const FINISHES: Record<Finish, { back: string; frame: string; en: string; ru: string }> = {
  gray: { back: '#59616b', frame: '#a3acb6', en: 'Cosmic Gray', ru: 'Космический серый' },
  black: { back: '#08090b', frame: '#3b3e44', en: 'Cosmic Black', ru: 'Космический чёрный' },
  white: { back: '#dfe3e6', frame: '#d9dcdf', en: 'Cloud White', ru: 'Облачный белый' },
};

export type Look = 'normal' | 'hot' | 'hover' | 'ghost' | 'xray' | 'cut' | 'heat' | 'hide';

/** Relative X-ray absorption per material. Ranked by density, not measured. */
const ABSORB: Record<string, number> = {
  frame: 0.42, frame_inner: 0.3, back_glass: 0.07, front_glass: 0.05, front_rim: 0.06, island_glass: 0.06, island_panel: 0, window: 0.02, adhesive: 0.01, rubber: 0.03, black_plastic: 0.05,
  antenna_line: 0.03, flash: 0.05, steel: 1.3, magnet: 2.6, copper: 0.05, coil: 0.55, vapor: 0.12, battery_label: 0.6, battery_foil: 0.6, battery_tape: 0.12, solder: 1.4, tin: 0.9, ceramic: 0.55, chips: 0.5,
  chip_bare: 0.45, gold: 0.7, shield: 0.4, stiffener: 0.35, flex_black: 0.05, flex_display: 0.05, flex_main: 0.06, flex_blue: 0.05, flex_amber: 0.05, ferrite: 0.05, oled: 0.02, touch: 0, cushion: 0.01, lens: 0.06, prism: 0.3,
  ir_filter: 0.05, sensor_cfa: 0.4, sensor_frame: 0.1, cam_can: 0.5, cam_black: 0.08, cam_pcb: 0.2, bracket: 1.1, bearing: 0.9, lds: 0.2, membrane: 0.02, decal_logo: 0, decal_zoom: 0, lens_ring: 0.1,
};

const xrayVertex = /* glsl */ `
  varying vec3 vN; varying vec3 vV;
  void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;

function xrayMaterial(name: string): THREE.Material {
  return new THREE.ShaderMaterial({
    uniforms: { mu: { value: ABSORB[name] ?? 0.2 }, k: shared.absorb },
    vertexShader: xrayVertex,
    // Beer-Lambert falloff, with grazing surfaces standing in for a longer path through the wall
    fragmentShader: /* glsl */ `
      uniform float mu; uniform float k; varying vec3 vN; varying vec3 vV;
      void main(){ float c = abs(dot(normalize(vN), normalize(vV))); float t = exp(-mu * k * .5 / max(c, .16)); gl_FragColor = vec4(mix(vec3(t), vec3(t*.96, t*.985, t), .6), 1.); }`,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendEquation: THREE.AddEquation,
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

const ghostMaterial = new THREE.ShaderMaterial({
  uniforms: { ink: shared.ink, amount: shared.ghost },
  vertexShader: xrayVertex,
  fragmentShader: /* glsl */ `
    uniform vec3 ink; uniform float amount; varying vec3 vN; varying vec3 vV;
    void main(){ float f = pow(max(0., 1. - abs(dot(normalize(vN), normalize(vV)))), 2.4); gl_FragColor = vec4(ink, (f * .75 + .025) * amount); }`,
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
});

const heatMaterial = new THREE.ShaderMaterial({
  uniforms: { src: shared.heat, ambient: shared.ambient, deviceInverse: shared.deviceInverse },
  vertexShader: /* glsl */ `
    varying vec3 vN; varying vec3 vV; varying vec3 vP; uniform mat4 deviceInverse;
    void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalMatrix * normal; vV = -mv.xyz; vP = (deviceInverse * modelMatrix * vec4(position,1.)).xyz * 1000.; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: /* glsl */ `
    uniform vec4 src[4]; uniform float ambient; varying vec3 vN; varying vec3 vV; varying vec3 vP;
    vec3 ramp(float t){ t = clamp(t,0.,1.);
      vec3 a=vec3(.03,.05,.16), b=vec3(.16,.13,.5), c=vec3(.68,.16,.42), d=vec3(.97,.5,.18), e=vec3(1.,.95,.72);
      return t<.25?mix(a,b,t*4.):t<.5?mix(b,c,(t-.25)*4.):t<.75?mix(c,d,(t-.5)*4.):mix(d,e,(t-.75)*4.); }
    void main(){ float T = ambient; for(int i=0;i<4;i++){ vec2 d = vP.xy - src[i].xy; T += src[i].z * exp(-dot(d,d)/(2.*src[i].w*src[i].w)); }
      float t = (T - 24.) / 46.; float iso = smoothstep(.0,.08,abs(fract(T/4.)-.5)); float s = .45 + .55 * abs(dot(normalize(vN), normalize(vV)));
      gl_FragColor = vec4(pow(ramp(t), vec3(2.2)) * s * mix(1.25, 1., iso), 1.); 
      #include <colorspace_fragment>
    }`,
});

type Std = THREE.MeshStandardMaterial;
const glassy = (o: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial =>
  // Black diffuse + additive blending leaves only the reflection: cheap, order-independent clear glass.
  new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.02, metalness: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMapIntensity: 1, ...o });

/** Surface texture by material: grain size in mm, relief, change in gloss, and how far the grain is drawn out by brushing. */
const GRAIN: Record<string, [number, number, number, number]> = {
  cam_black: [0.09, 0.35, 0.2, 1], black_plastic: [0.09, 0.35, 0.18, 1], rubber: [0.1, 0.4, 0.1, 1], membrane: [0.1, 0.3, 0.1, 1], ferrite: [0.09, 0.35, 0.2, 1],
  frame_inner: [0.11, 0.25, 0.16, 1], cam_can: [0.07, 0.22, 0.22, 14], shield: [0.08, 0.18, 0.2, 14], bracket: [0.08, 0.25, 0.22, 14], steel: [0.07, 0.15, 0.18, 14], stiffener: [0.08, 0.15, 0.18, 14],
  vapor: [0.16, 0.25, 0.2, 5], copper: [0.12, 0.2, 0.18, 1], chips: [0.07, 0.28, 0.15, 1], chip_bare: [0.07, 0.28, 0.15, 1], cam_pcb: [0.1, 0.2, 0.18, 1], ceramic: [0.06, 0.25, 0.12, 1], sensor_frame: [0.09, 0.25, 0.15, 1],
};
/** One small block of noise, looked up instead of computed: a formula per pixel halved the frame rate on built-in graphics. */
const noise = (() => {
  const n = 32;
  const d = new Uint8Array(n ** 3);
  let seed = 20200211;
  for (let i = 0; i < d.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; d[i] = seed >>> 24; }
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RedFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
})();
/** Moulded, blasted and brushed surfaces without textures. It fades out before the grain gets smaller than a pixel, so it never shimmers. */
function texture(m: THREE.Material, name: string): void {
  const g = GRAIN[name];
  if (!g) return;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.grain = { value: new THREE.Vector4(...g) };
    sh.uniforms.gNoise = { value: noise };
    sh.uniforms.deviceInverse = shared.deviceInverse;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMm; uniform mat4 deviceInverse;')
      // the part's own place is taken out, so the grain travels with the part
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMm = mat3(deviceInverse) * (mat3(modelMatrix) * position) * 1000.;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMm; uniform vec4 grain;
uniform highp sampler3D gNoise;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      vec3 gP = vMm / vec3(grain.x, grain.x*grain.w, grain.x);
      vec3 gW = fwidth(gP); float gKeep = 1. - smoothstep(.35, 1.1, max(gW.x, max(gW.y, gW.z)));
      float gH = texture(gNoise, gP / 32.).r - .5;
      roughnessFactor = clamp(roughnessFactor * (1. + grain.z * gH*gKeep*1.6), .03, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition); vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1);
        vec3 slope = sign(det) * (dFdx(gH)*r1 + dFdy(gH)*r2) * grain.x * .1 * grain.y * gKeep;
        normal = normalize(abs(det)*normal - slope); }`);
  };
  m.customProgramCacheKey = () => 'grain';
}

export class MaterialSet {
  private base = new Map<string, THREE.Material>();
  private variants = new Map<string, THREE.Material>();
  readonly screen = createScreenMaterial();

  /** Turn the exported placeholder into the runtime material. */
  dress(src: THREE.Material): THREE.Material {
    const name = src.name;
    const hit = this.base.get(name);
    if (hit) return hit;
    const m = this.create(name, src as Std);
    m.name = name;
    texture(m, name);
    this.base.set(name, m);
    return m;
  }

  private create(name: string, s: Std): THREE.Material {
    switch (name) {
      case 'oled': return this.screen;
      case 'frame': return new THREE.MeshPhysicalMaterial({ color: FINISHES.gray.frame, metalness: 1, roughness: 0.16, envMapIntensity: 1.15 });
      case 'back_glass': return new THREE.MeshPhysicalMaterial({ color: FINISHES.gray.back, metalness: 0.55, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.1 });
      case 'front_rim': return new THREE.MeshPhysicalMaterial({ color: '#030304', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
      case 'front_glass': return glassy({ envMapIntensity: 0.16 });
      case 'island_glass': return new THREE.MeshPhysicalMaterial({ color: '#0b0c0e', roughness: 0.16, clearcoat: 0.8, clearcoatRoughness: 0.04, envMapIntensity: 0.5 });
      case 'island_panel': return new THREE.MeshPhysicalMaterial({ color: '#020203', roughness: 0.04, clearcoat: 0.6, clearcoatRoughness: 0.02, envMapIntensity: 0.4 });
      case 'window': return glassy({ iridescence: 0.25, iridescenceIOR: 1.5, iridescenceThicknessMinimum: 220, iridescenceThicknessMaximum: 380, envMapIntensity: 0.35 });
      case 'lens': return glassy({ iridescence: 0.8, iridescenceIOR: 1.55, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420, color: '#020406', emissive: '#0b2030', emissiveIntensity: 0.12, envMapIntensity: 0.6 });
      case 'prism': return glassy({ iridescence: 0.7, iridescenceIOR: 1.7, color: '#06101a', emissive: '#10364e', emissiveIntensity: 0.55, side: THREE.DoubleSide, envMapIntensity: 1.8 });
      case 'ir_filter': return glassy({ color: '#041414', emissive: '#0c4a55', emissiveIntensity: 0.6, side: THREE.DoubleSide, envMapIntensity: 1.6 });
      case 'touch': return glassy({ color: '#0a1420', emissive: '#1c3a55', emissiveIntensity: 0, side: THREE.DoubleSide, envMapIntensity: 0.05 });
      case 'sensor_cfa': return new THREE.MeshPhysicalMaterial({ map: s.map, color: '#d8c8dc', metalness: 0.5, roughness: 0.22, iridescence: 1, iridescenceIOR: 2.1, iridescenceThicknessMinimum: 300, iridescenceThicknessMaximum: 700 });
      case 'decal_logo':
      case 'decal_zoom': {
        const d = new THREE.MeshStandardMaterial({ map: s.map, color: name === 'decal_logo' ? '#c7ced6' : '#5a6068', metalness: 0.8, roughness: 0.3, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
        return d;
      }
      default: {
        const m = s.clone();
        if (m.map) m.map.anisotropy = 8;
        if (name === 'coil' || name === 'copper' || name === 'vapor') m.envMapIntensity = 1.2;
        return m;
      }
    }
  }

  /** Glass elements tint themselves only once a module is open; inside a closed camera they stay dark. */
  setGlow(optics: number, layers: number): void {
    for (const [k, full, dark, v] of [['lens', 0.35, 0.03, optics], ['prism', 0.55, 0.06, optics], ['ir_filter', 0.6, 0.02, optics], ['touch', 0.35, 0, layers]] as const) {
      const m = this.base.get(k);
      if (m instanceof THREE.MeshPhysicalMaterial) {
        m.emissiveIntensity = dark + (full - dark) * v;
        m.envMapIntensity = k === 'touch' ? 0.05 + 0.4 * v : 0.12 + (k === 'ir_filter' ? 0.25 : 0.9) * v; // a flat filter mirrors a whole lamp at once
      }
    }
  }

  private lit: THREE.Texture | null = null;
  private litCount = 0;
  /** three.js ignores envMapIntensity for scene.environment, so the map is handed to each material directly. */
  setEnvironment(env: THREE.Texture | null, rotation: THREE.Euler): void {
    const n = this.base.size + this.variants.size;
    if (env === this.lit && n === this.litCount) return;
    this.lit = env;
    this.litCount = n;
    for (const m of [...this.base.values(), ...this.variants.values()]) {
      if (!(m instanceof THREE.MeshStandardMaterial)) continue;
      m.envMap = env;
      m.envMapRotation = rotation;
    }
  }

  setFinish(f: Finish): void {
    const c = FINISHES[f];
    for (const [k, m] of [...this.base, ...this.variants]) {
      if (!('color' in m)) continue;
      const name = k.split('|')[0];
      if (name === 'frame') (m as Std).color.set(c.frame);
      if (name === 'back_glass') {
        (m as Std).color.set(c.back);
        (m as Std).metalness = f === 'white' ? 0.1 : 0.55;
      }
      if (name === 'decal_logo') (m as Std).color.set(f === 'white' ? '#5b6168' : '#c7ced6');
    }
  }

  variant(base: THREE.Material, look: Look): THREE.Material {
    if (look === 'normal' || look === 'hide') return base;
    if (look === 'ghost') return ghostMaterial;
    if (look === 'heat') return heatMaterial;
    const key = `${base.name}|${look}`;
    const hit = this.variants.get(key);
    if (hit) return hit;
    let m: THREE.Material;
    if (look === 'xray') m = xrayMaterial(base.name);
    else if (look === 'cut') {
      m = base.clone();
      m.name = base.name;
      m.side = THREE.DoubleSide;
      m.clippingPlanes = [shared.cutPlane];
      const col = 'color' in base ? (base as Std).color.clone() : new THREE.Color('#0a0c10');
      const cap = base.blending === THREE.AdditiveBlending ? new THREE.Color('#0d141b') : (base as Std).map ? new THREE.Color('#3c5a63') : col.lerp(new THREE.Color('#8f99a3'), 0.18);
      // Back faces seen through the cut are painted flat, which reads as a solid sawn section.
      m.onBeforeCompile = (sh) => {
        sh.uniforms.capColor = { value: cap };
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 capColor;\nvoid main() {').replace(/}\s*$/, '  if(!gl_FrontFacing){ gl_FragColor = vec4(capColor, 1.); }\n}');
      };
      m.customProgramCacheKey = () => `cut-${base.type}`;
      if (base === this.screen) { // shares the live uniforms, only the clipping differs
        const s = new THREE.ShaderMaterial({ uniforms: this.screen.uniforms, vertexShader: this.screen.vertexShader, fragmentShader: this.screen.fragmentShader, clipping: true, clippingPlanes: [shared.cutPlane], toneMapped: false });
        s.name = 'oled';
        m = s;
      }
    } else {
      m = base.clone();
      m.name = base.name;
      texture(m, base.name);
      if ('emissive' in m) {
        (m as Std).emissive = new THREE.Color('#4fb4ff');
        (m as Std).emissiveIntensity = look === 'hot' ? 0.42 : 0.16;
      }
    }
    this.variants.set(key, m);
    return m;
  }
}
