// The Deep sea hall: a pool open at the top with four floors around it, joined by long ramps and a lift.
// Each floor stands for a deeper part of the sea. The water is not to scale, and the signs say so.
import {LEVEL,LIFTS} from './places.js';
import {archway} from './concourse.js';
export const TANK=[-18,12,-12,9.5];
export function buildSea(k,B){
  const {T,S,kc,mk,mat4,prim,Batch,solid,round,ramp,group,ups,noise,rng}=k,lo=S.look===0,rnd=rng(31),X0=-28.7,X1=28.6,Z=26.2,[tx0,tx1,tz0,tz1]=TANK,ry=8.45;
  const wallC=['#8fc3c6','#4f94a6','#2a567c','#18294a'],floorC=['#b9b3a2','#8ea3a4','#5a6f80','#3b4759'],NAME=['Dock','Sunlit reef','Twilight zone','Deep sea'],DEEP=['Sea level','0 to 200 m','200 to 1000 m','Below 1000 m'];
  // outer walls, one colour band to a floor
  const bands=[[0,ry,0],[-5,0,1],[-10,-5,2],[-15,-10,3]];
  for(const [y0,y1,i] of bands){const h=y1-y0,y=(y0+y1)/2,c=wallC[i];B.box('matte',c,X1-X0,h,.4,(X0+X1)/2,y,-Z-.2);B.box('matte',c,X1-X0,h,.4,(X0+X1)/2,y,Z+.2);B.box('matte',c,.4,h,Z*2+.8,X0-.2,y,0);if(i)B.box('matte',c,.4,h,Z*2+.8,X1+.2,y,0);else B.box('matte',c,.4,h,17+Z,X1+.2,y,(17-Z)/2);}
  archway(k,B,'matte',wallC[0],X1+.2,21.6,9.2,ry,'z',1.8,3.7,.4);
  solid(X0-2,X0,-Z,Z,-16,ry);solid(X1,X1+2,-Z,Z,-16,-.4);solid(X1,X1+.4,-Z,17,-1,ry);solid(X0,X1,-Z-2,-Z,-16,ry);solid(X0,X1,Z,Z+.4,-16,ry);
  // floors
  const slab=(x0,x1,z0,z1,y,i)=>{B.box('matte',floorC[i],x1-x0,.3,z1-z0,(x0+x1)/2,y-.15,(z0+z1)/2);solid(x0,x1,z0,z1,y-.3,y);},IN=-23.5,OUT=23;
  const HX=LIFTS[1].x,HZ=LIFTS[1].z; // the lift shaft goes through the upper floors
  LEVEL.forEach((y,i)=>{if(i===3){slab(X0,X1,-Z,Z,y,3);return;}slab(IN,OUT,tz1,Z,y,i);slab(IN,HX-1.2,-Z,tz0,y,i);slab(HX+1.2,OUT,-Z,tz0,y,i);slab(HX-1.2,HX+1.2,-Z,HZ-1.2,y,i);slab(HX-1.2,HX+1.2,HZ+1.2,tz0,y,i);slab(IN,tx0,tz0,tz1,y,i);slab(tx1,OUT,tz0,tz1,y,i);});
  slab(OUT,X1,-Z,Z,0,0);slab(X0,IN,22,Z,0,0);slab(X0,IN,-Z,-22,-5,1);slab(OUT,X1,-Z,-22,-5,1);slab(OUT,X1,22,Z,-10,2);slab(X0,IN,22,Z,-10,2);
  // ramps: west, east, west, so the way down winds round the pool
  const slope=(x0,x1,za,zb,ya,yb,i)=>{const L=Math.hypot(zb-za,yb-ya);B.add('matte',floorC[i],prim('b'),mat4((x0+x1)/2,(ya+yb)/2-.15,(za+zb)/2,0,Math.atan2(ya-yb,zb-za),0,[x1-x0,.3,L]));ramp(x0,x1,Math.min(za,zb),Math.max(za,zb),za<zb?ya:yb,za<zb?yb:ya);
    for(let j=0;j<12;j++){const t=(j+.5)/12;B.box('glow',['#fff1c9','#c9f1ff','#8fc4ff'][i],.05,.05,1.6,x0<0?x0+.06:x1-.06,ya+(yb-ya)*t+.5,za+(zb-za)*t);}};
  slope(X0,IN,22,-22,0,-5,0);slope(OUT,X1,-22,22,-5,-10,1);slope(X0,IN,22,-22,-10,-15,2);
  // rails
  const rail=(x0,x1,z0,z1,y)=>{const w=Math.max(.05,x1-x0),d=Math.max(.05,z1-z0),x=(x0+x1)/2,z=(z0+z1)/2;B.box('metal','metal',w>d?w:.07,.07,d>w?d:.07,x,y+1.08,z);B.box('glass','white',w>d?w:.03,.9,d>w?d:.03,x,y+.56,z);const n=Math.round(Math.max(w,d)/2.6);for(let j=0;j<=n;j++)B.cyl('metal','metal',.03,.03,1.06,w>d?x0+w*j/n:x,y+.53,d>w?z0+d*j/n:z,0,0,0,6);solid(x-w/2-.03,x+w/2+.03,z-d/2-.03,z+d/2+.03,y-.2,y+2.1);};
  for(const [y,a,b] of [[0,-Z,22],[-5,-22,Z],[-10,-Z,22],[-15,-22,Z]])rail(IN,IN,a,b,y);for(const [y,a,b] of [[-5,-22,Z],[-10,-Z,22]])rail(OUT,OUT,a,b,y);
  rail(X0,IN,22,22,-15);
  // the pool: rails at the top, glass below
  rail(tx0,tx1,tz1,tz1,0);rail(tx0,tx1,tz0,tz0,0);rail(tx0,tx0,tz0,tz1,0);rail(tx1,tx1,tz0,tz1,0);solid(tx0,tx1,tz0,tz1,-15,-.5);
  for(const x of [tx0,tx1])for(const z of [tz0,tz1])B.box('metal','#5d6b73',.35,15,.35,x,-7.5,z);for(let i=1;i<4;i++){const y=-5*i;for(const z of [tz0,tz1])B.box('metal','#5d6b73',tx1-tx0,.36,.3,(tx0+tx1)/2,y-.15,z);for(const x of [tx0,tx1])B.box('metal','#5d6b73',.3,.36,tz1-tz0,x,y-.15,(tz0+tz1)/2);}
  const RG=[[0,[.42,.75,.78],.2],[-4.8,[.2,.56,.68],.42],[-5.2,[.12,.36,.55],.55],[-10,[.05,.16,.36],.76],[-15,[.015,.04,.13],.84]],gp=[],gc=[],gi=[];
  for(const [ax,az,bx,bz] of [[tx0,tz1,tx1,tz1],[tx1,tz0,tx0,tz0],[tx0,tz0,tx0,tz1],[tx1,tz1,tx1,tz0]]){const o=gp.length/3;RG.forEach(([y,c,a])=>{gp.push(ax,y,az,bx,y,bz);gc.push(...c,a,...c,a);});for(let i=0;i<RG.length-1;i++){const q=o+i*2;gi.push(q,q+2,q+1,q+1,q+2,q+3);}}
  const gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(gp,3));gg.setAttribute('color',new T.Float32BufferAttribute(gc,4));gg.setIndex(gi);const glass=new T.Mesh(gg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));glass.renderOrder=2;group.add(glass);
  const wg=new T.PlaneGeometry(tx1-tx0,tz1-tz0,lo?16:40,lo?12:30).rotateX(-Math.PI/2),wp=wg.attributes.position,W0=wp.array.slice(),water=new T.Mesh(wg,lo?new T.MeshLambertMaterial({color:'#3f97a3',transparent:true,opacity:.72,flatShading:true}):new T.MeshStandardMaterial({color:'#2e8794',transparent:true,opacity:.7,roughness:.08,metalness:.1}));water.position.set((tx0+tx1)/2,-.75,(tz0+tz1)/2);water.renderOrder=1;group.add(water);
  ups.push(t=>{for(let i=0;i<wp.count;i++){const x=W0[i*3],z=W0[i*3+2];wp.setY(i,Math.sin(x*.7+t*1.1)*.045+Math.sin(z*.9+t*1.5+x*.3)*.04);}wp.needsUpdate=true;if(!lo)wg.computeVertexNormals();});
  // an undersea mountain fills the middle: reef on top, bare rock lower down, a vent at its foot
  const cg=new T.CylinderGeometry(4.2,11.5,12,lo?14:40,lo?7:22,false),cp=cg.attributes.position,cc=[],cA=new T.Color(),cB=new T.Color('#c9b583'),cC=new T.Color('#3f4a56'),cD=new T.Color('#1a2130');
  for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),n=.78+noise(x*.32+9,z*.32+y*.42)*.5;cp.setXYZ(i,x*n*1.08,y+(y>5.9?noise(x*.5,z*.5)*1.3:0),z*n*.74);const v=(y+6)/12;v>.62?cA.lerpColors(cC,cB,(v-.62)/.38):cA.lerpColors(cD,cC,v/.62);cc.push(cA.r,cA.g,cA.b);}
  cg.setAttribute('color',new T.Float32BufferAttribute(cc,3));cg.computeVertexNormals();const mount=new T.Mesh(cg,mk({vertexColors:true,rough:.95}));mount.position.set(-3,-9,-1.2);mount.receiveShadow=true;group.add(mount);
  B.box('matte','#6f6a55',tx1-tx0,.1,tz1-tz0,(tx0+tx1)/2,-14.95,(tz0+tz1)/2);
  const CO=['#e0735c','#e9a13b','#c65b8f','#7d5fb0','#d9c25a','#58a38b'];for(let i=0;i<(lo?60:150);i++){const a=rnd()*6.28,r=Math.sqrt(rnd())*(i%3?4.3:6.4),x=-3+Math.cos(a)*r*1.05,z=-1.2+Math.sin(a)*r*.72,y=-2.6-Math.max(0,r-3.9)*1.25,c=CO[rnd()*6|0],s=.22+rnd()*.36;
    if(i%4===0)B.add('matte',c,new T.CylinderGeometry(s*1.7,s*.3,s*.8,lo?7:14),mat4(x,y+s*.4,z));else if(i%4===1)B.sph('matte',c,s,x,y,z,[1.2,.85,1.2]);else for(let j=0;j<4;j++)B.cyl('matte',c,.03,.06,s*2,x+Math.sin(j*1.6)*s*.35,y+s*.8,z+Math.cos(j*1.6)*s*.35,j*1.6,.35,0,5);}
  for(const [x,z,h] of [[7,4.6,3.1],[8.6,2.6,2.2],[5.4,6.6,1.7]]){B.cyl('matte','#3a3230',.22,.75,h,x,-15+h/2,z,0,0,0,lo?6:12);B.cyl('glow','#ff8a3a',.13,.13,.06,x,-15+h,z);}
  const N=lo?70:190,sg=new T.BufferGeometry(),sp=new Float32Array(N*3),sr=[...Array(N)].map(()=>[rnd(),rnd()*6.28,rnd()*3|0]);sg.setAttribute('position',new T.BufferAttribute(sp,3));const smoke=new T.Points(sg,new T.PointsMaterial({color:'#8c97a3',size:.34,transparent:true,opacity:.35,depthWrite:false}));smoke.frustumCulled=false;group.add(smoke);
  ups.push(t=>{sr.forEach(([o,a,c],i)=>{const q=(o+t*.11)%1,[x,z,h]=[[7,4.6,3.1],[8.6,2.6,2.2],[5.4,6.6,1.7]][c];sp[i*3]=x+Math.cos(a+q*3)*q*.9;sp[i*3+1]=-15+h+q*5.2;sp[i*3+2]=z+Math.sin(a+q*3)*q*.9;});sg.attributes.position.needsUpdate=true;});
  // fish
  const fg=new T.BufferGeometry();{const p=[],q=new T.SphereGeometry(1,lo?6:10,lo?5:7).toNonIndexed().scale(.16,.42,1);p.push(...q.attributes.position.array,0,0,-.8,0,.5,-1.5,0,-.5,-1.5);fg.setAttribute('position',new T.Float32BufferAttribute(p,3));fg.computeVertexNormals();}
  const school=(n,cols,y,yr,rx,rz,s,v)=>{const m=new T.InstancedMesh(fg,mk({color:'#ffffff',side:T.DoubleSide,rough:.4}),n),A=[...Array(n)].map((_,i)=>[rnd()*6.28,.55+rnd()*.45,y+(rnd()-.5)*yr,.8+rnd()*.5]),c=new T.Color();m.frustumCulled=false;A.forEach((_,i)=>m.setColorAt(i,c.set(cols[i%cols.length])));group.add(m);
    ups.push(t=>{A.forEach(([a,r,h,q],i)=>{const w=a+t*v*q,x=-3+Math.cos(w)*rx*r,z=-1.2+Math.sin(w)*rz*r,dx=-Math.sin(w)*rx*v,dz=Math.cos(w)*rz*v;m.setMatrixAt(i,mat4(x,h+Math.sin(t*.8+a*3)*.25,z,Math.atan2(dx,dz)+Math.sin(t*7+a*5)*.12,0,0,s*q));});m.instanceMatrix.needsUpdate=true;});};
  school(lo?26:60,['#ffb52e','#f0683a','#3f8fe0','#ffe08a'],-3,2.2,12.6,8.2,.2,.16);school(lo?8:18,['#9fb0bd','#7f93a3'],-7.6,2.2,13.2,8.6,.34,.1);school(lo?3:7,['#3a4658','#2b3340'],-12.6,1.8,13.4,8.8,.42,.05);
  // the centre's own submarine, tied up in the pool
  const sub=new T.Group();sub.position.set(-9.5,-.62,5.2);sub.rotation.y=1.32;group.add(sub);const sb=new Batch();sb.add('m','yellow',new T.CapsuleGeometry(1.05,3.6,lo?4:12,lo?10:30),mat4(0,0,0,0,Math.PI/2));sb.cyl('m','yellow',.48,.6,.95,0,1.25,.3);sb.cyl('m','red',.52,.52,.13,0,1.75,.3);sb.cyl('m','dark',.04,.04,1,.1,2.2,.1);
  for(const s of [-1,1]){for(const z of [-1,.2,1.4]){sb.add('m','metal',new T.TorusGeometry(.29,.06,6,lo?10:22),mat4(s*1.02,.18,z,Math.PI/2));sb.sph('m','#1d3a46',.26,s*.97,.18,z,[.35,1,1]);}sb.box('m','red',1,.09,.6,s*1.2,0,-2.1,0,.1);}sb.box('m','red',.09,1.4,.6,0,.35,-2.6);sb.add('m','#2c5a68',new T.SphereGeometry(.7,lo?8:20,lo?6:14),mat4(0,.12,2.35));sb.add('m','metal',new T.TorusGeometry(.72,.08,6,lo?12:26),mat4(0,.12,2.3));
  const sm=new T.Mesh(sb.geo('m'),mk({vertexColors:true,rough:.35}));sm.castShadow=true;sub.add(sm);k.plaque(group,'Lookout Deep',2.6,.45,[-9.5,1.55,tz1+.06],0,0,'#12444d','#fff');ups.push(t=>{sub.position.y=-.62+Math.sin(t*.9)*.06;sub.rotation.z=Math.sin(t*.7)*.025;});
  // names of the floors, and depth marks down the ramps
  LEVEL.forEach((y,i)=>{const s=(x,z,r)=>{k.plaque(group,NAME[i],5.4,.85,[x,y+3.7,z],r,0,'#0f3b46','#ffe3a1');k.plaque(group,DEEP[i],3.4,.42,[x,y+3.02,z],r,0,'#fff8e6','#12303a');};s(18.6,Z-.03,Math.PI);if(i)s(-18,-Z+.03,0);});
  k.plaque(group,'Each floor down is a deeper part of the sea. The pool is not to scale.',9,.62,[-16.5,3.5,Z-.03],Math.PI,0,'#fff8e6','#12303a');
  const mark=(t,x,y,z)=>k.plaque(group,t,1.9,.5,[x,y,z],x<0?Math.PI/2:-Math.PI/2,0,'#0f3b46','#ffffff');
  mark('10 m',X0+.04,0,8);mark('100 m',X0+.04,-1.8,-10);mark('200 m',X1-.04,-4.2,-9);mark('500 m',X1-.04,-6.2,9);mark('1000 m',X0+.04,-9.8,9);mark('2000 m',X0+.04,-11.9,-10);
  mark('Ramp down',X0+.04,2.5,19);mark('Ramp down',X1-.04,-2.4,-19);mark('Ramp down',X0+.04,-7.4,19);
  // light strips in the ceilings and round the pool
  for(let i=0;i<4;i++){const y=(i?LEVEL[i-1]-.33:ry-.35),c=['#fff6df','#dff6ff','#9fd0ff','#6d9ae0'][i];for(const z of [16.5,-17.6])for(let j=0;j<4;j++)B.box('glow',c,5,.05,.28,-18+j*11.6,y,z);if(i)for(const z of [tz1+.18,tz0-.18])B.box('glow',c,tx1-tx0,.06,.06,(tx0+tx1)/2,LEVEL[i]+.05,z);}
  B.box('glow','#6f9aa0',X1-X0,.05,Z*2,(X0+X1)/2,ry-.03,0);
  for(let i=0;i<8;i++)B.box('metal','#5d6568',X1-X0,.35,.25,(X0+X1)/2,ry-.2,-Z+3+i*6.6);
  // benches, planters and dock gear
  for(const [x,y,z] of [[-14,0,15.4],[-15,-5,15.4],[15,-10,16],[-14,-10,-17],[-13,-15,16],[14,-15,15]]){B.box('matte','wood',2.8,.13,.8,x,y+.5,z);for(const s of [-1,1])B.box('matte','dark',.15,.44,.65,x+s*1.1,y+.22,z);solid(x-1.4,x+1.4,z-.4,z+.4,y,y+.56);}
  for(const [x,z] of [[25.8,-20],[-21,24.4],[20.8,24.6]]){B.cyl('matte','trim',.6,.46,.75,x,.38,z);for(let i=0;i<5;i++)B.sph('leaf',i%2?'leaf':'leaf2',.36,x+Math.sin(i*1.3)*.3,.98+(i%3)*.24,z+Math.cos(i*1.3)*.3);round(x,z,.65,.8);}
  for(let i=0;i<5;i++)B.tor('matte',i%2?'#d8452f':'#efe9dc',.36,.09,-22.6+i*.95,1.6,Z-.12);for(const z of [-6,2])B.cyl('metal','dark',.13,.2,.5,tx1+.6,.25,z);
  B.box('gloss','yellow',.5,4.6,.5,tx1+1.6,2.3,6.5);B.box('gloss','yellow',5,.4,.4,tx1-.6,4.5,6.5);B.cyl('metal','dark',.02,.02,2.4,tx1-2.8,3.2,6.5);B.sph('metal','metal',.14,tx1-2.8,2,6.5);round(tx1+1.6,6.5,.4,4.6);
}
