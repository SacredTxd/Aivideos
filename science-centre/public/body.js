// The human body hall: a giant lying on their back beside the sea, with their head turned to the island.
// Visitors walk in through the mouth, down the gullet to the stomach and the intestine, through the diaphragm
// to the lungs and heart, then up the windpipe to the brain and out again. Rooms are in places.js.
import {carve,puff,inPuff} from './rooms.js';
const HEAD=[0,-20,11.5,7.4,8.6],TORSO=[0,7,16,9.4,19.5],NECK=[0,-11.8,8.6,5.8,1.6];
export function buildBody(k,B,O){ // B is the inside, O the outside
  const {T,S,mat4,round,solid,rng}=k,lo=S.look===0,rnd=rng(12),skin='#b9835f',shirt='#2f8f8a',shorts='#2c4a6e';
  /* outside */
  const p=(cls,col,a,b,c,n,x,y,z,ry=0,skip)=>O.add(cls,col,puff(T,a,b,c,n,lo?skip===mouth?40:18:40,lo?skip===mouth?20:9:20,skip),mat4(x,y,z,ry));
  const mouth=(x,y,z)=>x<0&&y<4.1&&Math.abs(z-3)<1.9;
  p('matte',skin,HEAD[2],HEAD[3],HEAD[4],3.6,HEAD[0],0,HEAD[1],0,mouth);p('matte',skin,NECK[2],NECK[3],NECK[4],3,NECK[0],0,NECK[1]);p('matte',shirt,TORSO[2],TORSO[3],TORSO[4],4,TORSO[0],0,TORSO[1]);
  // hair, ear, nose, closed eye and eyebrow. The face looks west
  p('matte','#33241c',11.9,7.7,5.2,3.4,.5,.2,-24.6,0,(x,y,z)=>z>4.1);p('matte',skin,1.5,.95,1.9,2.2,-11.3,3.7,-20.9);for(const q of [-.62,.62])p('matte',skin,.75,.6,.7,2,-11.8,3.7+q,-19.6);
  for(const y of [1.5,5.9]){O.add('matte','#f4f0e8',new T.SphereGeometry(1,lo?10:20,lo?8:14),mat4(-10.95,y,-22.3,0,0,0,[.55,.82,.95]));O.add('matte','#4a2d1b',new T.SphereGeometry(1,lo?8:16,lo?6:12),mat4(-11.35,y,-22.3,0,0,0,[.24,.42,.42]));O.add('matte','#33241c',new T.CapsuleGeometry(.2,1.5,3,8),mat4(-11.2,y,-24));O.add('matte',skin,new T.SphereGeometry(1.04,lo?10:20,lo?6:10,0,Math.PI*2,0,1.45),mat4(-10.98,y,-22.35,0,-Math.PI/2+.25,0,[.6,1.02,.88]));}
  p('matte',skin,1.4,.9,1.9,2.4,1.4,7.4,-19.5);O.add('matte','#96603f',new T.TorusGeometry(.8,.2,6,16),mat4(1.4,8.2,-19.5,0,Math.PI/2,0,[1,1.4,1]));
  // lips and teeth round the way in
  const lip=new T.Shape();lip.moveTo(-1.5,0);lip.lineTo(-2.3,0);lip.quadraticCurveTo(-2.75,2.2,-1.7,3.9);lip.quadraticCurveTo(0,5,1.7,3.9);lip.quadraticCurveTo(2.75,2.2,2.3,0);lip.lineTo(1.5,0);for(const q of [[1.5,2.6],[1.1,3.3],[.5,3.55],[-.5,3.55],[-1.1,3.3],[-1.5,2.6]])lip.lineTo(...q);
  O.add('gloss','#b5545a',new T.ExtrudeGeometry(lip,{depth:.9,bevelEnabled:!lo,bevelSize:.18,bevelThickness:.2,bevelSegments:3,curveSegments:lo?10:24}),mat4(-12.15,0,-17,Math.PI/2));
  // sleeves, arms and hands, then shorts, legs and shoes
  for(const s of [-1,1]){const cap=(cls,c,r,l,x,y,z)=>O.add(cls,c,new T.CapsuleGeometry(r,l,lo?3:8,lo?9:22),mat4(x,y,z,0,Math.PI/2));cap('matte',shirt,3.6,6,s*18,2.2,-1);cap('matte',skin,2.6,15,s*18.9,1.8,11);O.add('matte',skin,new T.SphereGeometry(2.3,lo?9:20,lo?7:14),mat4(s*19,1.5,22.4,0,0,0,[.8,.7,1.35]));for(let i=0;i<4;i++)O.add('matte',skin,new T.CapsuleGeometry(.52,2.2,3,lo?6:10),mat4(s*(17.6+i*.95),1.1,25.3,0,Math.PI/2));
    cap('matte',shorts,5.2,6,s*7,3,31.6);cap('matte',skin,3.6,16,s*7.2,2.4,38);p('matte','#e8e4da',3.2,5,3.4,3,s*7.4,1.6,50);p('matte','#c9483a',3.3,1.2,3.6,3,s*7.4,.4,50.1);
    solid(s>0?15.2:-22,s>0?22:-15.2,-7,26,-1,4.6);solid(s*7-4.6,s*7+4.6,25,54,-1,5.2);}
  p('matte',shorts,14.5,7.8,6,3.6,0,0,25,0,(x,y,z)=>z<1.2);solid(-14,14,25,30,-1,7);
  /* inside */
  const flesh=(w,f,c)=>({wall:w,floor:f,ceil:c||w,cls:'gloss',fcls:'matte'});
  carve(k,B,'body',{lip:flesh('#a94b52','#b96a6a'),mouth:flesh('#b85a5c','#c97f78','#a54d52'),gullet:flesh('#b7615a','#a8564f'),stomach:flesh('#a34a45','#b7675a','#8f3f3f'),gut:flesh('#c47862','#b96d58'),chest:flesh('#8d3d47','#a65a58','#75313c'),pipe:flesh('#cf9a90','#c18a80'),brain:flesh('#b98a92','#a87a84','#a57580')},
    {open:[[-14.5,-11.5,-18.5,-15.5]],top:7.4,box:[-17,17,-30,28],solid:(x,z)=>inPuff(x-HEAD[0],z-HEAD[1],HEAD[2],HEAD[4],3.6)||inPuff(x-NECK[0],z-NECK[1],NECK[2],NECK[4],3)||inPuff(x-TORSO[0],z-TORSO[1],TORSO[2],TORSO[4])});
  const hoop=(c,x,y,z,r,t,ry,sc=[1,1,1])=>B.add('gloss',c,new T.TorusGeometry(r,t,lo?5:9,lo?12:26,Math.PI),mat4(x,y,z,ry,0,0,sc));
  // teeth and tongue
  for(const s of [-1,1])for(let i=0;i<5;i++)B.add('gloss','#f3eee0',new T.CapsuleGeometry(.24,.35,3,8),mat4(-8.7+i*.12,.5+i*.72,-17+s*(1.78-i*.05),0,0,0,[.8,1,1.15]));
  B.add('gloss','#cf6f72',puff(T,3.6,.12,1.7,3,20,6),mat4(-5,.02,-17));B.sph('gloss','#b3494f',.42,-5.2,4.3,-13.9,[1,1.7,1]);
  // the gullet: rings of muscle along the way
  for(let i=0;i<3;i++)hoop('#a34d49',-5.25,2.1,-13+i*1.4,1.72,.22,0,[1,1.12,1]);for(let i=0;i<10;i++)hoop('#a34d49',-9.75,2.1,-6.9+i*1.45,1.72,.22,0,[1,1.12,1]);
  // the stomach: long folds in its lining, and a pool of juice in the middle
  for(let i=0;i<11;i++){const x=-11.4+i*1.1;for(let j=0;j<3;j++){B.add('gloss','#944040',new T.CapsuleGeometry(.24,3.4,3,lo?6:10),mat4(x+Math.sin(j*2+i)*.25,5.95,9.2+j*4.8,.1*Math.sin(i+j),Math.PI/2));}}
  for(const x of [-11.95,-.05])for(let i=0;i<9;i++){if(x>-1&&i>4&&i<8)continue;B.add('gloss','#8f3d3d',new T.CapsuleGeometry(.26,3.6,3,lo?6:10),mat4(x,3.2,8+i*1.62,0,.12*Math.sin(i*2)));}
  B.add('gloss','#c9a43f',new T.CylinderGeometry(1.9,1.9,.05,lo?14:36),mat4(-6,.03,12.6,0,0,0,[1.25,1,.8]));for(let i=0;i<9;i++)B.sph('gloss','#dcbf62',.12+rnd()*.14,-6+(rnd()-.5)*3.4,.08,12.6+(rnd()-.5)*2,[1,.5,1]);B.tor('gloss','#8f3d3d',1.9,.16,-6,.05,12.6,0,Math.PI/2,0);round(-6,12.6,1.7,.5);
  // the small intestine: folds round the walls, covered in villi
  for(let i=0;i<9;i++)hoop('#a9573f',6.75,.4,8.7+i*1.55,4.9,.2,0,[1.04,.98,1]);
  const vil=(x,y,z,ry,rz)=>B.add('gloss',rnd()<.5?'#d98f76':'#cf8069',new T.CapsuleGeometry(.09,.36,2,lo?5:8),mat4(x,y,z,ry,0,rz));for(let i=0;i<(lo?70:190);i++){const e=rnd()<.5,z=8.2+rnd()*13.6,y=.3+rnd()*3.6;if(e)vil(11.85,y,z,0,Math.PI/2);else if(z<16.2||z>20.2)vil(1.65,y,z,0,-Math.PI/2);}for(let i=0;i<(lo?20:60);i++)vil(1.8+rnd()*10,.3+rnd()*3.6,8.12+0*rnd(),0,0);
  // the chest: ribs round the room and a large pair of lungs overhead
  for(let i=0;i<5;i++){const z=-6.6+i*2.9;B.add('matte','#e6dcc6',new T.TorusGeometry(9.5,.2,lo?5:8,lo?18:40,Math.PI),mat4(2.25,.3,z,0,0,0,[1.015,.66,1]));}B.box('matte','#e6dcc6',.9,.2,12.6,2.25,6.35,-.7);
  for(const s of [-1,1]){B.add('gloss','#d28a86',puff(T,2.9,.9,4.3,2.6,lo?14:26,lo?7:12),mat4(2.25+s*4.2,5.6,-.9,0,0,s*.12));}for(let i=0;i<5;i++)B.tor('gloss','#e3cfc4',.42,.12,2.25,5.7,-6.6+i*.62);
  // windpipe: rings of stiff cartilage that keep it open
  for(let i=0;i<7;i++)hoop('#eadfd2',4.75,2.05,-13.6+i*.95,1.72,.16,0,[1,1.1,1]);
  // the brain: folds over the ceiling and the far wall
  for(let i=0;i<(lo?30:64);i++){const x=.6+rnd()*8,z=-25.6+rnd()*11;B.add('gloss',rnd()<.5?'#cc97a0':'#bd8590',new T.TorusGeometry(.5+rnd()*.35,.2,lo?4:7,lo?7:12,2.6+rnd()*2),mat4(x,5.45,z,rnd()*6,Math.PI/2,0));}
  for(let i=0;i<(lo?14:30);i++)B.add('gloss',rnd()<.5?'#cc97a0':'#bd8590',new T.TorusGeometry(.45+rnd()*.3,.18,lo?4:7,lo?7:12,2.6+rnd()*2),mat4(.6+rnd()*8,.7+rnd()*4,-25.95));
  // light set into the walls, and the names of the rooms
  for(const [x,z] of [[-5,-17],[-6,14.5],[6.75,15],[2.2,.5],[4.5,-21],[-4.5,-23.4]])B.sph('glow','#ffd9c2',.3,x,x===2.2?6.3:x===6.75?4.95:x===-6?5.95:4.95,z,[1,.35,1]);
  // a sign over each doorway names the room beyond it
  const N=0,E=Math.PI/2,P=(t,x,y,z,ry)=>k.plaque(k.group,t,.6+t.length*.17,.46,[x,y,z],ry,0,'#12444d','#fff');
  P('Gullet',-5.25,4.4,-13.58,2*E);P('Brain',-1.08,3.9,-17.5,-E);P('Stomach',-9.75,3.6,6.4,2*E);P('Gullet',-9.75,4.4,7.08,N);P('Small intestine',-.3,4.2,18.25,-E);P('Stomach',1.75,4.1,18.25,E);
  P('Diaphragm, chest',6.5,4.15,8.3,N);P('Small intestine',6.5,4.1,5.8,2*E);P('Windpipe',4.75,4.5,-7.2,N);P('Brain',4.75,3.55,-13.7,N);P('Windpipe',4.75,4.6,-14.2,2*E);P('Mouth, way out',.1,3.85,-17.5,E);P('Eye',.1,4.6,-23.5,E);
}
