// The Aviation hangar: building, airliner, cabin and airfield. The working exhibits are in rigs.js.
// The plane's nose points along +z. The cabin floor is at height FY and the fuselage centre at height CY.
export const FY=3.45,CY=4.3,RO=2.2,RI=2.07,ROW=.92,Z0=-8.6,Z1=12.7,DOOR=[10.3,11.5];
export const HOME=[24,14],GUIDE=[15.5,14.5],START=[21.5,14];
export const inCabin=p=>p.y>FY-.3&&p.y<FY+1&&Math.abs(p.x)<2.05&&p.z>Z0&&p.z<Z1;
const rowZ=i=>-6.9+i*ROW,ROWS=17;
// rows left out to make room for the exhibits, as [side, first row, last row]
const GAPS=[[-1,10,12],[1,6,7],[-1,3,5],[1,12,14]];
export const SPOTS={ // [x, floor height, z, turn] for each exhibit, and where its ring sits
  hole:{at:[-1.12,FY,rowZ(12)-.05,Math.PI],ring:[-1.1,rowZ(10)+.1],r:.5},
  fog:{at:[1.42,FY,rowZ(6)+.46,-Math.PI/2],ring:[.95,rowZ(6)+.46],r:.5},
  mask:{at:[-1.3,FY,rowZ(4),Math.PI/2],ring:[-.42,rowZ(4)],r:.45},
  ears:{at:[1.4,FY,rowZ(13),-Math.PI/2],ring:[.6,rowZ(13)],r:.45},
  wing:{at:[13.6,0,1.4,0],ring:[13.6,4.4]},
  burn:{at:[-9,0,-13.4,0],ring:[-9,-10.4]},
  engine:{at:[-10,0,3.6,-Math.PI/2],ring:[-13.2,3.6]},
  belt:{at:[-19.4,0,-1,-Math.PI/2],ring:[-22,-12]},
  alloy:{at:[15,0,-14,0],ring:[15,-10.6]}};

export function buildHangar(k,B){
  const {T,S,kc,mk,mat4,prim,rng,solid,round,world,ups,Batch,noise}=k,L=S.look,lo=L===0,rnd=rng(21),V2=T.Vector2;
  const geo=(pos,nor,idx,uv)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;};
  // a tube along z through rings [z, radius, centre height, flatten]; angs limits it to a patch
  const loft=(rings,angs,inward,skip)=>{
    const p=[],n=[],ix=[],m=angs.length;rings.forEach(([z,r,y=0,f=1],j)=>{const a=rings[Math.max(0,j-1)],b=rings[Math.min(rings.length-1,j+1)],dz=b[0]-a[0]||1e-3,sl=(b[1]-a[1])/dz;for(const t of angs){const c=Math.cos(t),s=Math.sin(t);p.push(c*r*f,y+s*r,z);const l=Math.hypot(1,sl),q=inward?-1:1;n.push(c/l*q,s/l*q,-sl/l*q);}});
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<m-1;i++){if(skip?.((angs[i]+angs[i+1])/2,(rings[j][0]+rings[j+1][0])/2))continue;const a=j*m+i,b=a+1,c=a+m,d=c+1,fl=(rings[j+1][0]>rings[j][0])!==!!inward;fl?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d);}
    return geo(p,n,ix);};
  const span=(a,b,st)=>{const n=Math.max(1,Math.ceil((b-a)/st));return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n);},full=span(0,Math.PI*2,lo?.55:.18);
  const O=mat4(0,CY,0);

  /* fuselage: outer skin and cabin lining, with real openings for the windows and the door */
  const wy=[.12,.62],dy=[-.85,1.2],zs=new Set([Z0,Z1,...DOOR]),win=[];
  for(let i=0;i<ROWS;i++){const z=rowZ(i)+.1;win.push(z);zs.add(z-.17);zs.add(z+.17);}
  const zl=[...zs].sort((a,b)=>a-b),shell=(r,inward)=>{
    const A=v=>Math.asin(v/r),br=[A(dy[0]),A(wy[0]),A(wy[1]),A(dy[1])],an=[...br,...br.map(a=>Math.PI-a).reverse(),Math.PI*2+br[0]],angs=[];
    for(let i=0;i<an.length-1;i++)angs.push(...span(an[i],an[i+1],lo?.5:.16).slice(0,-1));angs.push(an.at(-1));
    return loft(zl.map(z=>[z,r]),angs,inward,(a,z)=>{const s=Math.sin(a)*r,right=Math.cos(a)>0;if(right&&z>DOOR[0]&&z<DOOR[1]&&s>dy[0]&&s<dy[1])return true;return s>wy[0]&&s<wy[1]&&win.some(w=>Math.abs(w-z)<.15)&&Math.abs(Math.cos(a))>.5;});};
  B.add('gloss','white',shell(RO,false),O);B.add('matte','#ddd8cc',shell(RI,true),O);
  const nose=[[Z1,RO],[14,2.15,-.02],[15.2,1.92,-.1],[16.2,1.5,-.24],[16.9,1.02,-.36],[17.35,.5,-.44],[17.5,.02,-.46]],tail=[[Z0,RO],[-11,2.05,.08],[-13.5,1.62,.42],[-16,1.08,.88],[-18,.6,1.26],[-19,.28,1.45],[-19.1,.02,1.46]];
  B.add('gloss','white',loft(nose,full),O);B.add('gloss','white',loft([...tail].reverse(),full),O);
  const up=(r,d)=>r.map(([z,q,y])=>[z,q+d,y]);
  for(const [a,b] of [[.62,1.02],[1.08,1.5],[1.64,2.06],[2.12,2.52]])B.add('gloss','#15202a',loft(up([[14.75,2.02,-.055],[15.2,1.92,-.1],[15.75,1.71,-.17]],.014),span(a,b,.14)),O);
  // livery stripe under the windows and along the tail
  for(const [a,b] of [[-.3,-.1],[Math.PI+.1,Math.PI+.3]])for(const g of [loft([[Z0,RO+.008],[DOOR[0],RO+.008]],span(a,b,.1)),loft([[DOOR[1],RO+.008],[Z1,RO+.008],[14,2.158,-.02]],span(a,b,.1)),loft(up([...tail.slice(0,5)].reverse(),.01),span(a,b,.1))])if(!(a<0&&0))B.add('gloss','roof',g,O);
  // window surrounds and panes
  const hole=(w,h,r)=>{const p=new T.Path();p.moveTo(-w+r,-h);p.lineTo(w-r,-h);p.quadraticCurveTo(w,-h,w,-h+r);p.lineTo(w,h-r);p.quadraticCurveTo(w,h,w-r,h);p.lineTo(-w+r,h);p.quadraticCurveTo(-w,h,-w,h-r);p.lineTo(-w,-h+r);p.quadraticCurveTo(-w,-h,-w+r,-h);return p;};
  const fr=new T.Shape([[-.23,-.31],[.23,-.31],[.23,.31],[-.23,.31]].map(a=>new V2(...a)));fr.holes.push(hole(.135,.2,.11));const fg=new T.ExtrudeGeometry(fr,{depth:.02,bevelEnabled:false,curveSegments:lo?2:6}),t0=Math.asin(.37/RO),pg=new T.PlaneGeometry(.34,.5);
  for(const s of [-1,1])for(const z of win){if(s>0&&z>DOOR[0]-.3)continue;B.add('matte','#eae6db',fg,mat4(s*2.035,CY+.37,z,-s*Math.PI/2,-t0,0));B.add('gloss','#c9ced0',fg,mat4(s*2.172,CY+.37,z,s*Math.PI/2,-t0,0));B.add('glass','white',pg,mat4(s*2.13,CY+.37,z,s*Math.PI/2,-t0,0));}
  // door frame and the open door
  for(const z of DOOR)B.box('metal','metal',.24,2.05,.06,2.02,FY+1.02,z);B.box('metal','metal',.34,.06,1.26,1.96,FY+2.06,10.9);
  B.add('gloss','white',loft([[DOOR[1]+.08,RO+.09],[DOOR[1]+1.22,RO+.09]],span(Math.asin(dy[0]/RO),Math.asin(dy[1]/RO),.12)),O);B.add('gloss','white',loft([[DOOR[1]+.08,RO+.05],[DOOR[1]+1.22,RO+.05]],span(Math.asin(dy[0]/RO),Math.asin(dy[1]/RO),.12),true),O);

  /* wings, tail and engines */
  const foil=[[1,0],[.8,.05],[.55,.085],[.3,.095],[.12,.075],[.03,.04],[0,0],[.03,-.02],[.15,-.035],[.45,-.035],[.75,-.015]];
  const blade=(sec)=>{const p=[],ix=[],m=foil.length;for(const [x,y,z,c,th] of sec)for(const [u,v] of foil)p.push(x,y+v*c*th,z-u*c);for(let j=0;j<sec.length-1;j++)for(let i=0;i<m;i++){const a=j*m+i,b=j*m+(i+1)%m,c=a+m,d=b+m;ix.push(a,b,c,b,d,c);}for(let i=1;i<m-1;i++)ix.push((sec.length-1)*m,(sec.length-1)*m+i,(sec.length-1)*m+i+1);if(sec.at(-1)[0]<0)for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];const g=geo(p,p.map(()=>0),ix),q=g.toNonIndexed();q.computeVertexNormals();return lo?q:(g.computeVertexNormals(),g);};
  for(const s of [-1,1]){
    B.add('gloss','#dfe2e0',blade([[s*1.3,2.95,5.4,6.6,1],[s*6,3.35,2.6,4.2,.9],[s*12,3.85,-.6,2.7,.8],[s*16.6,4.25,-3.1,1.6,.75]]),mat4());
    B.add('gloss','roof',blade([[s*16.6,4.25,-3.1,1.6,.75],[s*17.05,4.7,-3.7,1.2,.6],[s*17.25,5.9,-4.7,.6,.6]]),mat4());
    B.add('gloss','#dfe2e0',blade([[s*.5,5.25,-14.6,3.1,.8],[s*6.2,5.7,-17.2,1.3,.8]]),mat4());
    const ex=s*5.8,E=mat4(ex,1.95,0);
    B.add('gloss','white',loft([[1.9,.78],[2.6,1.0],[4,1.12],[5.2,1.08],[5.62,.98]].map(r=>r),full),E);B.add('metal','metal',loft([[5.62,.98],[5.74,.93],[5.7,.86],[5.5,.82],[4.9,.84]].reverse(),full),E);
    B.add('metal','metal',new T.TorusGeometry(.92,.06,lo?5:10,lo?14:40),mat4(ex,1.95,5.66));B.add('metal','#565c60',loft([[4.6,.84],[5.5,.83]],full,true),E);
    B.add('metal','#6d6660',loft([[.75,.44],[1.4,.6],[2.3,.68]],full),E);B.add('matte','#15171a',loft([[1.88,.77],[2.2,.7]],full,true),E);B.add('metal','#8a827a',loft([[.1,.03],[.8,.3],[1.4,.36]],full),E);
    B.box('gloss','white',.26,.95,2.9,ex,3.05,2.6,0,.12);
    solid(ex-.95,ex+.95,1.3,5.6,1,3);
    // main wheels
    for(const w of [-.24,.24]){B.cyl('matte','#1d1e20',.52,.52,.3,s*2.7+w,.52,-1.2,0,0,Math.PI/2);B.cyl('metal','metal',.24,.24,.31,s*2.7+w,.52,-1.2,0,0,Math.PI/2);}B.cyl('metal','metal',.09,.11,2.4,s*2.5,1.75,-1.2,0,0,s*-.14);round(s*2.7,-1.2,.55,3);
  }
  for(const w of [-.2,.2])B.cyl('matte','#1d1e20',.36,.36,.2,w,.36,13.4,0,0,Math.PI/2);B.cyl('metal','metal',.07,.08,1.9,0,1.3,13.4);round(0,13.4,.4,2);
  const fin=new T.Shape([[0,0],[-5.2,0],[-6.7,5.2],[-5,5.2],[-1.6,.9]].map(a=>new V2(...a)));B.add('gloss','roof',new T.ExtrudeGeometry(fin,{depth:.22,bevelEnabled:!lo,bevelSize:.05,bevelThickness:.06,bevelSegments:2}),mat4(.11,CY+1.75,-12.4,-Math.PI/2));
  k.plaque(world,'Lookout Air',3.6,.5,[2.115,CY+1.0,7.6],Math.PI/2,-.45,'','#1d5059');k.plaque(world,'Lookout Air',3.6,.5,[-2.115,CY+1.0,7.6],-Math.PI/2,-.45,'','#1d5059');
  k.fans=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*5.8,1.95,4.85);const b=new Batch(),bl=new T.Shape([[-.05,.2],[.05,.2],[.13,.79],[-.09,.79]].map(a=>new V2(...a))),bg=new T.ShapeGeometry(bl).rotateY(.5);for(let i=0;i<(lo?12:22);i++)b.add('m','#aab0b4',bg,mat4(0,0,0,0,0,i*Math.PI*2/(lo?12:22)));b.add('m','#2b3034',new T.CircleGeometry(.83,lo?14:36),mat4(0,0,-.14));b.add('m','#33383c',new T.ConeGeometry(.23,.42,lo?8:24),mat4(0,0,.16,0,Math.PI/2));b.box('m','white',.03,.03,.3,.1,0,.2,0,0,0);
    const me=new T.Mesh(b.geo('m'),mk({vertexColors:true,rough:.35,metal:.7,side:T.DoubleSide}));g.add(me);g.userData.v=s>0?.4:.6;world.add(g);ups.push((t,dt)=>g.rotation.z-=dt*g.userData.v);return g;});

  /* cabin */
  B.box('matte','#3c4a52',3.9,.1,Z1-Z0,0,FY-.05,(Z0+Z1)/2);B.box('matte','#2f5560',.98,.012,Z1-Z0-.6,0,FY+.005,(Z0+Z1)/2);
  for(const s of [-1,1]){ // lockers, reading lights and a cove light
    const c=new T.Shape([[.62,2.0],[1.42,1.72],[1.77,1.88],[1.56,2.24],[1.1,2.44],[.66,2.4]].map(a=>new V2(s*a[0],a[1])));const bays=GAPS.filter(g=>g[0]===s).map(g=>[rowZ(g[1])-.42,rowZ(g[2])+.42]).sort((a,b)=>a[0]-b[0]);let z=Z0+.1;for(const [a,b] of [...bays,[Z0+18.3,0]]){B.add('matte','#e9e5da',new T.ExtrudeGeometry(c,{depth:a-z,bevelEnabled:false}),mat4(0,FY,z));z=b;}
    for(let i=0;i<20;i++){const q=Z0+.4+i*.92;if(!bays.some(b=>q>b[0]-.1&&q<b[1]+.1))B.box('matte','#b9b4a6',.012,.36,.014,s*1.02,FY+1.856,q,0,0,s*-1.24);}
    B.box('glow','#fff3d4',.05,.03,18.2,s*.62,FY+2.42,Z0+9.2);
  }
  B.box('matte','#efece2',1.3,.03,Z1-Z0,0,FY+2.46,(Z0+Z1)/2);
  for(const [z,c] of [[Z1,'#d9d4c6'],[Z0,'#d9d4c6']]){B.add('matte',c,new T.CircleGeometry(RI,lo?14:40),mat4(0,CY,z+(z>0?-.02:.02),z>0?Math.PI:0));B.box('matte','#8fa3a6',.8,1.95,.05,0,FY+.98,z+(z>0?-.05:.05));B.sph('metal','metal',.04,.3,FY+1,z+(z>0?-.1:.1));}
  // galley units at the back, next to the last rows
  for(const s of [-1,1]){B.box('metal','#a9adae',1.0,1.5,.7,s*1.25,FY+.75,Z0+.45);for(let i=0;i<2;i++)for(let j=0;j<3;j++)B.box('metal','#7f8689',.42,.4,.03,s*1.25+(i-.5)*.47,FY+.28+j*.46,Z0+.815);solid(s*1.25-.52,s*1.25+.52,Z0,Z0+.8,FY,FY+1.6);}
  const seat=new Batch(),pad=(w,h,d,r)=>{if(lo)return new T.BoxGeometry(w,h,d);const s=new T.Shape(),a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,Math.PI*1.5);s.absarc(a,-b,r,Math.PI*1.5,Math.PI*2);const g=new T.ExtrudeGeometry(s,{depth:d-.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.025,bevelSegments:1,curveSegments:2});g.translate(0,0,-(d-.05)/2);return g;};
  seat.add('m','#27545f',pad(.48,.14,.46,.05),mat4(0,.42,.04));seat.add('m','#27545f',pad(.47,.68,.12,.09),mat4(0,.8,-.23,0,-.13));seat.add('m','#e4dfd2',pad(.3,.17,.05,.04),mat4(0,1.08,-.19,0,-.13));seat.box('m','#1c2226',.36,.3,.02,0,.72,-.335,0,-.13);
  for(const s of [-1,1]){seat.box('m','#2a2f33',.05,.05,.42,s*.262,.62,.0);seat.box('m','#2a2f33',.04,.2,.05,s*.262,.52,-.14);}seat.box('m','#777d80',.4,.04,.4,0,.32,.02);for(const x of [-.18,.18])seat.box('m','#777d80',.04,.32,.3,x,.16,.02);
  const sg=seat.geo('m'),at=[];for(let i=0;i<ROWS;i++)for(const s of [-1,1]){if(GAPS.some(g=>g[0]===s&&i>=g[1]&&i<=g[2]))continue;for(const x of [.86,1.4])at.push([s*x,rowZ(i)]);solid(s>0?.63:-1.75,s>0?1.75:-.63,rowZ(i)-.3,rowZ(i)+.26,FY,FY+1.15);}
  const im=new T.InstancedMesh(sg,mk({vertexColors:true,rough:.9}),at.length);at.forEach(([x,z],i)=>im.setMatrixAt(i,mat4(x,FY,z)));im.receiveShadow=true;world.add(im);k.seat=sg;
  solid(-1.95,1.95,Z0,Z1,2.3,FY);for(const s of [-1,1]){const z=s>0?[[Z0,DOOR[0]],[DOOR[1],Z1]]:[[Z0,Z1]];for(const [a,b] of z)solid(s>0?1.86:-2.25,s>0?2.25:-1.86,a,b,FY-.4,6.2);}
  solid(-1.9,1.9,Z1-.05,Z1+3,2.6,6.2);solid(-1.9,1.9,Z0-6,Z0+.05,3.3,6.4);solid(-1.6,1.6,Z0,Z1,FY+2.3,6.5);

  /* airstairs */
  const n=14,rise=FY/n;for(let i=0;i<n;i++){const x=2.72+i*.4,y=FY-i*rise;B.box('metal','#8d9498',.42,.05,1.2,x+.2,y-.03,10.9);B.box('metal','yellow',.03,.055,1.2,x+.4,y-.029,10.9);solid(x,x+.4,10.3,11.5,Math.max(0,y-1),y);}
  B.box('metal','#8d9498',.75,.06,1.3,2.42,FY-.03,10.9);solid(2,2.72,10.25,11.55,FY-.6,FY);
  const ang=Math.atan2(FY,5.6),len=Math.hypot(FY,5.6);for(const z of [10.22,11.58]){B.box('gloss','white',len,.5,.06,5.5,FY/2-.12,z,0,0,-ang);B.cyl('metal','metal',.03,.03,len,5.5,FY/2+.95,z,0,0,Math.PI/2-ang);for(let i=0;i<=5;i++)B.cyl('metal','metal',.022,.022,.95,2.72+i*1.1,FY-i*1.1*FY/5.6+.47,z);for(let i=0;i<7;i++){const x=2.7+i*.8;solid(x,x+.8,z-.03,z+.03,0,FY-i*2*rise+.95);}}
  B.box('gloss','roof',4.6,.7,1.1,5.2,.55,10.9);for(const x of [3.4,7])for(const z of [10.3,11.5])B.cyl('matte','#1d1e20',.28,.28,.2,x,.28,z,0,Math.PI/2);

  /* the building */
  const W=26,D=26,HT=14,cl='#cfc9ba';
  B.box('matte',cl,.4,HT,D*2,-W-.2,HT/2,0);B.box('matte',cl,.4,HT,D*2,W+.2,HT/2,0);B.box('matte',cl,W*2+.8,HT,.4,0,HT/2,-D-.2);
  for(const s of [-1,1]){B.box('matte','roof',.1,3,D*2,s*(W-.06),1.5,0);B.box('matte','trim',.12,.12,D*2,s*(W-.07),3.05,0);for(let z=-D+1;z<D;z+=2)B.box('matte','#bdb7a7',.1,HT-3.2,.24,s*(W-.05),3.1+(HT-3.2)/2,z);}
  B.box('matte','roof',W*2,3,.1,0,1.5,-D+.06);B.box('matte','trim',W*2,.12,.12,0,3.05,-D+.07);for(let x=-W+1;x<W;x+=2)B.box('matte','#bdb7a7',.24,HT-3.2,.1,x,3.1+(HT-3.2)/2,-D+.05);
  solid(-W-2,-W,-D-1,D,-1,HT);solid(W,W+2,-D-1,D,-1,HT);solid(-W,W,-D-2,-D,-1,HT);
  // roof with long skylights, so sunlight falls in bars across the plane
  for(let i=0;i<5;i++)B.box('matte','#8b9092',7.2,.25,D*2+1,-22.4+i*11.2,HT+.1,0);for(let i=0;i<4;i++){B.box('glass','white',4.1,.05,D*2+1,-16.8+i*11.2,HT+.1,0);for(let z=-D;z<=D;z+=4)B.box('metal','#6b7174',4.1,.12,.12,-16.8+i*11.2,HT+.1,z);}
  for(let j=0;j<7;j++){const z=-D+.6+j*8.5;for(const y of [HT-.25,HT-1.75])B.box('metal','#5d6568',W*2,.16,.16,0,y,z);for(let i=0;i<26;i++){const x=-W+i*2+1;B.box('metal','#5d6568',2.5,.09,.09,x,HT-1,z,0,0,i%2?.64:-.64);}
    for(const s of [-1,1]){B.box('metal','#5d6568',.5,HT,.42,s*(W-.3),HT/2,z);solid(s>0?W-.6:-W,s>0?W:-W+.6,z-.25,z+.25,0,HT);}for(const x of [-17,-6,6,17]){B.cyl('metal','dark',.5,.18,.35,x,HT-2.15,z+.3);B.cyl('glow','#fff6df',.42,.42,.04,x,HT-2.34,z+.3);}}
  for(const s of [-1,1])for(let i=0;i<3;i++){B.box('metal','#9aa3a5',3.6,HT-1.2,.16,s*(W-1.9-i*.5),(HT-1.2)/2,D+.3+i*.3);B.box('metal','roof',3.6,1.4,.17,s*(W-1.9-i*.5),2.6,D+.3+i*.3);}
  B.box('matte','roof',W*2+.8,1.6,.5,0,HT-.5,D+.1);k.plaque(world,'Aviation hangar',13,1.25,[0,HT-3.6,-D+.32],0,0,'#12444d','#ffe3a1');
  solid(-W,-W+4.6,D,D+1.2,0,HT);solid(W-4.6,W,D,D+1.2,0,HT);
  // way back to the museum
  const [hx,hz]=HOME,ar=new T.Shape();ar.moveTo(-1.6,0);ar.lineTo(-1.6,2.9);ar.absarc(0,2.9,1.6,Math.PI,0,true);ar.lineTo(1.6,0);B.add('portal','yellow',new T.ShapeGeometry(ar,lo?6:24),mat4(W-.12,0,hz,-Math.PI/2));for(const s of [-1,1])B.box('matte','trim',.4,3,.36,W-.2,1.5,hz+s*1.8);B.add('matte','trim',new T.TorusGeometry(1.8,.19,6,22,Math.PI),mat4(W-.2,2.95,hz,Math.PI/2));k.plaque(world,'Back to the museum',3.4,.5,[W-.2,5.3,hz],-Math.PI/2,0,'#12444d','#fff');

  /* floor, apron and airfield */
  const N=lo?1024:2048,cv=document.createElement('canvas');cv.width=cv.height=N;const c=cv.getContext('2d'),q=N/80,X=v=>(v+40)*q,css=h=>'#'+new T.Color(h).getHexString();
  c.fillStyle=css('#8f8d86');c.fillRect(0,0,N,N);c.fillStyle=css('#a9a79f');c.fillRect(X(-26),X(-26),52*q,52*q);
  for(let i=0;i<(lo?1500:9000);i++){c.globalAlpha=.05+rnd()*.07;c.fillStyle=rnd()<.5?'#fff':'#3a3a38';c.beginPath();c.arc(rnd()*N,rnd()*N,(1+rnd()*(rnd()<.05?26:5))*N/2048,0,7);c.fill();}
  c.globalAlpha=.5;c.strokeStyle='#5c5a55';c.lineWidth=N/900;for(let v=-40;v<=40;v+=5){c.beginPath();c.moveTo(X(v),0);c.lineTo(X(v),N);c.moveTo(0,X(v));c.lineTo(N,X(v));c.stroke();}
  c.globalAlpha=1;c.strokeStyle='#e0ae2b';c.lineWidth=.22*q;c.beginPath();c.moveTo(X(0),X(-20));c.lineTo(X(0),N);c.stroke();c.strokeStyle='#e9e6dc';c.lineWidth=.14*q;c.setLineDash([.9*q,.6*q]);c.strokeRect(X(-18),X(-20.5),36*q,42*q);c.setLineDash([]);
  c.fillStyle='#2c6e78';c.globalAlpha=.85;for(const [a,b,w,h] of [[-24.4,-17,4.4,33],[9.6,-19.5,10.8,10],[10.6,-.6,6,6.4],[-12,-15.4,6,6.4]]){c.fillRect(X(a),X(b),w*q,h*q);}c.globalAlpha=1;
  const ft=new T.CanvasTexture(cv);ft.colorSpace=T.SRGBColorSpace;ft.anisotropy=8;const fl=new T.Mesh(new T.PlaneGeometry(80,80).rotateX(-Math.PI/2),mk({map:ft,rough:.42}));fl.receiveShadow=true;world.add(fl);
  const gr=new T.Mesh(new T.PlaneGeometry(900,900,1,1).rotateX(-Math.PI/2),mk({color:kc('g2'),rough:1}));gr.position.y=-.06;world.add(gr);
  B.box('matte','#6d6c68',400,.04,34,0,-.02,92);for(let i=-9;i<10;i++)B.box('matte','#e9e6dc',11,.02,.7,i*20,.01,92);for(const s of [-1,1])B.box('matte','#e9e6dc',400,.02,.4,0,.01,92+s*15);
  for(let i=0;i<9;i++){const a=.2+i*.34,r=210+i%3*30;B.sph('leaf','leaf',34+i%4*9,Math.cos(a)*r,-6,Math.sin(a)*r,[1.7,.55,1]);}
  B.cyl('matte','#d7d1c2',2,2.6,17,-46,8.5,64);B.cyl('gloss','#24414a',4.2,3.1,3,-46,18.4,64,0,0,0,lo?8:12);B.cyl('matte','roof',2.6,4.6,1,-46,20.4,64);B.cyl('metal','red',.06,.1,5,-46,23.4,64);
  for(let x=-39;x<=39;x+=3){B.cyl('metal','metal',.05,.05,2.3,x,1.15,39.4,0,0,0,6);}for(const y of [.5,1.3,2.25])B.box('metal','metal',78,.05,.05,0,y,39.4);for(const s of [-1,1]){for(let z=27;z<=39;z+=3)B.cyl('metal','metal',.05,.05,2.3,s*39,1.15,z,0,0,0,6);for(const y of [.5,1.3,2.25])B.box('metal','metal',.05,.05,13,s*39,y,33);solid(s>0?39:-41,s>0?41:-39,20,42,-1,20);}
  solid(-41,41,39.3,42,-1,20);solid(-41,-W-.4,18,26,-1,20);solid(W+.4,41,18,26,-1,20);
  const sock=new T.Mesh(new T.ConeGeometry(.42,2.6,lo?7:16,4,true).rotateZ(Math.PI/2).translate(1.3,0,0),mk({color:'#d9672a',side:T.DoubleSide}));sock.position.set(22,5.2,37);B.cyl('metal','metal',.06,.09,5.4,22,2.7,37);round(22,37,.2,6);world.add(sock);ups.push(t=>{sock.rotation.y=Math.sin(t*.4)*.3;sock.rotation.z=-.2+Math.sin(t*1.7)*.07;});

  /* things that make it a working hangar */
  const chest=(x,z,r,c)=>{B.box('gloss',c,1.1,.95,.6,x,.6,z,r);for(let i=0;i<4;i++)B.box('metal','metal',.9,.03,.03,x+Math.sin(r)*.31,.32+i*.22,z+Math.cos(r)*.31,r);round(x,z,.65,1.1);};chest(23.6,-3,-1.57,'red');chest(23.6,-5,-1.57,'red');chest(-9,-22.8,0,'blue');
  for(const [x,z] of [[7.6,6.2],[-7.4,6.6],[4,16],[-4,16.4],[17.6,-3.6],[-17.4,-4.4]]){B.cyl('gloss','#e0662a',.03,.17,.6,x,.32,z);B.cyl('gloss','white',.09,.115,.13,x,.36,z);B.box('gloss','#e0662a',.42,.05,.42,x,.025,z);}
  for(const [x,z,s] of [[21,-23,1.5],[22.8,-22.6,1.2],[21.6,-21.4,1],[-23.4,-22.6,1.4]]){B.box('matte','wood2',s,s*.8,s,x,s*.4,z,x);for(const y of [.08,.72])B.box('matte','wood',s*1.03,s*.09,s*1.03,x,s*y,z,x);round(x,z,s*.7,s*.8);}
  // baggage tug with two carts
  B.base=mat4(15.5,0,23.2,-1.3);B.box('gloss','yellow',1.2,.6,2.2,0,.6,0);B.box('gloss','yellow',1.1,.9,.1,0,1.1,-1);B.box('matte','dark',.9,.12,.5,0,.95,-.4);for(const z of [-2.8,-5.2]){B.box('metal','dark',1.3,.12,1.9,0,.45,z);for(let i=0;i<5;i++)B.box('gloss',['red','blue','roof','wood2','lav'][i],.5,.36,.62,(i%2-.5)*.56,.7+(i>3?.36:0),z+(i%4>1?.34:-.34),0);}for(const z of [.7,-.7,-2.2,-3.4,-4.6,-5.8])for(const s of [-1,1])B.cyl('matte','#1d1e20',.24,.24,.16,s*.6,.24,z,0,0,Math.PI/2);B.base=null;round(15.5,23.2,1.2,1.6);round(17.8,22.4,1.2,1.2);round(20.2,21.8,1.2,1.2);
  // training plane hung from the roof
  B.base=mat4(15,9.2,-3,2.5,0,.16);B.add('gloss','yellow',loft([[-2.9,.12,.12],[-1.6,.3,.08],[0,.52],[1.4,.5],[1.9,.42],[2,.05]],span(0,Math.PI*2,lo?.8:.3)),mat4());B.add('glass','white',prim('s'),mat4(0,.45,.1,0,0,0,[.38,.36,.8]));
  B.box('gloss','white',8,.09,1.15,0,.62,.55);B.box('gloss','red',1.5,.1,1.17,3.3,.62,.55);B.box('gloss','red',1.5,.1,1.17,-3.3,.62,.55);B.box('gloss','white',2.5,.06,.6,0,.2,-2.6);B.box('gloss','red',.06,.95,.7,0,.6,-2.65);for(const s of [-1,1]){B.cyl('metal','metal',.025,.025,.9,s*.5,-.6,.8,0,0,s*.4);B.cyl('matte','#1d1e20',.19,.19,.1,s*.68,-1,.8,0,0,Math.PI/2);}B.cyl('gloss','red',.02,.16,.3,0,0,2.1,0,Math.PI/2);
  const pp=new T.Group();pp.matrixAutoUpdate=false;pp.matrix.copy(B.base).multiply(mat4(0,0,2.16));B.base=null;const pr=new T.Mesh(new T.BoxGeometry(.13,1.9,.03),mk({color:kc('dark')}));pp.add(pr);world.add(pp);ups.push((t,dt)=>pr.rotation.z+=dt*1.2);for(const x of [13.4,16.6])B.cyl('metal','dark',.015,.015,4.2,x,11.9,-3,0,0,0,5);
  // interior light: warm in the cabin, cool on the floor
  const lamp=(c,i,d,x,y,z)=>{const p=new T.PointLight(c,i,d,1.5);p.position.set(x,y,z);world.add(p);};lamp('#ffe9c4',lo?2.6:4.4,11,0,FY+1.55,6);lamp('#ffe9c4',lo?2.6:4.4,11,0,FY+1.55,-3);lamp('#e8f0ff',lo?90:150,46,-14,10.5,-8);lamp('#e8f0ff',lo?90:150,46,14,10.5,4);
}
