// All station wording. Plane stations are in this file, the others in stations-launch.js, stations-sea.js and stations-grounds.js.
// It can be edited without touching the 3D code. SCIENCE.md lists where each fact was checked.
// tasks   what to do at the exhibit. The rig decides when each one is met, in the same order.
// checks  opts = multiple choice (ans is the position of the right answer, counting from 0),
//         num = a number to type (tol is how far off is still accepted),
//         bal = an equation to balance by placing number tiles. Any set of numbers that balances every atom is accepted.
import {ar,tx,svg,G,R,B,I} from './diagram.js';
import {LAUNCH} from './stations-launch.js';
import {SEA} from './stations-sea.js';
import {GROUNDS} from './stations-grounds.js';
import {BODY,BODY_HALL} from './stations-body.js';
import {CHEM,CHEM_HALL} from './stations-chem.js';
import {OPTIC,OPTIC_HALL} from './stations-optic.js';
import {POWER,POWER_HALL} from './stations-power.js';
import {TCM,TCM_HALL} from './stations-tcm.js';
const PLANE={
hole:{
  name:'Window hole',where:'In the cabin',q:'Why is there a tiny hole in the plane window?',
  tasks:['Pump down the outside air to match 11\u00a0000\u00a0m. Which pane carries the load?','Push the plug into the hole, change the altitude and watch the middle pane'],
  explain:['At 11 000 m the air outside is at about 23 kPa, while the cabin is kept at about 75 kPa. The cabin air pushes outwards harder than the outside air pushes inwards.',
    'The small hole in the middle pane lets air through, so the gap between the panes stays at cabin pressure. The pressure difference then acts on the outer pane.',
    'With the hole blocked, the trapped air keeps its old pressure while the cabin changes, so a pressure difference acts on the middle pane too.',
    'The middle pane is a backup. If the outer pane cracks, the middle pane holds the cabin pressure instead.'],
  svg:svg('Three window panes. The gap is at cabin pressure, so the force acts on the outer pane.',170,
    `<rect x="0" y="0" width="236" height="170" fill="#f6dfa8"/><rect x="236" y="0" width="164" height="170" fill="#cfe4f3"/><rect x="92" y="24" width="7" height="112" fill="#7fb0c4"/><path d="M160 24V118M160 126V136" stroke="#7fb0c4" stroke-width="9"/><rect x="229" y="24" width="11" height="112" fill="#5b93ad"/>${ar(244,76,318,76,R)}${tx(46,80,'Cabin')}${tx(46,98,'75 kPa','middle',400)}${tx(196,64,'Gap')}${tx(196,82,'75 kPa','middle',400)}${tx(356,64,'Outside')}${tx(356,96,'23 kPa','middle',400)}${tx(96,156,'Inner')}${tx(160,156,'Middle')}${tx(236,156,'Outer')}`),
  checks:[{q:'At 11 000 m with the hole open, which pane has the pressure difference acting across it?',opts:['The inner pane','The middle pane','The outer pane'],ans:2,right:'Correct. The gap is at cabin pressure, so both sides of the middle pane are equal and the difference acts on the outer pane.',wrong:'Not quite. The hole lets air into the gap. Compare the pressure on each side of every pane.'},
    {q:'The cabin is at 75 kPa and the air outside is at 23 kPa. What is the pressure difference across the outer pane, in kPa?',num:52,tol:.5,unit:'kPa',right:'Correct. 75 kPa − 23 kPa = 52 kPa.',wrong:'Not quite. Subtract the outside pressure from the pressure in the gap.'}]},
fog:{
  name:'Foggy windows',where:'In the cabin',q:'Why does the hole stop the window fogging up?',
  tasks:['Clamp the dry ice onto the outer pane until the window fogs up','Pull out the plug and wait for the window to clear'],
  explain:['At cruising height the air outside is at about −50 °C, so the outer pane is very cold.',
    'When moist air trapped between the panes touches the cold pane, water vapour loses energy and condenses into tiny droplets of liquid water. That is the fog.',
    'The hole lets the air in the gap exchange with the cabin air, so the gap stays dry and clear.'],
  svg:svg('Water vapour in the gap condenses on the cold outer pane.',160,
    `<rect width="246" height="160" fill="#f6dfa8"/><rect x="246" width="154" height="160" fill="#bcd6ea"/><rect x="238" y="16" width="12" height="112" fill="#5b93ad"/><path d="M110 16V108M110 118V128" stroke="#7fb0c4" stroke-width="9"/>${[[140,40],[170,82],[150,108],[196,36],[186,60]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="${B}"/>`).join('')}${[28,46,63,80,99,116].map((y,i)=>`<ellipse cx="${233-i%2*2}" cy="${y}" rx="6" ry="8" fill="#2f8fd0"/>`).join('')}${ar(178,82,218,82,B)}${tx(52,76,'Cabin')}${tx(172,148,'Water vapour')}${tx(328,66,'Outside')}${tx(328,86,'−50 °C','middle',400)}`),
  checks:[{q:'Which change of state makes the window fog up?',opts:['Evaporation','Condensation','Melting'],ans:1,right:'Correct. Water vapour, a gas, turns into liquid water on the cold pane.',wrong:'Not quite. Water vapour in the air is a gas, and the droplets are liquid.'},
    {q:'Why does the window clear when the hole is open?',opts:['The hole warms the outer pane','The moist air in the gap is exchanged with cabin air','The hole lets outside air in'],ans:1,right:'Correct. The moist air is no longer trapped in the gap.',wrong:'Not quite. Think about what was trapped between the panes.'}]},
mask:{
  name:'Oxygen masks',where:'In the cabin',q:'Why do masks drop if the cabin loses pressure?',
  tasks:['Turn the valve to let cabin air out and watch the blood oxygen fall','Pull the mask to your face and bring the blood oxygen back above 90%'],
  explain:['Air is still about 21% oxygen at high altitude. But at low pressure the particles are further apart, so each breath holds far fewer oxygen molecules.',
    'Less oxygen then diffuses from the alveoli into the blood for haemoglobin to carry, and passengers would lose consciousness within a minute or so.',
    'The mask supplies extra oxygen, so enough reaches the blood again.'],
  svg:svg('A breath at sea level and a breath at 11 000 metres. The second has far fewer particles but the same share of oxygen.',176,
    [[100,24],[300,6]].map(([cx,n],k)=>`<circle cx="${cx}" cy="74" r="62" fill="#eef6f8" stroke="${I}" stroke-width="2"/>`+Array.from({length:k?6:24},(_,i)=>{const a=i*2.4,r=Math.sqrt((i+.5)/(k?6:24))*50,o=i%5===1;return `<circle cx="${(cx+Math.cos(a)*r).toFixed(1)}" cy="${(74+Math.sin(a)*r).toFixed(1)}" r="${o?7:5}" fill="${o?R:'#8fa9b5'}"/>`;}).join('')).join('')+tx(100,158,'Sea level')+tx(300,158,'11 000 m')+`<circle cx="176" cy="24" r="7" fill="${R}"/>${tx(188,29,'oxygen','start',400)}`),
  checks:[{q:'What happens to the percentage of oxygen in the air at high altitude?',opts:['It falls to about 5%','It stays at about 21%','It rises'],ans:1,right:'Correct. The share stays the same. There are just fewer molecules of every gas in each breath.',wrong:'Not quite. Compare the share of oxygen, not the number of molecules.'},
    {q:'How does oxygen move from the alveoli into the blood?',opts:['By diffusion','By osmosis','By combustion'],ans:0,right:'Correct. With fewer oxygen molecules in the alveoli, less oxygen diffuses into the blood.',wrong:'Not quite. Oxygen moves from where it is more concentrated to where it is less concentrated.'}]},
engine:{
  name:'Jet engine',where:'By the right-hand engine',q:'How does pushing air backwards move the plane forwards?',
  tasks:['Push the throttle up. Hold it until the speed stops rising','Pull the throttle back until the forces balance again'],
  explain:['The engine pushes air backwards, and the air pushes the engine forwards with an equal and opposite force. This forward push is the thrust.',
    'When thrust is greater than drag there is a resultant force forwards, so the plane speeds up. Drag grows as the plane goes faster.',
    'When thrust and drag are equal, the resultant force is zero and the plane moves at constant velocity.'],
  svg:svg('A plane in level flight with thrust forwards and drag backwards, equal in size.',150,
    `<path d="M120 74q0-15 24-15h118q34 0 46 17q-12 13-46 13H144q-24 0-24-15z" fill="#fff" stroke="${I}" stroke-width="2.5"/><path d="M128 62l-20-32h20l24 29zM190 82l-34 32h22l54-30z" fill="#2c6e78"/>${ar(312,76,384,76,G)}${ar(108,76,36,76,R)}${tx(346,58,'Thrust')}${tx(70,58,'Drag')}${tx(210,138,'Equal forces, constant velocity')}`),
  checks:[{q:'The engine pushes air backwards. What is the other force in this pair, by Newton’s third law?',opts:['Drag pushes the plane backwards','The air pushes the engine forwards','Gravity pulls the plane down'],ans:1,right:'Correct. The two forces are equal, opposite and act on different objects: the air and the engine.',wrong:'Not quite. The pair is between the same two objects, the engine and the air.'},
    {q:'A plane cruises at constant velocity. What is the resultant force on it?',opts:['Zero','Equal to the thrust','Greater than the drag'],ans:0,right:'Correct. Balanced forces mean no change in velocity.',wrong:'Not quite. A resultant force would change the velocity.'}]},
belt:{
  name:'Seatbelt sled',where:'On the hangar floor',q:'Why do you lurch forward when the plane brakes?',
  tasks:['Press the launch button and watch yourself when the sled brakes','Set the brake and load sandbags to get a belt force of exactly 400\u00a0N'],
  explain:['Your body has inertia, so it keeps moving at the same velocity while the plane slows down around you. That is why you lurch forward.',
    'The seatbelt gives the resultant force that slows you down with the plane. Its size is F = ma, so a larger mass or harder braking needs a larger force.'],
  svg:svg('A seated passenger. The belt pulls backwards while the seat slows down.',160,
    `<path d="M120 40v76h70v26" fill="none" stroke="#2c6e78" stroke-width="13" stroke-linejoin="round"/><circle cx="170" cy="30" r="15" fill="#d59a68"/><path d="M168 48q-22 22-28 56h64v34" fill="none" stroke="#d59a2a" stroke-width="22" stroke-linejoin="round"/>${ar(148,88,62,88,R)}${tx(100,112,'')}${tx(56,74,'Belt force')}${ar(238,40,330,40,B)}${tx(284,26,'Moving this way')}${tx(300,112,'F = ma')}`),
  checks:[{q:'A 60 kg passenger slows down at 3 m/s². What resultant force is needed, in newtons?',num:180,tol:.5,unit:'N',right:'Correct. F = ma = 60 × 3 = 180 N.',wrong:'Not quite. Use F = ma with the mass in kg and the deceleration in m/s².'},
    {q:'Why does your body move forward compared with the seat?',opts:['A forward force pushes you','Your body has inertia and keeps its velocity','The seat pushes you forward'],ans:1,right:'Correct. Nothing pushes you forward. The plane slows down and your body has not yet.',wrong:'Not quite. Look for a forward force on your body. There is none.'}]},
alloy:{
  name:'Alloy press',where:'On the hangar floor',q:'Why is a plane made of aluminium alloy, not pure aluminium?',
  tasks:['Turn the press wheel until the layers of pure aluminium slide','Put the alloy block in the press and find the push that makes it slide'],
  explain:['In pure aluminium the atoms are all the same size and sit in neat layers. The layers slide over each other easily, so the metal is soft.',
    'An alloy has atoms of different sizes mixed in. They disrupt the neat layers, so the layers cannot slide as easily.',
    'The alloy is harder and stronger, and its density is still low, so the plane stays light.'],
  svg:svg('Neat layers of identical atoms beside layers disrupted by atoms of other sizes.',150,
    [0,1].map(k=>Array.from({length:18},(_,i)=>{const r=i/6|0,c=i%6,big=k&&[2,9,16].includes(i),sm=k&&[6,13].includes(i);return `<circle cx="${30+k*205+c*25+(r%2)*12+(k?[0,2,-2,3,-1,2][(i*5)%6]:0)}" cy="${28+r*23+(k?[0,-3,2,3,-2,0][(i*7)%6]:0)}" r="${big?15:sm?8:11.5}" fill="${big?'#c98a2e':sm?'#a34a33':'#9fb4be'}" stroke="${I}" stroke-width="1"/>`;}).join('')).join('')+tx(98,126,'Pure aluminium')+tx(304,126,'Alloy')),
  checks:[{q:'Why is pure aluminium soft?',opts:['Its atoms are far apart','Its layers of identical atoms slide over each other easily','It has a low density'],ans:1,right:'Correct. Nothing disrupts the neat layers.',wrong:'Not quite. Think about what the layers did when you pushed.'},
    {q:'What do the other atoms do in the alloy?',opts:['They disrupt the layers, so sliding is harder','They make every atom the same size','They melt the aluminium'],ans:0,right:'Correct. Atoms of different sizes break up the neat layers.',wrong:'Not quite. Compare the sizes of the atoms in the two samples.'}]},
ears:{
  name:'Popping ears',where:'In the cabin',q:'Why do your ears pop when the plane climbs or lands?',
  tasks:['Turn the crank to descend and watch the eardrum bulge','Press the throat to swallow and make the eardrum flat again'],
  explain:['Air is trapped in the middle ear, behind the eardrum. It stays at the old pressure while the cabin pressure changes.',
    'When the plane descends, the cabin pressure rises. It is now greater than the pressure in the middle ear, so the pressure difference pushes the eardrum inwards. When the plane climbs, the eardrum is pushed outwards.',
    'Swallowing opens a tube between the middle ear and the throat. Air moves through until the pressures are equal, and your ears pop.'],
  svg:svg('A cutaway ear. Higher cabin pressure pushes the eardrum towards the middle ear. A tube leads from the middle ear to the throat.',190,
    `<rect width="400" height="190" fill="#e8b7a5"/><path d="M0 62H196V42Q240 22 286 48L300 80L352 190H318L272 118Q236 138 196 122V104H0Z" fill="#fff6ec"/><path d="M196 62Q226 83 196 104" fill="none" stroke="#c98a10" stroke-width="7"/>${ar(122,83,188,83,R)}${tx(62,80,'Cabin air')}${tx(62,97,'101 kPa','middle',400)}${tx(252,76,'Middle ear')}${tx(252,94,'75 kPa','middle',400)}${tx(182,34,'Eardrum','end')}${tx(292,166,'Tube to the throat','end')}`),
  checks:[{q:'The plane descends, so the cabin pressure rises. Which way is the eardrum pushed?',opts:['Outwards, towards the cabin','Inwards, towards the middle ear','It does not move'],ans:1,right:'Correct. The cabin pressure is greater than the pressure in the middle ear, so the eardrum is pushed inwards.',wrong:'Not quite. Compare the pressure on each side of the eardrum.'},
    {q:'How does swallowing help?',opts:['It lets air through a tube, so the pressures become equal','It pushes water out of the ear','It raises the cabin pressure'],ans:0,right:'Correct. Once both sides are at the same pressure, the eardrum is flat again.',wrong:'Not quite. Watch the tube below the middle ear when you swallow.'}]},
wing:{
  name:'Wing fuel',where:'On the hangar floor',q:'Why is the fuel stored inside the long wings?',
  tasks:['Crank the pump to move all the fuel into the body and watch the wings bend','Pump fuel back until the moment at the wing root is 2100\u00a0kN\u00a0m'],
  explain:['Lift acts along the wings and pushes them up. This has a turning effect, or moment, that bends each wing upwards at its root, where it joins the body.',
    'The weight of fuel in the wings acts downwards near where the lift acts. Its moment is in the opposite direction, so the wing root has less bending to resist.',
    'Fuel in the wings also helps to keep the plane’s weight balanced, with its centre of gravity in a safe place.'],
  svg:svg('The front of a plane. Lift pushes the wing up and the weight of the fuel pushes it down, on the same side of the wing root.',190,
    `<circle cx="70" cy="104" r="42" fill="#fff" stroke="${I}" stroke-width="2.5"/><path d="M108 112L388 84L388 92L108 138Z" fill="#dfe2e0" stroke="${I}" stroke-width="2"/><path d="M122 116L280 100L280 104L122 130Z" fill="${B}"/>${ar(262,92,262,26,G)}${ar(226,122,226,166,R)}${tx(276,44,'Lift','start')}${tx(240,160,'Weight of fuel','start')}<circle cx="110" cy="125" r="6" fill="${I}"/>${tx(110,182,'Wing root')}`),
  checks:[{q:'The fuel in one wing weighs 120 kN. Its weight acts 5 m from the wing root. What is its moment about the root, in kN m?',num:600,tol:1,unit:'kN m',right:'Correct. Moment = force × perpendicular distance = 120 kN × 5 m = 600 kN m.',wrong:'Not quite. Use moment = force × perpendicular distance from the pivot.'},
    {q:'Why does fuel in the wings make them bend less?',opts:['Its moment is opposite to the moment of the lift','It makes the lift smaller','It makes the wings shorter'],ans:0,right:'Correct. The two moments act in opposite directions, so the resultant moment at the root is smaller.',wrong:'Not quite. The lift stayed the same. Compare the directions of the two forces.'}]},
burn:{
  name:'Jet fuel burner',where:'On the hangar floor',q:'What happens when jet fuel burns?',
  tasks:['Close the oxygen valve until soot covers the white tile','Open the valve until the flame has enough oxygen for complete combustion'],
  explain:['Jet fuel is mainly alkanes. With enough oxygen, combustion is complete. It makes carbon dioxide and water and releases energy, so it is exothermic.',
    'With too little oxygen, combustion is incomplete. It also makes carbon monoxide, which is toxic, and soot, which is carbon. Less energy is released.',
    'Carbon dioxide is a greenhouse gas, so burning jet fuel adds to climate change even when combustion is complete.'],
  svg:svg('Enough oxygen gives carbon dioxide and water. Too little oxygen also gives carbon monoxide and soot.',170,
    [[70,'#2f8fe0','#bfe3ff',44],[270,'#e2851e','#ffe08a',62]].map(([x,a,b,h])=>`<path d="M${x-18} 118Q${x-24} ${118-h*.6} ${x} ${118-h*1.5}Q${x+24} ${118-h*.6} ${x+18} 118Z" fill="${a}"/><path d="M${x-9} 118Q${x-11} ${118-h*.4} ${x} ${118-h*.8}Q${x+11} ${118-h*.4} ${x+9} 118Z" fill="${b}"/><rect x="${x-14}" y="118" width="28" height="14" fill="#5d6568"/>`).join('')+tx(70,156,'Enough oxygen')+tx(270,156,'Too little oxygen')+tx(104,70,'CO₂','start')+tx(104,92,'H₂O','start')+tx(306,48,'CO₂','start')+tx(306,68,'H₂O','start')+tx(306,88,'CO','start')+tx(306,108,'Soot (C)','start')),
  checks:[{q:'Jet fuel burns without enough oxygen. Which products show that combustion is incomplete?',opts:['Carbon monoxide and soot','Carbon dioxide and water','Hydrogen and oxygen'],ans:0,right:'Correct. With enough oxygen, all the carbon would become carbon dioxide.',wrong:'Not quite. Think about what appeared when you cut the oxygen supply.'},
    {q:'Balance the equation for the complete combustion of dodecane, an alkane in jet fuel. Drag the numbers into the boxes, or tap them.',bal:{left:[['C₁₂H₂₆',{C:12,H:26}],['O₂',{O:2}]],right:[['CO₂',{C:1,O:2}],['H₂O',{H:2,O:1}]],tiles:[24,13,37,2,12,26]},right:'Correct. There are 24 carbon, 52 hydrogen and 74 oxygen atoms on each side.',wrong:'Not balanced yet. Use the atom count to see which element differs.'}]}
};
export const LABS={...PLANE,...LAUNCH,...SEA,...GROUNDS,...BODY,...CHEM,...OPTIC,...POWER,...TCM};
// one entry for each part of the museum. stamps: [id, name, how to earn it, icon path in a 48 × 48 box]
export const HALLS={
isle:{ids:Object.keys(GROUNDS),badge:'grounds',quest:'Around the grounds',hint:'One exhibit is in the museum hall, one is on the plaza, two are in the playground, two are by the herb garden and one is by the pond.',
  finished:'The museum hall and grounds',after:'All done. Follow the coloured stones and the open doorways to the other eight halls.',
  hello:['Have a look round. The exhibits in the grounds are marked with blue rings, and you work every one of them with your hands.'],win:['Every exhibit in the grounds, done and explained. That is worth a badge.'],back:['Good to see you. The other halls are through the doorways at the back of the museum.'],
  stamps:[['motor','Spark maker','Pass the hand-cranked generator','M14 14v14a10 10 0 0 0 20 0V14h-6v14a4 4 0 0 1-8 0V14z'],['seesaw','Balancer','Pass the seesaw','M9 26h30M24 26l-5 10h10zM12 18h9v8h-9zM33 20h6v6h-6z'],['swing','Swinger','Pass the swing','M12 36L18 10h12l6 26M22 10l-3 18h10L26 10'],['hotbench','Sun watcher','Pass the hot bench','M24 14a4 4 0 1 0 .1 0M10 30h28v5H10zM24 8v2M16 11l2 2M32 11l-2 2'],['pandan','Scent finder','Pass the pandan leaf','M24 38C10 28 14 14 24 9c10 5 14 19 0 29zM24 38V16'],['pond','Pond keeper','Pass the pond life station','M12 26c8-9 16-9 22 0c-6 9-14 9-22 0zM34 26l6-6v12zM18 25v.1'],['grounds','Groundskeeper','Pass every exhibit in the grounds','M24 9l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z']]},
hangar:{ids:Object.keys(PLANE),badge:'crew',quest:'Aviation hangar',hint:'Four stations are up the stairs in the cabin and five are on the hangar floor.',
  finished:'Aviation hangar complete',after:'Every station passed. The doorway back to the concourse is on the west side.',
  hello:['Welcome to the hangar. This airliner is open for inspection, and there are nine stations that show how it works.','Turn the cranks, work the pumps and drag the parts, then explain what you saw. Come back when all nine rings are green.'],win:['All nine checks passed. You can explain this aircraft better than most passengers ever will. Welcome to the crew.'],back:['Good to see you back, crew. The stations are all still running if you want another go.'],
  stamps:[['hole','Pane inspector','Pass the window hole station','M16 12h16v24H16zM24 30v.1M24 27a3 3 0 1 0 .1 0'],['fog','Fog clearer','Pass the foggy windows station','M24 11c-14 18-8 25 0 25s14-7 0-25'],['mask','Cabin safety','Pass the oxygen masks station','M15 20h18l-3 12H18zM24 20V10M18 20l-6-6M30 20l6-6'],['engine','Engine tuner','Pass the jet engine station','M24 12a12 12 0 1 0 .1 0M24 24V13M24 24l10 5M24 24l-10 5'],['belt','Crash tester','Pass the seatbelt sled station','M11 24h26M20 19h8v10h-8zM24 23v2'],['alloy','Metal worker','Pass the alloy press station','M16 18a4 4 0 1 0 .1 0M27 18a4 4 0 1 0 .1 0M21 28a4 4 0 1 0 .1 0M33 29a3 3 0 1 0 .1 0'],['ears','Ear popper','Pass the popping ears station','M20 34c0-6-5-8-5-14a9 9 0 0 1 18 0c0 6-6 7-6 12a4 4 0 0 1-7 2M20 20a4 4 0 0 1 8 0'],['wing','Wing loader','Pass the wing fuel station','M8 20l12 6h8l12-6M24 26v-3M14 14v-4M34 14v-4M24 30v6'],['burn','Flame tester','Pass the jet fuel burner station','M24 10c8 8 9 14 9 18a9 9 0 0 1-18 0c0-5 4-7 5-11c2 2 3 3 4 5c2-4 1-8 0-12'],['crew','Flight crew','Pass all nine hangar stations and report back','M8 25l12-2l4-9l4 9l12 2l-12 3l-4 7l-4-7z']]},
launch:{ids:Object.keys(LAUNCH),badge:'flight',quest:'Launch pad',hint:'Six stations are around the pad. The seventh is in the crew capsule: ride the lift up the tower.',
  finished:'Launch pad complete',after:'Every station passed. You can launch the rocket again from the console.',
  hello:['This is the pad. The rocket is fuelled, and it will not leave without you.','There are seven stations to work through. Take the lift up the tower for the one inside the capsule.'],win:['Seven out of seven. You are cleared for flight. Here is your badge.'],back:['The pad is yours. Launch it again if you like, the rocket always comes back.'],
  stamps:[['liftoff','Launch controller','Pass the lift-off console','M24 8c6 5 6 14 4 20h-8c-2-6-2-15 4-20zM20 32l-3 6M28 32l3 6M24 32v7'],['exhaust','Vacuum tester','Pass the exhaust test','M20 18h12l7 6-7 6H20zM16 20l-6-3M16 24H8M16 28l-6 3'],['fuel','Fuel chemist','Pass the fuel tanks station','M24 14a6 6 0 1 0 .1 0M14 30a4 4 0 1 0 .1 0M34 30a4 4 0 1 0 .1 0M20 25l-3 5M28 25l3 5'],['weigh','Moon walker','Pass the weigh yourself station','M12 36h24M16 36a8 8 0 0 1 16 0M24 28v-8M18 12h12'],['shield','Heat blocker','Pass the heat shield station','M24 9l13 5v9c0 8-6 13-13 16-7-3-13-8-13-16v-9z'],['solar','Power manager','Pass the power in space station','M8 18h12v12H8zM28 18h12v12H28zM20 24h8M14 18v12M34 18v12'],['radio','Radio operator','Pass the space radio station','M24 24v14M24 22a2 2 0 1 0 .1 0M17 31a10 10 0 0 1 0-14M31 31a10 10 0 0 0 0-14M12 35a16 16 0 0 1 0-22M36 35a16 16 0 0 0 0-22'],['flight','Flight crew','Pass every station at the launch pad','M9 28l15-14 15 14M9 36l15-14 15 14']]},
sea:{ids:Object.keys(SEA),badge:'deep',quest:'Deep sea hall',hint:'Three stations are on the dock, four at the sunlit reef, three in the twilight zone and two in the deep sea. Walk down the ramps or take the lift.',
  finished:'Deep sea hall complete',after:'Every station passed, from the surface to the vents.',
  hello:['Welcome to the dock. The water in the middle goes down four floors, from the surface to the deep sea.','Each floor has its own stations, twelve in all. Walk down the ramps round the pool, or take the lift.'],win:['Twelve stations, all the way to the vents and back. You have earned your diver’s badge.'],back:['Welcome back up. The fish have missed you.'],
  stamps:[['gauge','Depth reader','Pass the depth gauge','M24 10a14 14 0 1 0 .1 0M24 24l7-6M24 14v2M34 24h-2M14 24h2'],['hull','Hull designer','Pass the submarine hull station','M24 11a13 13 0 1 0 .1 0M24 18a6 6 0 1 0 .1 0'],['sonar','Echo ranger','Pass the sonar station','M14 14h20l-4 6H18zM18 26a8 8 0 0 0 12 0M14 30a14 14 0 0 0 20 0M10 38h28'],['ballast','Submariner','Pass the ballast tanks station','M10 25a7 7 0 0 1 7-7h14a7 7 0 0 1 0 14H17a7 7 0 0 1-7-7zM22 18v-5h6v5'],['coral','Reef keeper','Pass the coral reef station','M24 38V14M24 28c-8 0-9-6-9-12M24 24c8 0 9-5 9-10M24 34c6 0 11-3 12-9'],['seagrass','Seagrass grower','Pass the seagrass station','M16 38c4-10-4-16 0-28M24 38c4-12-4-18 0-28M32 38c4-10-4-16 0-28'],['shells','Shell saver','Pass the shells station','M12 32c0-24 24-24 24 0zM24 32V14M18 32l-2-12M30 32l2-12'],['light','Light catcher','Pass the fading light station','M10 12h28M14 18v4M20 18v9M26 18v14M32 18v20'],['diver','Safe diver','Pass the diver’s air station','M12 16h24v12c-6 0-8 0-12-4-4 4-6 4-12 4zM38 14v-6M24 32v.1M28 37v.1'],['warm','Heat measurer','Pass the ocean warming station','M22 10a3 3 0 0 1 6 0v16a7 7 0 1 1-6 0zM25 18v12'],['chain','Food chain builder','Pass the deep sea food chain station','M10 24a5 5 0 1 0 .1 0M24 19a5 5 0 1 0 .1 0M38 24a5 5 0 1 0 .1 0M15 28l4-2M29 26l4 2'],['vent','Vent explorer','Pass the hydrothermal vent station','M16 38l4-14h8l4 14zM24 20c-4-4 4-6 0-10M31 18c-3-3 3-5 0-8M17 18c-3-3 3-5 0-8'],['deep','Deep sea diver','Pass every station in the deep sea hall','M24 9v20M24 29l-9-9M24 29l9-9M11 38h26']]}
};
HALLS.body=BODY_HALL;HALLS.chem=CHEM_HALL;HALLS.optic=OPTIC_HALL;HALLS.power=POWER_HALL;HALLS.tcm=TCM_HALL;
export const STATIONS=Object.values(HALLS).flatMap(h=>h.ids);
export const CHECK_NAMES=Object.fromEntries(STATIONS.map(k=>[k,LABS[k].name]));
export const CHECK_IDS=STATIONS;
// 'chem' is the stamp for the indicator station. Older saves use that name.
export const STAMP_IDS=['hall','meet','bota','chem','glide','dash','roof',...Object.values(HALLS).flatMap(h=>h.stamps.map(s=>s[0]))];
