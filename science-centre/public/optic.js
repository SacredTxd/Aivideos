// Light, sound and waves: a dark hall on the upper floor, west of the museum hall. Visitors come up the wide
// staircase or by lift. Rooms are in places.js.
import {carve,casing} from './rooms.js';
export const SPECTRUM=['#ff3b30','#ff8a1e','#ffd92e','#36d45c','#35a7ff','#4a55f0','#9b4dff'];
export function buildOptic(k,B,O){
  const {T,S,mat4,solid,prim}=k,lo=S.look===0,E=Math.PI/2,W=[-13,13.5,-12,12];
  // outside: a stone wing next to the museum, on a tall base
  O.box('wall','wall',26.4,5.2,24,.2,-2.6,0);solid(W[0],W[1],W[2],W[3],-9,-.02);casing(O,'wall','wall',W,6.4,['e',-8.5,-5.5,2.8]);
  O.box('matte','trim',27.1,.3,24.8,.25,-.1,0);O.box('matte','trim',27,.25,24.7,.2,6.1,0);
  for(let i=0;i<5;i++){const x=-10+i*5;for(const [y,h] of [[-2.7,3],[2.6,3.4]]){O.box('gloss','#1d2f3a',2.2,h,.1,x,y,12.03);O.box('matte','trim',2.6,.18,.3,x,y-h/2-.1,12.1);}}for(let i=0;i<4;i++){const z=-8.4+i*5.6;for(const [y,h] of [[-2.7,3],[2.6,3.4]])O.box('gloss','#1d2f3a',.1,h,2.2,-13.03,y,z);}
  // a glass prism and its colours on the front, over the plaza side
  SPECTRUM.forEach((c,i)=>O.box('gloss',c,.1,.16,11,-12.6+0*i,0,0));
  /* inside */
  carve(k,B,'optic',{dark:{wall:'#262a44',floor:'#1b1d2c',ceil:'#141624',skirt:'#5a4a8c'}},{open:[],top:6.4});
  // a beam of white light crosses the hall, meets a hanging prism and spreads into its colours
  const px=.4,py=4.6,pz=-1.2;B.box('metal','#5d6568',.5,.5,.9,-12,py,pz);B.box('glow','#ffffff',12,.05,.05,-5.6,py,pz);
  const tri=new T.Shape([[-.7,-.5],[.7,-.5],[0,.75]].map(a=>new T.Vector2(...a)));B.add('glass','white',new T.ExtrudeGeometry(tri,{depth:1.4,bevelEnabled:false}),mat4(px,py,pz-.7));for(const x of [-.55,.55])B.cyl('metal','dark',.015,.015,1.6,px+x,5.3,pz,0,0,0,5);
  SPECTRUM.forEach((c,i)=>{const y1=4.2-i*.34,x0=px+.25,x1=12.9,L=Math.hypot(x1-x0,py-y1);B.add('glow',c,prim('b'),mat4((x0+x1)/2,(py+y1)/2,pz,0,0,Math.atan2(y1-py,x1-x0),[L,.05,.05]));B.box('glow',c,.06,.3,1.6,12.95,y1,pz);});
  // coloured strips along the floor and round the walls
  for(const [z,c] of [[-6.2,'#7a5cff'],[6.2,'#7a5cff']])B.box('glow',c,25,.012,.06,.2,.012,z);for(let i=0;i<9;i++)B.cyl('glow',SPECTRUM[i%7],.05,.05,5.4,-12.42,2.9,-10+i*2.5,0,0,0,6);
  for(let i=0;i<8;i++){const x=-11+i*3.2;B.box('matte','#3a3560',.5,5.9,.12,x+1.6,2.95,-11.44);B.box('matte','#3a3560',.5,5.9,.12,x+1.6,2.95,11.44);}
  // a wave made of hanging rods
  for(let i=0;i<28;i++){const x=-11+i*.82,y=4.7+Math.sin(i*.52)*.5;B.cyl('metal','#8a8fc0',.012,.012,6-y,x,(6+y)/2,5.4,0,0,0,5);B.sph('glow',SPECTRUM[Math.floor(i/4)%7],.1,x,y,5.4);}
  const P=(t,x,y,z,ry)=>k.plaque(k.group,t,.6+t.length*.17,.46,[x,y,z],ry,0,'#3a2f6b','#fff');P('Museum hall',12.94,3.3,-7,-E);
}
