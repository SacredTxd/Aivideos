// Seatbelt sign station: the student lifts a crash dummy from the shelf onto the seat, fastens or leaves the
// belt (the buckle on the side of the seat), sets the brake lever in one of its five notches and presses the
// green button. The seat runs down the rail and the brakes slow it. With the belt undone the dummy keeps
// moving and slides into the seat in front; with it fastened, an arrow shows the force from the belt on the
// dummy, backwards, and the board on the wall records it.
// The model (plane-seatbelt.model.ts) holds the physics; this file reads the hand and moves the exhibit.
// Each run is shown at half speed so the eye can follow it: the board and the cabinet say so.
import * as THREE from 'three';
import type { SeatbeltRig } from '../../../world/exhibits/plane/plane-seatbelt';
import { ARROW, ForceArrow } from '../../arrows';
import { BELT as B } from '../../data/plane/plane-seatbelt';
import { alongLine, Hands, onPlane } from '../../hands';
import type { SimContext, SimLabel, StationSim } from '../types';
import { SledModel } from './plane-seatbelt.model';
import { cabinShot } from './shot';

/** length of the force arrow for each newton, in metres */
const ARROW_SCALE = 0.0012;
const FONT = 'Atkinson Hyperlegible Next, system-ui, sans-serif';
const BACKWARDS = new THREE.Vector3(-1, 0, 0);

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as SeatbeltRig;
  const model = new SledModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = cabinShot(ctx.shot, ctx.camera, 1.95);
  const lineAt = new THREE.Vector3();
  const lineDir = new THREE.Vector3();
  const planeAt = new THREE.Vector3();
  const planeN = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const tail = new THREE.Vector3();
  const tagAt = { dummy: new THREE.Vector3(), seat: new THREE.Vector3(), force: new THREE.Vector3() };
  let running = false;
  // the dummy in the hand (-1 for none) and where the hand has it, in the exhibit's space
  let carried = -1;
  let dragged = false;
  const carriedAt = new THREE.Vector3();
  let grabAt = 0;
  let leverAtGrab = 0;
  let leverShown: number = B.startNotch / (B.brakes.length - 1);
  let pressed = 0;
  let lean = 0;

  // the arrow and the board live in a stage that sits exactly where the exhibit does
  const stage = new THREE.Group();
  let arrow: ForceArrow | null = null;
  let board: THREE.Mesh | null = null;
  let boardTex: THREE.CanvasTexture | null = null;
  let boardKey = '';

  const seat = (i: number) => {
    if (model.seat(i)) ctx.sound(i < 0 ? 'click' : 'thud');
  };
  const setBelt = (on: boolean) => {
    if (model.setBelt(on)) ctx.sound(on ? 'click' : 'open');
  };
  const setNotch = (n: number) => {
    if (model.setNotch(n)) ctx.sound('tick');
  };
  const go = () => {
    pressed = 1;
    ctx.sound(model.go() ? 'whoosh' : 'click');
  };

  const toHand = (ray: THREE.Ray) => {
    rig.carryPlane(planeAt, planeN);
    if (!onPlane(ray, planeAt, planeN, hit)) return;
    rig.root.worldToLocal(hit);
    carriedAt.set(Math.max(-1.75, Math.min(1.4, hit.x)), Math.max(0.95, Math.min(2.0, hit.y)), 0);
  };
  rig.dummies.forEach((object, i) => {
    hands.add({
      object,
      hint: i === 1,
      enabled: () => !model.running,
      onGrab() {
        carried = i;
        dragged = false;
      },
      onDrag(ray) {
        if (!dragged) {
          dragged = true;
          if (model.seated === i) seat(-1);
        }
        toHand(ray);
      },
      onRelease() {
        // let go near the seat and it sits down; anywhere else it goes back to the shelf
        if (dragged && Math.hypot(carriedAt.x - rig.hip.x, carriedAt.y - 0.2 - rig.hip.y) < 0.5) seat(i);
        carried = -1;
      },
      onTap() {
        seat(model.seated === i ? -1 : i);
      },
    });
  });
  hands.add({
    object: rig.buckle,
    hint: true,
    enabled: () => !model.running && model.seated >= 0,
    onRelease: (meant) => meant && setBelt(!model.belted),
  });
  hands.add({
    object: rig.lever,
    hint: true,
    enabled: () => !model.running,
    onGrab(ray) {
      rig.leverLine(lineAt, lineDir);
      grabAt = alongLine(ray, lineAt, lineDir);
      leverAtGrab = leverShown;
    },
    onDrag(ray) {
      leverShown = Math.max(0, Math.min(1, leverAtGrab + (alongLine(ray, lineAt, lineDir) - grabAt) / rig.leverTravel));
      setNotch(leverShown * (B.brakes.length - 1));
    },
  });
  hands.add({
    object: rig.release,
    hint: true,
    enabled: () => !model.running,
    onRelease: (meant) => meant && go(),
  });

  /** The board on the wall: the force from the belt now, and the runs made so far. */
  const drawBoard = () => {
    if (!boardTex) return;
    const last = model.runs.slice(-4);
    const key = `${model.force}|${model.braking ? model.decel : 0}|${model.runs.length}|${model.target}|${model.predicted}`;
    if (key === boardKey) return;
    boardKey = key;
    const canvas = boardTex.image as HTMLCanvasElement;
    const c = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    c.fillStyle = '#14213a';
    c.fillRect(0, 0, w, h);
    c.textBaseline = 'middle';
    // the gauge
    c.fillStyle = '#0b1526';
    c.fillRect(10, 10, 290, h - 20);
    c.textAlign = 'center';
    c.fillStyle = '#bfe6f0';
    c.font = `700 23px ${FONT}`;
    c.fillText('FORCE FROM THE BELT', 155, 36, 270);
    c.fillStyle = model.force > 0 ? '#ffd166' : '#8a97ab';
    c.font = `800 84px ${FONT}`;
    c.fillText(`${model.force} N`, 155, 110, 270);
    c.fillStyle = '#ffffff';
    c.font = `600 25px ${FONT}`;
    c.fillText(model.braking ? `seat slowing at ${model.decel} m/s²` : 'brakes off', 155, 178, 270);
    c.fillStyle = '#8a97ab';
    c.font = `600 20px ${FONT}`;
    c.fillText('shown at half speed', 155, 216, 270);
    // the runs
    const cols = [326, 462, 612, 716];
    c.textAlign = 'left';
    c.fillStyle = '#bfe6f0';
    c.font = `700 24px ${FONT}`;
    ['Mass', 'Braking', 'Belt', 'Force from the belt'].forEach((s, k) => c.fillText(s, cols[k], 26));
    c.fillRect(318, 44, w - 330, 2);
    c.font = `600 31px ${FONT}`;
    last.forEach((r, k) => {
      const y = 70 + k * 38;
      c.fillStyle = '#ffffff';
      c.fillText(`${r.mass} kg`, cols[0], y);
      c.fillText(`${r.decel} m/s²`, cols[1], y);
      c.fillText(r.belted ? 'on' : 'off', cols[2], y);
      c.fillStyle = r.belted ? '#ffd166' : '#ff9d8a';
      c.fillText(r.belted ? `${r.force} N` : 'none: slid forward', cols[3], y, w - cols[3] - 10);
    });
    if (model.target !== null) {
      c.fillStyle = model.predicted ? '#7be29b' : '#ffd166';
      c.font = `800 29px ${FONT}`;
      c.fillText(model.predicted ? `Target ${model.target} N: made` : `Target: make the belt force ${model.target} N`, cols[0], h - 22, w - cols[0] - 10);
    }
    boardTex.needsUpdate = true;
  };

  const kg = () => `${model.mass} kg`;
  const lastRun = () => model.runs[model.runs.length - 1];

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.root.updateWorldMatrix(true, false);
      stage.matrix.copy(rig.root.matrixWorld);
      stage.matrix.decompose(stage.position, stage.quaternion, stage.scale);
      ctx.world.dynamic.add(stage);
      arrow = new ForceArrow(ARROW.push, 0.022);
      arrow.object.visible = false;
      stage.add(arrow.object);
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 247;
      boardTex = new THREE.CanvasTexture(canvas);
      boardTex.colorSpace = THREE.SRGBColorSpace;
      boardTex.anisotropy = 8;
      board = new THREE.Mesh(new THREE.PlaneGeometry(rig.board.w, rig.board.h), new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false }));
      board.position.set(rig.board.x, rig.board.y, rig.board.z);
      stage.add(board);
      boardKey = '';
      drawBoard();
      rig.setHighlight(true);
      hands.start();
    },
    update(dt) {
      const before = model.phase;
      const wasHit = model.hit;
      model.step(dt * B.slow);
      if (before !== 'brake' && model.phase === 'brake') ctx.sound('hiss');
      if (!wasHit && model.hit) ctx.sound('thud');
      if (before === 'brake' && model.phase === 'held' && model.predicted && lastRun()?.force === model.target) ctx.sound('ping');

      // the body leans forward against the belt while the seat slows, and folds over once it meets the seat in front
      const want = model.hit && model.phase !== 'back' ? 0.5 : model.force > 0 ? Math.min(0.32, 0.07 * model.decel) : model.phase === 'launch' ? -0.04 : 0;
      lean += (want - lean) * (1 - Math.exp(-dt * (ctx.reducedMotion ? 30 : 12)));
      rig.setSled(model.x);
      rig.setBelt(model.belted);
      for (let i = 0; i < B.masses.length; i++) {
        if (i === carried && dragged) rig.carry(i, carriedAt.x - 0.05, carriedAt.y - 0.2);
        else if (i === model.seated) rig.seatDummy(i, model.x, model.ahead, lean);
        else rig.shelve(i);
      }
      if (hands.held?.object !== rig.lever) leverShown += (model.notch / (B.brakes.length - 1) - leverShown) * (1 - Math.exp(-dt * 16));
      rig.setLever(leverShown);
      pressed = Math.max(0, pressed - dt * 3);
      rig.setRelease(pressed);
      // the force from the belt acts on the dummy, at its lap, and points backwards
      arrow?.set(tail.set(rig.hip.x + model.x + 0.04, rig.hip.y + 0.09, rig.hip.z + 0.17), BACKWARDS, model.force * ARROW_SCALE);
      drawBoard();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'F = ma: the belt force grew with the mass and with the braking, and you made the target.';
      if (model.running) {
        if (model.braking && !model.belted) return model.hit ? 'The seat in front stopped the dummy.' : 'No resultant force acts on the dummy, so it keeps moving at 1.6 m/s while the seat slows.';
        if (model.braking) return `The belt pulls backwards on the dummy with ${model.force} N to slow it with the seat.`;
        return model.phase === 'held' || model.phase === 'back' ? 'Read the board, then set up the next run.' : 'The seat and the dummy move together at the same speed.';
      }
      if (model.seated < 0) return 'Lift a dummy from the shelf onto the seat.';
      if (!model.seenInertia) return model.belted ? 'First undo the belt and press the green button: what does the dummy do when the brakes come on?' : 'Leave the belt undone and press the green button. Watch the dummy when the brakes come on.';
      if (!model.belted) return 'Now fasten the belt: press the buckle on the side of the seat. Then press the green button.';
      if (!model.runs.some((r) => r.belted)) return 'Belt fastened. Press the green button and read the force from the belt.';
      if (!model.massCompared) return 'Change only the mass: put a different dummy on the seat, fasten its belt and keep the brake lever where it is.';
      if (!model.brakeCompared) return 'Change only the braking: move the red brake lever to another notch and keep the same dummy.';
      return `Predict with F = ma: choose a dummy and a notch that make the belt force ${model.target} N, then run it.`;
    },
    readout() {
      const last = lastRun();
      const force =
        model.force > 0
          ? `${model.force} N backwards on the dummy`
          : model.braking && !model.belted
            ? 'None: the belt is undone'
            : last && !model.running
              ? last.belted
                ? `Last run: ${last.mass} kg × ${last.decel} m/s² = ${last.force} N`
                : 'Last run: no belt, no force'
              : '0 N';
      return [
        { label: 'On the seat', value: model.seated < 0 ? 'No dummy' : `${kg()} dummy, belt ${model.belted ? 'fastened' : 'undone'}` },
        { label: 'Brakes', value: model.braking ? `On: seat slowing at ${model.decel} m/s²` : `Set to ${model.decel} m/s²` },
        { label: 'Force from the belt', value: force, tone: model.solved ? ('ok' as const) : undefined },
      ];
    },
    controls() {
      const idle = !model.running;
      return [
        { id: 'dummy', label: 'Next dummy', disabled: !idle, run: () => seat((model.seated + 1) % B.masses.length) },
        { id: 'belt', label: model.belted ? 'Undo belt' : 'Fasten belt', disabled: !idle || model.seated < 0, run: () => setBelt(!model.belted) },
        { id: 'softer', label: 'Brake −', disabled: !idle || model.notch <= 0, run: () => setNotch(model.notch - 1) },
        { id: 'harder', label: 'Brake +', disabled: !idle || model.notch >= B.brakes.length - 1, run: () => setNotch(model.notch + 1) },
        { id: 'go', label: 'Release', disabled: !idle || model.seated < 0, run: go },
      ];
    },
    labels(): SimLabel[] {
      if (!running || model.seated < 0 || (carried === model.seated && dragged)) return [];
      const m = rig.root.matrixWorld;
      const x = rig.hip.x + model.x;
      const moving = model.phase === 'launch' || model.phase === 'roll' || model.phase === 'brake';
      const list: SimLabel[] = [{ id: 'dummy', position: tagAt.dummy.set(x + model.ahead, rig.hip.y + 0.47, rig.hip.z).applyMatrix4(m), text: moving ? `Dummy ${model.dummySpeed.toFixed(1)} m/s` : kg() }];
      if (moving) list.push({ id: 'seat', position: tagAt.seat.set(x + 0.15, rig.hip.y - 0.5, 0.46).applyMatrix4(m), text: `Seat ${model.speed.toFixed(1)} m/s` });
      if (model.force > 0) list.push({ id: 'force', position: tagAt.force.set(x - 0.42, rig.hip.y + 0.26, rig.hip.z).applyMatrix4(m), text: `${model.force} N`, sub: 'belt on dummy' });
      return list;
    },
    stop() {
      running = false;
      carried = -1;
      hands.dispose();
      arrow?.dispose();
      arrow = null;
      if (board) {
        board.geometry.dispose();
        (board.material as THREE.Material).dispose();
        board = null;
      }
      boardTex?.dispose();
      boardTex = null;
      stage.removeFromParent();
      rig.setHighlight(false);
      rig.setSled(0);
      rig.setBelt(false);
      for (let i = 0; i < B.masses.length; i++) rig.shelve(i);
      rig.setLever(B.startNotch / (B.brakes.length - 1));
      rig.setRelease(0);
    },
  };
}
