import { describe, expect, it } from 'vitest';
import { HEARTPUMP, station } from '../../../src/stations/data/body/body-heart';
import { CIRCUIT, HeartModel, PLACE_NAMES, VESSEL_OUT, nextPlace, oxygenatedIn, peakKPa, sideOf } from '../../../src/stations/sims/body/body-heart.model';
import { StationSchema } from '../../../src/stations/types';
import { ANCHORS } from '../../../src/world/body/layout';

describe('the heart pumps', () => {
  it('keeps to the station schema', () => {
    expect(() => StationSchema.parse(station)).not.toThrow();
    expect(station.hall).toBe('body');
    expect(station.number).toBe(1);
    expect(station.syllabus[0]).toMatchObject({ subject: 'Biology', topic: 5 });
    const a = ANCHORS['body-heart'];
    expect(station.position[0]).toBeCloseTo(a.x + Math.sin(a.yaw) * 2.6, 5);
    expect(station.position[2]).toBeCloseTo(a.z + Math.cos(a.yaw) * 2.6, 5);
  });

  it('sends blood round in the order of the syllabus', () => {
    // right atrium -> right ventricle -> lungs -> left atrium -> left ventricle -> rest of the body -> right atrium
    expect(CIRCUIT).toEqual(['RA', 'RV', 'lungs', 'LA', 'LV', 'body']);
    expect(nextPlace('RA')).toBe('RV');
    expect(nextPlace('RV')).toBe('lungs');
    expect(nextPlace('lungs')).toBe('LA');
    expect(nextPlace('LA')).toBe('LV');
    expect(nextPlace('LV')).toBe('body');
    expect(nextPlace('body')).toBe('RA');
  });

  it('names the vessel that leaves each place', () => {
    expect(VESSEL_OUT.RV).toBe('pulmonary artery');
    expect(VESSEL_OUT.lungs).toBe('pulmonary veins');
    expect(VESSEL_OUT.LV).toBe('aorta');
    expect(VESSEL_OUT.body).toBe('venae cavae');
    expect(VESSEL_OUT.RA).toBeNull();
    expect(VESSEL_OUT.LA).toBeNull();
    expect(PLACE_NAMES.body).toBe('rest of the body');
  });

  it('has deoxygenated blood in the right side and oxygenated blood in the left side', () => {
    expect(sideOf('RA')).toBe('right');
    expect(sideOf('RV')).toBe('right');
    expect(sideOf('LA')).toBe('left');
    expect(sideOf('LV')).toBe('left');
    expect(sideOf('lungs')).toBeNull();
    expect(oxygenatedIn('RA')).toBe(false);
    expect(oxygenatedIn('RV')).toBe(false);
    // blood takes in oxygen in the lungs and gives it up in the body
    expect(oxygenatedIn('lungs')).toBe(true);
    expect(oxygenatedIn('LA')).toBe(true);
    expect(oxygenatedIn('LV')).toBe(true);
    expect(oxygenatedIn('body')).toBe(false);
  });

  it('takes the marked cell round one circuit in eight squeezes, through the heart twice', () => {
    const m = new HeartModel();
    expect(m.cell).toBe('RA');
    expect(m.due).toBe('atria');
    const seen: string[] = [m.cell];
    for (let beat = 0; beat < 4; beat++) {
      expect(m.squeeze('atria').moved).toBe(true);
      seen.push(m.cell);
      expect(m.solved).toBe(false);
      expect(m.squeeze('ventricles').moved).toBe(true);
      seen.push(m.cell);
    }
    expect(seen).toEqual(['RA', 'RV', 'lungs', 'lungs', 'LA', 'LV', 'body', 'body', 'RA']);
    expect(m.route).toEqual(['RA', 'RV', 'lungs', 'LA', 'LV', 'body', 'RA']);
    expect(m.squeezes).toBe(8);
    expect(m.wasted).toBe(0);
    // pumped out of the right ventricle once and out of the left ventricle once: a double circulation
    expect(m.passes).toBe(2);
    expect(m.circuits).toBe(1);
    expect(m.solved).toBe(true);
    expect(m.oxygenated).toBe(false);
  });

  it('turns the cell red in the lungs and blue again in the body', () => {
    const m = new HeartModel();
    const colours: boolean[] = [m.oxygenated];
    for (let i = 0; i < 8; i++) {
      m.squeeze(i % 2 === 0 ? 'atria' : 'ventricles');
      colours.push(m.oxygenated);
    }
    //             RA     RV     lungs lungs LA    LV    body   body   RA
    expect(colours).toEqual([false, false, true, true, true, true, false, false, false]);
  });

  it('moves no blood when the empty chambers are squeezed: the valves stop it flowing backwards', () => {
    const m = new HeartModel();
    const wrong = m.squeeze('ventricles');
    expect(wrong.moved).toBe(false);
    expect(wrong.why).toContain('atria');
    expect(m.cell).toBe('RA');
    expect(m.lots).toEqual(['RA', 'lungs', 'LA', 'body']);
    m.squeeze('atria');
    const again = m.squeeze('atria');
    expect(again.moved).toBe(false);
    expect(again.why).toContain('ventricles');
    expect(m.cell).toBe('RV');
    expect(m.wasted).toBe(2);
    expect(m.squeezes).toBe(3);
    m.reset();
    expect(m.lots).toEqual(['RA', 'lungs', 'LA', 'body']);
    expect(m.squeezes).toBe(0);
  });

  it('never has blood in an atrium and in the ventricle below it at once', () => {
    const m = new HeartModel();
    for (let i = 0; i < 16; i++) {
      m.squeeze(i % 2 === 0 ? 'atria' : 'ventricles');
      expect(new Set(m.lots).size).toBe(4);
      const inAtria = m.lots.filter((p) => p === 'RA' || p === 'LA').length;
      const inVentricles = m.lots.filter((p) => p === 'RV' || p === 'LV').length;
      expect(inAtria === 2 ? inVentricles : inAtria).toBe(0);
      expect(m.lots.filter((p) => p === 'lungs').length).toBe(1);
      expect(m.lots.filter((p) => p === 'body').length).toBe(1);
    }
    expect(m.circuits).toBe(2);
    expect(m.passes).toBe(4);
  });

  it('shows the typical pressures in kilopascals: about 3 kPa on the right and 16 kPa on the left', () => {
    expect(HEARTPUMP.peakMmHg.right).toBe(25);
    expect(HEARTPUMP.peakMmHg.left).toBe(120);
    // 1 mmHg = 0.1333 kPa: 25 x 0.1333 = 3.33 and 120 x 0.1333 = 16.0
    expect(25 * 0.1333).toBeCloseTo(3.33, 2);
    expect(120 * 0.1333).toBeCloseTo(16.0, 1);
    expect(peakKPa('right')).toBe(3);
    expect(peakKPa('left')).toBe(16);
    expect(peakKPa('left')).toBeGreaterThan(peakKPa('right'));
  });

  it('asks checks that the working supports', () => {
    const [first, second] = station.checks;
    // out of the right ventricle, the next chamber of the heart is the left atrium (after the lungs)
    expect(nextPlace(nextPlace('RV'))).toBe('LA');
    expect(first.kind === 'mcq' && first.options[first.answer]).toBe('The left atrium');
    expect(second.kind === 'mcq' && second.options[second.answer]).toContain('higher pressure');
    expect(station.explain.join(' ')).toContain('twice');
    expect(station.explain.join(' ')).toContain('septum');
  });
});
