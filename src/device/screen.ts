import * as THREE from 'three';
import { useApp } from '@/app/store';

export const screenUniforms = {
  uTime: { value: 0 },
  uOn: { value: 1 },
  uMode: { value: 1 }, // 0 off, 1 home, 2 boot, 3 colour
  uMap: { value: null as THREE.Texture | null },
};

/** Clock and status text. Everything else on the panel is generated in the shader. */
function hud(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1600;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const draw = (): void => {
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, 720, 1600);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    const now = new Date();
    g.font = '300 168px "Roboto Flex Variable", sans-serif';
    g.fillText(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }), 360, 420);
    g.font = '400 38px "Roboto Flex Variable", sans-serif';
    g.fillText(now.toLocaleDateString(useApp.getState().lang, { weekday: 'long', month: 'long', day: 'numeric' }), 360, 486);
    g.globalAlpha = 0.85;
    g.fillRect(270, 1560, 180, 6);
    t.needsUpdate = true;
  };
  draw();
  void document.fonts?.load('300 168px "Roboto Flex Variable"').then(draw);
  setInterval(draw, 20000);
  useApp.subscribe((s, p) => { if (s.lang !== p.lang) draw(); });
  return t;
}

export function createScreenMaterial(): THREE.ShaderMaterial {
  if (typeof document !== 'undefined') screenUniforms.uMap.value = hud();
  const m = new THREE.ShaderMaterial({
    uniforms: screenUniforms,
    vertexShader: /* glsl */ `varying vec2 vUv;
#include <clipping_planes_pars_vertex>
void main(){ vUv = vec2(1. - uv.x, uv.y); vec4 mvPosition = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * mvPosition;
#include <clipping_planes_vertex>
}`,
    clipping: true,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uTime, uOn, uMode; uniform sampler2D uMap;
      #include <clipping_planes_pars_fragment>
      float h21(vec2 p){ p = fract(p*vec2(234.34,435.345)); p += dot(p,p+34.23); return fract(p.x*p.y); }
      vec3 hue(float h){ return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.); }
      // thin iridescent films drifting over true black
      vec3 films(vec2 p){ vec3 c = vec3(0.); p.y *= 2.22;
        for(int i=0;i<4;i++){ float f=float(i); vec2 o = vec2(.62+.2*sin(uTime*.11+f*2.1), 1.35+.34*cos(uTime*.09+f*1.7)+f*.12); float r=.24+.07*f; float d=length((p-o)*vec2(1.,1.+.12*sin(f)))-r;
          float rim=exp(-abs(d)*(34.-f*4.)); float a=atan(p.y-o.y,p.x-o.x); c += rim*(.25+.75*pow(.5+.5*sin(a+f*1.9+uTime*.2),2.))*mix(vec3(.55,.75,1.),hue(.55+.18*sin(a*2.+f)+d*3.),.55)*.85; c += smoothstep(0.,-r,d)*vec3(.012,.02,.035); }
        return c; }
      vec3 picture(vec2 uv){
        if(uMode<.5) return vec3(0.);
        if(uMode>2.5){ vec2 q=uv-.5; q.y*=2.22; float a=atan(q.y,q.x)/6.2831+uTime*.03; return hue(a)*smoothstep(1.15,.1,abs(length(q)-.36)*3.2); }
        vec4 t = texture2D(uMap, uv); return films(uv)+t.rgb*t.a*.96; }
      void main(){
        #include <clipping_planes_fragment>
        vec2 res = vec2(1440.,3200.); vec2 px = vUv*res; vec2 w = fwidth(px); float zoom = max(w.x,w.y);
        vec3 col = picture(zoom<.6 ? (floor(px)+.5)/res : vUv);
        float gate = step(h21(floor(px/8.)), uOn*1.02); col *= gate*smoothstep(0.,.25,uOn);
        if(zoom < .45){ // close enough to resolve the diamond PenTile layout: one green per pixel, red and blue on alternate corners
          vec2 g = fract(px)-.5; float gr = smoothstep(.27,.27-zoom,abs(g.x)+abs(g.y));
          vec2 id = floor(px+.5); vec2 c = fract(px+.5)-.5; float rb = smoothstep(.36,.36-zoom,abs(c.x)+abs(c.y)); float k = mod(id.x+id.y,2.);
          vec3 lit = col*1.5+.02; vec3 sub = vec3(0.,gr*lit.g,0.)*1.9 + rb*mix(vec3(lit.r,0.,0.)*2.2, vec3(0.,.06*lit.b,lit.b)*2.6, k);
          sub += (gr*vec3(.004,.014,.006)+rb*mix(vec3(.014,.004,.004),vec3(.004,.005,.018),k));
          col = mix(sub, col, smoothstep(.2,.45,zoom)); }
        // punch hole surround
        gl_FragColor = vec4(col*1.15, 1.);
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
  m.name = 'oled';
  return m;
}
