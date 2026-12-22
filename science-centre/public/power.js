// The power station: a turbine hall on the south-west shore, with a wind turbine and a pylon outside.
import {carve,casing} from './rooms.js';
export function buildPower(k,B,O){
  const {T,S,mat4,solid,round,ups,mk}=k,lo=S.look===0,E=Math.PI/2;
  casing(O,'wall','#a9765a',[-19.5,19.5,-18,17.5],9.6,['n',-2,2,3.8]);
  // piers, tall windows and a saw-tooth roof
  for(let i=0;i<=8;i++){const x=-19.2+i*4.8;if(Math.abs(x)>2.4||1){if(Math.abs(x)>2.1)O.box('wall','#8f6048',.9,9.6,.4,x,4.8,-18.1);O.box('wall','#8f6048',.9,9.6,.4,x,4.8,17.6);}}
  for(let i=0;i<8;i++){const x=-16.8+i*4.8;for(const s of [-18.04,17.54]){if(s<0&&Math.abs(x)<3){O.box('gloss','#2f4c58',2.6,3.4,.1,x,7,s);continue;}O.box('gloss','#2f4c58',2.6,6.4,.1,x,5,s);O.box('metal','#5d6568',2.7,.1,.16,x,5,s);O.box('metal','#5d6568',.1,6.4,.16,x,5,s);}}
  for(let i=0;i<5;i++){const p=new T.Shape([[-3.8,0],[3.8,0],[3.8,2.6]].map(a=>new T.Vector2(...a)));O.add('matte','roof',new T.ExtrudeGeometry(p,{depth:34,bevelEnabled:false}),mat4(-15.4+i*7.7,9.85,-17.2));}
  O.box('matte','trim',6.4,.4,1.6,0,4.3,-18.5);for(const s of [-1,1]){O.box('metal','#d9a520',.16,4.1,.16,s*2.9,2.05,-19.1);round(s*2.9,-19.1,.16,4.1);}k.osign(15,.7,0,5.1,-18.2,Math.PI);
  // transformers and a pylon beside the forecourt
  for(const x of [12,16.6]){O.box('gloss','#6b7478',2.6,2,1.7,x,1.1,-22.4);for(let i=0;i<6;i++)O.box('gloss','#59636a',.12,1.7,2.1,x-1+i*.4,1.1,-22.4);for(const q of [-.7,0,.7]){O.cyl('gloss','#7a3f2a',.09,.14,.9,x+q,2.5,-22.4);O.sph('metal','metal',.1,x+q,3,-22.4);}solid(x-1.3,x+1.3,-23.4,-21.4,-1,2.1);}
  const py=(x,z)=>{for(const a of [-1,1])for(const b of [-1,1])O.add('metal','#8a9296',new T.CylinderGeometry(.06,.1,13,5),mat4(x+a*.75,6.5,z+b*.75,0,b*-.085,a*.085));for(let i=0;i<5;i++){const y=1+i*2.4,w=1.35-y*.095;for(const s of [-1,1]){O.box('metal','#8a9296',w*2,.07,.07,x,y,z+s*w);O.box('metal','#8a9296',.07,.07,w*2,x+s*w,y,z);}}for(const [y,w] of [[9.6,3],[11.4,2.4]]){O.box('metal','#8a9296',w*2,.12,.12,x,y,z);for(const s of [-1,1])O.cyl('gloss','#7a3f2a',.07,.07,.6,x+s*w,y-.35,z);}round(x,z,1.1,12);};py(20,-22.4);
  /* inside */
  carve(k,B,'power',{works:{wall:'#b98f74',floor:'#8b8f88',ceil:'#5f6a6c',skirt:'#3c4a4e'}},{open:[[-3,3,-20,-18]],top:9.6});
  for(let i=-9;i<=9;i++)B.box('matte','#787d76',.05,.006,34,i*2,.006,0);for(let i=0;i<7;i++)B.box('metal','#59636a',.3,.6,34,-16.5+i*5.5,8.7,0);
  for(let i=0;i<8;i++)for(const s of [-1,1])B.box('glow','#cfe4ea',2.4,3,.03,-16.8+i*4.8,6.4,s*16.97);
  // steam turbine, shaft and generator, running
  const y=1.75,z=0;B.box('matte','#59636a',14.6,.5,3.2,.4,.25,z);solid(-6.9,7.7,-1.6,1.6,0,3.1);const cas=[[-6,1.0],[-4.6,1.0],[-4.4,1.35],[-3.2,1.35],[-3,1.7],[-1.4,1.7]];for(let i=0;i<cas.length;i+=2){const [a,r]=cas[i],[b]=cas[i+1];B.cyl('gloss','#3f7f88',r,r,b-a,(a+b)/2,y,z,0,0,E,lo?14:32);for(const x of [a,b])B.cyl('metal','#8a9296',r+.12,r+.12,.12,x,y,z,0,0,E,lo?14:32);}
  B.cyl('gloss','#d9a520',1.5,1.5,3.6,4.2,y,z,0,0,E,lo?14:32);for(let i=0;i<9;i++)B.box('gloss','#b98a1c',.08,3.2,2.2,2.6+i*.4,y,z);B.box('gloss','#6b7478',1.2,1.1,1.4,6.6,1.05,z);for(const x of [-6.6,.4,1.6])B.box('gloss','#6b7478',.5,1.5,1.2,x,.95,z);
  const sh=new T.Group();sh.position.set(.4,y,z);k.group.add(sh);const b=new k.Batch();b.cyl('m','#c3c9cc',.24,.24,3.6,0,0,0,0,0,E);for(let i=0;i<4;i++)b.box('m','red',2.2,.05,.06,0,Math.cos(i*E)*.25,Math.sin(i*E)*.25,0,-i*E);const sm=new T.Mesh(b.geo('m'),mk({vertexColors:true,rough:.35}));sh.add(sm);ups.push((t,dt)=>{sh.rotation.x+=dt*7;});
  for(const [q,x] of [[-1,-5.2],[1,-2.2]]){B.cyl('gloss','#c9cfcd',.36,.36,3.4,x,4.4,z+q*.3);B.cyl('gloss','#c9cfcd',.36,.36,15,x,6.1,z+q*7.5,0,E);B.sph('gloss','#c9cfcd',.37,x,6.1,z+q*.3);}
  for(const [t,x] of [['Steam turbine',-3.6],['Generator',4.3]])for(const s of [-1,1])k.plaque(k.group,t,2.4,.5,[x,.27,z+s*1.64],s>0?0:Math.PI,0,'#12444d','#fff');
  for(let i=0;i<7;i++)for(const s of [-1,1])B.cyl('metal','#d9a520',.03,.03,1,-6.9+i*2.43,.5,s*2.1,0,0,0,6);for(const s of [-1,1]){B.box('metal','#d9a520',14.7,.06,.06,.4,1,s*2.1);solid(-7,7.8,s*2.1-.06,s*2.1+.06,0,1.1);}
  // yellow lines to walk by, and cabinets along the walls
  for(const q of [-9.6,9.6])B.box('gloss','#d9a520',30,.01,.12,0,.012,q);
  for(const [x,zz,r] of [[-4.6,-16.5,0],[4.9,-16.5,0],[-17.5,-10,E],[-17.5,10.6,E],[-13.4,16.5,2*E],[14.4,16.5,2*E],[1.8,16.5,2*E]]){const w=2.2,g=mat4(x,0,zz,r);B.base=g;B.box('gloss','#6f8a8c',w,2.2,.8,0,1.1,0);for(let i=0;i<4;i++)B.box('glow',['#2fd67b','#ffbe3d','#ff6a4a','#9fd8ff'][i],.12,.12,.02,-.7+i*.3,1.8,.41);for(let i=0;i<2;i++){B.cyl('gloss','white',.2,.2,.04,-.45+i*.9,1.25,.41,0,E);B.box('gloss','red',.02,.16,.02,-.45+i*.9,1.32,.44,0,0,.5-i);}B.base=null;const f=r===0||r===2*E;solid(x-(f?1.1:.5),x+(f?1.1:.5),zz-(f?.5:1.1),zz+(f?.5:1.1),0,2.3);}
}
