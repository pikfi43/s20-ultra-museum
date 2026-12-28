import { useMemo } from 'react';
import * as THREE from 'three';
import { useApp } from '@/app/store';
import { shared } from '@/device/materials';
import { SENSOR } from './zoomPath';

/** Colour filter array at true scale: 0.8 µm pixels under 2.4 µm Bayer cells, resolved analytically at any distance. */
export function PixelPlane() {
  const on = useApp((s) => s.section === 'zoom');
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { t: shared.time },
    vertexShader: 'varying vec2 p; varying vec3 v; void main(){ p = position.xy; vec4 m = modelViewMatrix*vec4(position,1.); v = -m.xyz; gl_Position = projectionMatrix*m; }',
    fragmentShader: /* glsl */ `
      precision highp float; varying vec2 p; varying vec3 v; uniform float t;
      vec3 cfa(vec2 c){ vec2 m = mod(c,2.); return m.x<.5 ? (m.y<.5?vec3(.13,.55,.26):vec3(.72,.16,.17)) : (m.y<.5?vec3(.15,.27,.75):vec3(.13,.55,.26)); }
      float h(vec2 q){ return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453); }
      void main(){
        vec2 px = p / .00008; vec2 fw = fwidth(px); float w = max(fw.x,fw.y);
        vec2 cell = floor(px/3.); vec3 avg = vec3(.28,.37,.36);
        vec3 col = mix(cfa(cell), avg, smoothstep(.8,3.2,w));
        vec2 q = fract(px)-.5; float r = length(q);
        float near = 1.-smoothstep(.12,.7,w);
        // microlens: domed shading with a photon flicker, separated by the isolation grid
        float dome = sqrt(max(0.,.27-r*r))*1.9; vec3 lens = col*(.28+dome*1.05)+pow(max(0.,1.-length(q-vec2(-.16,.18))*3.6),2.)*.5;
        float edge = smoothstep(.5,.5-max(w*1.5,.03),max(abs(q.x),abs(q.y))); lens *= mix(.25,1.,edge);
        float hit = step(.985, h(floor(px)+floor(t*9.))); lens += hit*vec3(1.,.95,.8)*exp(-r*r*18.)*.9;
        vec2 b = abs(fract(px/3.)-.5); float block = smoothstep(.5,.5-max(w*.5,.02),max(b.x,b.y)); lens *= mix(.62,1.,block);
        col = mix(col, lens, near);
        float sheen = 1.-near; vec3 n = normalize(v); col += sheen*.22*(.5+.5*cos(6.283*(vec3(0.,.33,.67)+p.x*1.3+p.y*.9+n.x*1.4)));
        // seen from outside, the sensor sits in the dark at the bottom of the barrel
        col *= mix(.62, .035, smoothstep(2., 14., w));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  }), []);
  if (!on) return null;
  return (
    <mesh position={[SENSOR.x, SENSOR.y, SENSOR.z]} material={mat}>
      <planeGeometry args={[0.95, 0.73]} />
    </mesh>
  );
}
