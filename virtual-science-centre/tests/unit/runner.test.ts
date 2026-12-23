// Somebody who comes running to the student: along the path, up to them, and home again after the chat.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REACH, Runner } from '../../src/app/runner';

const run = (r: Runner, student: THREE.Vector3, until: () => boolean, most = 60): number => {
  let t = 0;
  while (!until() && t < most) {
    r.step(1 / 30, student);
    t += 1 / 30;
  }
  return t;
};

describe('a character on an errand', () => {
  it('follows the path, stops beside the student, and walks back to their place', () => {
    const at = new THREE.Vector3(-50, 0, 5);
    const student = new THREE.Vector3(-75, 0.3, 1);
    const seen: number[] = [];
    const r = new Runner({ npc: 'x', path: [[-54, 1], [-58, 1]], lines: ['Wait!'] }, at, 1.2, (x) => (x < -56 ? 0.3 : 0));
    const t = run(r, student, () => {
      seen.push(at.z);
      return r.state === 'wait';
    });
    // about 26 m at a run
    expect(t).toBeGreaterThan(4);
    expect(t).toBeLessThan(8);
    expect(at.distanceTo(student)).toBeLessThan(REACH + 0.05);
    expect(at.y).toBe(0.3);
    expect(Math.min(...seen)).toBeGreaterThan(0.7);
    r.state = 'talk';
    r.leave();
    run(r, student, () => r.state === 'home');
    expect(r.state).toBe('home');
    expect(at.toArray()).toEqual([-50, 0, 5]);
    expect(r.yaw).toBe(1.2);
  });

  it('follows a student who walks on, and gives up in the end', () => {
    const at = new THREE.Vector3(0, 0, 0);
    const student = new THREE.Vector3(6, 0, 0);
    const r = new Runner({ npc: 'x', path: [], lines: ['Hello'] }, at, 0, () => 0);
    run(r, student, () => r.state === 'wait');
    student.set(6, 0, 9);
    r.step(1 / 30, student);
    expect(r.state).toBe('come');
    run(r, student, () => r.state === 'wait');
    expect(at.distanceTo(student)).toBeLessThan(REACH + 0.05);
    const far = new THREE.Vector3(400, 0, 0);
    const slow = new Runner({ npc: 'x', path: [], lines: [] }, new THREE.Vector3(), 0, () => 0);
    expect(run(slow, far, () => slow.state === 'wait')).toBeLessThan(31);
  });
});
