// Where everything stands. The whole museum is one connected place:
//   the island (garden, playground, plaza, museum hall), then a concourse behind the hall
//   with open doorways to the hangar (east), the launch pad (north) and the deep sea hall (west).
//   Four more halls open off the island: the human body hall (east shore), the chemistry lab (west, past the
//   herb garden), the power station (south-west shore) and light, sound and waves (upstairs from the museum hall).
//   The Chinese medicine hall is a house of its own beside the herb garden.
export const G0=1.6,FL=2.05;                       // ground level outside, floor level of every hall
export const FY=3.45;                              // cabin floor of the airliner, above the hangar floor
// each zone has its own coordinates: o is its origin in the world, flip turns it to face the other way
export const ZONES={isle:{o:[0,0,0]},hangar:{o:[58.6,FL,-56],flip:true},launch:{o:[0,FL,-98]},sea:{o:[-61,FL,-57.5]},
  body:{o:[82,FL,24]},chem:{o:[-79,FL,14]},optic:{o:[-32,FL+5,-15]},power:{o:[-36,FL,76]},tcm:{o:[-47,FL,34]}};
export const toWorld=(z,[x,y,w])=>{const {o,flip}=ZONES[z],s=flip?-1:1;return [o[0]+s*x,o[1]+y,o[2]+s*w];};
export const toLocal=(z,p)=>{const {o,flip}=ZONES[z],s=flip?-1:1;return {x:s*(p.x-o[0]),y:p.y-o[1],z:s*(p.z-o[2])};};
export const CON={x:32.4,z0:-44.4,z1:-28.2,h:7};   // the concourse
export const PIT=[-89.7,-32.4,-83.7,-31.3];        // the deep sea hall goes below the ground here
export const LEVEL=[0,-5,-10,-15];                 // its four floors
export const YARD=[-17.5,-3,26.2,36];              // the playground
export const inBox=(x,z,b,m=0)=>x>b[0]-m&&x<b[1]+m&&z>b[2]-m&&z<b[3]+m;
// paved ground the halls stand on, at floor level
export const CAMPUS=[[-CON.x,CON.x,CON.z0,-28],[32.4,99,-96,-30],[-34,32.4,-140,CON.z0],[-94,-32.4,-88,-27.5],
  [59,106,-12,78],[53,59,1.5,9.5],[-101,-60,-6,34],[-60,-38.5,16.4,21.1],[-62,-13,50,96],[-60,-36,21.1,46],[-36,-31.8,25,43]];
// the rooms of the five newer halls: [x0, x1, z0, z1, height, style]. Later rooms overlap earlier ones. Walls,
// floors and collisions are all worked out from this list, on a half-metre grid
export const ROOMS={
  body:[[-11.5,-9,-18.5,-15.5,3.6,'lip'],[-9,-1,-20.5,-13.5,5,'mouth'],[-7,-3.5,-13.5,-9,4,'gullet'],[-11.5,-3.5,-11,-7.5,4,'gullet'],[-11.5,-8,-7.5,7,4,'gullet'],
    [-12,0,7,22,6,'stomach'],[0,1.5,16.5,20,3.6,'gut'],[1.5,12,8,22,5,'gut'],[5,8,6,8,3.6,'gut'],[-7.5,12,-7.5,6,6.5,'chest'],[3,6.5,-14,-7.5,4,'pipe'],[0,9,-26,-14,5.5,'brain'],[-9,0,-26,-21,5,'brain'],[-1,0,-19,-16,3.4,'brain']],
  chem:[[18,19.5,3,6.5,3.6,'lab'],[-19,18,-17,17,11,'lab']],
  optic:[[13,13.5,-8.5,-5.5,2.8,'dark'],[-12.5,13,-11.5,11.5,6,'dark']],
  power:[[-2,2,-18,-17,3.8,'works'],[-19,19,-17,17,9,'works']],
  tcm:[[8,8.5,-1.5,1.5,3.2,'hall'],[-11,8,-9.5,9.5,5,'hall']]};
// automatic doors: middle of the doorway in the hall's own coordinates, the way the wall runs, half width, height
export const DOORS={body:[-9.2,-17,'z',1.5,3.6],chem:[18.4,4.75,'z',1.75,3.6],optic:[13.3,-7,'z',1.5,2.8],power:[0,-17.6,'x',2,3.8],tcm:[8.4,0,'z',1.5,3.2]};
export const HALL4=Object.keys(ROOMS);
export const inRoom=(z,p)=>{const {o}=ZONES[z],y=p.y-o[1];if(y<-.6||y>11)return false;const x=p.x-o[0],w=p.z-o[2];return ROOMS[z].some(r=>x>=r[0]&&x<=r[1]&&w>=r[2]&&w<=r[3]);};
const rowZ=i=>-6.9+i*.92,P=Math.PI;
const S=(zone,at,ring,o={})=>({zone,at,ring,...o});
export const SPOTS={ // at: [x, floor height, z, turn], ring: [x, z], all in the zone's own coordinates
  // the plane
  hole:S('hangar',[-1.12,FY,rowZ(12)-.05,P],[-1.1,rowZ(10)+.1],{r:.5,cabin:1}),
  fog:S('hangar',[1.42,FY,rowZ(6)+.46,-P/2],[.95,rowZ(6)+.46],{r:.5,cabin:1}),
  mask:S('hangar',[-1.3,FY,rowZ(4),P/2],[-.42,rowZ(4)],{r:.45,cabin:1}),
  ears:S('hangar',[1.4,FY,rowZ(13),-P/2],[.6,rowZ(13)],{r:.45,cabin:1}),
  wing:S('hangar',[13.6,0,1.4,0],[13.6,4.4]),
  burn:S('hangar',[-9,0,-13.4,0],[-9,-10.4]),
  engine:S('hangar',[-10,0,3.6,-P/2],[-13.2,3.6]),
  belt:S('hangar',[-19.4,0,-1,-P/2],[-22,-12]),
  alloy:S('hangar',[15,0,-12,0],[15,-8.6]),
  // the launch pad. The rocket stands at 0, 0
  liftoff:S('launch',[-7.5,0,37,0],[-7.5,39.8]),
  exhaust:S('launch',[9,0,38,0],[9,40.8]),
  fuel:S('launch',[20,0,30,0],[20,32.9]),
  weigh:S('launch',[-19,0,31,0],[-19,34]),
  shield:S('launch',[-20,0,13,0],[-20,15.9]),
  solar:S('launch',[20,0,12,0],[20,15]),
  radio:S('launch',[-1.3,26,0,P/2],[.35,0],{r:.45,cabin:1}),
  lander:S('launch',[19,0,43.6,0],[19,46.5]), // a mini-game, not a station
  // the deep sea hall, floor by floor
  gauge:S('sea',[7,0,10.9,0],[7,13.8]),
  hull:S('sea',[7,0,23.4,P],[7,20.4]),
  sonar:S('sea',[-8,0,23.4,P],[-8,20.4]),
  ballast:S('sea',[0,-5,10.9,0],[0,14]),
  coral:S('sea',[-7,-5,-23.4,0],[-7,-20.4]),
  seagrass:S('sea',[7,-5,-23.4,0],[7,-20.4]),
  shells:S('sea',[6,-5,23.4,P],[6,20.4]),
  light:S('sea',[0,-10,10.9,0],[0,13.8]),
  diver:S('sea',[0,-10,23.4,P],[0,20.4]),
  warm:S('sea',[0,-10,-23.4,0],[0,-20.4]),
  chain:S('sea',[0,-15,23.4,P],[0,20.4]),
  vent:S('sea',[0,-15,-23.4,0],[0,-20.4]),
  // the grounds and the museum hall
  motor:S('isle',[-5.7,FL,-11.2,0],[-5.7,-8]),
  indicator:S('isle',[-13.5,G0,16,0],[-13.5,18.2]),
  seesaw:S('isle',[-7,G0,29,0],[-7,31.8]),
  swing:S('isle',[-13.4,G0,30.4,0],[-13.4,33.2]),
  hotbench:S('isle',[10.6,G0,4.4,-P/2],[7.6,4.4]),
  pandan:S('isle',[-19.4,G0,25.3,P],[-19.4,22.6]),
  pond:S('isle',[24.5,G0,31.9,0],[24.5,34.6]),
  // the human body hall, in the order you walk through it
  enzyme:S('body',[-6,0,20.7,P],[-6,17.7]),
  villi:S('body',[7,0,20.7,P],[7,17.7]),
  breathe:S('body',[-3.4,0,-6.2,0],[-3.4,-3.2]),
  sacs:S('body',[10.8,0,0,-P/2],[7.8,0]),
  heart:S('body',[-2.4,0,4.8,P],[-2.4,1.8]),
  reflex:S('body',[7.8,0,-20,-P/2],[4.8,-20]),
  eye:S('body',[-4.6,0,-25,0],[-4.6,-22]),
  // the chemistry lab
  titrate:S('chem',[-13,0,-15.7,0],[-13,-12.7]),
  flame:S('chem',[-4.6,0,-15.7,0],[-4.6,-12.7]),
  metals:S('chem',[4.6,0,-15.7,0],[4.6,-12.7]),
  electro:S('chem',[13,0,-15.7,0],[13,-12.7]),
  tower:S('chem',[0,0,15.7,P],[0,12.7]),
  rates:S('chem',[-10.6,0,15.7,P],[-10.6,12.7]),
  chroma:S('chem',[10.4,0,15.7,P],[10.4,12.7]),
  // light, sound and waves
  mirror:S('optic',[-7,0,-10.2,0],[-7,-7.2]),
  fibre:S('optic',[2,0,-10.2,0],[2,-7.2]),
  lens:S('optic',[-11.2,0,.6,P/2],[-8.2,.6]),
  prism:S('optic',[-7.6,0,10.2,P],[-7.6,7.2]),
  spectrum:S('optic',[.4,0,10.2,P],[.4,7.2]),
  string:S('optic',[8.2,0,10.2,P],[8.2,7.2]),
  ripple:S('optic',[11.7,0,2.4,-P/2],[8.7,2.4]),
  // the power station. The wind turbine is outside, on the forecourt
  house:S('power',[-11,0,-15.7,0],[-11,-12.7]),
  fault:S('power',[11,0,-15.7,0],[11,-12.7]),
  coils:S('power',[17.6,0,-3.5,-P/2],[14.6,-3.5]),
  rays:S('power',[17.6,0,7,-P/2],[14.6,7]),
  halflife:S('power',[7.6,0,15.7,P],[7.6,12.7]),
  warming:S('power',[-4,0,15.7,P],[-4,12.7]),
  windmill:S('isle',[-50,FL,52.3,0],[-50,55.3]),
  tuina:S('tcm',[4.7,0,-6.7,0],[4.7,-3.7]),
  bronze:S('tcm',[4.6,0,6.9,P],[4.6,3.9]),
  herbs:S('tcm',[-4.1,0,6.9,P],[-4.1,3.9]),
  brocade:S('tcm',[-5,.03,-3.6,P],[-5.8,-3.6]),
  grid:S('power',[-17.6,0,1.5,P/2],[-14.6,1.5]) // a mini-game, not a station
};
// gold rings: where each mini-game is played. The exhibit it uses is the one with the same name
export const PLAY={seesaw:['isle',[-4.4,G0,32]],sonar:['sea',[-10.7,0,20.2]],ballast:['sea',[2.8,-5,14.2]],lander:['launch',[19,0,46.5]],
  heart:['body',[.7,0,1.8]],titrate:['chem',[-9.9,0,-12.7]],mirror:['optic',[-3.9,0,-7.2]],grid:['power',[-14.6,0,1.5]],brocade:['tcm',[-8.6,.03,-5.6]]};
// lost things to find: id, hall, [x, height of the floor, z]
export const FINDS=[['tag1','hangar',[0,FY,rowZ(15)]],['tag2','hangar',[-20,0,22]],['tag3','hangar',[20,0,-24]],
  ['patch1','launch',[-28,0,-16]],['patch2','launch',[15,0,-26.5]],['patch3','launch',[27,0,41]],
  ['bottle1','sea',[-20.5,0,-18]],['bottle2','sea',[20.5,-5,18.5]],['bottle3','sea',[-20,-10,-15]],['bottle4','sea',[19.5,-15,19]],
  ['film1','body',[-10.6,0,9]],['film2','body',[11,0,10]],['film3','body',[1.4,0,-24.6]],
  ['tile1','chem',[0,6.4,5]],['tile2','chem',[-17.6,0,1]],['tile3','chem',[16.6,0,-9]],
  ['lens1','optic',[-11.4,0,-6]],['lens2','optic',[11.6,0,9.6]],['lens3','optic',[4.6,0,-1]],
  ['fuse1','power',[-17.6,0,14.6]],['fuse2','power',[17.4,0,-13]],['fuse3','power',[1,0,5.4]],
  ['pouch1','tcm',[-9.6,0,7.6]],['pouch2','tcm',[1.4,0,8.5]],['pouch3','tcm',[13.5,0,-5]]];
// people who give out the quests
export const GUIDES={isle:[3.6,16.6],hangar:[21.8,-13.5],launch:[4.2,47],sea:[22.5,17],body:[-2.4,-19.2],chem:[14.6,1],optic:[9.8,-4],power:[4.4,-13.4],tcm:[5.4,-1.5]};
// lifts: x and z of the shaft, and the floors they stop at
export const LIFTS=[{zone:'launch',x:10.4,z:0,stops:[['Ground',0],['Crew capsule',26]]},{zone:'sea',x:17,z:-16,stops:[['Dock',0],['Sunlit reef',-5],['Twilight zone',-10],['Deep sea',-15]]},
  {zone:'isle',x:-13,z:-24.4,stops:[['Museum hall',FL],['Upper floor',FL+5]]}];
