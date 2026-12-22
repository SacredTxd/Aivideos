// Dome generator station: the student turns the crank (drag its yellow grip round, or use the button) and the
// charge on the dome builds. They choose an answer card, slide the foil ball's stand up to the dome and watch
// what the ball does, then slide the earthed ball in until a spark jumps. Everything is handled on the exhibit;
// the buttons do the same for anyone who cannot drag. The model (power-static-dome.model.ts) holds the physics.
import * as THREE from 'three';
import type { DomeRig } from '../../../world/exhibits/power/power-static-dome';
import { fittedShot } from '../../arrows';
import { alongLine, Hands, Turner } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { DOME, DomeModel, sparkGap, type Prediction } from './power-static-dome.model';

const TAU = Math.PI * 2;
/** seconds the spark stays on the screen */
const FLASH = 0.22;
const JAGS = 9;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as DomeRig;
  const model = new DomeModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 1.85);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  rig.axis(centre, axis, zero);
  const turner = new Turner(centre, axis, zero);
  const railAt = new THREE.Vector3();
  const railDir = new THREE.Vector3();
  rig.rail(railAt, railDir);
  const tagAt = { dome: new THREE.Vector3(), hair: new THREE.Vector3(), ball: new THREE.Vector3(), wand: new THREE.Vector3(), belt: new THREE.Vector3() };
  const endA = new THREE.Vector3();
  const endB = new THREE.Vector3();

  let running = false;
  let angle = 0;
  /** turns each second of the crank just now, for the belt's marks */
  let rate = 0;
  let beltPhase = 0;
  let beltSide = 0;
  /** the buttons: the crank turning by itself, the foil ball and the earthed ball being brought up and taken back */
  let cranking = false;
  let ballTrip: 'in' | 'hold' | 'out' | null = null;
  let ballHold = 0;
  let wandTrip: 'in' | 'out' | null = null;
  let grabOffset = 0;
  let spark: THREE.Line | null = null;
  let flash = 0;
  let lastSpark = '';

  const predict = (p: Prediction) => {
    if (model.ballTested) return;
    model.predict(p);
    ctx.sound('click');
  };

  hands.add({
    object: rig.crank,
    hint: true,
    onGrab(ray) {
      cranking = false;
      turner.grab(ray);
    },
    onDrag(ray) {
      const d = turner.drag(ray);
      angle += d;
      model.crank(d / TAU);
      rate = d;
    },
  });
  hands.add({
    object: rig.ballKnob,
    hint: true,
    enabled: () => model.prediction !== null,
    onGrab(ray) {
      ballTrip = null;
      grabOffset = alongLine(ray, railAt, railDir) - rig.ballX(model.ballAt);
    },
    onDrag(ray) {
      model.setBall(rig.ballAtX(alongLine(ray, railAt, railDir) - grabOffset));
    },
    onRelease() {
      // the stand rolls back to where it is parked
      ballTrip = 'out';
    },
  });
  hands.add({
    object: rig.wandGrip,
    hint: true,
    onGrab(ray) {
      wandTrip = null;
      grabOffset = alongLine(ray, railAt, railDir) - rig.wandX(model.wandAt);
    },
    onDrag(ray) {
      model.setWand(rig.wandAtX(alongLine(ray, railAt, railDir) - grabOffset));
    },
    onRelease() {
      wandTrip = 'out';
    },
  });
  hands.add({ object: rig.cards.stays, enabled: () => !model.ballTested, onTap: () => predict('stays') });
  hands.add({ object: rig.cards.away, enabled: () => !model.ballTested, onTap: () => predict('away') });

  const strike = () => {
    if (!spark) return;
    rig.sparkEnds(endA, endB);
    const p = spark.geometry.attributes.position as THREE.BufferAttribute;
    const wide = endA.distanceTo(endB) * 0.16;
    for (let i = 0; i <= JAGS; i++) {
      const t = i / JAGS;
      const off = i === 0 || i === JAGS ? 0 : wide;
      p.setXYZ(i, endA.x + (endB.x - endA.x) * t + (Math.random() - 0.5) * off, endA.y + (endB.y - endA.y) * t + (Math.random() - 0.5) * off * 2, endA.z + (endB.z - endA.z) * t + (Math.random() - 0.5) * off);
    }
    p.needsUpdate = true;
    spark.visible = true;
    flash = FLASH;
  };

  const hairWord = (): string => (model.lift >= 1 ? 'Standing on end' : model.lift > 0 ? 'Lifting' : 'Lying flat');
  const ballWord = (): string => {
    if (model.ball === 0) return model.ballNear && model.charge >= DOME.ballMoves ? 'Uncharged: pulled towards the dome' : 'Uncharged: hanging straight down';
    if (model.ballNear && model.charge > 0) return 'Negative, like the dome: pushed away';
    return 'Negative: it took electrons from the dome';
  };

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      spark = new THREE.Line(
        new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((JAGS + 1) * 3), 3)),
        new THREE.LineBasicMaterial({ color: 0xcfe6ff, toneMapped: false }),
      );
      spark.frustumCulled = false;
      spark.visible = false;
      spark.renderOrder = 6;
      ctx.world.dynamic.add(spark);
      hands.start();
    },
    update(dt) {
      // the button turns the crank at a steady rate
      if (cranking) {
        const d = DOME.buttonRate * TAU * dt;
        angle += d;
        model.crank(d / TAU);
        rate = d;
        if (model.charge >= DOME.full) cranking = false;
      }
      if (rate !== 0) {
        beltSide = rate > 0 ? 1 : -1;
        beltPhase = (beltPhase + Math.abs(rate) * 0.22) % 1;
      } else beltSide = 0;
      rate = 0;
      // the buttons bring each ball up to the dome and take it back
      const pace = dt / 1.1;
      if (ballTrip === 'in') {
        model.setBall(model.ballAt + pace);
        if (model.ballAt >= 1) {
          ballTrip = 'hold';
          ballHold = 0;
        }
      } else if (ballTrip === 'hold') {
        ballHold += dt;
        if (ballHold > 3.2) ballTrip = 'out';
      } else if (ballTrip === 'out') {
        model.setBall(model.ballAt - pace);
        if (model.ballAt <= 0) ballTrip = null;
      }
      if (wandTrip === 'in') {
        model.setWand(model.wandAt + pace * 0.8);
        if (model.wandAt >= 1) wandTrip = 'out';
      } else if (wandTrip === 'out') {
        model.setWand(model.wandAt - pace);
        if (model.wandAt <= 0) wandTrip = null;
      }
      const before = model.charge;
      const gap = model.gap;
      for (const e of model.step(dt)) {
        if (e === 'touch') ctx.sound('tick');
        else if (e === 'spark') {
          lastSpark = `A spark jumped ${gap.toFixed(0)} cm with the dome at ${before.toFixed(0)} %`;
          ctx.sound('pop');
          strike();
          if (wandTrip === 'in') wandTrip = 'out';
        }
      }
      if (flash > 0) {
        flash -= dt;
        if (spark) {
          // the spark flickers, unless the student has asked for less motion
          if (flash <= 0) spark.visible = false;
          else if (!ctx.reducedMotion && Math.random() < 0.5) strike();
        }
      }
      rig.setCrank(angle);
      rig.pose({ charge: model.charge, lift: model.lift, ballAt: model.ballAt, swing: model.swing, ballCharged: model.ball !== 0, wandAt: model.wandAt, beltSide, beltPhase, choice: model.prediction });
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (!model.hairStood) return 'Drag the yellow crank round and round. Keep turning until the hair stands on end.';
      if (!model.prediction) return 'What will the foil ball do after it touches the charged dome? Tap one of the two cards on the desk.';
      if (!model.ballTested) return model.charge < DOME.ballMoves ? 'The dome needs more charge to move the foil ball: turn the crank again.' : 'Now slide the foil ball’s stand up to the dome and watch the ball.';
      if (!model.discharged) return model.charge < DOME.leastSpark ? 'Charge the dome again, then slide the earthed ball towards it.' : 'Slide the earthed metal ball towards the dome, slowly, until a spark jumps.';
      return 'The spark took the dome’s extra electrons to earth, so the hair fell. Charge it again to see how far a spark can jump.';
    },
    readout() {
      const right = model.predictionRight;
      const ball = right === null ? ballWord() : `${ballWord()}. ${right ? 'You predicted it' : 'You predicted it would cling: like charges repel'}`;
      return [
        { label: 'Charge on the dome', value: model.charge > 0 ? `${model.charge.toFixed(0)} % of full, negative. Hair: ${hairWord().toLowerCase()}` : 'None: uncharged', tone: model.hairStood ? ('ok' as const) : undefined },
        { label: 'Foil ball', value: ball, tone: model.ballTested ? ('ok' as const) : undefined },
        { label: 'Spark', value: model.discharged ? lastSpark || 'The dome was discharged' : `Can jump ${sparkGap(model.charge).toFixed(0)} cm now; the gap is ${model.gap.toFixed(0)} cm`, tone: model.discharged ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      // the panel keeps one button for each of these from start to finish, so the list never changes: only what is switched off
      return [
        { id: 'crank', label: cranking ? 'Stop turning' : 'Turn the crank', disabled: !cranking && model.charge >= DOME.full, run: () => (cranking = !cranking) },
        { id: 'predict-stays', label: 'Predict: it clings', disabled: model.prediction !== null, run: () => predict('stays') },
        { id: 'predict-away', label: 'Predict: pushed away', disabled: model.prediction !== null, run: () => predict('away') },
        { id: 'ball', label: 'Bring the foil ball in', disabled: model.prediction === null || ballTrip !== null, run: () => (ballTrip = 'in') },
        { id: 'earth', label: 'Bring the earthed ball in', disabled: wandTrip !== null, run: () => (wandTrip = 'in') },
      ];
    },
    labels(): SimLabel[] {
      if (!running) return [];
      const out: SimLabel[] = [
        { id: 'dome', position: rig.tags.dome.getWorldPosition(tagAt.dome), text: 'Dome', sub: model.charge > 0 ? 'negative: it has gained electrons' : 'uncharged' },
        { id: 'ball', position: rig.tags.ball.getWorldPosition(tagAt.ball), text: 'Foil ball', sub: model.ball === 0 ? 'uncharged' : 'negative' },
        { id: 'wand', position: rig.tags.wand.getWorldPosition(tagAt.wand), text: 'Earthed ball', sub: `gap ${model.gap.toFixed(0)} cm` },
      ];
      if (model.lift > 0) out.push({ id: 'hair', position: rig.tags.hair.getWorldPosition(tagAt.hair), text: 'Every hair is negative', sub: 'like charges repel' });
      if (beltSide !== 0) out.push({ id: 'belt', position: rig.tags.belt.getWorldPosition(tagAt.belt), text: 'Belt', sub: 'carries electrons up' });
      return out;
    },
    stop() {
      running = false;
      hands.dispose();
      if (spark) {
        spark.removeFromParent();
        spark.geometry.dispose();
        (spark.material as THREE.Material).dispose();
        spark = null;
      }
      rig.setHighlight(false);
      rig.setCrank(0);
      rig.pose({ charge: 0, lift: 0, ballAt: 0, swing: 0, ballCharged: false, wandAt: 0, beltSide: 0, beltPhase: 0, choice: null });
    },
  };
}
