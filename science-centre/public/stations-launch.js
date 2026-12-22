// Wording for the seven Launch pad stations. See stations.js for how a station is written.
import {ar,tx,svg,dots,G,R,B,I} from './diagram.js';
const rocket=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-15 50V-22Q-13 -52 0 -64Q13 -52 15 -22V50Z" fill="#fff" stroke="${I}" stroke-width="2.5"/><path d="M-15 22L-28 50H-15M15 22L28 50H15" fill="#d8452f" stroke="${I}" stroke-width="2"/><path d="M-9 50h18l5 10h-28z" fill="#5d6568"/></g>`;
export const LAUNCH={
liftoff:{
  name:'Lift-off console',where:'By the viewing rail',q:'Why does the rocket rise slowly at first, then faster and faster?',
  tasks:['Push the engine lever until the thrust is greater than the weight','Launch at full thrust and watch the acceleration grow'],
  explain:['A rocket on the pad has two main forces on it: its weight downwards and the thrust of its engines upwards. It only leaves the pad when the thrust is greater than the weight.',
    'At lift-off the resultant force is small for such a large mass, so the acceleration is small. Acceleration = resultant force ÷ mass, or a = F/m.',
    'The engines burn fuel, so the mass falls. The weight falls too, and the resultant force grows. The same thrust now gives a larger and larger acceleration.'],
  svg:svg('A rocket at lift-off. Thrust upwards is longer than weight downwards.',190,`${rocket(120,92,1)}${ar(120,150,120,182,R)}${ar(172,150,172,30,G)}${tx(188,60,'Thrust','start')}${tx(188,78,'7 500 000 N','start',400)}${tx(104,180,'Weight','end')}${tx(290,128,'Resultant force')}${tx(290,146,'2 500 000 N upwards','middle',400)}`),
  checks:[{q:'A rocket has a mass of 500 000 kg, so its weight is 5 000 000 N. Its thrust is 7 500 000 N. What is its acceleration at lift-off, in m/s²?',num:5,tol:.05,unit:'m/s²',right:'Correct. Resultant force = 7 500 000 − 5 000 000 = 2 500 000 N, and a = F/m = 2 500 000 ÷ 500 000 = 5 m/s².',wrong:'Not quite. Find the resultant force first, then divide it by the mass.'},
    {q:'The thrust stays the same as fuel burns. Why does the acceleration increase?',opts:['The mass of the rocket falls','The air gets thicker','The weight of the rocket rises'],ans:0,right:'Correct. A smaller mass has a smaller weight, and a = F/m gives a larger acceleration.',wrong:'Not quite. Think about what leaves the rocket as the fuel burns.'}]},
exhaust:{
  name:'Exhaust test',where:'By the viewing rail',q:'What pushes a rocket when there is no air to push against?',
  tasks:['Fire the rocket with air in the tunnel','Pump out the air and fire it again. Compare the two times'],
  explain:['The rocket pushes exhaust gas backwards. The gas pushes the rocket forwards with an equal and opposite force.',
    'This pair of forces acts between the rocket and its own gas. Air is not one of the two objects, so the rocket does not need any air to push against.',
    'That is why a rocket works in space. Your two runs took the same time, because the force from the gas was the same.'],
  svg:svg('A rocket and its exhaust gas push each other with equal forces in opposite directions.',150,`<path d="M170 46h110q44 4 62 29q-18 25-62 29H170z" fill="#fff" stroke="${I}" stroke-width="2.5"/><path d="M170 58l-22-12v58l22-12z" fill="#5d6568"/>${dots(24,40,44,100,62,5,'#e2851e')}${ar(196,75,312,75,G)}${ar(132,75,30,75,R)}${tx(254,132,'Gas pushes rocket')}${tx(88,132,'Rocket pushes gas')}`),
  checks:[{q:'The rocket pushes the gas backwards. What is the other force in this pair?',opts:['The gas pushes the rocket forwards','The air pushes the rocket forwards','The ground pushes the rocket forwards'],ans:0,right:'Correct. Both forces act between the same two objects, the rocket and the gas.',wrong:'Not quite. Swap the two objects: the rocket pushes the gas, so what pushes the rocket?'},
    {q:'The gas is pushed with a force of 20 N. How large is the force on the rocket, in newtons?',num:20,tol:.05,unit:'N',right:'Correct. The two forces in a pair are always equal in size.',wrong:'Not quite. The two forces are equal in size and opposite in direction.'}]},
fuel:{
  name:'Fuel tanks',where:'East of the pad',q:'Why does a rocket carry liquid hydrogen and liquid oxygen?',
  tasks:['Pull the three molecules apart to break their bonds','Drag the hydrogen atoms to the oxygen atoms to make water','Turn the cooler until the hydrogen gas becomes a liquid'],
  explain:['Hydrogen reacts with oxygen to make water: 2H₂ + O₂ → 2H₂O. Breaking the H–H and O=O bonds takes in energy. Making the O–H bonds in water releases energy.',
    'More energy is released than is taken in, so the reaction is strongly exothermic. For this equation, 1370 kJ goes in and 1852 kJ comes out.',
    'As a gas, the particles are far apart and take up a huge space. In a very cold liquid they are close together, so the same mass of hydrogen fits into a tank about 850 times smaller.'],
  svg:svg('Energy profile. Energy rises as bonds break, then falls to a lower level as water forms.',196,`<path d="M46 14V168H390" fill="none" stroke="${I}" stroke-width="2.5"/><path d="M58 104H112C160 104 160 34 200 34S250 150 300 150H380" fill="none" stroke="${B}" stroke-width="4.5"/><path d="M112 104H352" stroke="${I}" stroke-dasharray="5 5" stroke-width="1.5"/>${ar(334,106,334,148,R)}${tx(84,94,'2H₂ + O₂')}${tx(350,166,'')}${tx(262,143,'2H₂O','end')}${tx(200,24,'Bonds broken')}${tx(326,96,'Energy released')}<text transform="translate(28 92) rotate(-90)" text-anchor="middle" font-weight="600">Energy</text>${tx(218,188,'Progress of reaction','middle',400)}`),
  checks:[{q:'Why is burning hydrogen exothermic?',opts:['Making bonds in water releases more energy than breaking the old bonds takes in','Breaking bonds releases energy','No bonds are broken'],ans:0,right:'Correct. Breaking bonds takes in energy. Making bonds releases energy, and here more is released.',wrong:'Not quite. Breaking bonds always takes in energy.'},
    {q:'Balance the equation for burning hydrogen. Drag the numbers into the boxes, or tap them.',bal:{left:[['H₂',{H:2}],['O₂',{O:2}]],right:[['H₂O',{H:2,O:1}]],tiles:[1,2,2,3,4]},right:'Correct. There are 4 hydrogen atoms and 2 oxygen atoms on each side.',wrong:'Not balanced yet. Use the atom count to see which element differs.'},
    {q:'Why are the tanks smaller when the hydrogen is a liquid?',opts:['The particles are closer together','The particles are smaller','There are fewer particles in the same mass'],ans:0,right:'Correct. The particles do not change size. They are packed closer together.',wrong:'Not quite. The number of particles and their size stay the same.'}]},
weigh:{
  name:'Weigh yourself',where:'West of the pad',q:'What would you weigh on the Moon?',
  tasks:['Turn the dial and read your weight on Earth, the Moon and Mars','On the Moon, load the scales until they read 128\u00a0N'],
  explain:['Mass is the amount of matter in an object, measured in kilograms. It stays the same wherever you go.',
    'Weight is the gravitational force on an object, measured in newtons. Weight = mass × gravitational field strength, or W = mg.',
    'The gravitational field strength is 10 N/kg on Earth, about 3.7 N/kg on Mars and about 1.6 N/kg on the Moon. The same person weighs least on the Moon, and jumps highest there.'],
  svg:svg('A 50 kilogram person weighs 500 newtons on Earth, 185 newtons on Mars and 80 newtons on the Moon.',170,[['Earth','#2f8fe0',500,58],['Mars','#c4653a',185,30],['Moon','#a9adb0',80,17]].map(([n,c,w,l],i)=>{const x=72+i*128;return `<circle cx="${x}" cy="52" r="10" fill="#d59a68"/><path d="M${x-11} 66h22v26h-22z" fill="#2c6e78"/>${ar(x,80,x,86+l,R)}<text x="${x+20}" y="112" font-weight="800">${w} N</text>${tx(x,28,n)}${tx(x,166,'50 kg','middle',400)}`;}).join('')),
  checks:[{q:'An astronaut has a mass of 70 kg. What is their weight on the Moon, in newtons? Use g = 1.6 N/kg.',num:112,tol:.5,unit:'N',right:'Correct. W = mg = 70 × 1.6 = 112 N.',wrong:'Not quite. Use W = mg with g = 1.6 N/kg.'},
    {q:'What happens to the astronaut’s mass on the Moon?',opts:['It becomes smaller','It stays at 70 kg','It becomes zero'],ans:1,right:'Correct. The amount of matter has not changed, only the gravitational force on it.',wrong:'Not quite. Mass is the amount of matter, and the astronaut is still all there.'}]},
shield:{
  name:'Heat shield',where:'West of the pad',q:'How does the capsule survive re-entry?',
  tasks:['Fit a metal shield, switch on the heater and watch the cabin','Find the shield that keeps the cabin below 30\u00a0°C'],
  explain:['Coming back into the atmosphere at very high speed makes the outside of a capsule extremely hot.',
    'The heat shield is a poor conductor of thermal energy, so very little energy passes through it to the cabin. Metals are good conductors, because their free electrons carry energy quickly from the hot side to the cool side.',
    'Many capsules also use a shield that slowly burns away and carries energy with it. That part is extra, beyond the syllabus.'],
  svg:svg('A hot outer surface, a thick heat shield and a cool cabin. Very little energy crosses the shield.',170,`<rect x="0" y="0" width="120" height="170" fill="#e2663a"/><rect x="120" y="0" width="120" height="170" fill="#30383c"/><rect x="240" y="0" width="160" height="170" fill="#dcebe6"/>${ar(60,66,122,66,'#fff')}${ar(60,96,122,96,'#fff')}${ar(236,82,264,82,R)}<g fill="#fff">${tx(60,34,'Very hot')}</g><text x="180" y="76" text-anchor="middle" font-weight="600" style="fill:#fff">Heat shield</text><text x="180" y="96" text-anchor="middle" style="fill:#fff">poor conductor</text>${tx(324,74,'Cabin')}${tx(324,94,'stays cool','middle',400)}`),
  checks:[{q:'What makes a good heat shield material?',opts:['It is a poor conductor of thermal energy','It is a good conductor of thermal energy','It is a good conductor of electricity'],ans:0,right:'Correct. Energy passes through it only very slowly.',wrong:'Not quite. The aim is to stop energy reaching the cabin.'},
    {q:'Why did the cabin heat up so quickly behind the aluminium shield?',opts:['Aluminium is a poor conductor','Free electrons in the metal carry energy through it quickly','Aluminium makes its own heat'],ans:1,right:'Correct. Metals conduct well because free electrons transfer energy quickly.',wrong:'Not quite. Think about why metals are good conductors.'}]},
solar:{
  name:'Power in space',where:'East of the pad',q:'How does a spacecraft get its electricity?',
  tasks:['Turn the panels until they give the most power','When the Sun is hidden, open the gas valve and use the fuel cell'],
  explain:['Solar panels transfer light energy to electrical energy. They give most power when they face the Sun directly, because more light falls on them.',
    'In shadow the panels give almost no power, so spacecraft also carry batteries. Some spacecraft have used hydrogen fuel cells.',
    'A fuel cell reacts hydrogen with oxygen to produce electricity directly, without burning. The only product is water: 2H₂ + O₂ → 2H₂O.'],
  svg:svg('A fuel cell takes in hydrogen and oxygen and gives out electricity and water.',160,`<rect x="140" y="42" width="120" height="76" rx="10" fill="#fff" stroke="${I}" stroke-width="2.5"/>${tx(200,86,'Fuel cell')}${ar(40,60,138,60,B)}${ar(40,102,138,102,R)}${ar(262,60,360,60,G)}${ar(262,102,360,102,B)}${tx(82,46,'Hydrogen')}${tx(82,132,'Oxygen')}${tx(318,46,'Electricity')}${tx(318,132,'Water')}`),
  checks:[{q:'What energy transfer takes place in a solar panel?',opts:['Light energy to electrical energy','Electrical energy to light energy','Chemical energy to light energy'],ans:0,right:'Correct. Light falls on the panel and it drives an electric current.',wrong:'Not quite. Think about what goes in and what comes out.'},
    {q:'What does a hydrogen fuel cell produce, besides electricity?',opts:['Carbon dioxide','Water','Oxygen'],ans:1,right:'Correct. Hydrogen reacts with oxygen to form water, and nothing else.',wrong:'Not quite. Hydrogen reacts with oxygen. What do they form?'}]},
radio:{
  name:'Space radio',where:'In the crew capsule',q:'Why can’t astronauts talk outside without a radio?',
  tasks:['Pump the air out of the jar until you cannot hear the bell','Send a radio message through the empty jar'],
  explain:['Sound is a longitudinal wave. It needs particles to pass on the vibrations. With no air in the jar the bell still rings, but its sound cannot reach you.',
    'Space is almost a vacuum, so sound cannot travel between two astronauts there.',
    'Radio waves are part of the electromagnetic spectrum. They need no particles, and travel through a vacuum at 3 × 10⁸ m/s.'],
  svg:svg('Sound needs particles and stops at a vacuum. Radio waves cross a vacuum.',170,`<rect x="140" y="12" width="120" height="146" rx="12" fill="#17303d"/>${dots(18,20,18,108,56,4,'#7fa7b5')}${dots(18,272,18,108,56,4,'#7fa7b5')}${ar(40,48,136,48,R)}${tx(80,94,'Sound')}<path d="M40 128${Array.from({length:16},(_,i)=>`q10 ${i%2?16:-16} 20 0`).join('')}" fill="none" stroke="${G}" stroke-width="3.5"/>${tx(80,160,'Radio')}<text x="200" y="88" text-anchor="middle" font-weight="600" style="fill:#fff">Vacuum</text>`),
  checks:[{q:'Why does the sound of the bell fade as the air is pumped out?',opts:['The bell stops ringing','There are fewer particles to pass on the vibrations','The glass jar gets thicker'],ans:1,right:'Correct. Sound needs a medium, and you were taking the medium away.',wrong:'Not quite. Look closely: the bell is still ringing.'},
    {q:'A radio message travels 6 × 10⁸ m through space at 3 × 10⁸ m/s. How long does it take, in seconds?',num:2,tol:.02,unit:'s',right:'Correct. Time = distance ÷ speed = 6 × 10⁸ ÷ 3 × 10⁸ = 2 s.',wrong:'Not quite. Use time = distance ÷ speed.'}]}
};
