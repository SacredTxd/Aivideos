// XP, levels, quests, badges and mini-games. Change the numbers and wording here; nothing else needs editing.
// The page and the server both use this file, so the class board and the student always agree.
// XP is always worked out from what the student has passed, found and won. It never comes from time spent,
// and playing again never adds the same XP twice.
import {HALLS,STATIONS,LABS} from './stations.js';
import {FINDS} from './places.js';

export const XP={stamp:10,firstTry:5,quest:30,medal:[0,10,20,30]}; // medal: none, bronze, silver, gold

// Levels are titles only. They never lock anything.
export const LEVELS=[[0,'Visitor'],[60,'Explorer'],[200,'Investigator'],[450,'Junior scientist'],[850,'Scientist'],[1350,'Senior scientist'],[2000,'Chief scientist']];

// Main subject of each station, from the first syllabus topic in the brief.
export const SUBJECT={
  Physics:['hole','fog','ears','engine','belt','wing','liftoff','exhaust','weigh','shield','radio','solar','gauge','hull','ballast','diver','light','warm','sonar','vent','seesaw','swing','hotbench','motor','mirror','fibre','lens','prism','spectrum','string','ripple','house','fault','windmill','coils','rays','halflife','tuina'],
  Chemistry:['alloy','burn','fuel','shells','indicator','pandan','titrate','flame','metals','electro','tower','rates','chroma','warming','herbs'],
  Biology:['mask','coral','seagrass','chain','pond','enzyme','villi','breathe','sacs','heart','eye','reflex','bronze','brocade']};

// Mini-games. low: true means a lower score is better (a time in milliseconds). Otherwise it is points out of 1000.
// medals: scores for bronze, silver and gold. secs: the shortest time a real game can take, so the server can refuse made-up scores.
export const GAMES={
  seesaw:{name:'Balance it',where:'At the seesaw in the playground',low:true,medals:[150000,80000,50000],secs:14,max:1200000,
    rules:['Each load shows its weight and its distance from the pivot. Work out where the 300 N crate must go.','Drag the crate there, then press Let go.','Five loads against the clock. A wrong balance adds 5 seconds.']},
  sonar:{name:'Find the seabed',where:'At the sonar on the dock',medals:[400,700,900],secs:14,max:1000,
    rules:['Press Ping and read the echo time. Sound travels at 1500 m/s.','Turn the wheel to set the depth you worked out, then press Drop.','Five soundings, up to 200 points each. Being close matters most, then being quick.']},
  ballast:{name:'Hold the depth',where:'At the ballast tanks on the sunlit reef floor',medals:[300,450,600],secs:55,max:1000,
    rules:['Keep the submarine between the green lines for 60 seconds.','Turn the valve to let water in. Work the pump to blow it out.','The lines move every 12 seconds. The longer you stay between them, the more points you get.']},
  lander:{name:'Moon landing',where:'Next to the viewing rail at the launch pad',medals:[400,700,880],secs:20,max:1000,
    rules:['Push the lever to change the thrust. The lander weighs 3200 N on the Moon.','Touch down at 2 m/s or slower.','Three landings. Softer landings and more fuel left score more. A crash scores nothing.']},
  heart:{name:'Keep the beat',where:'At the beating heart in the chest of the human body hall',medals:[500,750,900],secs:40,max:1000,
    rules:['Press Squeeze each time a mark reaches the gold line.','The heart starts at rest, speeds up for a sprint, then slows down again.','The closer you are to each beat, the more points you get. Extra squeezes lose points.']},
  titrate:{name:'End point',where:'At the titration bench in the chemistry lab',medals:[400,650,850],secs:15,max:1000,
    rules:['Each flask needs a different volume of acid. Open the tap and keep swirling.','Close the tap at the first orange that lasts, then press End point.','Three titrations. Being close matters most, then being quick.']},
  mirror:{name:'Beam maze',where:'At the mirror and beam station, upstairs in light, sound and waves',low:true,medals:[150000,80000,45000],secs:6,max:1200000,
    rules:['Press a mirror to turn it a little further round.','Guide the beam past the walls to the green ring.','Five rooms against the clock. Every room needs all its mirrors.']},
  grid:{name:'Keep the lights on',where:'In the control room, on the left wall of the power station',medals:[450,650,800],secs:60,max:1000,
    rules:['Move the three levers so that the gold line stays on the white line for one day, about 66 seconds.','The wind changes by itself, the reservoir holds only so much water, and the gas plant is slow to respond.','You score for staying balanced and for burning less gas.']},
  brocade:{name:'Baduanjin class',where:'In front of the mirror in the Chinese medicine hall',medals:[350,600,800],secs:25,max:1000,
    rules:['Turn on your camera, stand back until it sees your hands and hips, and copy the teacher. The closer you match, the more points you get.','Clear some space first. Move gently, and stop if you feel dizzy or sore.','Your picture stays on this device. It is never saved or sent.','No camera? Start anyway and drag your figure’s hands to match the teacher.']},
  dash:{name:'Island dash',where:'From the board by the fountain',low:true,medals:[120000,80000,60000],secs:20,max:3600000}
};
export const GAME_IDS=Object.keys(GAMES);
export const MEDALS=['No medal','Bronze medal','Silver medal','Gold medal'];
export const medal=(id,v)=>{const g=GAMES[id];return v==null||!g?0:g.medals.filter(m=>g.low?v<=m:v>=m).length;};
export const better=(id,a,b)=>b==null||(GAMES[id].low?a<b:a>b);
export const showScore=(id,v)=>v==null?'None yet':GAMES[id].low?`${Math.floor(v/60000)}:${(v%60000/1000).toFixed(1).padStart(4,'0')}`:`${v} points`;

// Quests. Each person gives out their list in order, but every station is always open, so quests can be finished in any order.
// need: c:station passed, s:stamp earned, f:hall (every lost item there found), m:game (any medal).
// say: what the person tells the student. No science here beyond what the stations explain.
export const QUESTS={
  isle:[
    {id:'nature',name:'Nature’s indicator',goal:'Find five butterfly pea flowers and test them at the indicator bench.',need:['s:bota','c:indicator'],say:['Five butterfly pea flowers are waiting for you. Test them at the bench by the herb garden.']},
    {id:'play',name:'Playground physics',goal:'Work the seesaw and the swing, and explain them.',need:['c:seesaw','c:swing'],say:['The playground is not only for playing. Work the seesaw and the swing, then tell me what is going on.']},
    {id:'green',name:'Garden and pond',goal:'Visit the pandan bed and the pond.',need:['c:pandan','c:pond'],say:['Now for the living things. Crush a pandan leaf in the herb garden, then see who eats whom at the pond.']},
    {id:'spark',name:'Sun and spark',goal:'Compare the two benches on the plaza, then crank the generator in the museum hall.',need:['c:hotbench','c:motor'],say:['One of our benches gets far too hot in the sun. Find out why, then make some electricity by hand in the museum hall.']},
    {id:'field',name:'Field day',goal:'Finish the island dash and win a medal at Balance it.',need:['s:dash','m:seesaw'],say:['You have earned some fun. Finish the island dash, then win any medal at Balance it by the seesaw.']}],
  hangar:[
    {id:'window',name:'Window seat',goal:'Solve the two window puzzles in the cabin.',need:['c:hole','c:fog'],say:['Passengers keep asking about the tiny hole in the window. Go up the stairs into the cabin and find out what it does.']},
    {id:'care',name:'Passenger care',goal:'Look after the passengers: masks, ears and seatbelts.',need:['c:mask','c:ears','c:belt'],say:['Next, look after the passengers. Check the masks and the ear model in the cabin, then the seatbelt sled on the hangar floor.']},
    {id:'fly',name:'Keep it flying',goal:'Check the engine, the wing, the alloy and the fuel.',need:['c:engine','c:wing','c:alloy','c:burn'],say:['Now the aircraft itself. Engine, wing, metal and fuel, all on the hangar floor.']},
    {id:'tags',name:'Lost luggage',goal:'Find the three lost luggage tags in and around the aircraft.',need:['f:hangar'],say:['Three luggage tags have gone missing. They are orange, and at least one is on board. Could you find them?']}],
  launch:[
    {id:'go',name:'Ready for launch',goal:'Test the fuel, then launch the rocket.',need:['c:fuel','c:liftoff'],say:['We have a launch today. See what goes into the tanks, then take the console by the viewing rail.']},
    {id:'crew',name:'Crew briefing',goal:'Weigh yourself for the Moon, then test the radio in the capsule.',need:['c:weigh','c:radio'],say:['The crew needs a briefing. Step on the scales, then ride the lift to the capsule and test the radio.']},
    {id:'back',name:'Out and back',goal:'Check the exhaust, the power supply and the heat shield.',need:['c:exhaust','c:solar','c:shield'],say:['A flight is no good unless it comes home. Check the exhaust, the power supply and the heat shield.']},
    {id:'patch',name:'Mission patches',goal:'Find the three mission patches around the launch pad.',need:['f:launch'],say:['The wind took three mission patches off my desk. They are somewhere around the pad.']},
    {id:'moon',name:'The Moon landing',goal:'Win a medal at Moon landing.',need:['m:lander'],say:['Think you can land one? Try Moon landing beside the viewing rail and win any medal.']}],
  sea:[
    {id:'dock',name:'On the dock',goal:'Pass the depth gauge, the submarine hull and the sonar.',need:['c:gauge','c:hull','c:sonar'],say:['Before anyone dives, learn the dock. The depth gauge, the hull and the sonar are all on this floor.']},
    {id:'reef',name:'The sunlit reef',goal:'Go down one floor and pass the four stations there.',need:['c:ballast','c:coral','c:seagrass','c:shells'],say:['One floor down is the sunlit reef. Dive with the ballast tanks, then look after the coral, the seagrass and the shells.']},
    {id:'dark',name:'The twilight zone',goal:'Pass the three stations on the third floor.',need:['c:light','c:diver','c:warm'],say:['Below the reef the light fades. There are three stations down there.']},
    {id:'deep',name:'All the way down',goal:'Pass the food chain and the vent on the lowest floor.',need:['c:chain','c:vent'],say:['Two stations are left, right at the bottom. Mind the dark.']},
    {id:'bottle',name:'Messages in bottles',goal:'Find a bottle on each of the four floors.',need:['f:sea'],say:['Someone has left a message in a bottle on every floor. Bring me all four.']}],
  body:[
    {id:'meal',name:'Follow that meal',goal:'Digest a meal in the stomach, then absorb it in the small intestine.',need:['c:enzyme','c:villi'],say:['Follow a meal for me. Digest it in the stomach, then see it absorbed in the small intestine.']},
    {id:'breath',name:'Take a breath',goal:'Work the lungs, then swap gases at the air sac.',need:['c:breathe','c:sacs'],say:['Now to the chest. Take a breath with the big lungs, then find out where the oxygen goes.']},
    {id:'quick',name:'Quick thinking',goal:'Focus the eye and complete the reflex arc.',need:['c:eye','c:reflex'],say:['Up in the head there are two more. Focus the eye, then find out how your hand moves before you think.']},
    {id:'beat',name:'In good heart',goal:'Pass the beating heart, then win a medal at Keep the beat.',need:['c:heart','m:heart'],say:['My favourite part. Work the heart by hand, then see if you can keep it in time through a sprint.']},
    {id:'film',name:'Missing X-rays',goal:'Find the three X-ray films in the body.',need:['f:body'],say:['Three X-ray films have gone missing somewhere between the mouth and the brain. Could you look?']}],
  chem:[
    {id:'who',name:'Name that ink',goal:'Separate the green ink and name the two mystery salts.',need:['c:chroma','c:flame'],say:['Two mysteries for you. Find out what is in the green ink, then name my two unlabelled salts.']},
    {id:'react',name:'Fast and slow',goal:'Rank the metals and win the reaction race.',need:['c:metals','c:rates'],say:['Now make something happen. Rank the metals in acid, then find out how to speed up a reaction.']},
    {id:'split',name:'Take it apart',goal:'Split water with electricity and separate crude oil.',need:['c:electro','c:tower'],say:['Next, take things apart. Split water with electricity, then separate crude oil at the tower.']},
    {id:'exact',name:'To the last drop',goal:'Pass the titration bench, then win a medal at End point.',need:['c:titrate','m:titrate'],say:['A steady hand now. Find the strength of my acid, then try for a medal at End point.']},
    {id:'tiles',name:'Missing elements',goal:'Find the three missing element tiles.',need:['f:chem'],say:['Three tiles have come off the periodic table. One of them is high up. Can you bring them back?']}],
  optic:[
    {id:'bounce',name:'Bouncing light',goal:'Steer the beam with a mirror, then trap light in glass.',need:['c:mirror','c:fibre'],say:['Start with light that bounces. Steer a beam with a mirror, then trap one inside a piece of glass.']},
    {id:'bends',name:'Bending light',goal:'Focus the lens and split white light.',need:['c:lens','c:prism'],say:['Now make light bend. Focus an image on the lens bench, then find the colours hiding in white light.']},
    {id:'waves',name:'Making waves',goal:'Pass the string, the ripple tank and the invisible light station.',need:['c:string','c:ripple','c:spectrum'],say:['Sound, water and light are all waves. Pluck the string, crank the ripple tank, then tune in to the light you cannot see.']},
    {id:'maze',name:'Into the maze',goal:'Win a medal at Beam maze.',need:['m:mirror'],say:['Ready for a puzzle? Guide the beam through all five rooms of the Beam maze.']},
    {id:'filters',name:'Lost colours',goal:'Find the three coloured filters.',need:['f:optic'],say:['I have dropped three coloured filters in the dark. Not my best day. Could you find them?']}],
  power:[
    {id:'wires',name:'Wired up',goal:'Wire two houses, then make a faulty toaster safe.',need:['c:house','c:fault'],say:['Start at home. See why your lights are wired the way they are, then make my faulty toaster safe.']},
    {id:'send',name:'From wind to wire',goal:'Catch the wind outdoors, then change its voltage.',need:['c:windmill','c:coils'],say:['Next, make some power. Turn the wind turbine outdoors, then find out how we change the voltage before sending it out.']},
    {id:'atom',name:'Inside the atom',goal:'Stop three kinds of radiation, then throw two hundred coins.',need:['c:rays','c:halflife'],say:['Now for something smaller. Find out what stops radiation, then what two hundred coins can tell you about it.']},
    {id:'keep',name:'Keep the lights on',goal:'Pass the greenhouse station, then win a medal in the control room.',need:['c:warming','m:grid'],say:['Every fuel has a cost. See what carbon dioxide does, then run the island for a day from the control room. Use as little gas as you can.']},
    {id:'fuses',name:'Spare fuses',goal:'Find the three spare fuses in and around the power station.',need:['f:power'],say:['I always carry three spare fuses. Today I carry none. Could you find them for me?']}],
  tcm:[
    {id:'press',name:'Under pressure',goal:'Compare a palm and a thumb at the massage couch.',need:['c:tuina'],say:['Start with the couch on your right. Find out why my thumbs do more than my palms.']},
    {id:'exam',name:'The bronze exam',goal:'Pass the needle test on the bronze figure.',need:['c:bronze'],say:['Students sat this examination a thousand years ago. Place the needles on the bronze figure and see if the water runs.']},
    {id:'brew',name:'Weigh and brew',goal:'Weigh the herbs, brew the tea and explain both.',need:['c:herbs'],say:['The recipe by the drawers needs three herbs. Weigh them properly, then brew the tea.']},
    {id:'class',name:'Join the class',goal:'Explain the Baduanjin station and win any medal in the class.',need:['c:brocade','m:brocade'],say:['There is a gap in the front row for you. Learn why the stance is wide, then follow the whole class. The closer you copy the teacher, the better your score.']},
    {id:'pouches',name:'Lost pouches',goal:'Find the three herb pouches.',need:['f:tcm'],say:['Three herb pouches have gone missing, and one may be in the courtyard. Follow your nose.']}]
};
export const QUEST_IDS=Object.values(QUESTS).flat().map(q=>q.id);
export const LOST={hangar:'Luggage tag',launch:'Mission patch',sea:'Message in a bottle',body:'X-ray film',chem:'Element tile',optic:'Coloured filter',power:'Spare fuse',tcm:'Herb pouch'};
export const FIND_IDS=FINDS.map(f=>f[0]);

const okAll=(p,ids)=>ids.every(i=>p.checks?.[i]?.ok);
export const met=(p,n)=>{const [k,v]=n.split(':');return k==='c'?!!p.checks?.[v]?.ok:k==='s'?!!p.stamps?.includes(v):k==='f'?FINDS.every(f=>f[1]!==v||p.finds?.includes(f[0])):medal(v,p.games?.[v])>0;};

// Badges are for sets of things. They are shown in the passport and do not add XP.
export const BADGES=[
  {id:'round',name:'All-rounder',how:'Pass one station each from Physics, Chemistry and Biology',got:p=>Object.values(SUBJECT).every(l=>l.some(i=>p.checks?.[i]?.ok))},
  {id:'phys',name:'Physicist',how:'Pass every Physics station',got:p=>okAll(p,SUBJECT.Physics)},
  {id:'chem',name:'Chemist',how:'Pass every Chemistry station',got:p=>okAll(p,SUBJECT.Chemistry)},
  {id:'bio',name:'Biologist',how:'Pass every Biology station',got:p=>okAll(p,SUBJECT.Biology)},
  {id:'out',name:'Out and about',how:'Pass every station in the grounds and museum hall',got:p=>okAll(p,HALLS.isle.ids)},
  {id:'halls',name:'Grand tour',how:'Pass every station on the island',got:p=>okAll(p,STATIONS)},
  {id:'sharp',name:'Sharp mind',how:'Answer every check right first time at 10 stations',got:p=>firsts(p)>=10},
  {id:'finder',name:'Lost and found',how:'Find every lost item on the island',got:p=>FIND_IDS.every(i=>p.finds?.includes(i))},
  {id:'player',name:'Good sport',how:'Win a medal in every mini-game',got:p=>GAME_IDS.every(i=>medal(i,p.games?.[i]))},
  {id:'gold',name:'Golden touch',how:'Win a gold medal in any mini-game',got:p=>GAME_IDS.some(i=>medal(i,p.games?.[i])===3)},
  {id:'quests',name:'Quest master',how:'Finish every quest',got:p=>Object.values(QUESTS).flat().every(q=>q.need.every(n=>met(p,n)))}
];
const firsts=p=>STATIONS.filter(i=>p.checks?.[i]?.ok&&p.checks[i].tries<=1).length;

// everything a player has earned, from their saved progress: {stage, got, stamps, checks, finds, games}
export function tally(p){
  const quests=Object.values(QUESTS).flat().filter(q=>q.need.every(n=>met(p,n))).map(q=>q.id);
  const xp=(p.stamps?.length||0)*XP.stamp+firsts(p)*XP.firstTry+quests.length*XP.quest+GAME_IDS.reduce((n,i)=>n+XP.medal[medal(i,p.games?.[i])],0);
  const level=LEVELS.filter(l=>xp>=l[0]).length-1;
  return {xp,level,title:LEVELS[level][1],from:LEVELS[level][0],next:LEVELS[level+1]?.[0]??null,quests,badges:BADGES.filter(b=>b.got(p)).map(b=>b.id)};
}
// what is still to do for a quest, in words
export const left=(p,q)=>q.need.filter(n=>!met(p,n)).map(n=>{const [k,v]=n.split(':');return k==='c'?LABS[v].name:k==='m'?`${GAMES[v].name} medal`:k==='f'?`find ${FINDS.filter(f=>f[1]===v&&!p.finds?.includes(f[0])).length} more`:v==='dash'?'Island dash':'Butterfly pea flowers';});
