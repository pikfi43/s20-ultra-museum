import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { useApp } from '@/app/store';
import { PARTS } from '@/device/registry';
import { frameLab, freeArea } from '@/scenes/framing';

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
