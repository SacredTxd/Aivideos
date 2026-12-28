// The words of the dental clinic: the jobs step by step, what the dentist says when a tool does not fit, the patients
// and the questions. The science was checked against the sources listed in SCIENCE-CHECK.md.
import type { ToolId } from '../../world/body/dental/tools';

export type JobId = 'check' | 'scale' | 'fill' | 'seal' | 'deep' | 'crown';
export type StepId = 'suction' | 'scale' | 'polish' | 'numb' | 'drill' | 'gel' | 'rinse' | 'bond' | 'setbond' | 'fill1' | 'set1' | 'fill2' | 'set2' | 'bite' | 'trim' | 'clean' | 'seal' | 'setseal' | 'shoot' | 'read' | 'open' | 'dig' | 'cap' | 'pack' | 'shade' | 'shape' | 'scan' | 'lute' | 'seat' | 'wipe';
/** a button on the tray: a tool, or one of the two for an X-ray picture */
export type TrayId = ToolId | 'xray' | 'clear';

export interface Step {
  id: StepId;
  tool: TrayId;
  /** what to do, for someone who is learning the job */
  how: string;
  /** what still has to be done, without the name of the tool: in the clinic the student chooses it */
  aim: string;
  /** what the figure beside the tooth counts */
  counts?: string;
  /** the science behind the step, shown once it is done */
  why: string;
}

const SUCTION: Step = {
  id: 'suction',
  tool: 'suction',
  how: 'Take the suction tube and tap the corner of the mouth to hook it in.',
  aim: 'Your patient cannot swallow while you work. Get the water out of the mouth first.',
  why: 'The tools are cooled with water. The suction tube takes the water and the saliva away.',
};
const NUMB: Step = { id: 'numb', tool: 'numb', how: 'Take the syringe. Press on the ring on the gum and hold until the tooth is numb.', aim: 'Drilling would hurt. Make the tooth numb first.', counts: 'numb', why: 'The injection stops the nerves beside the tooth from carrying signals, so no message of pain reaches the brain.' };
const BITE: Step = { id: 'bite', tool: 'paper', how: 'Take the blue paper and lay it on the tooth. Your patient bites on it.', aim: 'Does it stand too high? Let your patient bite and find out.', why: 'The paper leaves blue marks where the tooth stands too high now.' };
const GEL = (where: string, grip: string): Step => ({
  id: 'gel',
  tool: 'gel',
  how: `Take the acid gel and cover ${where} with it.`,
  aim: `The enamel is too smooth for the ${grip} to grip. Make it rough.`,
  counts: 'covered',
  why: `The acid makes tiny pits in the enamel, so that the ${grip} can grip.`,
});
const RINSE: Step = {
  id: 'rinse',
  tool: 'spray',
  how: 'Take the water and air spray and wash all the gel off.',
  aim: 'The acid has done its work. Get it off, and dry the tooth.',
  counts: 'washed off',
  why: 'The acid must not stay on. The tooth must be dry too: saliva would spoil the grip.',
};
const LIGHT = (id: StepId, what: string, why: string): Step => ({
  id,
  tool: 'light',
  how: `Take the blue light and hold it over the ${what} until it is hard.`,
  aim: `The ${what} is still soft. Make it hard.`,
  counts: 'hard',
  why,
});

/** The step that is put in when the slow bur has gone through to the pulp: it is never on the list from the start. */
export const CAP: Step = {
  id: 'cap',
  tool: 'cap',
  how: 'Take the calcium cement and cover the red opening with it.',
  aim: 'The pulp is open and bleeds. Cover it.',
  counts: 'covered',
  why: 'Under this cement the pulp may heal and grow new dentine. If it does not, the tooth will need root canal treatment.',
};
/** the three colours of a crown: the patient's own teeth have one of them */
export const SHADES = ['shade1', 'shade2', 'shade3'] as const;
export type Shade = (typeof SHADES)[number];

export interface Job {
  id: JobId;
  name: string;
  /** for the board where a job is chosen */
  line: string;
  /** the most points for it in the clinic */
  points: number;
  /** the tray, in the order that the buttons stand in: not the order of use */
  tray: TrayId[];
  steps: Step[];
}

export const JOBS: Record<JobId, Job> = {
  check: {
    id: 'check',
    name: 'X-ray check-up',
    line: 'Take X-ray pictures and find the decay on them.',
    points: 40,
    tray: ['xray', 'clear'],
    steps: [
      { id: 'shoot', tool: 'xray', how: 'Everyone else steps behind the screen. Then press the button to take the picture.', aim: 'Take the X-ray picture.', why: 'Soft tissue lets most X-rays through. Teeth absorb more of them, so teeth look pale on the picture.' },
      { id: 'read', tool: 'clear', how: 'Decay is a dark patch where there should be pale enamel. Tap it, or press “No decay”.', aim: 'Tap the decay on the picture, or press “No decay”.', why: 'Decay has lost minerals, so more X-rays pass through it, and it looks darker.' },
    ],
  },
  scale: {
    id: 'scale',
    name: 'Scale and polish',
    line: 'Crack the tartar off six teeth, then polish them.',
    points: 100,
    tray: ['polisher', 'scaler', 'suction'],
    steps: [
      SUCTION,
      { id: 'scale', tool: 'scaler', how: 'Take the scaler and drag its tip over the tartar until it cracks off. Keep off the gum.', aim: 'Get all the tartar off. Keep off the gum.', counts: 'clean', why: 'Tartar is plaque that has hardened with minerals from saliva. A toothbrush cannot take it off.' },
      { id: 'polish', tool: 'polisher', how: 'Take the polisher and rub the yellow stains off each tooth.', aim: 'The tartar is off, but the teeth are still stained and rough.', counts: 'polished', why: 'The stains are off, and plaque sticks less easily to a smooth surface.' },
    ],
  },
  fill: {
    id: 'fill',
    name: 'Filling',
    line: 'Drill out the decay, then build the tooth up again in layers.',
    points: 160,
    tray: ['light', 'drill', 'filling', 'numb', 'gel', 'paper', 'suction', 'spray', 'bond', 'trim'],
    steps: [
      NUMB,
      SUCTION,
      { id: 'drill', tool: 'drill', how: 'Take the drill and take out all the soft brown decay. Keep off the healthy tooth.', aim: 'There is soft decay in this tooth. It has to come out.', counts: 'taken out', why: 'Bacteria in plaque turn sugar into acid. The acid dissolved the minerals of the tooth, and a hole like this does not heal.' },
      GEL('the hole and its edge', 'filling'),
      RINSE,
      { id: 'bond', tool: 'bond', how: 'Take the little brush and paint bond over the inside of the hole.', aim: 'The hole is clean, dry and rough. The filling needs something to stick to it.', counts: 'painted', why: 'The bond is a thin liquid. It runs into the tiny pits that the acid made.' },
      LIGHT('setbond', 'bond', 'Blue light starts a reaction that joins small molecules into long chains. The liquid becomes a solid polymer.'),
      { id: 'fill1', tool: 'filling', how: 'Take the filling and press in the first layer.', aim: 'Put in a layer of filling. One layer is not enough for this hole.', counts: 'pressed in', why: 'No layer is thicker than 2 mm, so that the blue light reaches the bottom of it.' },
      LIGHT('set1', 'filling', 'The first layer is hard, and the next one will stick to it.'),
      { id: 'fill2', tool: 'filling', how: 'Press in the second layer, up to the top of the tooth.', aim: 'The hole is not full yet.', counts: 'pressed in', why: 'The filling has the colour of the tooth, and it follows the old shape.' },
      LIGHT('set2', 'filling', 'The whole filling is hard now.'),
      { id: 'bite', tool: 'paper', how: 'Take the blue paper and lay it on the tooth. Your patient bites on it.', aim: 'Does the filling stand too high? Let your patient bite and find out.', why: 'The paper leaves blue marks where the filling stands too high.' },
      { id: 'trim', tool: 'trim', how: 'Take the finishing bur and rub the blue marks away.', aim: 'The blue marks show where the filling is too high.', counts: 'level', why: 'Smooth and level. The filling is hard, but your patient should wait until the numbness is gone before chewing.' },
    ],
  },
  seal: {
    id: 'seal',
    name: 'Sealing the grooves',
    line: 'Fill the deep grooves of a healthy tooth before decay can start in them.',
    points: 100,
    tray: ['sealant', 'light', 'gel', 'polisher', 'spray', 'suction'],
    steps: [
      SUCTION,
      { id: 'clean', tool: 'polisher', how: 'Take the polisher and rub the grooves clean.', aim: 'There is plaque in the grooves. Clean them.', counts: 'clean', why: 'Many grooves are narrower than one bristle of a toothbrush, so plaque stays in them.' },
      GEL('the grooves', 'sealant'),
      RINSE,
      { id: 'seal', tool: 'sealant', how: 'Take the sealant and draw along the grooves with its thin tip.', aim: 'The grooves are clean, rough and dry. Close them.', counts: 'sealed', why: 'The sealant runs into the grooves and shuts bacteria and food out.' },
      LIGHT('setseal', 'sealant', 'Blue light turns the liquid sealant into a hard plastic shield. It can last for years.'),
    ],
  },
  deep: {
    id: 'deep',
    name: 'Deep cavity',
    line: 'Take the decay out right above the pulp. Drill too deep, and the tooth bleeds.',
    points: 170,
    tray: ['trim', 'cement', 'drill', 'paper', 'suction', 'numb', 'bur', 'cap'],
    steps: [
      NUMB,
      SUCTION,
      { id: 'open', tool: 'drill', how: 'Take the fast drill and open the enamel over the whole brown patch.', aim: 'The decay lies under hard enamel. Open it wide.', counts: 'opened', why: 'Enamel is the hardest material in the body, so it takes the fast drill. Near the pulp that drill is too fast.' },
      { id: 'dig', tool: 'bur', how: 'Take the slow bur. Take out the soft brown decay, and leave as soon as you see firm tooth. The pulp is just below.', aim: 'Get the soft decay out, a little at a time. The pulp is just below.', counts: 'taken out', why: 'Stained but firm tooth may stay at the bottom. A filling seals it in, and the pulp stays closed.' },
      { id: 'pack', tool: 'cement', how: 'Take the glass cement and press it into the hole, up to the top.', aim: 'Fill the hole with something that sticks to the tooth and hardens by itself.', counts: 'pressed in', why: 'An acid reacts with glass powder, and the paste hardens without blue light. It bonds to the calcium in the tooth.' },
      BITE,
      { id: 'trim', tool: 'trim', how: 'Take the finishing bur and rub the blue marks away.', aim: 'The blue marks show where the filling is too high.', counts: 'level', why: 'Smooth and level. Your patient should wait until the numbness is gone before chewing.' },
    ],
  },
  crown: {
    id: 'crown',
    name: 'Crown',
    line: 'Shape a weak tooth, scan it, and cement a new crown over it.',
    points: 230,
    tray: ['crown', 'drill', 'scaler', 'shade1', 'shade2', 'shade3', 'lute', 'numb', 'scanner', 'paper', 'suction', 'trim'],
    steps: [
      { id: 'shade', tool: 'shade1', how: 'Hold the three colour samples against the teeth. Tap the tooth with the one that matches.', aim: 'Which colour will the crown have? Compare it with the teeth beside it.', why: 'The colour is chosen first. Teeth dry out during the work, and dry teeth look paler.' },
      NUMB,
      SUCTION,
      { id: 'shape', tool: 'drill', how: 'Take the drill and grind until the green dye is gone. Then stop: the crown needs what is left.', aim: 'Make room for the crown: grind the green dye away, and no more.', counts: 'shaped', why: 'About 1.5 mm is gone from the top, and 1 mm from the sides. The stump gets narrower towards the top, so the crown can slide on.' },
      { id: 'scan', tool: 'scanner', how: 'Take the scanner and move it over the whole stump.', aim: 'The computer needs the exact shape of the stump.', counts: 'scanned', why: 'The computer builds a 3D model. A machine cuts the crown from a ceramic block, which often takes a second visit.' },
      { id: 'lute', tool: 'lute', how: 'The crown is ready. Take the cement and cover the stump with it.', aim: 'The crown is ready. Put something on the stump that will hold it.', counts: 'covered', why: 'The cement fills the thin gap between crown and stump, so no bacteria get in.' },
      { id: 'seat', tool: 'crown', how: 'Take the crown, hold it over the stump and press it down until it sits.', aim: 'The cement is on. Quick, before it hardens!', counts: 'seated', why: 'The crown now takes the force of every bite and holds the weak tooth together, like a helmet.' },
      { id: 'wipe', tool: 'scaler', how: 'Take the scaler and flick off the cement that came out round the edge.', aim: 'Cement has come out round the edge. It must not stay at the gum.', counts: 'clean', why: 'Plaque sticks to old cement, and the gum beside it gets sore and swollen.' },
      BITE,
      { id: 'trim', tool: 'trim', how: 'Take the finishing bur and rub the blue marks away.', aim: 'The blue marks show where the crown is too high.', counts: 'level', why: 'The bite is level again. A crown has to be brushed like a tooth: decay can still start at its edge.' },
    ],
  },
};
export const JOB_IDS: JobId[] = ['check', 'scale', 'fill', 'seal', 'deep', 'crown'];

export const TRAY_NAMES: Record<TrayId, string> = {
  numb: 'Injection',
  suction: 'Suction',
  scaler: 'Scaler',
  polisher: 'Polisher',
  drill: 'Drill',
  gel: 'Acid gel',
  spray: 'Spray',
  bond: 'Bond',
  filling: 'Filling',
  light: 'Blue light',
  paper: 'Bite paper',
  trim: 'Finishing bur',
  sealant: 'Sealant',
  xray: 'Take X-ray',
  clear: 'No decay',
  bur: 'Slow bur',
  cap: 'Calcium cement',
  cement: 'Glass cement',
  shade1: 'Pale',
  shade2: 'Medium',
  shade3: 'Dark',
  scanner: 'Scanner',
  lute: 'Cement',
  crown: 'New crown',
};

/** what each step is called on the patient's card */
export const STEP_NAMES: Record<StepId, string> = {
  suction: 'Suction in',
  scale: 'Tartar off',
  polish: 'Teeth polished',
  numb: 'Tooth numb',
  drill: 'Decay out',
  gel: 'Acid gel on',
  rinse: 'Rinsed and dried',
  bond: 'Bond on',
  setbond: 'Bond hard',
  fill1: 'First layer in',
  set1: 'First layer hard',
  fill2: 'Second layer in',
  set2: 'Second layer hard',
  bite: 'Bite tested',
  trim: 'Filling level',
  clean: 'Grooves clean',
  seal: 'Sealant in',
  setseal: 'Sealant hard',
  shoot: 'Picture taken',
  read: 'Picture read',
  open: 'Enamel open',
  dig: 'Soft decay out',
  cap: 'Pulp covered',
  pack: 'Hole filled',
  shade: 'Colour chosen',
  shape: 'Tooth shaped',
  scan: 'Stump scanned',
  lute: 'Cement on',
  seat: 'Crown on',
  wipe: 'Cement cleaned off',
};

/** What the dentist says when a tool does not fit the step: by step and tool, or by step alone. */
const WRONG: Partial<Record<StepId, Partial<Record<TrayId, string>> & { any?: string }>> = {
  suction: { any: 'Stop! The mouth would fill with water. The suction tube goes in first.' },
  scale: { polisher: 'The polisher slides over tartar. It needs the scaler.', any: 'There is still tartar on these teeth.' },
  polish: { scaler: 'The tartar is off already. The scaler does not take off stains.' },
  numb: { drill: 'Stop! Your patient would feel that. The tooth is not numb yet.', any: 'Your patient would feel that. Numb the tooth first.' },
  drill: { filling: 'There is still decay in there! A filling does not hold on soft, decayed tooth.', trim: 'That bur is for finishing. Decay needs the drill.', gel: 'There is still decay in the hole. It has to come out first.', any: 'Look into the hole: there is still something brown in it.' },
  gel: { filling: 'It would fall out again. The enamel is still smooth.', bond: 'The bond cannot hold on to smooth enamel.', drill: 'The decay is out. More drilling only takes away healthy tooth.', any: 'The enamel is still smooth. Nothing can grip it.' },
  rinse: { light: 'Blue light does nothing to acid. Wash it off.', any: 'The acid gel is still on the tooth!' },
  bond: { filling: 'Not yet. Without bond the filling comes loose.', gel: 'Once is enough. More acid would only harm the tooth.', light: 'There is nothing to harden yet.', any: 'The hole still needs its bond.' },
  setbond: { filling: 'The bond is still wet. The filling would slide about.', any: 'The bond is still wet.' },
  fill1: { light: 'There is no filling under the light yet.', any: 'The hole is ready for its filling.' },
  set1: { filling: 'That layer is still soft! In a thicker one the light would not reach the bottom.', any: 'The filling is still soft.' },
  fill2: { light: 'This layer is hard already. The hole needs one more.', paper: 'Your patient would bite into the hole.', trim: 'There is nothing to finish yet. The hole is only half full.', any: 'The hole is only half full.' },
  set2: { paper: 'Your patient would bite into soft filling!', any: 'The top layer is still soft.' },
  bite: { trim: 'Where would you rub? Find the high places first.', any: 'The filling is in. Now see how it bites.' },
  trim: { drill: 'Careful, the drill is far too rough for this!', any: 'The blue marks are still there.' },
  clean: { sealant: 'The sealant would sit on plaque and come off. Clean the grooves first.', gel: 'The gel cannot reach the enamel through plaque.', any: 'The grooves are still full of plaque.' },
  seal: { light: 'There is nothing to harden yet.', any: 'The grooves are still open.' },
  setseal: { any: 'The sealant is still liquid.' },
  open: { bur: 'The slow bur hardly scratches enamel. This takes the fast drill.', cement: 'There is still decay in there! It has to come out first.', cap: 'The pulp is not open, and it should stay that way.', any: 'The decay is still under its enamel roof.' },
  dig: { drill: 'Stop! The fast drill would be through to the pulp in a moment.', cement: 'Soft decay is still in there. Nothing sticks to that.', cap: 'The pulp is not open. Keep it that way.', any: 'There is still soft decay in the hole.' },
  cap: { bur: 'Stop drilling! The pulp is open.', drill: 'Stop drilling! The pulp is open.', cement: 'Cover the pulp first. The filling comes on top.', any: 'The pulp is still open.' },
  pack: { bur: 'The soft decay is out. Any deeper, and you reach the pulp.', drill: 'The soft decay is out. Any deeper, and you reach the pulp.', cap: 'The pulp is closed. The hole needs a filling.', paper: 'Your patient would bite into the hole.', trim: 'There is nothing to finish yet.', any: 'The hole is still empty.' },
  shade: { drill: 'Not yet. Choose the colour first, while the teeth are still wet.', any: 'Choose the colour of the crown first.' },
  shape: { crown: 'It would not fit. There is no room for it yet.', scanner: 'The tooth has no room for a crown yet. Shape it first.', scaler: 'This is not tartar. Grinding takes the drill.', trim: 'That bur is for finishing. It would take all day.', any: 'There is still green dye on the tooth.' },
  scan: { drill: 'Stop! More grinding would only weaken the stump.', crown: 'Which crown? The machine needs a scan first.', lute: 'There is no crown to hold yet.', any: 'The computer does not have the whole stump yet.' },
  lute: { crown: 'Without cement it would come off with the first toffee.', any: 'The crown is ready, and the stump is still bare.' },
  seat: { lute: 'That is enough cement. Now the crown.', scaler: 'The crown goes on first.', paper: 'Your patient would bite on the cement.', any: 'The cement is on, and it will not wait.' },
  wipe: { trim: 'A bur would scratch the crown. Flick the cement off.', paper: 'First clean the edge of the crown.', any: 'There is still cement at the gum.' },
};
export function wrongTool(step: Step, tool: TrayId): string {
  const by = WRONG[step.id];
  return by?.[tool] ?? by?.any ?? step.aim;
}

export const SLIPS = {
  gum: 'Ow! Keep the tip on the tooth, not on the gum.',
  healthy: 'Careful: that is healthy tooth.',
  spill: 'Keep to the grooves.',
  hand: 'Your patient raised a hand. Stop at once when you see that.',
  pulp: 'That dark space is the pulp, with nerves and blood vessels. Every healthy tooth has one.',
  metal: 'That is an old metal filling. Metal absorbs nearly all the X-rays, so it looks white.',
  sound: 'This part of the tooth is healthy.',
  missed: 'There is decay on this picture. Look for a dark patch in the pale enamel.',
  none: 'There is no decay on this picture.',
  exposed: 'Too deep! You are through to the pulp, and it bleeds. Stop drilling.',
  thin: 'Stop here! Only a thin layer is left over the pulp.',
  weak: 'Enough there! Less tooth means a weaker stump.',
  paler: 'This sample is paler than the teeth beside it.',
  darker: 'This sample is darker than the teeth beside it.',
} as const;
/** beside the cut through the tooth, in the job of the deep cavity */
export const CUT = { title: 'Cut through the tooth', left: 'mm above the pulp', open: 'Pulp open', enamel: 'Enamel', soft: 'Soft decay', pulp: 'Pulp' } as const;
/** on the card at the end of the two jobs that can go too far */
export const KEPT = {
  safe: (mm: string) => `The pulp stayed closed, with ${mm} mm of tooth above it.`,
  thin: (mm: string) => `The pulp stayed closed, but only ${mm} mm of tooth is left above it. That was close.`,
  open: 'The pulp was opened. A dentist would check this tooth again in a few weeks.',
  crown: 'You ground off just what the crown needed.',
  weak: 'You ground off more than the crown needed, so the stump is weaker.',
} as const;
export const HAND = { up: 'Hand up! Lift the tool.', thanks: 'Thank you. I only had to swallow.' } as const;
export const FOUND = ['Found it.', 'Right: no decay on this one.'] as const;

/* ------------------------------------------------------------------------------------------------ patients */

export interface Face {
  skin: string;
  hair: string;
  /** 0 short, 1 bun, 2 bald with sides, 3 fringe, 4 headscarf, 5 curls */
  style: number;
  glasses?: boolean;
  beard?: boolean;
}
export interface Patient {
  name: string;
  job: JobId;
  says: string;
  face: Face;
}
const SKIN = ['#f3cfa8', '#dba878', '#b27a4c', '#8a5836'];
export const PATIENTS: Patient[] = [
  { name: 'Uncle Bala', job: 'scale', says: 'I brush my teeth on every birthday. My own birthday, I mean.', face: { skin: SKIN[3], hair: '#d9d9d9', style: 2, beard: true } },
  { name: 'Mrs Goh', job: 'scale', says: 'Tea at breakfast, tea at noon, tea at four. Is that why they are yellow?', face: { skin: SKIN[0], hair: '#8c8c90', style: 1, glasses: true } },
  { name: 'Ryan, 17', job: 'scale', says: 'I brush, but I skip the bits at the gum. They bleed a little.', face: { skin: SKIN[1], hair: '#2a211c', style: 3 } },
  { name: 'Mr Hassan', job: 'scale', says: 'My toothbrush is still in my suitcase. From last year.', face: { skin: SKIN[2], hair: '#1e1916', style: 0, beard: true } },
  { name: 'Wei Jie, 14', job: 'fill', says: 'I sip bubble tea all afternoon. Small sips. That does not count, does it?', face: { skin: SKIN[0], hair: '#17130f', style: 3, glasses: true } },
  { name: 'Ms Nair', job: 'fill', says: 'One tooth at the back hurts when I drink something cold.', face: { skin: SKIN[2], hair: '#1d1512', style: 5 } },
  { name: 'Grandpa Ong', job: 'fill', says: 'I like to fall asleep with a sweet in my cheek.', face: { skin: SKIN[1], hair: '#eeeeee', style: 2, glasses: true } },
  { name: 'Nurul, 16', job: 'fill', says: 'I thought the hole would close again if I waited.', face: { skin: SKIN[1], hair: '#3c6e9c', style: 4 } },
  { name: 'Arun, 12', job: 'seal', says: 'My new back teeth are here! My mother says they need a raincoat.', face: { skin: SKIN[3], hair: '#15110e', style: 0 } },
  { name: 'Sofea, 13', job: 'seal', says: 'No holes so far. I would like to keep it that way.', face: { skin: SKIN[1], hair: '#c0597c', style: 4 } },
  { name: 'Emily, 12', job: 'seal', says: 'Food always sticks on top of my back teeth.', face: { skin: SKIN[0], hair: '#7a4a24', style: 5 } },
  { name: 'Siti, 19', job: 'deep', says: 'It only hurt a little, so I waited. Since last June.', face: { skin: SKIN[2], hair: '#2f7f74', style: 4 } },
  { name: 'Mr Lim', job: 'deep', says: 'I eat only soft food now. Mostly cake.', face: { skin: SKIN[0], hair: '#2b2522', style: 0 } },
  { name: 'Auntie Mei', job: 'deep', says: 'I came for the filling. And because of the pain. But first the filling.', face: { skin: SKIN[1], hair: '#5b4a42', style: 5, glasses: true } },
  { name: 'Coach Kumar', job: 'crown', says: 'I opened a bottle with my teeth. The bottle won.', face: { skin: SKIN[3], hair: '#1b1512', style: 0, beard: true } },
  { name: 'Mrs Tan', job: 'crown', says: 'This tooth is more filling than tooth. It had a root canal treatment too.', face: { skin: SKIN[0], hair: '#9a9aa0', style: 1 } },
  { name: 'Mr de Souza', job: 'crown', says: 'I grind my teeth at night. My wife says I sound like a coffee mill.', face: { skin: SKIN[2], hair: '#6c625c', style: 2, glasses: true } },
  { name: 'Mr Teo', job: 'check', says: 'Nothing hurts. My wife sent me.', face: { skin: SKIN[0], hair: '#38302a', style: 0, glasses: true } },
  { name: 'Lina, 15', job: 'check', says: 'My last check-up was two years ago. Is that long?', face: { skin: SKIN[2], hair: '#1a1411', style: 1 } },
  { name: 'Madam Rosnah', job: 'check', says: 'My teeth look fine in the mirror. What can you see that I cannot?', face: { skin: SKIN[1], hair: '#6d4a8c', style: 4, glasses: true } },
];

/** What a patient says with the mouth full of tools, and what the dentist makes of it. */
export const MUMBLES: [string, string][] = [
  ['“Ah ah-ah ah?”', 'Is it nearly over?'],
  ['“Ngh hng-hngh.”', 'Nice music in here.'],
  ['“Oh-hay oh hah?”', 'Can I eat after this?'],
  ['“Hnn hah hih-hle.”', 'It tickles a little.'],
  ['“Aah ah aah-ah!”', 'Your light is very bright.'],
  ['“Hoh hah hoo hah?”', 'How was your weekend?'],
  ['“Ah wihh hloss, ah hwomihh.”', 'I will floss, I promise.'],
];

/* ----------------------------------------------------------------------------------------------- questions */

export interface Question {
  job: JobId | 'any';
  ask: string;
  /** the first one is right; they are mixed before they are shown */
  options: [string, string, string];
  why: string;
}
export const QUESTIONS: Question[] = [
  { job: 'scale', ask: 'What is tartar?', options: ['Plaque that has hardened with minerals from saliva', 'Enamel that has grown too thick', 'Sugar that has dried on the teeth'], why: 'Plaque that is not brushed off takes up minerals from saliva and turns hard.' },
  { job: 'scale', ask: 'How does this scaler loosen the tartar?', options: ['Its tip vibrates more than 20 000 times a second', 'Its tip gets so hot that tartar melts', 'It sprays acid that dissolves tartar'], why: 'Vibrations above 20 000 Hz are ultrasound. The water keeps the tip cool.' },
  { job: 'scale', ask: 'How can your patient keep new tartar away?', options: ['Brush twice a day and clean between the teeth', 'Rinse with water once a week', 'Chew only on one side'], why: 'Tartar can only form where plaque is left on the teeth.' },
  { job: 'fill', ask: 'What made the hole in this tooth?', options: ['Acid that bacteria make from sugar', 'Grains of sugar that scratch the enamel', 'Cold drinks that crack the enamel'], why: 'Bacteria in plaque feed on sugar and make acid. The acid dissolves the minerals of the enamel.' },
  { job: 'fill', ask: 'Why does the filling go in as thin layers?', options: ['So that the blue light reaches the bottom of each layer', 'So that the filling weighs less', 'So that the tooth stays warm'], why: 'The filling only hardens where enough blue light reaches it.' },
  { job: 'fill', ask: 'Why does your patient feel no pain after the injection?', options: ['The nerves there cannot carry signals to the brain', 'The blood in the tooth has stopped for good', 'The tooth is no longer alive'], why: 'The drug blocks the nerve impulses for a while. The feeling comes back after a few hours.' },
  { job: 'fill', ask: 'Can a hole in a tooth close again by itself?', options: ['No. The tooth cannot grow new enamel', 'Yes, in about a week, like a cut in the skin', 'Yes, if you chew on the other side'], why: 'The cells that made the enamel are gone once the tooth has come through. Only the very first loss of minerals can be repaired.' },
  { job: 'seal', ask: 'Why are the grooves of back teeth sealed?', options: ['Plaque stays in them where a brush cannot reach', 'Sealed teeth grow longer', 'Sealant makes teeth whiter'], why: 'Most decay in back teeth starts in these grooves.' },
  { job: 'seal', ask: 'What does the acid gel do to the enamel?', options: ['It makes it rough, so that the sealant grips', 'It makes it numb', 'It dyes it blue for good'], why: 'The acid takes a little mineral out of the surface and leaves tiny pits.' },
  { job: 'deep', ask: 'What is in the pulp of a tooth?', options: ['Nerves and blood vessels', 'Spare enamel', 'Air'], why: 'That is why it bleeds and hurts when a drill gets through to it.' },
  { job: 'deep', ask: 'Why may a little firm, stained tooth stay at the bottom of a deep hole?', options: ['Taking it out could open the pulp', 'Stained tooth is stronger than white tooth', 'The dentist has no time for it'], why: 'Sealed under a filling, bacteria get no more sugar, and the pulp stays closed.' },
  { job: 'deep', ask: 'The pulp is infected and cannot heal. What can save the tooth?', options: ['Root canal treatment: the pulp is taken out and the space is filled', 'A second layer of enamel', 'Brushing three times a day'], why: 'The root is cleaned and sealed. The tooth stays in its place, and back teeth usually get a crown afterwards.' },
  { job: 'crown', ask: 'Why does a weak back tooth get a crown?', options: ['It covers the whole tooth and keeps it from breaking', 'It makes the tooth grow again', 'It makes the root longer'], why: 'A tooth with a very big filling has thin walls. When you bite, they can split.' },
  { job: 'crown', ask: 'Why is the stump narrower at the top than at the gum?', options: ['So that the crown can slide on from above', 'So that the crown weighs more', 'So that there is room for food'], why: 'It is like a thimble on a finger. If the top were wider, the crown would never go over it.' },
  { job: 'crown', ask: 'Can a tooth with a crown still decay?', options: ['Yes, at the edge, where the crown meets the tooth', 'No, ceramic protects the whole mouth', 'Yes, the ceramic rots first'], why: 'Bacteria cannot harm the ceramic, but the tooth at its edge is still a tooth. Brush there.' },
  { job: 'check', ask: 'Why does decay look dark on an X-ray picture?', options: ['It has lost minerals, so more X-rays pass through', 'Decay is black, and X-rays show colours', 'Decay gives off X-rays of its own'], why: 'Dense enamel absorbs more X-rays than decay does.' },
  { job: 'check', ask: 'Why do the dentist and the nurse step behind a screen?', options: ['X-rays can harm living cells, and they take many pictures a day', 'The flash of the X-ray machine is too bright', 'The machine is too loud'], why: 'X-rays are ionising. One picture is a very small dose, like a few hours of natural background radiation, but the staff would get a little with every patient.' },
  { job: 'any', ask: 'Which habit is best for your patient’s teeth?', options: ['Sweet things only at mealtimes', 'Sipping a sweet drink all afternoon', 'A sweet before going to sleep'], why: 'After each sweet bite or sip the acid attack goes on for some time. Between meals, saliva can repair the enamel.' },
  { job: 'any', ask: 'What is best after brushing with fluoride toothpaste?', options: ['Spit it out, and do not rinse', 'Rinse well with water', 'Swallow it'], why: 'The fluoride that stays on the teeth helps enamel take minerals back.' },
];

/* ------------------------------------------------------------------------------------ the cards and the board */

export const WORDS = {
  title: 'Dental clinic',
  practise: 'Practise a job. There is no clock, and the dentist tells you each step.',
  open: 'Open the clinic',
  opens: '5 minutes of patients for the leaderboard. You choose every tool yourself.',
  treat: 'Start',
  clock: 'The clock runs only while you treat.',
  next: 'Next patient',
  other: 'Choose another job',
  again: 'Do it again',
  shut: 'Closing time. Finish this patient.',
  close: 'The clinic is closed',
  result: 'See your result',
  clean: 'Not one wrong tool, not one slip.',
  right: 'Right.',
  wrong: 'Not quite.',
} as const;
/** names on the first X-ray picture of a practice */
export const ON_FILM = { enamel: ['Enamel', 'palest part of a healthy tooth'], pulp: ['Pulp', 'dark, but healthy'], metal: ['Old metal filling', 'white'], decay: ['Decay', 'dark patch in the enamel'] } as const;
