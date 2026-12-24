// The ticket machine in front of the dome: a tall cabinet with a lit head, a screen that shows the time and the day's
// shows, a slot the tickets come out of and a tray under it. Pressing its buttons happens close up, on the page `tickets`.
import * as THREE from 'three';
import { boxCollider, roundedBox, place } from '../../core/geo';
import { PROGRAMME, bookable } from '../../films/programme';
import { clockText } from '../../game/clock';
import { BODY, FONT } from '../campus/base/signs';
import type { Batches } from '../hall';
import { MACHINE } from './layout';

const RED = 0x8c2f3c;
const DARK = 0x201418;
const BRASS = 0xd2a245;
const W = 768;
const H = 900;

export interface Machine {
  screen: THREE.Mesh;
  /** paint the time and the shows; does nothing while they are the same as before */
  tell(minutes: number): void;
}

export function buildMachine(b: Batches, colliders: THREE.BufferGeometry[]): Machine {
  const xf = new THREE.Matrix4().makeRotationY(MACHINE.yaw).setPosition(MACHINE.x, 0, MACHINE.z);
  const all = [b.paint, b.steel, b.stone, b.lamp, b.plates];
  for (const x of all) x.xf = xf;
  b.stone.box(1.3, 0.12, 0.86, 0, 0.1, 0, 0x4a3a3c);
  b.paint.add(place(roundedBox(1.12, 1.98, 0.62, 0.06, 2), 0, 1.14, 0), RED);
  b.steel.box(1.16, 0.05, 0.66, 0, 0.18, 0, BRASS);
  b.steel.box(1.16, 0.05, 0.66, 0, 2.13, 0, BRASS);
  // the frame of the screen, and a ledge under it to put a bag on
  b.paint.box(0.92, 1.08, 0.06, 0, 1.46, 0.3, DARK);
  b.steel.box(0.98, 0.05, 0.2, 0, 0.86, 0.38, BRASS);
  // the slot and the tray
  b.steel.box(0.5, 0.18, 0.05, -0.1, 0.68, 0.31, 0x9aa0a6);
  b.paint.box(0.36, 0.022, 0.06, -0.1, 0.7, 0.315, 0x0c0c0e);
  b.steel.box(0.5, 0.03, 0.16, -0.1, 0.55, 0.38, 0x9aa0a6);
  b.lamp.box(0.05, 0.05, 0.02, 0.24, 0.7, 0.335, 0xb8ffcf);
  // the lit head
  b.paint.add(place(roundedBox(1.3, 0.36, 0.5, 0.08, 2), 0, 2.36, 0), DARK);
  b.lamp.box(1.2, 0.02, 0.4, 0, 2.55, 0, 0xffe2b0);
  b.plates.add(1.16, 0.28, [0, 2.36, 0.253], (c, w, h) => {
    c.fillStyle = '#2a171d';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffe2a4';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${h * 0.72}px ${FONT}`;
    c.fillText('TICKETS', w / 2, h * 0.55);
  }, { px: 520 });
  b.plates.add(0.62, 0.11, [0.02, 0.47, 0.313], (c, w, h) => {
    c.fillStyle = '#8c2f3c';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ffeccb';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `600 ${h * 0.62}px ${BODY}`;
    c.fillText('Free for every student', w / 2, h * 0.55);
  }, { px: 700 });
  for (const x of all) x.xf = null;
  colliders.push(boxCollider(MACHINE.x, 1.2, MACHINE.z, 1.3, 2.4, 0.8, MACHINE.yaw));

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.985), new THREE.MeshBasicMaterial({ map, color: 0xe6e6e6 }));
  screen.name = 'dome-ticket-screen';
  screen.position.set(0, 1.46, 0.335).applyMatrix4(xf);
  screen.rotation.y = MACHINE.yaw;

  let last = -1;
  return {
    screen,
    tell(minutes) {
      const now = Math.floor(minutes);
      if (now === last) return;
      last = now;
      const c = canvas.getContext('2d')!;
      c.fillStyle = '#171019';
      c.fillRect(0, 0, W, H);
      c.textBaseline = 'alphabetic';
      c.textAlign = 'left';
      c.fillStyle = '#ffe2a4';
      c.font = `800 62px ${FONT}`;
      c.fillText('Today', 44, 92);
      c.textAlign = 'right';
      c.fillStyle = '#fffdf6';
      c.font = `700 54px ${BODY}`;
      c.fillText(clockText(now), W - 44, 90);
      PROGRAMME.forEach((s, i) => {
        const y = 138 + i * 342;
        c.fillStyle = i ? '#4a2430' : '#143c46';
        c.beginPath();
        c.roundRect(28, y, W - 56, 318, 26);
        c.fill();
        c.textAlign = 'left';
        c.fillStyle = '#fffdf6';
        let size = 50;
        c.font = `800 ${size}px ${FONT}`;
        while (c.measureText(s.title).width > W - 120) c.font = `800 ${--size}px ${FONT}`;
        c.fillText(s.title, 58, y + 68);
        s.times.forEach((t, k) => {
          const open = bookable(t, now);
          const [x, yy] = [58 + (k % 3) * 220, y + 98 + Math.floor(k / 3) * 104];
          c.fillStyle = open ? '#ffe2a4' : 'rgba(255,255,255,0.12)';
          c.beginPath();
          c.roundRect(x, yy, 206, 86, 18);
          c.fill();
          c.fillStyle = open ? '#2a171d' : 'rgba(255,255,255,0.4)';
          c.textAlign = 'center';
          c.font = `700 42px ${BODY}`;
          c.fillText(clockText(t), x + 103, yy + 57);
          c.textAlign = 'left';
        });
      });
      c.fillStyle = 'rgba(255,253,246,0.85)';
      c.font = `500 32px ${BODY}`;
      c.fillText('Touch to get your ticket', 58, H - 34);
      map.needsUpdate = true;
    },
  };
}
