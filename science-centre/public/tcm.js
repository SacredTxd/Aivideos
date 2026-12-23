// The Chinese medicine hall: a courtyard house beside the herb garden, with a moon gate, a wall of herb drawers
// and a community 八段锦 class in front of a mirror. Rooms are in places.js.
import {carve,casing} from './rooms.js';
import {ZONES} from './places.js';
import {puppet} from './puppet.js';
import {poseAt,TOTAL,blend,NEUTRAL} from './moves.js';
const RED='#9c2f26',DARK='#4a2f22',TILE='#46525a',RIDGE='#5f6d72',GOLD='#d9a83a',LIME='#f1ede2';
// where the class stands, in the hall's coordinates. They face the mirror on the north wall
export const CLASS={x:-5,z:-3.6,gap:.8};
export function buildTcm(k,B,O){
  const {T,S,mat4,solid,round,ups,mk}=k,lo=S.look===0,E=Math.PI/2;
  casing(O,'wall',LIME,[-11.5,8.6,-10,10],5.2,['e',-1.75,1.75,3.4]);
  roof(T,O,[-12.8,11.1,-11.3,11.3],5.32,4.3,lo,mat4);
  // the front: red columns, beams, brackets, lattice windows and lanterns
  O.box('matte','tile',2.5,.12,21,9.85,.03,0);for(let i=0;i<6;i++){const z=-9.4+i*3.76;O.cyl('gloss',RED,.17,.17,4.75,10.4,2.45,z,0,0,0,lo?8:18);O.cyl('matte','#8f8b80',.25,.3,.2,10.4,.16,z,0,0,0,lo?8:18);round(10.4,z,.24,5);O.box('matte',DARK,1.9,.2,.2,9.5,4.75,z);for(const s of [-1,1])O.box('matte','#3f6d63',.22,.18,.7,10.4,4.52,z+s*.42,0,s*.35);}
  O.box('gloss',RED,.24,.34,19.2,10.4,4.98,0);O.box('matte','#3f6d63',.26,.14,19.2,10.4,4.74,0);
  const lattice=(x,y,z,w,h,ry=0)=>{const c=Math.cos(ry),n=Math.sin(ry),p=(a,b,W,H,d=.06)=>O.box('matte',DARK,W,H,d,x+a*c,y+b,z-a*n,ry);O.box('gloss','#d8cfae',w,h,.03,x,y,z,ry);p(0,h/2,w+.12,.12,.12);p(0,-h/2,w+.12,.12,.12);p(w/2,0,.12,h,.12);p(-w/2,0,.12,h,.12);for(let i=1;i<6;i++)p(-w/2+w*i/6,0,.045,h);for(let i=1;i<5;i++)p(0,-h/2+h*i/5,w,.045);};
  for(const z of [-7.5,-4.1,4.1,7.5])lattice(8.66,2.35,z,2.5,2.3,E);for(const s of [-1,1])for(const x of [-8,-3.5,1,5.5])lattice(x,2.6,s*10.04,2.4,2,0);
  for(const s of [-1,1]){O.box('gloss',RED,.16,3.5,.22,8.72,1.75,s*1.85);O.sph('glow','#ff6a3a',.32,9.6,3.75,s*2.6,[1,.86,1]);for(const q of [-.27,.27])O.cyl('gloss',GOLD,.15,.15,.06,9.6,3.75+q,s*2.6);O.cyl('matte',GOLD,.02,.02,.5,9.6,4.3,s*2.6);O.cyl('matte',RED,.035,.02,.34,9.6,3.3,s*2.6);}
  O.box('gloss',RED,.16,.26,3.9,8.72,3.55,0);k.osign(16,.72,8.8,4.22,0,E);k.osign(17,.44,14.86,3.5,0,E);
  // the courtyard wall with its moon gate
  const gate=new T.Shape([[-8,0],[-1.05,0],[-1.05,.35]].map(a=>new T.Vector2(...a)));gate.absarc(0,1.62,1.65,Math.PI+.876,-.876,true);for(const p of [[1.05,0],[8,0],[8,3],[-8,3],[-8,0]])gate.lineTo(...p);
  O.add('wall',LIME,new T.ExtrudeGeometry(gate,{depth:.4,bevelEnabled:false,curveSegments:lo?14:40}),mat4(14.4,0,0,E));O.add('matte','#7d8a86',new T.TorusGeometry(1.68,.09,lo?5:8,lo?18:48,Math.PI+1.752),mat4(14.6,1.62,0,E,0,-.876));for(const s of [-1,1]){solid(14.3,14.9,s<0?-8:1.1,s<0?-1.1:8,-1,3.2);solid(14.3,14.9,Math.min(s*.8,s*1.1),Math.max(s*.8,s*1.1),2.6,3.2);}
  for(let i=0;i<(lo?20:54);i++){const n=lo?20:54,z=-8+16*(i+.5)/n;O.cyl('matte',TILE,.075,.075,.9,14.6,3.14,z,0,0,E,lo?5:8);}O.box('matte',RIDGE,.2,.2,16.3,14.6,3.24,0);O.box('matte',TILE,.95,.07,16.2,14.6,3.05,0);
  // side walls of the courtyard, bamboo and pots of herbs
  for(const s of [-1,1]){O.box('wall',LIME,4,1.5,.3,12.5,.75,s*8.6);O.box('matte',TILE,4.1,.1,.6,12.5,1.54,s*8.6);solid(10.6,14.5,s*8.6-.2,s*8.6+.2,-1,1.7);
    O.box('matte','soil',3,.24,1.1,12.7,.1,s*7.6);solid(11.2,14.3,Math.min(s*7,s*8.4),Math.max(s*7,s*8.4),-1,1.2);for(let i=0;i<(lo?9:18);i++){const x=11.5+(i*.618%1)*2.5,z=s*(7.3+(i*.37%1)*.7),h=2.6+(i*.53%1)*1.3,t=((i*.7%1)-.5)*.1;O.cyl('leaf','#6f8f3c',.03,.04,h,x,h/2,z,0,t,t,5);for(let j=0;j<(lo?3:4);j++)O.add('leaf',j%2?'leaf2':'#7fa045',new T.SphereGeometry(lo?.2:.25,6,4),mat4(x+Math.sin(j*2.4+i)*.26,h*(.52+j*.12),z+Math.cos(j*2.4+i)*.26,i+j*2.1,.4,0,[1.5,.22,.55]));}
    for(let i=0;i<2;i++){const x=11.8+i*1.5,z=s*3.4;O.cyl('gloss',i?'#2f5f96':'#b8b2a0',.34,.25,.5,x,.3,z,0,0,0,lo?8:20);O.sph('leaf',i?'mint':'leaf2',.36,x,.74,z,[1,.8,1]);round(x,z,.36,1);if(!lo)for(let j=0;j<8;j++)O.add('leaf',i?'mari':'white',new T.SphereGeometry(.055,7,5),mat4(x+Math.sin(j*.8)*.24,.92+(j%3)*.05,z+Math.cos(j*.8)*.24));}}

  /* inside */
  carve(k,B,'tcm',{hall:{wall:'#ece5d5',floor:'#a08c70',ceil:'#6b4a35',skirt:DARK}},{open:[[8.5,12,-11,11]],top:5.4,margin:.5});
  for(let i=0;i<9;i++)B.box('matte',DARK,.03,.005,19,3.2+i*.6,.004,0);for(let i=0;i<=8;i++)B.box('matte','#8a7860',19,.005,.03,-1.5,.004,-9.5+i*2.4);
  for(let i=0;i<6;i++)B.box('matte',DARK,.26,.34,19,-9.6+i*3.4,4.84,0);for(const z of [-5,0,5])B.box('matte',DARK,19,.2,.2,-1.5,4.62,z);
  for(const [x,z] of [[-10.7,0],[1.6,.1],[7.7,-9.2],[7.7,9.2],[-10.7,9.2],[-10.7,-9.2],[1.6,-9.2]]){B.cyl('gloss',RED,.16,.16,5,x,2.5,z,0,0,0,lo?8:16);round(x,z,.2,5);}
  for(const s of [-1,1])B.box('matte','#c9b48e',.05,1,s<0?7.6:7.6,7.96,.6,s*5.7);
  // the wall of a hundred drawers. The names are drawn on one clear sheet in front of the drawers
  const W=8.6,NX=16,NY=7,X0=-8.4,Y0=.85,dw=W/NX,dh=.32;B.box('matte','#5a3524',W+.3,Y0-.04,.62,X0+W/2,(Y0-.04)/2,9.2);B.box('gloss','#6f4029',W+.2,NY*dh+.12,.4,X0+W/2,Y0+NY*dh/2,9.3);B.box('gloss','#5a3524',W+.5,.14,.66,X0+W/2,Y0+NY*dh+.12,9.2);solid(X0-.2,X0+W+.2,8.85,9.5,0,3.4);
  for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){B.box('gloss',(i+j)%3?'#8a5434':'#7d4a2d',dw-.05,dh-.045,.05,X0+(i+.5)*dw,Y0+(j+.5)*dh+.04,9.08);if(!lo)B.add('metal',GOLD,new T.TorusGeometry(.03,.007,4,10),mat4(X0+(i+.5)*dw,Y0+(j+.5)*dh-.05,9.04));}
  const HERBS='甘草 枸杞 菊花 陈皮 红枣 当归 黄芪 党参 茯苓 山药 薄荷 桂枝 白芍 川芎 麦冬 百合 莲子 芡实 薏仁 金银花 连翘 桔梗 防风 白术 熟地 生姜 肉桂 丁香 八角 决明子 山楂 麦芽 神曲 桑叶 桑椹 杜仲 牛膝 玉竹 沙参 石斛'.split(' ');
  sheet(k,W,NY*dh,[X0+W/2,Y0+NY*dh/2+.04,9.045],Math.PI,(c,w,h)=>{c.textAlign='center';c.textBaseline='middle';const a=w/NX,b=h/NY;for(let i=0;i<NX;i++)for(let j=0;j<NY;j++){const n=HERBS[(i*7+j*11)%HERBS.length];c.fillStyle='#f3e6c4';c.fillRect((i+.2)*a,(j+.1)*b,a*.6,b*.36);c.fillStyle='#3a2418';c.font=`600 ${b*(n.length>2?.24:.3)}px ${SONG}`;c.fillText(n,(i+.5)*a,(j+.285)*b);}},150);
  // jars and a mortar on top
  for(let i=0;i<9;i++){const x=X0+.6+i*.92;B.cyl('gloss',['#e9e5d8','#2f5f96','#7a4a2d'][i%3],.15,.12,.3,x,3.42,9.15,0,0,0,lo?8:16);B.cyl('matte',RED,.1,.1,.06,x,3.6,9.15,0,0,0,lo?8:12);}
  // a counter by the door, a scroll and the evidence board
  B.box('gloss','#6f4029',.7,1,2.6,7.4,.5,4.2);B.box('gloss','#8a5434',.8,.06,2.7,7.4,1.03,4.2);solid(7,7.8,2.9,5.5,0,1.1);B.cyl('gloss','#e9e5d8',.13,.09,.16,7.4,1.14,3.6);B.cyl('gloss','#2f5f96',.05,.04,.07,7.35,1.1,3.95);
  sheet(k,1.1,2.5,[7.93,2.75,-5.4],-E,(c,w,h)=>{c.fillStyle='#f4ecd8';c.fillRect(0,0,w,h);c.strokeStyle='#8a5434';c.lineWidth=w*.05;c.strokeRect(0,0,w,h);c.fillStyle='#22190f';c.textAlign='center';c.textBaseline='middle';c.font=`600 ${w*.42}px ${SONG}`;[...'望闻问切'].forEach((t,i)=>c.fillText(t,w/2,h*(.14+i*.19)));c.font=`700 ${w*.088}px "Nunito Sans",sans-serif`;c.fillText('Look, listen,',w/2,h*.88);c.fillText('ask, feel the pulse',w/2,h*.93);},150);

  /* the class: a sprung wooden floor, a mirror, fans, a banner and the neighbours */
  B.box('gloss','#b98a56',11,.03,8.7,-5.5,.012,-5.1);for(let i=0;i<=(lo?10:24);i++)B.box('matte','#94683c',11,.004,.02,-5.5,.03,-9.4+i*(8.6/(lo?10:24)));B.box('matte',GOLD,11,.005,.06,-5.5,.031,-.78);
  const mirror=new T.Mesh(new T.PlaneGeometry(9.6,2.5),mk({color:lo?'#a9c4ca':'#dfeef0',rough:.04,metal:lo?.2:.95}));mirror.position.set(-5.4,1.65,-9.44);k.group.add(mirror);for(const x of [-10.2,-7.8,-5.4,-3,-.6])B.box('metal','#8a9296',.05,2.6,.06,x,1.65,-9.43);for(const y of [.36,2.94])B.box('metal','#8a9296',9.7,.07,.08,-5.4,y,-9.43);
  B.cyl('gloss','wood2',.035,.035,9.4,-5.4,1.02,-9.2,0,0,E);solid(-10.3,-.5,-9.5,-9.05,0,1.2);
  sheet(k,7.4,.95,[-5.4,3.75,-9.3],0,(c,w,h)=>{c.fillStyle='#b3261e';c.fillRect(0,0,w,h);c.fillStyle='#ffd98a';c.textAlign='center';c.textBaseline='middle';c.font=`700 ${h*.5}px ${SONG}`;c.fillText('八段锦社区晨练班',w/2,h*.36);c.font=`700 ${h*.2}px "Nunito Sans",sans-serif`;c.fillText('Community Baduanjin class · every morning · all ages welcome',w/2,h*.8);},170);
  // a loudspeaker on wheels, water bottles, bags and plastic chairs
  B.box('matte','#22292c',.5,.95,.42,-.9,.6,-8.6);B.cyl('gloss','#59636a',.17,.17,.03,-.9,.8,-8.38,0,E);B.cyl('gloss','#59636a',.09,.09,.03,-.9,.42,-8.38,0,E);solid(-1.2,-.6,-8.9,-8.3,0,1.2);
  for(let i=0;i<4;i++){const z=-7.6+i*1.1;B.box('gloss','#c23b2c',.46,.045,.46,-10.4,.46,z);B.box('gloss','#c23b2c',.045,.5,.46,-10.62,.72,z);for(const a of [-.19,.19])for(const b of [-.19,.19])B.box('gloss','#a83226',.045,.45,.045,-10.4+a,.23,z+b);if(i%2){B.cyl('gloss','#3f9fc9',.045,.045,.24,-10.35,.6,z,0,0,0,8);B.cyl('gloss','white',.03,.03,.04,-10.35,.74,z,0,0,0,8);}else B.box('matte',['#2a7770','#bd8f2f'][i/2],.28,.26,.2,-10.4,.62,z);}solid(-10.7,-10.1,-7.9,-4,0,1);
  const fans=[[-8.2,-5],[-2.8,-5]].map(([x,z])=>{const g=new T.Group(),b=new k.Batch();b.cyl('m','#d9d4c6',.05,.05,.7,0,.35,0);b.cyl('m','#d9d4c6',.16,.16,.14,0,0,0);for(let i=0;i<4;i++)b.box('m','#8a5434',1.1,.02,.2,Math.cos(i*E)*.65,-.02,-Math.sin(i*E)*.65,i*E,.14);const m=new T.Mesh(b.geo('m'),mk({vertexColors:true}));g.add(m);g.position.set(x,4.0,z);k.group.add(g);return g;});ups.push((t,dt)=>{for(const f of fans)f.rotation.y+=dt*3;});

  // everyone wears the class T-shirt. The teacher faces the mirror, as in a real class, so the student sees everyone from the front
  const shirt={outfit:3,topCol:0,botCol:9,bare:1},who=[{skin:2,hair:5,hairCol:6,glasses:1,...shirt,topCol:4},{skin:1,hair:2,hairCol:6,...shirt},{skin:3,hair:0,hairCol:6,glasses:1,...shirt,botCol:6},{skin:4,hair:0,hairCol:0,head:1,headCol:10,...shirt},{skin:2,hair:6,hairCol:6,...shirt,botCol:11}];
  const seat=[[-CLASS.gap,0],[-1.75,-1.75],[-.05,-1.9],[1.7,-1.7],[2.5,-.55]],g=new T.Group();g.position.set(CLASS.x,.03,CLASS.z);g.rotation.y=Math.PI;k.group.add(g);
  const folk=who.map((a,i)=>{const p=puppet(k,{...k.DEFAULT,...a},{eyes:!i});p.position.set(seat[i][0],0,seat[i][1]);g.add(p);p.q=NEUTRAL;round(CLASS.x-seat[i][0],CLASS.z-seat[i][1],.3,1.7,-.5);return p;});
  // the class practises by itself. During the mini-game the exhibit leads it by setting drive
  const troupe=k.troupe={g,teacher:folk[0],folk,t:3,drive:null,lead(q,dt){folk.forEach((p,i)=>{p.q=i?blend(p.q,blend(NEUTRAL,q,.94-i*.03),1-Math.exp(-dt*(5.5-i*.7))):q;p.set(p.q);});}};
  // from the garden the class is out of sight, so it is not drawn
  const spot=[ZONES.tcm.o[0]+CLASS.x,0,ZONES.tcm.o[2]+CLASS.z];ups.push((t,dt)=>{g.visible=!!troupe.drive||Math.hypot(k.cam.position.x-spot[0],k.cam.position.z-spot[2])<18;if(troupe.drive||!g.visible)return;troupe.t=(troupe.t+dt)%(TOTAL+2);troupe.lead(poseAt(troupe.t),dt);});
}
export const SONG='"Noto Serif SC","Songti SC",STSong,SimSun,"Noto Serif CJK SC",serif';
// a drawing on a flat sheet. fn(ctx, width, height)
export function sheet(k,w,h,[x,y,z],ry,fn,q=200){
  const {T}=k,c=document.createElement('canvas');const s=Math.min(q,2048/w);c.width=Math.round(w*s);c.height=Math.round(h*s);const X=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;fn(X,c.width,c.height);
  const m=new T.Mesh(new T.PlaneGeometry(w,h),k.mk({color:'#ffffff',map:t,rough:.7,transparent:true,alphaTest:.1}));m.position.set(x,y,z);m.rotation.y=ry;k.group.add(m);return m;
}
// a hipped roof with a hollow curve and corners that sweep up. The ridge runs along z
function roof(T,O,[x0,x1,z0,z1],y0,H,lo,mat4){
  const cx=(x0+x1)/2,cz=(z0+z1)/2,A=(x1-x0)/2,C=(z1-z0)/2,R=C*.42,NS=lo?5:9,NU=lo?8:22,ax=s=>A*(1-s)+.12*s,cz2=s=>C+(R-C)*s,y=(s,c)=>y0+H*(.42*s+.58*s*s)+1.15*(1-s)**3*Math.abs(c)**6;
  const at=(side,c,s)=>{const a=ax(s),d=cz2(s);return side===0?[cx+a,y(s,c),cz-c*d]:side===1?[cx-a,y(s,c),cz+c*d]:side===2?[cx+c*a,y(s,c),cz+d]:[cx-c*a,y(s,c),cz-d];};
  for(let side=0;side<4;side++){const p=[],ix=[];for(let j=0;j<=NS;j++)for(let i=0;i<=NU;i++){const c=-1+2*i/NU;p.push(...at(side,Math.sign(c)*Math.abs(c)**.8,j/NS));}const w=NU+1;for(let j=0;j<NS;j++)for(let i=0;i<NU;i++){const a=j*w+i;ix.push(a,a+1,a+w,a+1,a+w+1,a+w);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();O.add('matte',TILE,g,mat4());
    const under=new T.BufferGeometry(),q=[],iu=[];for(let i=0;i<=NU;i++){const c=-1+2*i/NU,v=at(side,Math.sign(c)*Math.abs(c)**.8,0),m=at(side,c*.88,0);q.push(v[0],v[1]-.12,v[2],cx+(m[0]-cx)*.86,y0-.12,cz+(m[2]-cz)*.86);}for(let i=0;i<NU;i++){const a=i*2;iu.push(a,a+1,a+2,a+1,a+3,a+2);}under.setAttribute('position',new T.Float32BufferAttribute(q,3));under.setIndex(iu);under.computeVertexNormals();O.add('matte','#7a3a28',under,mat4());
    // rows of round tiles run straight up the slope
    const len=side<2?C:A,gap=lo?1.5:.42,n=Math.floor(len/gap),M=lo?3:6,v=[],xi=[];for(let i=-n;i<=n;i++){const c0=i*gap,end=side<2?(Math.abs(c0)<=R?1:(C-Math.abs(c0))/(C-R)):(A-Math.abs(c0))/(A-.12),r=lo?.1:.07;if(end<.04)continue;const b=v.length/3;for(let j=0;j<=M;j++){const s=end*j/M,ex=side<2?cz2(s):ax(s),c=Math.max(-1,Math.min(1,c0/ex)),m=at(side,c,s);for(const [e,h] of [[-r,.0],[0,r*1.25],[r,.0]]){const o=side<2?[0,h,e]:[e,h,0];v.push(m[0]+o[0],m[1]+o[1]+.01,m[2]+o[2]);}}
      for(let j=0;j<M;j++)for(let e=0;e<2;e++){const a=b+j*3+e,f=side===0||side===3?1:0;f?xi.push(a,a+3,a+1,a+1,a+3,a+4):xi.push(a,a+1,a+3,a+1,a+4,a+3);}}
    const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(v,3));rg.setIndex(xi);rg.computeVertexNormals();O.add('matte',RIDGE,rg,mat4());}
  // ridges
  const run=(p,r)=>{const d=new T.Vector3();for(let i=1;i<p.length;i++){const a=new T.Vector3(...p[i-1]),b=new T.Vector3(...p[i]);d.copy(b).sub(a);const l=d.length();O.add('matte',RIDGE,new T.CylinderGeometry(r,r,l+r,lo?5:8),new T.Matrix4().compose(a.add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(1,1,1)));}};
  for(const side of [0,1])for(const c of [-1,1])run(Array.from({length:NS+1},(_,j)=>{const v=at(side,c,j/NS);v[1]+=.1;return v;}),.15);
  const top=y0+H+.12;run([[cx,top+.7,cz-R-.5],[cx,top+.2,cz-R],[cx,top,cz-R+1.2],[cx,top,cz+R-1.2],[cx,top+.2,cz+R],[cx,top+.7,cz+R+.5]],.2);
}
