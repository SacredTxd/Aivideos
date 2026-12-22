// Where everything stands. The whole museum is one connected place:
//   the island (garden, playground, plaza, museum hall), then a concourse behind the hall
//   with open doorways to the hangar (east), the launch pad (north) and the deep sea hall (west).
export const G0=1.6,FL=2.05;                       // ground level outside, floor level of every hall
export const FY=3.45;                              // cabin floor of the airliner, above the hangar floor
// each zone has its own coordinates: o is its origin in the world, flip turns it to face the other way
export const ZONES={isle:{o:[0,0,0]},hangar:{o:[58.6,FL,-56],flip:true},launch:{o:[0,FL,-98]},sea:{o:[-61,FL,-57.5]}};
export const toWorld=(z,[x,y,w])=>{const {o,flip}=ZONES[z],s=flip?-1:1;return [o[0]+s*x,o[1]+y,o[2]+s*w];};
export const toLocal=(z,p)=>{const {o,flip}=ZONES[z],s=flip?-1:1;return {x:s*(p.x-o[0]),y:p.y-o[1],z:s*(p.z-o[2])};};
export const CON={x:32.4,z0:-44.4,z1:-28.2,h:7};   // the concourse
export const PIT=[-89.7,-32.4,-83.7,-31.3];        // the deep sea hall goes below the ground here
export const LEVEL=[0,-5,-10,-15];                 // its four floors
export const YARD=[-17.5,-3,26.2,36];              // the playground
export const inBox=(x,z,b,m=0)=>x>b[0]-m&&x<b[1]+m&&z>b[2]-m&&z<b[3]+m;
// paved ground the halls stand on, at floor level
export const CAMPUS=[[-CON.x,CON.x,CON.z0,-28],[32.4,99,-96,-30],[-34,32.4,-140,CON.z0],[-94,-32.4,-88,-27.5]];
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
  pond:S('isle',[24.5,G0,31.9,0],[24.5,34.6])
};
// gold rings: where each mini-game is played. The exhibit it uses is the one with the same name
export const PLAY={seesaw:['isle',[-4.4,G0,32]],sonar:['sea',[-10.7,0,20.2]],ballast:['sea',[2.8,-5,14.2]],lander:['launch',[19,0,46.5]]};
// lost things to find: id, hall, [x, height of the floor, z]
export const FINDS=[['tag1','hangar',[0,FY,rowZ(15)]],['tag2','hangar',[-20,0,22]],['tag3','hangar',[20,0,-24]],
  ['patch1','launch',[-28,0,-16]],['patch2','launch',[15,0,-26.5]],['patch3','launch',[27,0,41]],
  ['bottle1','sea',[-20.5,0,-18]],['bottle2','sea',[20.5,-5,18.5]],['bottle3','sea',[-20,-10,-15]],['bottle4','sea',[19.5,-15,19]]];
// people who give out the quests
export const GUIDES={isle:[3.6,16.6],hangar:[21.8,-13.5],launch:[4.2,47],sea:[22.5,17]};
// lifts: x and z of the shaft, and the floors they stop at
export const LIFTS=[{zone:'launch',x:10.4,z:0,stops:[['Ground',0],['Crew capsule',26]]},{zone:'sea',x:17,z:-16,stops:[['Dock',0],['Sunlit reef',-5],['Twilight zone',-10],['Deep sea',-15]]}];
