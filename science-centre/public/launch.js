// The Launch pad: rocket, tower, access arm, capsule and flame trench. The rocket stands at 0, 0 and the concourse is to the south (+z).
export const CAPSULE=26;
export const inCapsule=p=>p.y>CAPSULE-.4&&p.y<CAPSULE+2.4&&Math.hypot(p.x,p.z)<2.15;
export function buildLaunch(k,B){
  const {T,S,kc,mk,mat4,prim,Batch,solid,round,group}=k,lo=S.look===0,C=CAPSULE,V2=(...a)=>new T.Vector2(...a);
  // the pad and its markings
  B.cyl('matte','#8f8d86',13,13.6,.12,0,.01,0,0,0,0,lo?20:48);for(const r of [6,12.4])B.add('matte','#d9a520',new T.RingGeometry(r,r+.28,lo?24:64),mat4(0,.08,0,0,-Math.PI/2));
  for(let i=0;i<12;i++){const a=i*Math.PI/6;B.box('matte','#d9a520',.3,.01,2.2,Math.sin(a)*9.2,.08,Math.cos(a)*9.2,a);}
  B.box('matte','#2d3032',5.4,.02,15,0,.085,-9);B.cyl('metal','#5d6568',3.4,3.9,1.1,0,.55,0,0,0,0,lo?12:28);round(0,0,3.9,1.1,-1);
  // the rocket: everything here lifts off together
  const r=new T.Group();group.add(r);k.rocket=r;const b=new Batch(),add=(c,col,g,m)=>b.add(c,col,g,m),lat=(c,col,pts)=>add(c,col,new T.LatheGeometry(pts.map(a=>V2(...a)),lo?12:40),mat4());
  lat('m','white',[[0,2.1],[1.5,2.1],[2.15,3.2],[2.15,23.6]]);lat('m','#30383c',[[2.17,12.6],[2.19,12.6],[2.19,13.5],[2.17,13.5]]);lat('m','red',[[2.17,20.6],[2.2,20.6],[2.2,21.3],[2.17,21.3]]);lat('m','red',[[2.17,4.2],[2.2,4.2],[2.2,5.2],[2.17,5.2]]);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,x=Math.sin(a)*3.05,z=Math.cos(a)*3.05;add('m','white',new T.CylinderGeometry(.85,.85,11,lo?10:24),mat4(x,8.1,z));add('m','red',new T.ConeGeometry(.85,2.2,lo?10:24),mat4(x,14.7,z));add('m','#4b5257',new T.CylinderGeometry(.42,.8,1.3,lo?10:20),mat4(x,2.0,z));}
  add('m','#4b5257',new T.CylinderGeometry(.6,1.25,1.7,lo?12:28),mat4(0,1.45,0));
  // capsule: outer skin, inner lining, floor, with an open hatch on the +x side
  const skin=(R0,R1,y0,y1,col,inn)=>{const g=new T.CylinderGeometry(R1,R0,y1-y0,lo?16:44,1,true,Math.PI/2+.33,Math.PI*2-.66);add(inn?'in':'m',col,g,mat4(0,(y0+y1)/2,0));};
  skin(2.75,2.55,C-.5,C+2.1,'#e4e2da');skin(2.45,2.35,C-.02,C+2.1,'#cfd3cf',1);lat('m','#30383c',[[2.15,23.6],[2.75,C-.5],[2.75,C-.25]]);
  add('m','#e4e2da',new T.CylinderGeometry(1.3,2.55,2.6,lo?16:44,1,true),mat4(0,C+3.4,0));add('in','#b9beba',new T.CylinderGeometry(1.2,2.36,2.5,lo?16:44,1,true),mat4(0,C+3.36,0));for(const y of [0,1])add('m','#e4e2da',new T.CylinderGeometry(2.56,2.56,.02,3,1,true,Math.PI/2-.33,.66),mat4(0,C+2.09+y*.01,0));
  add('m','red',new T.ConeGeometry(1.32,2.4,lo?12:36),mat4(0,C+5.9,0));b.cyl('m','red',.06,.12,2.2,0,C+8,0);b.cyl('m','#4b5257',2.44,2.44,.08,0,C-.04,0,0,0,0,lo?16:44);b.cyl('m','#6b7478',1.2,1.2,.05,0,C+4.6,0);
  b.box('m','#dfe2dc',1.1,.8,2.6,-1.72,C+.4,0);b.box('m','#2f5560',.02,.9,1.5,-2.25,C+1.65,0);
  for(const z of [-1.35,1.35]){b.box('m','#2f5560',.62,.16,.6,.1,C+.4,z);b.box('m','#2f5560',.62,.85,.14,.1,C+.85,z*1.22,0,z>0?.14:-.14);b.box('m','#4b5257',.5,.34,.5,.1,C+.17,z);}
  for(let i=0;i<14;i++){const a=2+i*.17;b.box('m',['#ffbe3d','#58979d','#d8452f','#dfe2dc'][i%4],.03,.08,.08,Math.sin(a)*0-1.99,C+1.35+(i%3)*.14,-.62+i*.095);}
  const skinM=mk({vertexColors:true,rough:.35}),inM=mk({vertexColors:true,rough:.7,side:T.BackSide});const m1=new T.Mesh(b.geo('m'),skinM);m1.castShadow=m1.receiveShadow=true;const m2=new T.Mesh(b.geo('in'),inM);r.add(m1,m2);
  const pt=k.plaque;pt(r,'Lookout Space',7,.95,[0,17.2,2.2],0,0,'','#1d5059').rotation.set(0,0,Math.PI/2);
  // flame, only seen during a launch
  const fl=new T.Group(),mkf=(rad,h,c,o)=>{const m=new T.Mesh(new T.ConeGeometry(rad,h,lo?12:28,1,true).rotateX(Math.PI).translate(0,-h/2,0),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));fl.add(m);return m;};mkf(1.9,15,'#ff8a2a',.6);mkf(1.15,10,'#ffd878',.8);mkf(.6,6,'#ffffff',.9);fl.position.y=1;fl.visible=false;r.add(fl);k.flame=fl;
  const N=lo?26:60,smoke=new T.InstancedMesh(new T.IcosahedronGeometry(1,lo?0:1),mk({color:'#e9e7e2',rough:1,transparent:true,opacity:.9}),N);smoke.frustumCulled=false;smoke.visible=false;group.add(smoke);k.smoke={m:smoke,set(t){smoke.visible=t>0&&t<14;for(let i=0;i<N;i++){const a=i*2.4,s=Math.max(.01,Math.min(1,t*1.2-(i%7)*.08)),d=2+s*(5+i%9)+t*.9;smoke.setMatrixAt(i,mat4(Math.sin(a)*d,.6+(i%4)*.7*s,Math.cos(a)*d,i,0,0,s*(1.1+(i%5)*.35)*Math.max(.01,1-Math.max(0,t-9)/5)));}smoke.instanceMatrix.needsUpdate=true;}};
  // capsule walls to bump into, with a gap at the hatch
  for(let i=0;i<16;i++){const a=i*Math.PI/8;if(Math.cos(a)>.9)continue;round(Math.cos(a)*2.55,Math.sin(a)*2.55,.42,C+2.4,C-.2);}solid(-2.5,2.5,-2.4,2.4,C-.6,C);round(0,0,2.6,C-.6,1);solid(-2.2,-1.15,-1.3,1.3,C,C+.85);for(const z of [-1.4,1.4])solid(-.2,.42,Math.min(z,z*1.25),Math.max(z,z*1.25),C,C+.5);
  // the tower: a steel frame with the lift shaft at x 10.4
  const tx=10.4,H=36,col='#b5463a';for(const x of [-2.1,2.1])for(const z of [-2.1,2.1]){B.box('metal',col,.3,H,.3,tx+x,H/2,z);round(tx+x,z,.25,H);}
  for(let j=0;j<=12;j++){const y=j*3;for(const s of [-2.1,2.1]){B.box('metal',col,4.2,.18,.18,tx,y,s);if(!(s<0&&Math.abs(y-C)<2.9&&y>C))B.box('metal',col,.18,.18,4.2,tx+s,y,0);}if(j<12)for(const s of [-1,1]){B.box('metal','#8a8f90',5.1,.1,.1,tx,y+1.5,s*2.1,0,0,(j%2?1:-1)*.62);if(s>0)B.box('metal','#8a8f90',.1,.1,5.1,tx+2.1,y+1.5,0,0,(j%2?1:-1)*.62);}}
  B.box('metal','#7d8486',4.2,.16,4.2,tx,H,0);B.cyl('metal',col,.1,.2,7,tx,H+3.5,0);B.sph('lamp','lamp',.3,tx,H+7.1,0);
  // top landing around the shaft, then the arm across to the hatch
  B.box('metal','#8d9498',1.0,.12,4.2,tx-1.65,C-.06,0);B.box('metal','#8d9498',5.6,.12,1.5,5.55,C-.06,0);solid(2.3,tx-1.1,-.75,.75,C-.5,C);solid(tx-2.15,tx-1.1,-2.1,2.1,C-.5,C);
  for(const s of [-1,1]){B.box('metal','#d9a520',5.6,.08,.08,5.55,C+1.1,s*.74);B.box('gloss','#dfe2dc',5.6,.7,.05,5.55,C+.4,s*.74);solid(2.7,tx-2.15,Math.min(s*.72,s*.8),Math.max(s*.72,s*.8),C,C+1.3);solid(tx-2.15,tx-1.1,Math.min(s*2.02,s*2.14),Math.max(s*2.02,s*2.14),C,C+1.3);solid(tx-2.2,tx-2.1,s<0?-2.1:.75,s<0?-.75:2.1,C,C+1.3);B.box('metal','#d9a520',.08,1.1,.08,tx-2.15,C+.55,s*.78);B.box('gloss','#dfe2dc',.05,1.1,1.35,tx-2.15,C+.55,s*1.42);}
  // tanks, floodlights and fences
  for(const [x,z,c] of [[-13,-18,'white'],[-13,-25,'white'],[15,-20,'#58979d']]){B.add('gloss',c,new T.CapsuleGeometry(2.1,6,lo?3:8,lo?10:26),mat4(x,3.1,z,0,0,Math.PI/2));for(const s of [-2.5,2.5])B.box('matte','#6b7478',.5,1.6,3,x+s,.8,z);solid(x-5,x+5,z-2.1,z+2.1,0,5);}
  k.plaque(group,'Liquid hydrogen',4.2,.6,[-13,3.1,-15.85],0,0,'','#1d5059');k.plaque(group,'Liquid oxygen',4.2,.6,[15,3.1,-17.85],0,0,'','#ffffff');
  for(const [x,z] of [[-24,24],[24,24],[-24,-24],[24,-24]]){B.cyl('metal','#8a8f90',.12,.22,13,x,6.5,z);B.box('metal','dark',2.6,1,.3,x,13.2,z,Math.atan2(-x,-z));B.box('lamp','lamp',2.4,.8,.05,x-Math.sign(x)*.12,13.2,z-Math.sign(z)*.12,Math.atan2(-x,-z));round(x,z,.3,13);}
  for(let x=-33;x<=31;x+=4)B.cyl('metal','metal',.05,.05,1.3,x,.65,-41,0,0,0,6);for(const y of [.6,1.25])B.box('metal','metal',65,.05,.05,-1,y,-41);solid(-34,33,-42,-40.8,-1,2);for(let z=-41;z<=52;z+=4)B.cyl('metal','metal',.05,.05,1.3,-33.2,.65,z,0,0,0,6);for(const y of [.6,1.25])B.box('metal','metal',.05,.05,94,-33.2,y,5.5);
  // a low rail marks the viewing side of the pad
  for(const [a,b] of [[-14,-2.2],[2.2,14]]){B.box('gloss','#d9a520',b-a,.09,.09,(a+b)/2,1,20);for(let x=a;x<=b;x+=2.95)B.cyl('metal','dark',.05,.06,1,x,.5,20);solid(a,b,19.9,20.1,0,1.05);}
  for(let i=0;i<5;i++)B.sph('leaf',i%2?'leaf':'leaf2',1.1+i%3*.3,-29+(i%2)*2,.7,44-i*8,[1,.8,1]);
}
