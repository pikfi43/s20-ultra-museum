import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { useApp } from '@/app/store';
import { PARTS } from '@/device/registry';
import { fitted, frameLab, freeArea, zoomBack } from '@/scenes/framing';

describe('lab framing', () => {
  it('keeps the whole chassis inside the free area on every screen', () => {
    const s = { ...useApp.getState(), section: 'build' as const };
    const dir = [-0.35, 0.28, 1] as const;
    for (const [w, h] of [[1920, 1080], [1366, 768], [1024, 768], [393, 660], [320, 520], [780, 343]] as const) {
      const free = freeArea(w, h);
      const f = frameLab(s, dir, 28, w, h)!;
      const cam = new THREE.PerspectiveCamera(28, w / h, 0.1, 500);
      const aim = new THREE.Vector3(...f.target);
      cam.position.copy(aim).addScaledVector(new THREE.Vector3(...dir).normalize(), f.dist);
      cam.lookAt(aim);
      cam.setViewOffset(w, h, w / 2 - free.cx, h / 2 - free.cy, w, h);
      cam.updateMatrixWorld();
      for (const p of PARTS.filter((x) => x.group === 'frame')) for (const c of [p.bounds.min, p.bounds.max]) {
        const v = new THREE.Vector3(c[0]! * 100, c[1]! * 100, c[2]! * 100).project(cam);
        expect(Math.abs(((v.x + 1) / 2) * w - free.cx), `${p.part_id} ${w}x${h}`).toBeLessThanOrEqual(free.w / 2);
        expect(Math.abs(((1 - v.y) / 2) * h - free.cy), `${p.part_id} ${w}x${h}`).toBeLessThanOrEqual(free.h / 2);
      }
    }
  });
});

describe('phone framing', () => {
  const state = useApp.getState();
  it('fits the whole phone above the panel on a narrow screen and leaves wide screens alone', () => {
    for (const section of ['device', 'display', 'studio', 'arena'] as const) {
      expect(fitted({ ...state, section }, 411, 815), section).toBe(true);
      expect(fitted({ ...state, section }, 1920, 1080), section).toBe(false);
    }
    expect(fitted({ ...state, section: 'studio', studio: 'macro' }, 411, 815)).toBe(false);
  });
  it('starts the zoom far enough to see the whole phone, then joins the usual path', () => {
    const tall = 16.69 / (2 * 46 * Math.tan((28 * Math.PI) / 360));
    for (const [w, h] of [[411, 815], [393, 660], [320, 520]] as const) {
      expect((tall * h) / zoomBack(0, w, h)).toBeLessThanOrEqual(freeArea(w, h).h);
      expect(zoomBack(0.2, w, h)).toBe(1);
    }
    expect(zoomBack(0, 1440, 860)).toBe(1);
  });
});
