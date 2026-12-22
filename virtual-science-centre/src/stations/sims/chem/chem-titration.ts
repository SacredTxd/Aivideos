// Titration station: the student turns the burette's tap (drag its blue handle round; a flick of the shut tap
// lets one drop fall), swirls the flask (drag it from side to side), slides the reading card to the bottom of
// the meniscus on the magnified scale, and touches the screen to write the reading in the table. The model
// (chem-titration.model.ts) holds the chemistry and the table; this file reads the hands, moves the exhibit
// and reports the figures. Every hand action has a button that does the same.
import * as THREE from 'three';
import type { TitrationRig } from '../../../world/exhibits/chem/chem-titration';
import { fittedShot } from '../../arrows';
import { INDICATOR } from '../../data/chem/chem-titration';
import { Hands, Turner, alongLine, onPlane } from '../../hands';
import type { SimContext, SimControl, SimLabel, StationSim } from '../types';
import { TitrationModel, cm3, flowOf, pinkness, sig } from './chem-titration.model';

/** dragging the reading card 1 m along the burette moves its line this many cm³: geared down, for a fine setting */
const CARD_GEAR = 2;
/** seconds a drop takes to fall into the flask */
const FALL = 0.22;

export function createSim(ctx: SimContext): StationSim {
  const rig = ctx.rig as TitrationRig;
  const model = new TitrationModel();
  const hands = new Hands(ctx, ctx.world.dynamic);
  const fitted = fittedShot(ctx.shot, ctx.camera, 2.2);
  const centre = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const zero = new THREE.Vector3();
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const right = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const down = new THREE.Vector3();
  const hit = new THREE.Vector3();
  const tagAt = { burette: new THREE.Vector3(), flask: new THREE.Vector3() };
  let running = false;
  let shown = '';
  let drops = 0;
  let falling = -1;
  let offset = 0;
  let held = false;
  let turner: Turner | null = null;
  let tapAtGrab = 0;
  /** which way the handle was turned to open the tap: +1 anticlockwise, -1 clockwise */
  let way = -1;
  let lastX = 0;
  let cardSlip = 0;
  let wasSolved = false;
  let runs = 0;

  const redraw = () => {
    const key = `${model.added.toFixed(3)}|${model.card.toFixed(3)}|${model.runs.length}|${model.recorded}|${model.colour}|${model.step}|${model.message}`;
    if (key === shown) return;
    shown = key;
    rig.draw({ added: model.added, card: model.card, runs: model.runs, open: model.open, colour: model.colour, message: model.message, lines: model.lines, result: model.solved ? model.result : null });
  };

  hands.add({
    object: rig.tap,
    hint: true,
    enabled: () => model.open,
    onGrab(ray) {
      rig.tapAxis(centre, axis, zero);
      turner = new Turner(centre, axis, zero);
      turner.grab(ray);
      tapAtGrab = model.tap;
    },
    onDrag(ray) {
      if (!turner) return;
      turner.drag(ray);
      // a quarter turn either way takes the tap from shut to fully open; turning it back shuts it
      if (tapAtGrab === 0 && model.tap === 0 && Math.abs(turner.total) > 0.03) way = Math.sign(turner.total);
      model.setTap(tapAtGrab + (way * turner.total) / (Math.PI / 2));
    },
    onTap() {
      // a flick: shut an open tap, or let one drop fall from a shut one
      if (model.tap > 0) model.setTap(0);
      else model.oneDrop();
    },
  });
  hands.add({
    object: rig.flask,
    hint: true,
    enabled: () => model.open,
    onGrab(ray) {
      rig.flaskPlane(point, normal, right);
      held = true;
      lastX = onPlane(ray, point, normal, hit) ? hit.sub(point).dot(right) : 0;
    },
    onDrag(ray) {
      if (!onPlane(ray, point, normal, hit)) return;
      const x = hit.sub(point).dot(right);
      model.shake(Math.abs(x - lastX));
      offset = Math.min(0.07, Math.max(-0.07, offset + (x - lastX)));
      lastX = x;
    },
    onRelease() {
      held = false;
    },
    onTap() {
      model.swirlFor(1.2);
    },
  });
  hands.add({
    object: rig.screen,
    onTap() {
      if (model.pair) model.showStep();
      else if (model.recorded) model.next();
      else if (model.record()) ctx.sound('ping');
    },
  });
  hands.add({
    object: rig.refill,
    enabled: () => model.recorded && !model.pair,
    onTap() {
      model.next();
      ctx.sound('splash');
    },
  });

  // The panel keeps the buttons it is given at the start, so the set never changes: only labels and what is switched off.
  const controls = (): SimControl[] => [
    // three stages: slow drops, a thin stream, the full stream
    { id: 'open', label: 'Open the tap more', disabled: !model.open || model.tap >= 1, run: () => model.setTap(model.tap < 0.25 ? 0.25 : model.tap < 0.6 ? 0.6 : 1) },
    { id: 'shut', label: 'Shut the tap', disabled: !model.open || model.tap === 0, run: () => model.setTap(0) },
    { id: 'drop', label: 'Add one drop', disabled: !model.open || model.tap > 0, run: () => model.oneDrop() },
    { id: 'swirl', label: 'Swirl the flask', disabled: !model.open, run: () => model.swirlFor(1.6) },
    {
      id: 'read',
      label: 'Read the burette',
      disabled: !model.open || model.added <= 0,
      run: () => {
        // the button lines the card up with the bottom of the meniscus, then writes the reading down
        model.alignCard();
        if (model.record()) ctx.sound('ping');
      },
    },
    model.pair
      ? { id: 'next', label: model.step === 0 ? 'Start the working' : 'Show the next step', disabled: model.solved, run: () => model.showStep() }
      : {
          id: 'next',
          label: 'Set up the next titration',
          disabled: !model.recorded,
          run: () => {
            model.next();
            ctx.sound('splash');
          },
        },
  ];

  return {
    get shot() {
      return fitted.get();
    },
    start() {
      running = true;
      rig.setHighlight(true);
      const card = rig.effects(true);
      if (card)
        hands.add({
          object: card,
          enabled: () => model.open && model.added > 0 && !model.flowing,
          onGrab(ray) {
            rig.scaleLine(origin, down);
            cardSlip = model.card - alongLine(ray, origin, down) * CARD_GEAR;
          },
          onDrag(ray) {
            rig.scaleLine(origin, down);
            model.moveCard(cardSlip + alongLine(ray, origin, down) * CARD_GEAR);
          },
        });
      hands.start();
      redraw();
    },
    update(dt) {
      model.update(dt);
      if (model.drops !== drops) {
        drops = model.drops;
        falling = 0;
        ctx.sound('tick');
      }
      if (falling >= 0) {
        falling += dt / FALL;
        if (falling > 1) falling = -1;
      }
      // the flask rocks while it is swirled, and comes back to the middle when let go
      if (!held) offset += (Math.sin(performance.now() / 70) * 0.03 * model.swirl - offset) * Math.min(1, dt * 10);
      rig.setTap(model.tap, way);
      rig.setLevel(model.added);
      rig.setFlask(offset, model.added, pinkness(model.mixed));
      rig.setFlow(flowOf(model.tap).stream, falling, Math.min(1, model.unmixed / 0.25));
      rig.setCard(model.card);
      if (model.runs.length !== runs) {
        runs = model.runs.length;
        ctx.sound(model.runs[runs - 1].verdict === 'accurate' ? 'right' : 'thud');
      }
      if (model.solved && !wasSolved) {
        wasSolved = true;
        ctx.sound('bell');
      }
      redraw();
      hands.update(dt);
    },
    get solved() {
      return model.solved;
    },
    hint() {
      if (model.solved) return 'You found the concentration of the acid from your own titres.';
      if (model.pair) return 'Touch the screen, or use the button, to show each step of the working.';
      if (model.recorded) return 'Touch the pipette and the bottle of acid to set up the next titration.';
      if (model.added <= 0) return 'Drag the blue handle of the tap round to run sodium hydroxide into the flask: a little for drops, a quarter turn for a stream. Drag the flask from side to side to swirl it.';
      if (model.flowing) return 'Watch the flask. Shut the tap (drag the handle back, or touch it) when the pink starts to linger.';
      if (model.unmixed > 0.004) return 'Swirl the flask (drag it from side to side) and see whether the pink stays.';
      if (model.colour === 'colourless') return 'Still colourless. Run in more; near the end-point add one drop at a time (touch the shut tap) and swirl after each, until a pale pink stays.';
      return 'Slide the white card until its red line touches the bottom of the meniscus on the magnified scale, then touch the screen to write the reading down.';
    },
    readout() {
      const titres = model.runs.map((r) => `${cm3(r.titre)} cm³ (${r.verdict === 'accurate' ? 'pale pink' : r.verdict === 'rough' ? 'rough' : 'too pink'})`).join(', ');
      const task = model.solved
        ? `The acid is ${sig(model.result ?? 0, 3)} mol/dm³, from a mean titre of ${cm3(model.mean ?? 0)} cm³.`
        : model.message || 'Do a rough titration first: run the alkali in until the flask turns pink, then read the burette.';
      return [
        { label: `The flask (${INDICATOR.name})`, value: model.unmixed > 0.02 ? `${model.colour}, with a pink cloud where the alkali lands` : model.colour },
        { label: 'Titres so far', value: titres || 'none yet' },
        { label: 'Your task', value: task, tone: model.solved ? ('ok' as const) : ('plain' as const) },
      ];
    },
    controls,
    labels(): SimLabel[] {
      if (!running) return [];
      return [
        { id: 'burette', position: rig.tags.burette.getWorldPosition(tagAt.burette), text: 'Burette', sub: 'sodium hydroxide, 0.100 mol/dm³' },
        { id: 'flask', position: rig.tags.flask.getWorldPosition(tagAt.flask), text: 'Flask', sub: '25.0 cm³ of acid + indicator' },
      ];
    },
    stop() {
      running = false;
      hands.dispose();
      rig.effects(false);
      rig.setHighlight(false);
      // set the bench back for the next visitor
      rig.setTap(0);
      rig.setLevel(0);
      rig.setFlask(0, 0, 0);
      rig.draw({ added: 0, card: -0.3, runs: [], open: true, colour: 'colourless', message: '', lines: [], result: null });
    },
  };
}
