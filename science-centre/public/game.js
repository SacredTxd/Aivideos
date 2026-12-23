const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
import {PARTS,SKIN,HAIRCOL,CLOTH,HAIR,OUTFIT,BOTTOM,HEAD,DEFAULT,randomAvatar,cleanAvatar} from './avatar.js';
import {startAccount} from './account.js';
import {LABS,HALLS,STATIONS} from './stations.js';
import {G0,FL,FY,SPOTS,ZONES,GUIDES,LIFTS,CON,PIT,CAMPUS,YARD,LEVEL,PLAY,FINDS,HALL4,DOORS,toWorld,toLocal,inBox,inRoom} from './places.js';
import {makeHands} from './hands.js';
import {makeKit} from './kit.js';
import {buildCampus,buildConcourse,archway} from './concourse.js';
import {buildHangar,inCabin} from './hangar.js';
import {buildLaunch,inCapsule} from './launch.js';
import {buildSea} from './sea.js';
import {buildBody} from './body.js';
import {buildChem} from './chem.js';
import {buildOptic} from './optic.js';
import {buildPower} from './power.js';
import {buildTcm} from './tcm.js';
import {makeDance} from './dance.js';
import {planeRigs} from './rigs-plane.js';
import {groundRigs} from './rigs-grounds.js';
import {launchRigs} from './rigs-launch.js';
import {seaRigs} from './rigs-sea.js';
import {newRigs} from './rigs-new.js';
import {GAMES,GAME_IDS,MEDALS,XP,QUESTS,BADGES,LEVELS,LOST,tally,medal,better,showScore,left,met as isMet} from './rewards.js';
const SRC=new URL('three.module.min.js',document.baseURI).href; // three.js r170, MIT licence
// Fetching first gives a real progress reading; the import below then comes from cache.
try{const r=await fetch(SRC);if(r.body){const rd=r.body.getReader();let n=0;const p=$('#bar0');p.max=691648;for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;p.value=n;}}}catch(e){/* the import reports any real failure */}
let T;
try{T=await import(SRC);}catch(e){$('#load').innerHTML='<h2>The 3D engine did not load</h2><div>Check the connection, then reload this page.</div>';throw e;}
const {Color,Vector3:V3,Matrix4:M4,Quaternion:Qt,Euler}=T;

/* ───────── saved state ───────── */
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,stored=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')||{};}catch(e){return {};}},store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}};
const EMPTY=()=>({stage:0,got:[],stamps:[],checks:{},finds:[],games:{},avatar:null}); // what an account remembers
let S={gfx:'auto',look:1,tod:0,...stored('sc-prefs'),...EMPTY()};
let acct; // set once account.js has started
const progress=()=>({stage:S.stage,got:[...S.got],stamps:[...S.stamps],checks:S.checks,finds:[...S.finds],games:{...S.games},avatar:S.avatar});
function save(){store('sc-prefs',{gfx:S.gfx,look:S.look,tod:S.tod});if(acct?.user?.kind==='student')acct.save(progress());else if(!acct?.user)store('sc-guest',progress());award();}
function load(p){ // replaces the current player's progress
  Object.assign(S,EMPTY(),{stage:p?.stage|0,got:p?.got||[],stamps:p?.stamps||[],checks:p?.checks||{},finds:p?.finds||[],games:{...(p?.best!=null&&{dash:p.best}),...p?.games},avatar:cleanAvatar(p?.avatar)});
  if(S.stage>=4&&!S.stamps.includes('bota'))S.stage=1;earned=null; // older saves could skip the flowers
  if(world){dress();drawRings();showPicks();quest();}award();
}

/* ───────── two levels of graphics ───────── */
// 0 = light (faceted low-poly, for weaker laptops), 1 = full (physically based materials, sun shadows)
const TOD=['Day','Golden hour','Night'];
// colours per look: [light, full]
const K={
 g1:['#4a722b','#4c5f2a'],g2:['#6c8a37','#7d8443'],sand:['#b9a265','#cbb68b'],path:['#8d7850','#a89678'],
 tile:['#a39c8b','#c3bbab'],tile2:['#877f6e','#9d9484'],
 wall:['#b3a98f','#d6ccb8'],trim:['#8b7748','#a98f63'],roof:['#4c6664','#4f6f6c'],col:['#c4bda9','#e2dccf'],
 floor:['#8c8169','#b5a88f'],rug:['#7d3426','#8a3a2e'],
 wood:['#694727','#6f4d31'],wood2:['#82603a','#8d6a48'],bark:['#5b4128','#54412f'],soil:['#46331f','#3d2f23'],
 leaf:['#3d6427','#3e5626'],leaf2:['#587a30','#5d7434'],leaf3:['#96586a','#b9808f'],palm:['#4c7429','#4b6630'],
 hedge:['#365a26','#34491f'],rock:['#77756c','#87847b'],
 metal:['#8d9296','#b9bec2'],dark:['#3a3a3a','#33383b'],white:['#d2cfc4','#e9e7e0'],red:['#99362a','#b23a2d'],yellow:['#b58f2b','#d9a520'],blue:['#365a8f','#2f5f96'],
 lav:['#6d568f','#7a65a8'],mint:['#4d8443','#5c8b4c'],mari:['#b8701f','#dc8420'],aloe:['#567c5a','#6d9377'],
 pea:['#3a45a0','#3b46c4'],lamp:['#e0c36a','#ffe2a0']};
const SKY=[ // [zenith, horizon, sun colour, sun strength, hemi sky, hemi ground, hemi strength, sun height, sun angle, fog far, exposure]
 [['#6f9fc4','#c3d3c8','#fff0cf',2.9,'#dfe7e2','#7b7f5c',2.1,.9,.75,210,1],['#7b7796','#d6a676','#ffb676',2.3,'#d8b8a4','#6f6353',1.4,.35,1.15,190,1],['#141d33','#33435a','#a9bfe6',.9,'#66789c','#2c3440',1.1,.8,-.6,160,1]],
 [['#3c78bd','#c4d7e2','#fff1dc',4.2,'#b9d3ee','#7d7462',.8,.85,.75,330,.82],['#46618f','#f0b98a','#ff9d5c',4.4,'#c3b2bb','#6d5a4e',.95,.24,1.15,300,.92],['#070d22','#1c2c4c','#8fb0ff',1.1,'#3d5488','#151d28',.8,.8,-.6,260,1.15]]];

/* ───────── renderer ───────── */
const canvas=$('#c');let R;
try{R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}
catch(e){$('#load').innerHTML='<h2>This page needs WebGL</h2><div>Turn on hardware acceleration in the browser, or try another browser.</div>';throw e;}
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.1,700);
let pr=Math.min(devicePixelRatio||1,1.6);
function size(){R.setPixelRatio(pr*(S.look===0?.88:1));R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?70:58;cam.updateProjectionMatrix();}
addEventListener('resize',size);
R.shadowMap.type=T.PCFSoftShadowMap;
const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),pl=[0,1,2,3].map(()=>new T.PointLight('#ffcf85',0,26,1.6));
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:170});sun.shadow.normalBias=.05;sun.shadow.bias=-.0004;
scene.add(sun,sun.target,hemi,...pl);

/* ───────── maths and the island's shape ───────── */
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
const h2=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=ss(0,1,x-i),v=ss(0,1,y-j);return lerp(lerp(h2(i,j),h2(i+1,j),u),lerp(h2(i,j+1),h2(i+1,j+1),u),v);};
const CE=FL+8,RT=CE+.5; // museum ceiling and roof top
const POND=[26,24,7.4],HILL=[42,-8],TURB=[-57,54];
const shore=a=>58+4*Math.sin(a*3+.7)+2.5*Math.sin(a*5+2);
const rect=(x,z,x0,x1,z0,z1,f)=>1-ss(0,f,Math.hypot(Math.max(x0-x,0,x-x1),Math.max(z0-z,0,z-z1)));
const boxD=(x,z,b)=>Math.hypot(Math.max(b[0]-x,0,x-b[1]),Math.max(b[2]-z,0,z-b[3])),campusD=(x,z)=>Math.min(...CAMPUS.map(b=>boxD(x,z,b)));
const NOOK=[21,28,31.2,36]; // level ground by the pond
function land(x,z){ // the island itself, without the paving the halls stand on
  if(inBox(x,z,PIT,1.3))return -19;
  const cd=campusD(x,z);if(cd<=0)return FL-.6;
  const r=Math.hypot(x,z);
  let h=G0-.5+1.3*noise(x*.07+9,z*.07+4)+15*Math.exp(-(Math.max(0,Math.hypot(x-HILL[0],z-HILL[1])-3.2)**2)/170);
  const f=Math.max(rect(x,z,-21,20,-30,16,6),rect(x,z,-38,-14,4,28,5),1-ss(0,4,boxD(x,z,YARD)),1-ss(0,5,boxD(x,z,WING)));
  h=lerp(h,G0,f);
  h-=1.9*ss(POND[2]+1.4,POND[2]-2.5,Math.hypot(x-POND[0],z-POND[1]));
  h=lerp(h,G0,1-ss(0,2,boxD(x,z,NOOK)));
  const s=shore(Math.atan2(z,x)),e=ss(s-11,s+4,r);
  h=lerp(h,-2.4,e);if(cd<5)h=lerp(h,FL-.12,(1-ss(0,5,cd))*(1-ss(52,60,r)));
  const bank=lineD(x,z,PATHS[7]);return bank<8?Math.max(h,lerp(h,lerp(G0,FL-.1,ss(38,49,z)),1-ss(2.6,8,bank))):h; // a bank under the path to the power station
}
const H=(x,z)=>!inBox(x,z,PIT)&&campusD(x,z)<=0?FL:land(x,z);
const WING=[-45.2,-17,-27.6,-2.4]; // the wing west of the museum hall
const taken=(x,z,m=0)=>campusD(x,z)<m+.4||boxD(x,z,WING)<=m||boxD(x,z,YARD)<=m||boxD(x,z,NOOK)<=m; // no plants here
const PATHS=[[[0,17],[1.5,28],[0,46]],[[-11,11],[-19,16]],[[11,10],[22,9],[32,7],[41,11],[51,2],[50,-10],[43,-14],[41,-9]],[[9,15],[16,31],[27,36],[37,29],[38,17],[33,8]],[[-27,26],[-20,36],[0,40]],[[51,2],[56,5.5]],[[-18,16],[-28.2,18.7],[-39,18.7]],[[-20,36],[-29,43],[-34,52]],[[-24,29.6],[-28,33],[-32.4,34]]];
const pathD=(x,z)=>Math.min(...PATHS.map(p=>lineD(x,z,p)));
function lineD(x,z,p){let d=1e9;for(let i=1;i<p.length;i++){const [ax,az]=p[i-1],[bx,bz]=p[i],dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);d=Math.min(d,Math.hypot(x-ax-dx*t,z-az-dz*t));}return d;}
const inPlaza=(x,z,m=0)=>Math.hypot(x,z-6)<13+m||(Math.abs(x)<20+m&&z>-29-m&&z<0+m);
const inGarden=(x,z,m=0)=>x>-37-m&&x<-17+m&&z>5-m&&z<27+m;
const pondD=(x,z)=>Math.hypot(x-POND[0],z-POND[1]);

/* ───────── materials ───────── */
const U={t:{value:0},p:{value:new V3()}};
const NF=T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0');
function patch(m,o){
  const L=S.look;m.customProgramCacheKey=()=>L+JSON.stringify(o);
  m.onBeforeCompile=s=>{
    s.uniforms.uT=U.t;s.uniforms.uP=U.p;
    s.vertexShader='uniform float uT;uniform vec3 uP;varying vec3 vWp;varying vec3 vWn;\n'+s.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.grass?`
       vec3 ip=instanceMatrix[3].xyz;float hh=position.y;
       float g=sin(uT*1.7+ip.x*.32+ip.z*.21)*.6+sin(uT*3.1+ip.x*.9-ip.z*.6)*.25;
       vec2 aw=ip.xz-uP.xz;float pd=length(aw),k=smoothstep(1.3,.2,pd)*step(abs(ip.y-uP.y),1.2);
       vec2 off=vec2(.28,.16)*g*hh*hh*1.6+aw/max(pd,.05)*k*hh*1.1;
       mat3 bm=mat3(instanceMatrix);transformed+=(vec3(off.x,-k*hh*.45,off.y)*bm)/dot(bm[0],bm[0]);`:o.sway?`
       float g=sin(uT*1.2+position.x*.4+position.z*.3);transformed.xz+=vec2(.09,.06)*g;transformed.y+=.03*sin(uT*2.+position.x*2.+position.z);`:''))
     .replace('#include <project_vertex>',`#include <project_vertex>
       vec4 w0=vec4(transformed,1.);
       #ifdef USE_INSTANCING
       w0=instanceMatrix*w0;
       #endif
       vWp=(modelMatrix*w0).xyz;vWn=objectNormal;`);
    let f='varying vec3 vWp;varying vec3 vWn;\nfloat h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader;
    if(o.flip)f=f.replace('#include <normal_fragment_begin>',NF);
    let c='';
    if(o.grain)c+=L===1?'diffuseColor.rgb*=.78+.26*n3(vWp*1.3)+.2*n3(vWp*9.)*n3(vWp*31.)+.06*n3(vWp*70.);':'';
    if(o.wall&&L!==0)c+=`vec3 an=abs(vWn);float uu=an.x>.5?vWp.z:vWp.x;if(an.y<.5){float ry=vWp.y/.62,ro=floor(ry),cu=uu/1.25+mod(ro,2.)*.5;vec2 q=abs(fract(vec2(cu,ry))-.5);float w=max(fwidth(uu/1.25),.0001),w2=max(fwidth(ry),.0001);
       float j=max(smoothstep(.5-.012-w,.5-.004,q.x),smoothstep(.5-.022-w2,.5-.008,q.y))*smoothstep(.35,.05,max(w,w2));diffuseColor.rgb*=1.-j*.42;diffuseColor.rgb*=.94+.1*h3(vec3(floor(cu),ro,3.));}`;
    if(o.blade)c+='diffuseColor.rgb*=mix('+(L===1?'.42':'.62')+',1.12,vCol);';
    s.fragmentShader=f.replace('#include <color_fragment>','#include <color_fragment>\n'+c);
    if(o.blade){s.vertexShader='varying float vCol;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvCol=clamp(position.y*2.2,0.,1.);');s.fragmentShader='varying float vCol;\n'+s.fragmentShader;}
  };return m;
}
function mk(p={},o){ // one lit material in the current look
  const L=S.look,{rough=.85,metal=0,...q}=p,m=L===0?new T.MeshLambertMaterial({flatShading:!o?.blade,...q}):new T.MeshStandardMaterial({roughness:rough,metalness:metal,...q});
  return o?patch(m,o):m;
}
const kc=(k,out=new Color())=>out.set(K[k]?K[k][S.look]:k);

/* ───────── geometry batcher: everything static merges into one mesh per material ───────── */
const _m=new M4(),_q=new Qt(),_e=new Euler(),_p=new V3(),_s=new V3(1,1,1),_c=new Color(),_v=new V3(),_n=new T.Matrix3();
const mat4=(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1)=>new M4().compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),Array.isArray(s)?_s.set(...s):_s.set(s,s,s));
class Batch{
  constructor(){this.d={};this.base=null;}
  add(cls,col,g,m,vary=0){
    const d=this.d[cls]??={p:[],n:[],c:[],u:[],i:[]},P=g.attributes.position,N=g.attributes.normal,UV=g.attributes.uv,o=d.p.length/3;
    if(this.base)m=_m.multiplyMatrices(this.base,m);
    _n.getNormalMatrix(m);kc(col,_c);if(vary){const k=1+(Math.random()-.5)*vary;_c.multiplyScalar(k);}
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(m);d.p.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(N,i).applyMatrix3(_n).normalize();d.n.push(_v.x,_v.y,_v.z);d.c.push(_c.r,_c.g,_c.b);d.u.push(UV?UV.getX(i):0,UV?UV.getY(i):0);}
    if(g.index)for(let i=0;i<g.index.count;i++)d.i.push(g.index.getX(i)+o);else for(let i=0;i<P.count;i++)d.i.push(i+o);
    return this;
  }
  box(cls,col,w,h,d,x,y,z,ry,rx,rz){return this.add(cls,col,prim('b'),mat4(x,y,z,ry,rx,rz,[w,h,d]));}
  cyl(cls,col,a,b,h,x,y,z,ry,rx,rz,seg){return this.add(cls,col,prim('c',a/b,seg),mat4(x,y,z,ry,rx,rz,[b,h,b]));}
  sph(cls,col,r,x,y,z,sc=[1,1,1],ry,rx,rz){return this.add(cls,col,prim('s',r<.2?.5:r<.5?.7:1),mat4(x,y,z,ry,rx,rz,sc.map(k=>k*r)));}
  tor(cls,col,r,t,x,y,z,ry,rx,rz){return this.add(cls,col,prim('t',t/r),mat4(x,y,z,ry,rx,rz,r));}
  geo(cls){const d=this.d[cls],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(d.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(d.n,3));g.setAttribute('color',new T.Float32BufferAttribute(d.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(d.u,2));g.setIndex(d.i);return g;}
  build(parent,mats){for(const k in this.d){const me=new T.Mesh(this.geo(k),mats[k]);me.castShadow=!['glass','glow','sign'].includes(k);me.receiveShadow=k!=='glow';if(k==='glass')me.renderOrder=3;parent.add(me);}}
}
let prims={};
function prim(k,a=1,seg){
  const lo=S.look===0,id=k+a.toFixed(3)+(seg||'');if(prims[id])return prims[id];
  const n=seg||(lo?7:20);
  return prims[id]=k==='b'?new T.BoxGeometry(1,1,1):k==='c'?new T.CylinderGeometry(a,1,1,n):k==='s'?new T.SphereGeometry(1,lo?6:a<.6?8:a<.9?12:22,lo?4:a<.6?6:a<.9?8:15):new T.TorusGeometry(1,a,lo?5:10,lo?12:40);
}

/* ───────── lettering for signs, one shared texture ───────── */
const SIGNS=[['VIRTUAL SCIENCE CENTRE',11,'#12444d','#ffe3a1'],['Aviation hangar',4.4,'#12444d','#fff'],['Launch pad',4.4,'#12444d','#fff'],['Deep sea hall',4.4,'#12444d','#fff'],['Herb garden',5,'#7a4a26','#fff3d6'],
 ['Lavender',3.6,'#fff8e6','#3a2a18'],['Mint',3.6,'#fff8e6','#3a2a18'],['Marigold',3.6,'#fff8e6','#3a2a18'],['Aloe',3.6,'#fff8e6','#3a2a18'],['Rosemary',3.6,'#fff8e6','#3a2a18'],['Butterfly pea',3.6,'#fff8e6','#3a2a18'],['Lookout hill',5,'#7a4a26','#fff3d6'],
 ['Human body hall',6.2,'#9c3f52','#fff'],['Chemistry lab',5.2,'#1f7a55','#fff'],['Light, sound and waves',8.4,'#5b3fa0','#fff'],['Power station',5.2,'#b5561a','#fff'],['中 医 馆',3.6,'#3a2418','#ffd98a'],['中医馆 Chinese medicine hall',9,'#8e2a22','#ffe3a1']];
const sc=document.createElement('canvas');sc.width=1024;sc.height=2048;const sTex=new T.CanvasTexture(sc);sTex.colorSpace=T.SRGBColorSpace;sTex.anisotropy=8;
const slot=i=>{const h=80,w=Math.min(1020,h*SIGNS[i][1]);return [0,i*84,w,h];};
function letter(){const x=sc.getContext('2d');SIGNS.forEach(([t,,bg,fg],i)=>{const [a,b,w,h]=slot(i);x.fillStyle=bg;x.fillRect(a,b,w,h);x.strokeStyle=fg;x.globalAlpha=.55;x.lineWidth=2;x.strokeRect(a+5,b+5,w-10,h-10);x.globalAlpha=1;x.fillStyle=fg;let f=50;do{x.font=`${f}px Marcellus,Georgia,serif`;f-=2;}while(x.measureText(t).width>w-40);x.textAlign='center';x.textBaseline='middle';x.fillText(t,a+w/2,b+h/2+3);});sTex.needsUpdate=true;}
letter();document.fonts?.load('50px Marcellus').then(letter,()=>{});
function sign(B,i,h,x,y,z,ry=0,rx=0){const [a,b,w,hh]=slot(i),g=new T.PlaneGeometry(h*SIGNS[i][1]*(w/(hh*SIGNS[i][1])),h),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(a+u.getX(k)*w)/1024,1-(b+(1-u.getY(k))*hh)/2048);B.add('sign','#ffffff',g,mat4(x,y,z,ry,rx));}

/* ───────── collision ───────── */
let boxes=[],rounds=[],ramps=[]; // ramps: [x0, x1, z0, z1, height at z0, height at z1]
const solid=(x0,x1,z0,z1,y0,y1)=>boxes.push([x0,x1,z0,z1,y0,y1]);
const round=(x,z,r,y1,y0=-9)=>rounds.push([x,z,r,y1,y0]);
function groundAt(x,z,y){let g=H(x,z);for(const b of boxes)if(x>b[0]-.2&&x<b[1]+.2&&z>b[2]-.2&&z<b[3]+.2&&y>=b[5]-.42&&b[5]>g)g=b[5];for(const c of rounds)if(y>=c[3]-.42&&c[3]>g&&Math.hypot(x-c[0],z-c[1])<c[2])g=c[3];for(const r of ramps)if(x>r[0]&&x<r[1]&&z>=r[2]&&z<=r[3]){const h=lerp(r[4],r[5],(z-r[2])/(r[3]-r[2]));if(h>g&&h<=y+.6)g=h;}return g;}
function push(p,r){
  for(const b of boxes){if(p.y>b[5]-.42||p.y+1.5<b[4])continue;const cx=clamp(p.x,b[0],b[1]),cz=clamp(p.z,b[2],b[3]);let dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);
    if(d>=r)continue;if(d>1e-4){p.x=cx+dx/d*r;p.z=cz+dz/d*r;}else{const a=[p.x-b[0],b[1]-p.x,p.z-b[2],b[3]-p.z],k=a.indexOf(Math.min(...a));if(k===0)p.x=b[0]-r;else if(k===1)p.x=b[1]+r;else if(k===2)p.z=b[2]-r;else p.z=b[3]+r;}}
  for(const c of rounds){if(p.y>c[3]-.42||p.y+1.5<c[4])continue;const dx=p.x-c[0],dz=p.z-c[1],d=Math.hypot(dx,dz),m=c[2]+r;if(d<m&&d>1e-4){p.x=c[0]+dx/d*m;p.z=c[1]+dz/d*m;}}
}

/* ───────── people ───────── */
const BODY=[{leg:.8,tor:.56,sh:.195,head:.155,limb:.072,neck:.05},{leg:.86,tor:.58,sh:.185,head:.132,limb:.06,neck:.07}];
// One head shape serves the face, the hair and the headwear, so they always fit each other.
const facing=(d,wy=.62)=>d.z>0?ss(-.1,.1,1-Math.hypot(d.x/.8,(d.y+.24)/wy)-.0):0;
function headShape(fn){
  const L=S.look,g=new T.SphereGeometry(1,L===0?12:36,L===0?9:28),p=g.attributes.position,d=new V3();
  for(let i=0;i<p.count;i++){d.fromBufferAttribute(p,i).normalize();let {x,y,z}=d;const t=Math.max(0,-y);x*=.84*(1-.3*t*t);z*=z>0?.96*(1-.1*t):.98*(1-.34*t*t);y*=1.1;const k=fn?fn(d):1;p.setXYZ(i,x*k,y*k,z*k);}
  g.computeVertexNormals();if(L!==0){const n=g.attributes.normal,w=37;for(let j=0;j<29;j++){const a=j*w,b=a+w-1;const nx=n.getX(a)+n.getX(b),ny=n.getY(a)+n.getY(b),nz=n.getZ(a)+n.getZ(b),l=Math.hypot(nx,ny,nz)||1;n.setXYZ(a,nx/l,ny/l,nz/l);n.setXYZ(b,nx/l,ny/l,nz/l);}}
  return g;
}
const hairline=d=>d.z>0?lerp(-.1,.5,Math.pow(d.z,1.5)):lerp(-.1,-.66,-d.z);
const shade=(hex,k)=>'#'+new Color(hex).multiplyScalar(k).getHexString();
const glint=new T.MeshBasicMaterial({color:'#ffffff'});
function person(a){ // a = choices from avatar.js
  const L=S.look,D=BODY[L],g=new T.Group(),seg=L===0?7:18,parts={},skin=SKIN[a.skin][1],hair=HAIRCOL[a.hairCol][1],top=CLOTH[a.topCol][1],bot=CLOTH[a.botCol][1],hc=CLOTH[a.headCol][1],pk=CLOTH[a.pack][1],fit=OUTFIT[a.outfit],low=BOTTOM[a.bottom],on=HEAD[a.head],boots='#40291c';
  const coat='#eceae3',sleeve=fit==='Lab coat'?coat:fit==='Explorer'?'#d8cdb4':top,short=fit==='Polo shirt';
  const part=(name,parent,x,y,z,fn)=>{const B=new Batch();fn(B);const me=new T.Mesh(B.geo('m'),charMat);me.castShadow=true;const h=new T.Group();if(B.d.glint)h.add(new T.Mesh(B.geo('glint'),glint));h.position.set(x,y,z);h.add(me);parent.add(h);parts[name]=h;return h;};
  const cap=(B,c,r,len,y,x=0,z=0,rx=0,rz=0,ry=0)=>B.add('m',c,new T.CapsuleGeometry(r,Math.max(.01,len-2*r),r<.03||!L?2:5,r<.03?6:seg),mat4(x,y,z,ry,rx,rz));
  const lathe=(B,c,pts,sc=[1,1,.72])=>B.add('m',c,new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),seg+4),mat4(0,0,0,0,0,0,sc));
  const hip=part('hips',g,0,D.leg,0,B=>{
    const s=D.sh,t=D.tor,z=s*.72;
    lathe(B,top,[[s*.9,-.05],[s*1.0,-.05],[s*.96,.04],[s*.9,t*.3],[s*1.0,t*.62],[s*1.04,t*.78],[s*.98,t*.87],[s*.7,t*.96],[s*.32,t*1.02],[0,t*1.02]]);
    if(low==='Skirt')lathe(B,bot,[[s*.7,-.01],[s*.95,-.07],[s*1.5,-D.leg*.44],[s*1.44,-D.leg*.44],[s*.86,-.08]],[1,1,.76]);
    else lathe(B,bot,[[0,-.14],[s*.62,-.135],[s*.93,-.08],[s*.93,-.02],[s*.86,.0]]);
    if(fit==='Explorer'){B.add('m','#4d3220',new T.TorusGeometry(s*.89,.02,6,seg+4),mat4(0,t*.2,0,0,Math.PI/2,0,[1,.75,1.4]));B.box('m','#c9a24a',.05,.045,.02,0,t*.2,z*.9);for(const k of [-1,1])B.box('m',shade(top,.8),.085,.09,.025,k*s*.46,t*.6,z*.98,k*.32);B.add('m','#9c3a2c',new T.TorusGeometry(s*.42,.034,8,seg+4),mat4(0,t*.985,.004,0,Math.PI/2+.16));}
    if(fit==='Hoodie'){B.add('m',shade(top,.86),new T.TorusGeometry(s*.5,.052,8,seg+4),mat4(0,t*.95,-.03,0,Math.PI/2+.42,0,[1,1.05,1]));B.box('m',shade(top,.84),s*1.02,.12,.035,0,t*.3,z*.8,0,-.06);for(const k of [-1,1])cap(B,'#e6e3d9',.007,.16,t*.74,k*.04,z*1.02);}
    if(fit==='Polo shirt'){for(const k of [-1,1])B.box('m',shade(top,1.25),.085,.022,.05,k*.052,t*.985,s*.27,k*.5,.5);B.box('m',shade(top,.8),.03,.13,.012,0,t*.86,z*.72,0,-.32);}
    if(fit==='Lab coat'){B.add('m',coat,new T.CylinderGeometry(s*1.075,s*1.12,t*.62,seg+4,1,true,.36,Math.PI*2-.72),mat4(0,t*.62,0,0,0,0,[1,1,.78]));B.add('m',coat,new T.CylinderGeometry(s*1.12,s*1.42,t*.72,seg+4,1,true,.36,Math.PI*2-.72),mat4(0,-t*.04,0,0,0,0,[1,1,.8]));B.add('m',coat,new T.SphereGeometry(s*1.075,seg+4,8,Math.PI/2+.36,Math.PI*2-.72,.42,1.15),mat4(0,t*.66,0,0,0,0,[1,1.02,.8]));for(const k of [-1,1]){B.box('m',shade(coat,.86),.05,.2,.014,k*.058,t*.8,z*1.1,k*.3,-.1,k*.24);B.box('m',shade(coat,.9),.1,.085,.014,k*s*.62,-.02,z*1.14,k*.5);}}
    else if(!a.bare){cap(B,pk,.118,.36,t*.52,0,-z-.085);cap(B,shade(pk,.78),.075,.18,t*.36,0,-z-.185);B.box('m','#2f221a',.2,.022,.02,0,t*.62,-z-.2);for(const k of [-1,1])B.add('m',shade(pk,.7),new T.TorusGeometry(.17,.017,5,12,Math.PI),mat4(k*s*.55,t*.66,-.01,-Math.PI/2,0,0,[.86,1,1]));}
    B.cyl('m',skin,.05,.058,D.neck+.08,0,t*1.03,0,0,0,0,seg);
  });
  part('head',hip,0,D.tor*1.02+D.neck,0,B=>{const r=D.head,y=r*.95,at=(g2,x=0,yy=0,z=0)=>B.add('m',g2.c,g2.g,mat4(x,y+yy,z,0,0,0,r));
    at({c:skin,g:headShape()});
    for(const s of [-1,1]){const ex=s*r*.33,ey=y+r*.02,ez=r*.8;
      B.sph('m','#f6f3ee',r*.2,ex,ey,ez,[1,.7,.72],s*.3);B.sph('m','#4a2d1b',r*.115,ex-s*r*.012,ey,ez+r*.1,[1,1,.5],s*.16);B.sph('m','#0a0808',r*.066,ex-s*r*.012,ey,ez+r*.142,[1,1,.35],s*.16);B.sph('glint','#ffffff',r*.024,ex+r*.03,ey+r*.045,ez+r*.158);
      B.add('m',shade(skin,.82),new T.SphereGeometry(r*.215,L?16:9,8,0,7,0,1.16),mat4(ex,ey,ez,s*.3,.12,0,[1,.76,.75]));
      B.add('m',shade(hair,.9),new T.CapsuleGeometry(r*.03,r*.26,3,6),mat4(s*r*.35,y+r*.27,r*.85,s*.42,0,Math.PI/2+s*.07));
      B.sph('m',skin,r*.17,s*r*.83,y-r*.08,-r*.04,[.38,1,.68],s*.25);}
    cap(B,skin,r*.062,r*.4,y-r*.1,0,r*.93,-.24);B.sph('m',skin,r*.092,0,y-r*.24,r*.985,[1.15,.8,.9]);
    const lip=new Color(skin).lerp(new Color('#7c2f2c'),.5).getHexString();B.add('m','#'+lip,new T.TorusGeometry(r*.26,r*.03,6,14,1.3),mat4(0,y-r*.3,r*.84,0,.12,-Math.PI/2-.65));
    const style=HAIR[a.hair],wraps=on==='Headscarf'||on==='Turban',capOn=on==='Cap'||on==='Sun hat';
    if(!wraps){ // hair: a shell that sinks under the skin at the hairline
      const vol={Short:.085,Swept:.1,Bob:.1,Long:.1,Ponytail:.06,Bun:.06,Curls:.17,'Buzz cut':.022}[style]*(capOn?.6:1);
      at({c:hair,g:headShape(d=>{const k=ss(-.09,.07,d.y-hairline(d)),n=style==='Buzz cut'?0:noise(d.x*(style==='Curls'?9:3.4)+9,d.y*3+d.z*(style==='Curls'?9:2.4)+5)-.5;return lerp(.93,1+vol+n*vol*(style==='Curls'?.9:.5)+(style==='Swept'&&d.x>.05&&!capOn?ss(.2,.8,d.y)*.1:0),k);})});
      if(style==='Short'&&!capOn)for(let i=0;i<7;i++)B.sph('m',hair,r*.2,(i-3)*r*.15,y+r*(.8-.02*(i-3)**2),r*(.56-.03*Math.abs(i-3)),[.8,.62,1.1],(i-3)*.2,.5);
      if(style==='Swept'&&!capOn)for(let i=0;i<6;i++)B.sph('m',hair,r*.27,r*(-.42+i*.17),y+r*(.76+.03*i),r*(.6-.07*i),[1.2,.55,.8],.4,.3,-.3);
      if(style==='Bob'||style==='Long'){const h=style==='Bob'?1.25:2.35,gg=new T.CylinderGeometry(r*.93,r*(style==='Bob'?1.02:.9),r*h,L?26:10,4,true,1.12,Math.PI*2-2.24),p=gg.attributes.position;for(let i=0;i<p.count;i++){const v=.5-p.getY(i)/(r*h),w=1+Math.sin(Math.atan2(p.getX(i),p.getZ(i))*14)*.018*v;p.setX(i,p.getX(i)*w);p.setZ(i,p.getZ(i)*w-r*.1*v);}gg.computeVertexNormals();B.add('m',hair,gg,mat4(0,y+r*.1-r*h/2,-r*.02));for(const s of [-1,1])cap(B,hair,r*.12,r*(h*.8+.2),y-r*(h*.4-.12),s*r*.84,r*.3,0,s*.03);}
      if(style==='Ponytail'){B.sph('m',hair,r*.26,0,y+r*.42,-r*1.05);B.add('m',hair,new T.SphereGeometry(r*.3,12,10),mat4(0,y-r*.35,-r*1.24,0,.16,0,[.82,2.7,.72]));B.tor('m',hc,r*.17,r*.05,0,y+r*.36,-r*1.12,0,.9);}
      if(style==='Bun'){B.sph('m',hair,r*.42,0,y+r*.98,-r*.42,[1,.85,1]);B.tor('m',hc,r*.29,r*.05,0,y+r*.8,-r*.34,0,Math.PI/2-.45);}
      if(style==='Curls'){const rr=rng(4);for(let i=0;i<(L?90:26);i++){const u=rr()*2-1,t=rr()*6.283,q=Math.sqrt(1-u*u),d={x:q*Math.cos(t),y:u,z:q*Math.sin(t)};if(d.y<hairline(d)+.1||(capOn&&d.y>.25))continue;B.sph('m',hair,r*(.17+rr()*.07),d.x*r*.98,y+d.y*r*1.2,d.z*r*1.04);}}
    }
    if(on==='Headscarf'){at({c:hc,g:headShape(d=>lerp(1.1+.03*(noise(d.x*5+3,d.y*6+d.z*3)-.5),.9,facing(d,.74)))});B.add('m',hc,new T.LatheGeometry([[r*.8,r*.35],[r*.86,0],[r*.95,-r*.4],[D.sh*1.08,-r*.95],[D.sh*1.12,-r*1.35],[D.sh*.95,-r*1.38]].map(q=>new T.Vector2(...q)),seg+4),mat4(0,y-r*.62,-.004,0,0,0,[1,1,.8]));B.sph('m',shade(hc,1.3),r*.07,r*.42,y-r*1.12,r*.78);}
    if(on==='Turban'){at({c:hc,g:headShape(d=>lerp(.93,1.16,ss(-.08,.06,d.y-(d.z>0?lerp(.0,.4,d.z):lerp(0,-.4,-d.z)))))});for(let i=0;i<4;i++)for(const s of [-1,1])B.add('m',shade(hc,i%2?.88:1),new T.TorusGeometry(r*(1.0-i*.1),r*.13,7,L?26:12),mat4(0,y+r*(.42+i*.17),-r*.05,0,Math.PI/2-.14,s*(.24-i*.03),[.93,1.06,1.3]));}
    if(on==='Cap'){at({c:hc,g:headShape(d=>lerp(.9,1.135,ss(-.02,.07,d.y-.32)))});const b=new T.Shape();b.absarc(0,0,r*.98,.12*Math.PI,.88*Math.PI);b.quadraticCurveTo(0,r*.52,r*.91,r*.36);const e=new T.ExtrudeGeometry(b,{depth:r*.045,bevelEnabled:false,curveSegments:14});B.add('m',shade(hc,.82),e,mat4(0,y+r*.44,r*.56,0,Math.PI/2+.14));B.sph('m',hc,r*.07,0,y+r*1.24,0);}
    if(on==='Sun hat'){B.add('m',hc,new T.LatheGeometry([[0,r*.86],[r*.5,r*.84],[r*.84,r*.62],[r*.98,r*.06],[r*1.5,-r*.03],[r*1.95,-r*.14],[r*1.95,-r*.19],[r*1.4,-r*.08],[r*.9,-r*.02]].map(q=>new T.Vector2(...q)),L?34:12),mat4(0,y+r*.44,-r*.02,0,-.1));B.add('m',shade(hc,.55),new T.CylinderGeometry(r*.97,r*.995,r*.16,L?30:12,1,true),mat4(0,y+r*.6,-r*.03,0,-.1));}
    if(a.glasses)for(const s of [-1,1]){B.tor('m','#1d1d20',r*.235,r*.026,s*r*.33,y+r*.02,r*1.0,s*.12);cap(B,'#1d1d20',r*.022,r*.95,y+r*.06,s*r*.72,r*.52,Math.PI/2,0,s*.2);if(s>0)cap(B,'#1d1d20',r*.022,r*.2,y+r*.06,0,r*1.02,0,Math.PI/2);}
  });
  for(const s of [-1,1]){const n=s<0?'L':'R',al=D.tor*.54,w=D.limb;
    const arm=part('arm'+n,hip,s*D.sh*.99,D.tor*.8,0,B=>{if(short){cap(B,sleeve,w*1.1,al*.5,-al*.1);cap(B,skin,w*.8,al,-al*.42);B.cyl('m',sleeve,w*1.08,w*1.18,al*.62,0,-al*.28,0,0,0,0,seg);}else cap(B,sleeve,w*1.06,al*1.12,-al*.41);});
    part('fore'+n,arm,0,-al*.85,0,B=>{const long=fit==='Hoodie'||fit==='Lab coat';B.cyl('m',long?sleeve:skin,w*.86,w*.62,al*.82,0,-al*.4,0,0,0,0,seg);if(fit==='Explorer')B.cyl('m',shade(sleeve,.9),w*1.02,w*1.02,.05,0,-.03,0,0,0,0,seg);if(long)B.cyl('m',shade(sleeve,.86),w*.76,w*.76,.035,0,-al*.8,0,0,0,0,seg);
      B.sph('m',skin,w*.74,0,-al*.95,.004,[.62,1.1,.95]);for(let i=0;i<4;i++)cap(B,skin,w*.165,al*.3,-al*1.17+Math.abs(i-1.4)*.004,0,w*(.42-i*.27),.05);cap(B,skin,w*.18,al*.24,-al*.98,-s*w*.3,w*.66,-.5,s*.2);});
    const kl=D.leg*.47,ex=low==='Trousers';
    const l=part('leg'+n,g,s*D.sh*.48,D.leg,0,B=>{if(low==='Skirt')B.cyl('m',skin,w*1.05,w*.86,kl,0,-kl*.5,0,0,0,0,seg);else{B.cyl('m',bot,w*1.42,w*(ex?1.06:1.3),ex?kl:kl*.92,0,-kl*(ex?.5:.46),0,0,0,0,seg);if(!ex)B.cyl('m',skin,w*.92,w*.86,kl*.3,0,-kl*.88,0,0,0,0,seg);}B.sph('m',ex?bot:skin,w*(ex?1.06:.87),0,-kl,0);});
    part('shin'+n,l,0,-kl,0,B=>{const h=D.leg*.45;if(ex)B.cyl('m',bot,w*1.04,w*.9,h*.9,0,-h*.42,0,0,0,0,seg);else{B.cyl('m',skin,w*.86,w*.62,h*.8,0,-h*.38,0,0,0,0,seg);B.cyl('m','#e6e3d9',w*.72,w*.7,h*.24,0,-h*.66,0,0,0,0,seg);}
      B.cyl('m',boots,w*.98,w*.92,h*.3,0,-h*.86,0,0,0,0,seg);B.add('m',boots,new T.CapsuleGeometry(w*.86,w*1.7,L===0?2:4,L?14:seg),mat4(0,-h*1.03,w*.72,0,Math.PI/2,0,[1,1,.8]));B.box('m','#1c1512',w*1.6,.02,w*3.3,0,-h*1.03-w*.68,w*.72);});}
  let tail;if(fit==='Explorer'){const tg=new T.PlaneGeometry(.1,.42,1,6);tg.translate(0,-.21,0);tail=new T.Mesh(tg,mk({color:'#9c3a2c',side:T.DoubleSide}));tail.position.set(D.sh*.5,D.tor*.98,-D.sh*.4);hip.add(tail);tail.userData.y=tg.attributes.position.array.slice();}
  if(S.look===0){const b=new T.Mesh(new T.CircleGeometry(.38,16),blobMat);b.rotation.x=-Math.PI/2;b.position.y=.03;g.add(b);g.userData.blob=b;}
  g.userData={...g.userData,parts,tail,ph:Math.random()*6,hipY:D.leg};return g;
}
function drop(o){o.parent?.remove(o);o.traverse(c=>{if(c.geometry)c.geometry.dispose();});}
function dress(){ // rebuilds only the player, so choices show at once
  const old=player;player=person(S.avatar||DEFAULT);if(old&&old.parent===world){player.position.copy(old.position);player.rotation.y=old.rotation.y;player.add(glider);drop(old);}world.add(player);
}
function pose(g,dt,sp,mode='walk'){ // sp in m/s
  const u=g.userData,p=u.parts;u.ph+=dt*(sp>.2?3.2+sp*1.05:1.6);const a=Math.sin(u.ph),run=clamp(sp/8,0,1),amp=sp>.2?.45+run*.55:0,k=1-Math.exp(-dt*14);
  const to=(o,x,z=0)=>{o.rotation.x=lerp(o.rotation.x,x,k);o.rotation.z=lerp(o.rotation.z,z,k);};
  let y=u.hipY;
  if(mode==='walk'){
    to(p.legL,a*amp);to(p.legR,-a*amp);to(p.shinL,amp?Math.max(0,-Math.cos(u.ph))*(.5+run*1.1):0);to(p.shinR,amp?Math.max(0,Math.cos(u.ph))*(.5+run*1.1):0);
    const br=amp?0:Math.sin(u.ph)*.03;to(p.armL,-a*amp*.9,-.12-br);to(p.armR,a*amp*.9,.12+br);to(p.foreL,-.2-run*1.2);to(p.foreR,-.2-run*1.2);
    to(p.hips,run*.2+(amp?.03:0));y+=amp?Math.abs(Math.cos(u.ph))*.05*(1+run)-.03:br*.3;
  }else if(mode==='wave'){to(p.legL,0);to(p.legR,0);to(p.shinL,0);to(p.shinR,0);to(p.armL,0,-.12);to(p.armR,-.2,2.5+Math.sin(u.ph*4)*.25);to(p.foreL,-.2);to(p.foreR,-.1,.3+Math.sin(u.ph*4)*.3);to(p.hips,0);}
  else if(mode==='air'){to(p.legL,.5);to(p.legR,-.55);to(p.shinL,.4);to(p.shinR,.9);to(p.armL,-.5,-.9);to(p.armR,-.5,.9);to(p.foreL,-.4);to(p.foreR,-.4);to(p.hips,.1);}
  else{to(p.legL,.25+a*.06);to(p.legR,.4-a*.06);to(p.shinL,.3);to(p.shinR,.5);to(p.armL,-2.9,-.22);to(p.armR,-2.9,.22);to(p.foreL,-.12);to(p.foreR,-.12);to(p.hips,.28);}
  p.hips.position.y=lerp(p.hips.position.y,y,k);
  if(u.tail){const P=u.tail.geometry.attributes.position,s=u.tail.userData.y,w=clamp(sp/7,0,1)+(mode==='glide'?.8:0);for(let i=0;i<P.count;i++){const d=-s[i*3+1];P.setXYZ(i,s[i*3]+Math.sin(U.t.value*5+d*7)*.05*d*2,-d*(1-w*.72),-d*Math.min(1,w)*.95+Math.sin(U.t.value*9+d*9)*.09*d*(1+w));}P.needsUpdate=true;}
}

function sit(g){const p=g.userData.parts;for(const s of ['L','R']){p['leg'+s].rotation.x=-1.5;p['shin'+s].rotation.x=1.45;p['arm'+s].rotation.x=-.45;p['fore'+s].rotation.x=-.75;}if(g.userData.tail)g.userData.tail.visible=false;}

/* ───────── the world ───────── */
const who=o=>({...DEFAULT,...o});
let world,ups=[],charMat,blobMat,glass,tags={},player,glider,npcs=[],guides=[],picks=[],zoneG={},flat={},zoneUps={},lifts=[],k0,sea,sky,skyU,seaU=[],lampMat,halo,rigs=null,rings=[];
const FLOWERS=[[-33.5,22.4],[-21,33],[16.5,20],[11,-20],[HILL[0],HILL[1]]];

const GL={noise:`float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}`,
 end:'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'};
function makeSky(){
  skyU={top:{value:new Color()},hor:{value:new Color()},sunC:{value:new Color()},sunD:{value:new V3(0,1,0)},uT:U.t,night:{value:0},disc:{value:1}};
  const m=new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,defines:{LK:S.look},vertexShader:'varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
   fragmentShader:'varying vec3 d;uniform vec3 top,hor,sunC,sunD;uniform float uT,night,disc;'+GL.noise+`void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62));float s=max(dot(n,sunD),0.);
    c+=sunC*(pow(s,7.)*.16+pow(s,60.)*.25)*(1.-night*.7);
    if(night>.5){vec2 q=n.xz/(n.y+.35)*46.;vec2 g=floor(q);float r=h2(g);float st=smoothstep(.12,.0,length(fract(q)-.5-(vec2(h2(g+3.),h2(g+7.))-.5)*.6))*step(.9,r);c+=st*smoothstep(.05,.35,n.y)*vec3(.9,.95,1.)*(.6+.4*sin(uT*2.+r*90.));}
    #if LK!=0
    if(n.y>.02){vec2 p=n.xz/(n.y+.16)*1.15+vec2(uT*.006,0.);float f=fb(p*1.5);
      float a=smoothstep(.46,.8,f)*smoothstep(.03,.22,n.y);vec3 cc=mix(sunC*1.05,hor*.8,smoothstep(.5,.85,fb(p*1.5+sunD.xz*.12)));c=mix(c,cc*mix(1.,.22,night),a*.85);
    }
    #endif
    float ds=mix(.9991,.9986,night);c=mix(c,mix(sunC*1.6,vec3(.95,.97,1.),night),smoothstep(ds,ds+.0003,s)*disc);gl_FragColor=vec4(c,1.);`+GL.end+'}'});
  const s=new T.Mesh(new T.SphereGeometry(400,32,20),m);s.frustumCulled=false;s.renderOrder=-5;return s;
}
function makeSea(geo,pond){
  const u={deep:{value:new Color(['#2f5a6b','#123f55'][S.look])},shal:{value:new Color(['#5d8a84','#4c8d8c'][S.look])},hor:skyU.hor,top:skyU.top,sunC:skyU.sunC,sunD:skyU.sunD,uT:U.t,far:{value:200},dim:{value:1}};seaU.push(u);
  return new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,transparent:true,defines:{LK:S.look,POND:pond?1:0},vertexShader:`varying vec3 w;uniform float uT;void main(){vec4 p=modelMatrix*vec4(position,1.);
     #if POND==0
     p.y+=sin(p.x*.22+uT*.9)*.09+sin(p.z*.31+uT*1.2+p.x*.1)*.08;
     #if LK==0
     p.y+=sin(p.x*1.7+uT*1.4)*.12*sin(p.z*1.3+uT);
     #endif
     #endif
     w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
   fragmentShader:'varying vec3 w;uniform vec3 deep,shal,hor,top,sunC,sunD;uniform float uT,far,dim;'+GL.noise+`void main(){
     if(w.x>${PIT[0].toFixed(1)}&&w.x<${PIT[1].toFixed(1)}&&w.z>${PIT[2].toFixed(1)}&&w.z<${PIT[3].toFixed(1)})discard;
     #if POND==1
     float d=${POND[2].toFixed(1)}+.6-length(w.xz-vec2(${POND[0].toFixed(1)},${POND[1].toFixed(1)}));float sh=smoothstep(0.,6.,d);
     #else
     float a=atan(w.z,w.x),d=length(w.xz)-(54.2+4.*sin(a*3.+.7)+2.5*sin(a*5.+2.));float sh=smoothstep(0.,26.,d);
     #endif
     vec3 V=normalize(cameraPosition-w);float dist=length(cameraPosition-w);
     #if LK==0
     vec3 N=normalize(cross(dFdx(w),dFdy(w)));if(N.y<0.)N=-N;N=normalize(N+vec3(0,.6,0));
     #else
     vec2 q=w.xz*.9;float e=.12,fd=smoothstep(130.,10.,dist);float A=fb(q+uT*.22)+fb(q*1.9-uT*.3)*.5,Bx=fb(q+vec2(e,0)+uT*.22)+fb((q+vec2(e,0))*1.9-uT*.3)*.5,Bz=fb(q+vec2(0,e)+uT*.22)+fb((q+vec2(0,e))*1.9-uT*.3)*.5;vec3 N=normalize(vec3((A-Bx)*fd*${pond?'.5':'1.1'},1.${pond?'5':''},(A-Bz)*fd*${pond?'.5':'1.1'}));
     #endif
     vec3 c=mix(shal,deep,sh);float fr=pow(1.-max(dot(N,V),0.),4.);vec3 rf=mix(hor,top,clamp(reflect(-V,N).y*1.4,0.,1.));
     #if LK==0
     c*=.72+.55*max(dot(N,sunD),0.);c=mix(c,rf,fr*.25);c=mix(c,vec3(.82,.86,.8),smoothstep(1.3,.4,d)*.6);
     #else
     c=mix(c*.75,rf,clamp(fr*.9+.12,0.,1.));c+=sunC*pow(max(dot(reflect(-sunD,N),V),0.),240.)*2.2;c=mix(c,vec3(.85,.9,.9),smoothstep(1.2,.1,d+n2(w.xz*2.+uT*.3)*.9)*.55);
     #endif
     c*=dim;c=mix(c,hor,smoothstep(far*.25,far,dist));float al=mix(${pond?'.72,.9':'.55,1.'},smoothstep(0.,7.,d));gl_FragColor=vec4(c,al);`+GL.end+'}'}));
}

function groundCol(x,z,h,out){
  const n=noise(x*.09+3,z*.09)*.65+noise(x*.31,z*.31+7)*.35;kc('g1',out).lerp(kc('g2',_c),ss(.25,.75,n));
  out.lerp(kc('sand',_c),ss(1.05,.65,h));if(h>9)out.lerp(kc('g2',_c),ss(9,15,h)*.5);
  if(S.look===0){if(inPlaza(x,z))kc('tile2',out);else if(boxD(x,z,YARD)<=0||boxD(x,z,NOOK)<=0)kc('sand',out);else if(pathD(x,z)<1.7||inGarden(x,z))kc('path',out);const k=.93+h2(Math.round(x*3),Math.round(z*3))*.14;out.multiplyScalar(k);}
  if(pondD(x,z)<POND[2]+.4)out.lerp(kc('soil',_c),.5);
  return out;
}
const MW=156; // width of the ground sheet in metres
function groundTex(){
  const n=256,a=document.createElement('canvas');a.width=a.height=n;const x=a.getContext('2d'),im=x.createImageData(n,n),c=new Color();
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=(i/n-.5)*MW,Z=(j/n-.5)*MW;groundCol(X,Z,land(X,Z),c);const o=(j*n+i)*4;c.convertLinearToSRGB();im.data[o]=c.r*255;im.data[o+1]=c.g*255;im.data[o+2]=c.b*255;im.data[o+3]=255;}
  x.putImageData(im,0,0);
  const N=2048,b=document.createElement('canvas');b.width=b.height=N;const y=b.getContext('2d'),k=N/MW,P=v=>(v/MW+.5)*N,rnd=rng(5);y.imageSmoothingQuality='high';y.drawImage(a,0,0,N,N);
  const css=q=>K[q][S.look],real=S.look===1;
  // brush dabs give the painted lawn; fine speckle gives the natural one
  for(let i=0;i<(real?26000:5200);i++){const X=(rnd()-.5)*110,Z=(rnd()-.5)*110;if(H(X,Z)<1)continue;y.globalAlpha=real?.16:.2;y.fillStyle=rnd()<.5?css('g2'):css('g1');y.beginPath();if(real)y.arc(P(X),P(Z),.6+rnd()*2.4,0,7);else y.ellipse(P(X),P(Z),4+rnd()*13,2+rnd()*4,rnd()*.7-.35,0,7);y.fill();}
  y.globalAlpha=1;y.lineCap=y.lineJoin='round';
  const stroke=(w,col,al)=>{y.globalAlpha=al;y.strokeStyle=col;y.lineWidth=w*k;for(const p of PATHS){y.beginPath();p.forEach((q,i)=>{if(!i)y.moveTo(P(q[0]),P(q[1]));else if(i<p.length-1){const nx=p[i+1];y.quadraticCurveTo(P(q[0]),P(q[1]),P((q[0]+nx[0])/2),P((q[1]+nx[1])/2));}else y.lineTo(P(q[0]),P(q[1]));});y.stroke();}};
  stroke(3.6,css('g1'),.35);stroke(3,css('path'),1);stroke(2.2,css('sand'),.28);
  y.globalAlpha=1;y.fillStyle=css('path');y.beginPath();y.roundRect(P(-37),P(5),20*k,22*k,1.4*k);y.fill();y.fillStyle=css('sand');for(const b of [YARD,NOOK]){y.beginPath();y.roundRect(P(b[0]),P(b[2]),(b[1]-b[0])*k,(b[3]-b[2])*k,1.4*k);y.fill();}
  const speck=(cx,cz,r,m)=>{for(let i=0;i<m;i++){const t=rnd()*6.3,q=Math.sqrt(rnd())*r,X=cx+Math.cos(t)*q,Z=cz+Math.sin(t)*q;if(!inGarden(X,Z)&&pathD(X,Z)>1.4)continue;y.globalAlpha=.35;y.fillStyle=rnd()<.5?css('sand'):css('wood2');y.beginPath();y.arc(P(X),P(Z),.8+rnd()*(real?1.4:2.4),0,7);y.fill();}};speck(0,5,62,real?30000:14000);
  // plaza paving in rings, laid out from the fountain
  y.globalAlpha=1;y.fillStyle=css('tile');y.fillRect(P(-20),P(-30),40*k,31*k);y.beginPath();y.arc(P(0),P(6),13*k,0,7);y.fill();
  y.save();y.beginPath();y.arc(P(0),P(6),13*k,0,7);y.clip();
  for(let r=3;r<13;r+=1.25){const m=Math.round(r*5);for(let i=0;i<m;i++){const t=i/m*6.283+r;y.globalAlpha=.12+rnd()*(real?.4:.3);y.fillStyle=css('tile2');y.beginPath();y.arc(P(0),P(6),(r+1.2)*k,t,t+6.283/m-.03/r*2.4);y.arc(P(0),P(6),(r+.05)*k,t+6.283/m-.03/r*2.4,t,true);y.fill();}}
  y.globalAlpha=1;y.strokeStyle=css('roof');y.lineWidth=.32*k;for(const r of [5.4,12.6]){y.beginPath();y.arc(P(0),P(6),r*k,0,7);y.stroke();}
  y.fillStyle=css('trim');for(let i=0;i<8;i++){y.save();y.translate(P(0),P(6));y.rotate(i*Math.PI/4);y.beginPath();y.moveTo(0,-(i%2?7.6:9.6)*k);y.lineTo(.55*k,-5.7*k);y.lineTo(-.55*k,-5.7*k);y.fill();y.restore();}y.restore();
  const t=new T.CanvasTexture(b);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function terrain(){
  const n=S.look===0?62:156,g0=new T.PlaneGeometry(MW,MW,n,n).rotateX(-Math.PI/2),p=g0.attributes.position;
  for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i);if(S.look===0&&Math.abs(x)<74&&Math.abs(z)<74&&!inPlaza(x,z,2)&&!inGarden(x,z,1)&&campusD(x,z)>4){x+=(h2(i,1)-.5)*1.1;z+=(h2(i,2)-.5)*1.1;p.setX(i,x);p.setZ(i,z);}p.setY(i,land(x,z));}
  if(S.look===0){const g=g0.toNonIndexed(),q=g.attributes.position,c=new Color(),col=[];for(let i=0;i<q.count;i+=3){const x=(q.getX(i)+q.getX(i+1)+q.getX(i+2))/3,z=(q.getZ(i)+q.getZ(i+1)+q.getZ(i+2))/3;groundCol(x,z,land(x,z),c);for(let k=0;k<3;k++)col.push(c.r,c.g,c.b);}g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return new T.Mesh(g,mk({vertexColors:true}));}
  g0.computeVertexNormals();return new T.Mesh(g0,mk({map:groundTex(),rough:.95}));
}

const leafCard=()=>{const g=new T.PlaneGeometry(1,.62,1,1);return g;};
function blobGeo(seed){const L=S.look,g=new T.IcosahedronGeometry(1,L===0?1:1),p=g.attributes.position,N=g.attributes.normal;for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i);const k=1+(noise(_v.x*2+seed,_v.y*2+_v.z*1.7+seed)-.5)*(L===0?.5:.42);p.setXYZ(i,_v.x*k,_v.y*k,_v.z*k);if(L!==0)N.setXYZ(i,_v.x,_v.y+.15,_v.z);}return g;}
function trees(B,rnd){
  const L=S.look,blobs=[0,1,2].map(i=>blobGeo(i*7+1)),card=leafCard(),N=card.attributes.normal;
  const puff=(col,r,x,y,z,sq=.78)=>{
    B.add('leaf',col,blobs[rnd()*3|0],mat4(x,y,z,rnd()*6,0,0,[r*(L===0?1:.86),r*sq*(L===0?1:.86),r*(L===0?1:.86)]),.16);
    if(L===0)return;const n=70;
    for(let i=0;i<n;i++){const t=rnd()*6.283,u=rnd()*1.75-.75,q=Math.sqrt(Math.max(0,1-u*u)),nx=q*Math.cos(t),nz=q*Math.sin(t);_v.set(nx,u*.9+.15,nz);for(let k=0;k<4;k++)N.setXYZ(k,0,0,1);
      const s=r*(.27+rnd()*.15),d=B.d.leaf,o=d.n.length;B.add('leaf',col,card,mat4(x+nx*r*.94,y+u*r*sq*.94,z+nz*r*.94,rnd()*6.3,rnd()*3-1.5,rnd()*3,s),.3);
      for(let k=0;k<4;k++){d.n[o+k*3]=nx;d.n[o+k*3+1]=u+.15;d.n[o+k*3+2]=nz;}}};
  const trunk=(x,y,z,h,r,lean,col='bark')=>{for(let i=0;i<4;i++){const a=i/4;B.cyl('matte',col,r*(1-a*.5-.12),r*(1-a*.5),h/4+.12,x+lean*a*a*h,y+h*(a+.125),z,0,0,-lean*a*1.4,L===0?6:9);}};
  const pts=[],ok=(x,z,m)=>!taken(x,z,m)&&!inPlaza(x,z,m)&&!inGarden(x,z,m)&&pathD(x,z)>m*.8&&pondD(x,z)>POND[2]+m*.7&&Math.hypot(x-HILL[0],z-HILL[1])>10&&!(Math.abs(x)<9&&z>10)&&!(x>-24&&x<-6&&z>8&&z<27)&&Math.hypot(x+45,z-12)>9&&pts.every(p=>Math.hypot(p[0]-x,p[1]-z)>m*1.5);
  let n=0,i=0;
  while(n<40&&i++<900){const x=(rnd()-.5)*108,z=(rnd()-.5)*108,h=H(x,z);if(h<1.15||!ok(x,z,3))continue;pts.push([x,z]);n++;
    const s=.85+rnd()*.5,pink=rnd()<.2,c=()=>pink?'leaf3':rnd()<.5?'leaf':'leaf2',th=2.5*s+rnd();trunk(x,h-.2,z,th,.3*s,(rnd()-.5)*.12);round(x,z,.34*s,h+th);
    puff(c(),1.75*s,x,h+th+.9*s,z);const m=L===0?3:5;for(let k=0;k<m;k++){const t=k/m*6.28+rnd();puff(c(),(1+rnd()*.45)*s,x+Math.cos(t)*1.5*s,h+th+(.2+rnd()*.8)*s,z+Math.sin(t)*1.5*s);}}
  n=0;i=0;
  while(n<26&&i++<900){const t=rnd()*6.283,r=shore(t)-7+rnd()*3,x=Math.cos(t)*r,z=Math.sin(t)*r,h=H(x,z);if(h<.5||!ok(x,z,2))continue;pts.push([x,z]);n++;
    const ht=4+rnd()*2.4,ln=(rnd()-.5)*.24;trunk(x,h-.2,z,ht,.21,ln,'wood');round(x,z,.24,h+ht);const tx=x+ln*ht,ty=h+ht;
    for(let k=0;k<9;k++){const a=k/9*6.283+rnd()*.3,g=new T.PlaneGeometry(.7,2.5,2,L===0?3:6),p=g.attributes.position;for(let j=0;j<p.count;j++){const v=p.getY(j)+1.25,u=v/2.5,w=p.getX(j);p.setXYZ(j,w*Math.sin(Math.PI*Math.min(1,u*.93+.07)),.75*u-1.75*u*u-Math.abs(w)*.55,v*.9);}g.computeVertexNormals();if(L!==0){const q=g.attributes.normal;for(let j=0;j<q.count;j++)q.setXYZ(j,0,1,.3);}B.add('leaf','palm',g,mat4(tx,ty,z,a),.25);}
    for(let k=0;k<3;k++)B.sph('matte','wood2',.13,tx+Math.cos(k*2.1)*.2,ty-.15,z+Math.sin(k*2.1)*.2);}
  // rocks
  const rg=new T.IcosahedronGeometry(1,L===0?0:1),rp=rg.attributes.position;for(let j=0;j<rp.count;j++){_v.fromBufferAttribute(rp,j);const k=.8+noise(_v.x*3+5,_v.y*3+_v.z*2)*.5;rp.setXYZ(j,_v.x*k,_v.y*k*.7,_v.z*k);}rg.computeVertexNormals();
  for(i=0;i<46;i++){const t=rnd()*6.283,far=rnd()<.6,r=far?shore(t)-3+rnd()*5:20+rnd()*32,x=Math.cos(t)*r,z=Math.sin(t)*r;if(!far&&!ok(x,z,2.4)||far&&campusD(x,z)<3)continue;const s=.35+rnd()*(far?1.3:.7);B.add('matte','rock',rg,mat4(x,H(x,z)+s*.15,z,rnd()*6,rnd()*.4,0,s),.2);if(s>.6)round(x,z,s*.75,H(x,z)+s*.7);}
}

function museum(B){
  const W=18,z0=-28,z1=-5,hy=(FL+CE)/2,hh=CE-FL,w=.5;
  B.box('matte','floor',W*2+2,.45,z1-z0+2,0,FL-.225,(z0+z1)/2);solid(-W-1,W+1,z0-1,z1+1,-9,FL);
  for(let i=0;i<2;i++){B.box('matte','col',13,.15*(2-i),.5,0,G0+.075*(2-i),z1+1.25+i*.5);solid(-6.5,6.5,z1+1+i*.5,z1+1.5+i*.5,-9,G0+.15*(2-i));}
  const wall=(x,z,a,b)=>{B.box('wall','wall',a,hh,b,x,hy,z);solid(x-a/2,x+a/2,z-b/2,z+b/2,FL-1,CE);};
  for(const x of [-11,0,11])archway({T,S,mat4,solid,y0:FL},B,'wall','wall',x,z0,11,hh);for(const s of [-1,1])wall(s*17.38,z0,1.75,w);wall(W,(z0+z1)/2,w,z1-z0);upstairs(B,W,z0,z1,w);
  for(const s of [-1,1]){ // front wings: three tall windows each
    const x0=5.2,x1=W+.25,m=(x0+x1)/2,l=x1-x0;B.box('wall','wall',l,1.1,w,s*m,FL+.55,z1);B.box('wall','wall',l,1.9,w,s*m,CE-.95,z1);solid(Math.min(s*x0,s*x1),Math.max(s*x0,s*x1),z1-w/2,z1+w/2,FL-1,CE);
    for(let i=0;i<4;i++){const x=s*(x0+.6+i*(l-1.2)/3);B.box('wall','wall',1.2,hh,w+.06,x,hy,z1);B.box('matte','trim',1.5,.22,.8,x,CE-1.9,z1);}
    for(let i=0;i<3;i++){const x=s*(x0+.6+(i+.5)*(l-1.2)/3);B.box('glass','blue',3.1,5,.06,x,FL+3.6,z1);B.box('metal','dark',.07,5,.12,x,FL+3.6,z1);for(const y of [2.6,4.6])B.box('metal','dark',3.1,.07,.12,x,FL+y,z1);B.box('matte','trim',3.2,.12,.7,x,FL+1.15,z1);}
  }
  B.box('wall','wall',10.4,1.6,w,0,CE-.8,z1);
  // portico
  const pz=z1+.55;
  for(const x of [-6.1,-4.7,4.7,6.1]){B.cyl('matte','col',.36,.44,hh-1.5,x,FL+(hh-1.5)/2+.2,pz);B.box('matte','col',1.1,.3,1.1,x,FL+.15,pz);B.box('matte','col',1.06,.26,1.06,x,CE-1.33,pz);round(x,pz,.5,CE);}
  B.box('matte','col',14.6,1.2,1.7,0,CE-.6,pz-.1);B.box('matte','trim',15,.22,2,0,CE+.02,pz-.1);
  const pd=new T.Shape([[-7.4,0],[7.4,0],[0,2.5]].map(a=>new T.Vector2(...a)));B.add('matte','wall',new T.ExtrudeGeometry(pd,{depth:1.5,bevelEnabled:false}),mat4(0,CE+.13,pz-.95));
  B.add('matte','roof',prim('b'),mat4(-3.85,CE+1.5,pz-.2,0,0,.325,[8.3,.2,2.2]));B.add('matte','roof',prim('b'),mat4(3.85,CE+1.5,pz-.2,0,0,-.325,[8.3,.2,2.2]));
  B.tor('matte','trim',.62,.09,0,CE+1.05,pz+.6);B.sph('glow','lamp',.2,0,CE+1.05,pz+.6);for(let i=0;i<3;i++)B.tor('metal','yellow',.45,.03,0,CE+1.05,pz+.62,i*1.05,0,.4);
  sign(B,0,.86,0,CE-.62,pz+.77);
  // roof with the dome opening
  const sh=new T.Shape([[-W-.7,z0-.7],[W+.7,z0-.7],[W+.7,z1+.4],[-W-.7,z1+.4]].map(a=>new T.Vector2(a[0],-a[1]))),ho=new T.Path();ho.absarc(0,16.5,7,0,Math.PI*2,true);sh.holes.push(ho);
  B.add('matte','col',new T.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false,curveSegments:S.look===0?9:28}),mat4(0,CE,0,0,-Math.PI/2));
  solid(-W-.7,-6,z0-.7,z1+.4,CE,RT);solid(6,W+.7,z0-.7,z1+.4,CE,RT);solid(-6,6,z1-5.6,z1+.4,CE,RT);solid(-6,6,z0-.7,-22.4,CE,RT);round(0,-16.5,7.1,RT+7,CE);
  B.box('matte','trim',W*2+1.8,.3,.4,0,RT+.15,z1+.3);
  const seg=S.look===0?12:36;B.add('matte','trim',new T.TorusGeometry(7.05,.35,6,seg),mat4(0,RT+.1,-16.5,0,Math.PI/2));
  B.add('glass','blue',new T.SphereGeometry(7,seg,S.look===0?5:14,0,6.2832,0,Math.PI/2),mat4(0,RT,-16.5));
  for(let i=0;i<8;i++)B.add('metal','roof',new T.TorusGeometry(7.05,.1,5,S.look===0?10:28,Math.PI),mat4(0,RT,-16.5,i*Math.PI/8));
  for(const a of [.5,1])B.add('metal','roof',new T.TorusGeometry(7.05*Math.cos(a),.08,5,seg),mat4(0,RT+7.05*Math.sin(a),-16.5,0,Math.PI/2));
  B.cyl('metal','yellow',.05,.16,1.9,0,RT+7.9,-16.5);B.sph('metal','yellow',.3,0,RT+7.3,-16.5);
  // hall floor
  const f=FL+.012;B.add('matte','rug',new T.PlaneGeometry(4,12),mat4(0,f,-9.6,0,-Math.PI/2));B.add('matte','roof',new T.RingGeometry(4.2,5,seg),mat4(0,f+.004,-16.5,0,-Math.PI/2));B.add('matte','trim',new T.RingGeometry(5.1,5.3,seg),mat4(0,f+.004,-16.5,0,-Math.PI/2));
  // signs over the open doorways to the halls
  for(const [x,i] of [[-11,3],[0,2],[11,1]])sign(B,i,.72,x,FL+6.85,z0+.29);
  // rocket under the dome
  B.cyl('matte','col',2.9,3.1,.6,0,FL+.3,-16.5);round(0,-16.5,3,FL+.6);round(0,-16.5,1.1,FL+12);
  const rk=[[0,0],[.75,.0],[1.02,.5],[1.05,5.6],[.94,7.4],[.62,8.8],[.2,9.8],[0,10]].map(a=>new T.Vector2(...a)),ry=FL+1.9;
  B.add('gloss','white',new T.LatheGeometry(rk,S.look===0?8:28),mat4(0,ry,-16.5));for(const [y,h,c] of [[.8,.5,'red'],[4.6,.22,'dark'],[5.6,.22,'red']])B.cyl('gloss',c,1.07,1.07,h,0,ry+y,-16.5);
  B.cyl('gloss','red',.2,.62,1.35,0,ry+9.2,-16.5);B.cyl('metal','dark',.42,.75,.9,0,ry-.45,-16.5);
  for(let i=0;i<4;i++){const s=new T.Shape([[0,0],[1.25,-.9],[1.25,.5],[0,2.4]].map(a=>new T.Vector2(...a)));B.add('gloss','red',new T.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false}),new M4().makeTranslation(0,ry,-16.5).multiply(mat4(0,0,0,i*Math.PI/2+.4)).multiply(mat4(.95,0,-.06)));}
  B.add('metal','metal',new T.TorusGeometry(.3,.07,6,16),mat4(Math.sin(.4)*1.02,ry+6.4,-16.5+Math.cos(.4)*1.02,.4));B.sph('glow','blue',.26,Math.sin(.4)*.92,ry+6.4,-16.5+Math.cos(.4)*.92,[1,1,.5],.4);
  // airliner, hung from the ceiling
  B.base=mat4(11.2,FL+5.2,-16,-.6,0,.1);
  B.add('gloss','white',new T.CapsuleGeometry(.62,6,S.look===0?3:10,S.look===0?8:22),mat4(0,0,0,0,Math.PI/2));
  const wg=(a)=>new T.ExtrudeGeometry(new T.Shape(a.map(q=>new T.Vector2(...q))),{depth:.1,bevelEnabled:false});
  for(const s of [-1,1]){B.add('gloss','white',wg([[0,1.1],[s*4.4,-1.1],[s*4.4,-1.7],[0,-.7]]),mat4(0,-.2,0,0,Math.PI/2));B.add('gloss','blue',wg([[0,.5],[s*1.6,-.4],[s*1.6,-.8],[0,-.5]]),mat4(0,.2,-3,0,Math.PI/2));
    B.cyl('metal','blue',.26,.26,1,s*1.7,-.55,.5,0,Math.PI/2);B.cyl('metal','dark',.2,.2,1.02,s*1.7,-.55,.5,0,Math.PI/2);for(let i=0;i<9;i++)B.sph('gloss','dark',.085,s*.58,.16,2-i*.5,[.4,1,.8]);}
  B.add('gloss','blue',wg([[.9,0],[-.5,0],[-1.1,1.8],[-.55,1.8]]),mat4(.05,.45,-2.9,-Math.PI/2));B.add('gloss','dark',new T.SphereGeometry(.63,14,8,0,Math.PI,.9,.5),mat4(0,0,3,0,0));
  B.base=null;for(const [x,z] of [[10,-14],[12.4,-18]])B.cyl('metal','dark',.02,.02,3,x,CE-1.5,z,0,0,0,5);
  // submarine on a cradle
  B.base=mat4(-11.2,FL+2,-16,.55);
  B.add('gloss','yellow',new T.CapsuleGeometry(1.15,3.2,S.look===0?3:12,S.look===0?9:26),mat4(0,0,0,0,Math.PI/2));B.cyl('gloss','yellow',.5,.62,1,0,1.4,.2);B.cyl('gloss','red',.54,.54,.14,0,1.92,.2);B.cyl('metal','dark',.05,.05,1.1,.12,2.3,0);B.box('metal','dark',.12,.12,.4,.12,2.85,.1);
  for(const s of [-1,1]){for(const z of [-.9,.25,1.4]){B.tor('metal','metal',.32,.07,s*1.12,.15,z,Math.PI/2);B.sph('glow','lamp',.28,s*1.06,.15,z,[.35,1,1]);}B.box('gloss','red',1.1,.1,.7,s*1.3,0,-2,0,.1);}
  B.sph('glass','blue',.82,0,.1,2.25);B.tor('metal','metal',.86,.1,0,.1,2.2);B.box('gloss','red',.1,1.5,.7,0,.4,-2.5);B.tor('metal','dark',.62,.08,0,0,-3);for(let i=0;i<4;i++)B.box('metal','yellow',.16,1.1,.05,0,0,-3,0,0,i*Math.PI/4);
  for(const z of [-1.2,1.2])B.box('matte','wood',2.6,.9,.4,0,-1.45,z);B.base=null;round(-11.2,-16,2.5,FL+3);
  // benches and planters
  for(const [x,z] of [[7,-8.6],[-13.9,-12],[15.8,-9]]){B.cyl('matte','trim',.62,.48,.8,x,FL+.4,z);B.sph('leaf','leaf2',.75,x,FL+1.25,z,[1,.9,1]);round(x,z,.6,FL+.8);}
  for(const x of [-10.6,12]){const z=x<0?-6:-8.4;B.box('matte','wood',3,.14,.8,x,FL+.52,z);for(const s of [-1,1])B.box('matte','dark',.16,.46,.7,x+s*1.2,FL+.23,z);solid(x-1.5,x+1.5,z-.4,z+.4,FL,FL+.59);}
}

// the wide staircase, the landing and the doorway to light, sound and waves on the upper floor
const UP=FL+5;
function upstairs(B,W,z0,z1,w){
  const part=(a,b,y0,y1)=>{B.box('wall','wall',w,y1-y0,b-a,-W,(y0+y1)/2,(a+b)/2);solid(-W-w/2,-W+w/2,a,b,y0-(y0===FL?1:0),y1);};part(z0,-23.5,FL,CE);part(-20.5,z1,FL,CE);part(-23.5,-20.5,FL,UP);part(-23.5,-20.5,UP+2.8,CE);
  for(const z of [-23.6,-20.4])B.box('matte','trim',.7,2.9,.2,-W,UP+1.45,z);B.box('matte','trim',.7,.2,3.4,-W,UP+2.9,-22);sign(B,14,.3,-W+.29,UP+1.9,-18.9,Math.PI/2);
  const x0=-W+w/2,x1=-14.9,za=-7,zb=-17.5,n=20,xm=(x0+x1)/2;for(let i=0;i<n;i++){const y=(i+1)*5/n,z=za+(zb-za)*(i+.5)/n;B.box('matte','col',x1-x0,y,(za-zb)/n+.001,xm,FL+y/2,z);B.box('gloss','#7a5cff',x1-x0-.5,.012,.1,xm,FL+y+.006,z+.18);}
  ramps.push([x0,x1,zb,za,UP,FL]);for(let i=0;i<n;i++)solid(x0,x1,zb+(za-zb)*(n-1-i)/n,zb+(za-zb)*(n-i)/n,FL-1,FL+i*5/n);
  B.box('matte','col',-14.4-x0,.3,zb-z0,(x0-14.4)/2,UP-.15,(zb+z0)/2);solid(x0,-14.4,z0,zb,UP-.3,UP);
  const rail=(a,b,c,d,ya,yb)=>{const L=Math.hypot(d-c,yb-ya)||.01,run=Math.abs(d-c)>.05;if(run)B.add('metal','yellow',prim('b'),mat4(a,(ya+yb)/2+1.05,(c+d)/2,0,Math.atan2(ya-yb,d-c),0,[.08,.08,L]));else B.box('metal','yellow',b-a,.08,.08,(a+b)/2,ya+1.05,c);const m=Math.max(1,Math.round((run?Math.abs(d-c):b-a)/1.1));for(let i=0;i<=m;i++){const t=i/m;B.cyl('metal','dark',.025,.025,1.05,run?a:a+(b-a)*t,ya+(yb-ya)*t+.52,run?c+(d-c)*t:c,0,0,0,6);}const q=run&&ya!==yb?10:1;for(let i=0;i<q;i++){const u=i/q,v=(i+1)/q,y=[ya+(yb-ya)*u,ya+(yb-ya)*v],z=[c+(d-c)*u,c+(d-c)*v];solid(Math.min(a,b)-.05,Math.max(a,b)+.05,Math.min(...z)-.05,Math.max(...z)+.05,Math.min(...y)-.2,Math.max(...y)+1.1);}};
  rail(x1,x1,za,zb,FL,UP);rail(-14.4,-14.4,zb,-23.1,UP,UP);rail(-14.4,-14.4,-25.7,z0+.3,UP,UP);rail(x1,-14.4,zb,zb,UP,UP);
  for(const z of [-19,-26.8]){B.cyl('matte','col',.16,.2,4.7,-14.7,FL+2.35,z);round(-14.7,z,.22,UP-.3);}
  B.box('gloss','#7a5cff',.24,.012,1.6,-1.6,FL+.02,-6.4);B.box('gloss','#7a5cff',14.8,.012,.24,-8.9,FL+.02,-7.1+.9);sign(B,14,.5,xm+1.2,FL+3.05,-6.3,0);B.cyl('metal','dark',.03,.03,4.4,xm+1.2,FL+5.5,-6.35,0,0,0,6);
}

function garden(B,rnd){
  const y=G0,hed=(x,z,w,d)=>{const L=S.look;B.box('matte','hedge',w,.95,d,x,y+.47,z);solid(x-w/2,x+w/2,z-d/2,z+d/2,y-1,y+.95);const n=Math.round(Math.max(w,d)*(L===0?.9:1.4));for(let i=0;i<n;i++){const t=(i+.5)/n-.5;B.sph('leaf',i%3?'hedge':'leaf',.42+rnd()*.1,x+(w>d?t*w:0),y+.88,z+(w>d?0:t*d),[1,.62,1],rnd()*6);}};
  hed(-27,5,20.6,.7);hed(-37,10.9,.7,11.8);hed(-37,23.7,.7,6.2);hed(-32.5,27,9.6,.7);hed(-20.3,27,6.6,.7);hed(-17,8.6,.7,7);hed(-17,23.4,.7,7);
  // arch
  for(const s of [-1,1]){B.box('matte','wood',.22,3,.22,-17,y+1.5,16+s*1.9);round(-17,16+s*1.9,.2,y+3);}B.box('matte','wood',.3,.24,4.6,-17,y+3,16);B.box('matte','wood2',1.1,.14,4.2,-17,y+3.2,16);sign(B,4,.62,-16.83,y+2.62,16,Math.PI/2);
  for(let i=0;i<14;i++)B.sph('leaf',i%4===0?'leaf3':'leaf2',.26+rnd()*.14,-17+rnd()*.5-.25,y+3.32+rnd()*.15,16+(i/13-.5)*4.4);
  const stalk=(c,h,x,z)=>B.cyl('matte',c,.012,.018,h,x,y+.55+h/2,z,0,(rnd()-.5)*.3,(rnd()-.5)*.3,4);
  const herb=[
   (x,z)=>{for(let i=0;i<70;i++){const a=x+(rnd()-.5)*3.4,b=z+(rnd()-.5)*1.7,h=.5+rnd()*.3;stalk('mint',h,a,b);B.sph('leaf','lav',.055,a,y+.55+h,b,[1,2.6,1]);}},
   (x,z)=>{for(let i=0;i<44;i++)B.sph('leaf',i%3?'mint':'leaf2',.16+rnd()*.12,x+(rnd()-.5)*3.4,y+.62+rnd()*.14,z+(rnd()-.5)*1.7,[1,.75,1]);},
   (x,z)=>{for(let i=0;i<34;i++){const a=x+(rnd()-.5)*3.4,b=z+(rnd()-.5)*1.7,h=.3+rnd()*.25;stalk('leaf',h,a,b);B.sph('leaf','mari',.13,a,y+.56+h,b,[1,.6,1]);B.sph('leaf','leaf',.13,a,y+.6,b);}},
   (x,z)=>{for(let i=0;i<9;i++){const a=x+(i%5-2)*.75+(i>4?.35:0),b=z+(i>4?.45:-.4);for(let k=0;k<9;k++)B.cyl('leaf','aloe',.005,.07,.62,a+Math.sin(k*.7)*.13,y+.8,b+Math.cos(k*.7)*.13,k*.7,.45,0,5);}},
   (x,z)=>{for(let i=0;i<60;i++)B.cyl('leaf',i%3?'hedge':'aloe',.02,.06,.55+rnd()*.35,x+(rnd()-.5)*3.4,y+.8,z+(rnd()-.5)*1.6,rnd()*6,rnd()*.4,0,5);},
   (x,z)=>{for(let i=-2;i<=2;i++)B.box('matte','wood2',.07,2.3,.07,x+i*.8,y+1.4,z);for(let j=0;j<4;j++)B.box('matte','wood2',3.5,.06,.06,x,y+.9+j*.5,z);for(let i=0;i<64;i++)B.sph('leaf',i%2?'leaf':'leaf2',.13+rnd()*.1,x+(rnd()-.5)*3.5,y+.6+rnd()*2,z+(rnd()-.5)*.35,[1,1,.6]);for(let i=0;i<26;i++){const a=x+(rnd()-.5)*3.4,h=y+.8+rnd()*1.7,s=rnd()<.5?-1:1;B.sph('leaf','pea',.1,a,h,z+s*.26,[1,1.15,.4]);B.sph('leaf','lamp',.035,a,h-.02,z+s*.3);}}];
  herb.forEach((f,i)=>{const x=-32.5+(i%2)*8.5,z=9.4+(i>>1)*6.2;B.box('matte','wood',3.9,.52,2.2,x,y+.26,z);B.box('matte','soil',3.6,.05,1.9,x,y+.535,z);solid(x-1.95,x+1.95,z-1.1,z+1.1,y-1,i===5?y+2.4:y+.55);f(x,z);B.box('matte','wood2',.07,.8,.07,x+2.25,y+.4,z+.9);sign(B,5+i,.3,x+2.25,y+.85,z+.96,0,-.35);});
  // glasshouse
  B.base=mat4(-45,H(-45,12)-.1,12,.1);const gw=3,gd=4.4;B.box('matte','col',gw*2+.3,.6,gd*2+.3,0,.3,0);
  for(const s of [-1,1]){B.box('glass','mint',.05,2.4,gd*2,s*gw,1.8,0);B.box('glass','mint',gw*2,2.4,.05,0,1.8,s*gd);B.box('glass','mint',3.6,.05,gd*2,s*1.5,3.95,0,0,0,-s*.58);for(let i=0;i<=4;i++){B.box('metal','white',.09,2.5,.09,s*gw,1.8,-gd+i*gd/2);B.box('metal','white',3.6,.09,.09,s*1.5,3.95,-gd+i*gd/2,0,0,-s*.58);}for(let i=0;i<=3;i++)B.box('metal','white',.09,2.5,.09,-gw+i*2,1.8,s*gd);}
  B.box('metal','white',.14,.14,gd*2+.2,0,4.95,0);for(let i=0;i<14;i++)B.sph('leaf',i%3?'leaf2':i%2?'mari':'leaf3',.4+rnd()*.35,(rnd()-.5)*4.6,1+rnd()*1.5,(rnd()-.5)*7.4);B.base=null;round(-45,12,4.2,9);
}

function outdoors(B,rnd){
  const y=G0;
  if(S.look===0){B.cyl('matte','tile2',13,13,.1,0,y+.0,6,0,0,0,24);B.box('matte','tile2',40,.1,31,0,y,-14.4);B.cyl('matte','tile',5.6,5.6,.1,0,y+.03,6,0,0,0,16);}
  // fountain
  B.cyl('matte','col',3.1,3.25,.62,0,y+.31,6);B.cyl('matte','tile2',2.8,2.8,.1,0,y+.6,6);B.cyl('matte','col',.35,.6,1.6,0,y+1.2,6);B.cyl('matte','trim',1.35,.5,.3,0,y+2,6);B.sph('metal','yellow',.24,0,y+2.5,6);round(0,6,3.2,y+.62);round(0,6,.8,y+3);
  // orrery sculpture base
  B.cyl('matte','col',1.1,1.3,.8,13,y+.4,15.5);B.cyl('metal','dark',.09,.14,2.5,13,y+2,15.5);round(13,15.5,1.2,y+.8);
  // lamp posts
  LAMPS.forEach(([x,z])=>{const h=H(x,z);B.cyl('metal','dark',.06,.1,3,x,h+1.5,z);B.cyl('metal','dark',.2,.24,.2,x,h+.1,z);B.sph('lamp','lamp',.24,x,h+3.2,z,[1,1.15,1]);B.cyl('metal','dark',.04,.3,.18,x,h+3.5,z);round(x,z,.16,h+3);});
  // stone benches
  for(const [x,z,r] of [[-8.6,1,.6],[8.6,1,-.6],[-7.6,13.4,-.7]]){B.box('matte','wood2',2.3,.12,.65,x,y+.5,z,r);for(const s of [-1,1])B.box('matte','col',.3,.45,.55,x+s*.8*Math.cos(r),y+.22,z-s*.8*Math.sin(r),r);round(x,z,.75,y+.56);}
  // lookout: flag, telescope and jump-off
  const hx=HILL[0],hz=HILL[1],hy=H(hx,hz);B.cyl('matte','col',2.3,2.6,.35,hx,hy+.05,hz);round(hx,hz,2.3,hy+.22);B.cyl('matte','white',.05,.07,5,hx+1.5,hy+2.5,hz-1.2);B.base=mat4(hx+1,hy+1.35,hz+1.2,-2.2,-.25);B.cyl('metal','yellow',.12,.16,1.2,0,0,0,0,Math.PI/2);B.base=null;B.cyl('metal','dark',.04,.3,1.2,hx+1,hy+.7,hz+1.2);
  B.box('matte','wood',.12,1.5,.12,24,H(24,6.4)+.7,6.4);sign(B,11,.42,24,H(24,6.4)+1.35,6.48,.15);
  // coloured stepping stones and signposts to the newer halls
  const TRAIL=[['#d9657c',[[10,10.6],[22,9],[32,7],[41,11],[51,2],[60,5.4],[68.5,7]]],['#35a873',[[-10,11],[-18,16],[-28.2,18.7],[-39,18.7]]],['#ef7a2c',[[-3,34],[-8,38.6],[-20,36],[-29,43],[-34.5,52],[-36,57.4]]]];
  for(const [c,p] of TRAIL){let left=0;for(let i=1;i<p.length;i++){const [ax,az]=p[i-1],[bx,bz]=p[i],L=Math.hypot(bx-ax,bz-az);let d=left;for(;d<L;d+=2.2){const x=ax+(bx-ax)*d/L,z=az+(bz-az)*d/L;B.cyl('gloss',c,.3,.34,.1,x,H(x,z)+.02,z,0,0,0,S.look?18:7);}left=d-L;}}
  const post=(i,x,z,ry,w)=>{const h=H(x,z);B.cyl('matte','wood',.07,.09,2.3,x,h+1.15,z);B.box('matte','wood2',w+.16,.62,.07,x+Math.sin(ry)*.04,h+2.05,z+Math.cos(ry)*.04,ry);sign(B,i,.5,x+Math.sin(ry)*.09,h+2.05,z+Math.cos(ry)*.09,ry);round(x,z,.16,h+2.4);};
  post(12,12.4,12.4,-.5,3.2);post(12,56.4,8.6,-1.2,3.2);post(13,-14.4,13.4,.6,2.7);post(13,-34.6,21.6,1.2,2.7);post(15,-4.4,36,.4,2.7);post(15,-27.6,45,.6,2.7);
  // pond lilies, reeds
  for(let i=0;i<13;i++){const t=rnd()*6.28,r=2+rnd()*3.9;B.cyl('matte','leaf2',.42+rnd()*.2,.4,.03,POND[0]+Math.cos(t)*r,PY+.03,POND[1]+Math.sin(t)*r);if(i%3===0)B.sph('leaf','leaf3',.16,POND[0]+Math.cos(t)*r,PY+.12,POND[1]+Math.sin(t)*r,[1,.7,1]);}
  for(let i=0;i<46;i++){const t=rnd()*2.6+3.4,r=POND[2]-.7+rnd()*.9,x=POND[0]+Math.cos(t)*r,z=POND[1]+Math.sin(t)*r,h=1+rnd()*.8;B.cyl('leaf','leaf',.012,.03,h,x,PY+h/2-.2,z,0,rnd()*.2,rnd()*.2,4);if(i%2)B.cyl('matte','wood',.05,.05,.26,x,PY+h-.15,z,0,0,0,6);}
  // wind turbine tower
  const [tx,tz]=TURB,ty=H(tx,tz);B.cyl('matte','white',.22,.5,13,tx,ty+6.5,tz);B.box('matte','white',.7,.7,1.8,tx,ty+13.1,tz+.3);round(tx,tz,.6,ty+13);
  // jetty
  for(let i=0;i<13;i++)B.box('matte',i%2?'wood':'wood2',2.6,.12,.9,0,1.12,45+i*.96);for(let i=0;i<4;i++)for(const s of [-1,1])B.cyl('matte','bark',.13,.15,4,s*1.2,-.4,46+i*3.6);solid(-1.3,1.3,44.6,57,-3,1.18);
}
const PY=.95,LAMPS=[[-3,20],[3,25],[-3,32],[3,39],[-10.5,-1.5],[10.5,-1.5],[-15,13.6],[13,9.2],[19,20],[-26.8,27.9]];

function meadow(parent,rnd){
  const L=S.look,n=[1500,15500][L],cells={},dummy=new T.Object3D(),c=new Color();
  const g=new T.BufferGeometry(),P=[],N=[],I=[];
  (L===0?[[0,.5,.09],[1.1,.42,.09],[2.2,.36,.08],[3.4,.46,.09]]:[[0,.5,.03],[2,.42,.028],[4.1,.36,.026]]).forEach(([a,h,w])=>{const o=P.length/3,ca=Math.cos(a),sa=Math.sin(a),px=ca*.09,pz=sa*.09,ln=.16;P.push(px-sa*w,0,pz+ca*w,px+sa*w,0,pz-ca*w,px-sa*w*.7+ca*ln*.3,h*.55,pz+ca*w*.7+sa*ln*.3,px+sa*w*.7+ca*ln*.3,h*.55,pz-ca*w*.7+sa*ln*.3,px+ca*ln,h,pz+sa*ln);for(let i=0;i<5;i++)N.push(0,1,0);I.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4);});
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setIndex(I);
  for(let i=0,t=0;i<n&&t<n*4;t++){const x=(rnd()-.5)*114,z=(rnd()-.5)*114,h=H(x,z);if(h<1.12||taken(x,z)||inPlaza(x,z,.2)||inGarden(x,z,.6)||pathD(x,z)<1.55+rnd()*.4||pondD(x,z)<POND[2]+.4||Math.hypot(x-HILL[0],z-HILL[1])<2.8||(Math.abs(x+13.5)<3&&Math.abs(z-16.6)<3.4))continue;
    if(noise(x*.16+40,z*.16)<.2+rnd()*.18)continue;i++;const k=((x+60)/24|0)+'_'+((z+60)/24|0);(cells[k]??=[]).push([x,h,z]);}
  const m=mk({color:'#fff',side:T.DoubleSide,rough:.8},{grass:1,flip:1,blade:1});
  const petal=new T.CircleGeometry(.1,L===0?5:10).rotateX(-Math.PI/2);const pp=petal.attributes.position;for(let i=1;i<pp.count;i++)if(L!==0&&i%2)pp.setXYZ(i,pp.getX(i)*.55,.02,pp.getZ(i)*.55);petal.translate(0,.42,0);
  const fm=mk({color:'#fff',side:T.DoubleSide},{grass:1,flip:1}),fc=['#ffffff','#ffd84a','#ff8fb3','#b79bff'].map(q=>new Color(q).multiplyScalar(.8));
  for(const k in cells){const a=cells[k],me=new T.InstancedMesh(g,m,a.length);a.forEach(([x,h,z],i)=>{dummy.position.set(x,h-.03,z);dummy.rotation.y=rnd()*6.28;dummy.scale.setScalar((L===1?.8:.7)+rnd()*.65);dummy.updateMatrix();me.setMatrixAt(i,dummy.matrix);groundCol(x,z,h,c);c.multiplyScalar(1.1+rnd()*.22);me.setColorAt(i,c);});me.receiveShadow=true;me.computeBoundingSphere();parent.add(me);
    const fl=a.filter((_,i)=>i%(L===0?9:26)===0);if(fl.length){const f=new T.InstancedMesh(petal,fm,fl.length);fl.forEach(([x,h,z],i)=>{dummy.position.set(x+.2,h+rnd()*.1,z);dummy.scale.setScalar(1+rnd()*.7);dummy.updateMatrix();f.setMatrixAt(i,dummy.matrix);f.setColorAt(i,fc[Math.floor(noise(x*.12,z*.12+9)*8)%4]);});f.computeBoundingSphere();parent.add(f);}}
}
function points(n,fill,size,col,vs,add=true){const g=new T.BufferGeometry(),a=[],b=[];for(let i=0;i<n;i++){const q=fill(i);a.push(q[0],q[1],q[2]);b.push(q[3]);}g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('s',new T.Float32BufferAttribute(b,1));
  const u={uT:U.t,c:{value:new Color(col)},o:{value:1},k:{value:size}};const p=new T.Points(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,vertexShader:`uniform float uT,k;attribute float s;varying float a;void main(){vec3 p=position;a=1.;${vs}vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=k/max(-mv.z,.6);}`,fragmentShader:'uniform vec3 c;uniform float o;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.12,d)*a*o);'+GL.end+'}'}));p.frustumCulled=false;p.userData.u=u;return p;}

function buildWorld(){
  if(world){scene.remove(world);world.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map&&o.material.map!==sTex&&o.material.map.dispose();o.material.dispose();}if(o.isInstancedMesh)o.dispose();});}
  for(const k in prims)prims[k].dispose();prims={};boxes=[];rounds=[];ramps=[];ups=[];npcs=[];guides=[];picks=[];seaU=[];rings=[];rigs=null;halo=null;tags={};zoneG={};flat={};zoneUps={};lifts=[];
  const L=S.look,rnd=rng(77);world=new T.Group();scene.add(world);
  Math.random=rng(3); // repeatable colour variation, so every rebuild matches
  charMat=mk({vertexColors:true,rough:.74,side:T.DoubleSide,...(L===0?{flatShading:false}:{})});blobMat=new T.MeshBasicMaterial({color:0,transparent:true,opacity:.28,depthWrite:false});
  glass=L===1?new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.24,roughness:.06,metalness:.1,side:T.DoubleSide,depthWrite:false}):new T.MeshBasicMaterial({color:'#b9cfc9',transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false});
  lampMat=new T.MeshStandardMaterial({color:'#fff2cc',emissive:'#ffc862',emissiveIntensity:.2,roughness:.4});
  const mats={matte:mk({vertexColors:true},{grain:1}),wall:mk({vertexColors:true,rough:.92},{grain:1,wall:1}),gloss:mk({vertexColors:true,rough:.28,metal:.05}),metal:mk({vertexColors:true,rough:.34,metal:.85}),leaf:mk({vertexColors:true,side:T.DoubleSide,rough:.75},{sway:1,...(L===0?{}:{flip:1})}),glow:new T.MeshBasicMaterial({vertexColors:true}),lamp:lampMat,sign:mk({map:sTex,rough:.7}),glass};
  sky=makeSky();world.add(sky);const B=new Batch();
  const mm=(geo,col,cls='gloss')=>{const m=new T.Mesh(geo,mk({color:kc(col),rough:cls==='matte'?.9:.35}));m.castShadow=true;return m;};
  const isle=zoneG.isle=new T.Group(),fine=flat.isle=new T.Group();world.add(isle,fine);{
  const te=terrain();te.receiveShadow=true;isle.add(te);
  const n=L===0?70:110;sea=makeSea(new T.PlaneGeometry(700,700,n,n).rotateX(-Math.PI/2),false);world.add(sea);
  const po=makeSea(new T.CircleGeometry(POND[2]+.9,L===0?14:48).rotateX(-Math.PI/2),true);po.position.set(POND[0],PY,POND[1]);isle.add(po);
  const fw=makeSea(new T.CircleGeometry(2.8,L===0?12:40).rotateX(-Math.PI/2),true);fw.position.set(0,G0+.56,6);isle.add(fw);
  B.d.leaf={p:[],n:[],c:[],u:[],i:[]};museum(B);garden(B,rnd);outdoors(B,rnd);trees(B,rnd);
  if(L===0)for(let i=0;i<9;i++){const t=i*.7,g=mat4(Math.cos(t)*(80+i*9),48+i%3*7,Math.sin(t)*(90+i*6)-20);for(let k=0;k<4;k++)B.add('cloud','white',new T.IcosahedronGeometry(1,0),g.clone().multiply(mat4((k-1.5)*6,(k%2)*1.6,0,k,0,0,[6,2.6,4.4])));}
  mats.cloud=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,fog:false,emissive:'#a9b4ba'});
  B.build(isle,mats);meadow(fine,rnd);
  // moving things
  const rot=new T.Group();rot.position.set(TURB[0],H(...TURB)+13.1,TURB[1]+1.4);for(let i=0;i<3;i++){const b=mm(new T.CylinderGeometry(.07,.24,6,5).translate(0,3.1,0),'white');b.scale.z=.35;b.rotation.z=i*2.0944;rot.add(b);}isle.add(rot);ups.push((t,dt)=>rot.rotation.z-=dt*.9);
  const or=new T.Group();or.position.set(13,G0+3.3,15.5);const sunB=new T.Mesh(prim('s'),new T.MeshBasicMaterial({color:kc('yellow')}));sunB.scale.setScalar(.5);or.add(sunB);[[1.15,.13,'rock',1.6],[1.75,.2,'mari',1.1],[2.45,.22,'blue',.8],[3.1,.17,'red',.55]].forEach(([r,s,c,w],i)=>{const a=new T.Group(),p=mm(prim('s'),c),rod=mm(new T.CylinderGeometry(.018,.018,r,5).rotateZ(Math.PI/2).translate(r/2,0,0),'metal');p.scale.setScalar(s);p.position.x=r;a.add(p,rod);a.position.y=-.35+i*.07;or.add(a);ups.push(t=>a.rotation.y=t*w*.6+i);});isle.add(or);
  const flag=new T.Mesh(new T.PlaneGeometry(1.7,1,10,3).translate(.85,0,0),mk({color:kc('red'),side:T.DoubleSide})),fo=flag.geometry.attributes.position;flag.position.set(HILL[0]+1.55,H(...HILL)+4.4,HILL[1]-1.2);flag.castShadow=true;isle.add(flag);ups.push(t=>{for(let i=0;i<fo.count;i++)fo.setZ(i,Math.sin(t*5-fo.getX(i)*3)*.14*fo.getX(i));fo.needsUpdate=true;});
  fine.add(points(L===0?90:260,i=>[Math.random()*6.283,.5+Math.random()*.5,0,Math.random()],L===0?70:44,'#eafcff',`float q=fract(uT*.55+s);float an=position.x;float v=position.y*1.35;p=vec3(cos(an)*v*q,${(G0+2.5).toFixed(2)}+2.6*q-4.4*q*q,6.+sin(an)*v*q);a=.75*(1.-q*.4);`,false));
  const fly=points(90,()=>{const t=Math.random()*6.283,r=14+Math.random()*30;const x=Math.cos(t)*r,z=Math.sin(t)*r;return [x,H(x,z)+.5+Math.random()*1.8,z,Math.random()*9];},70,'#e9ff8a','p+=vec3(sin(uT*.6+s*3.),sin(uT*.9+s*5.)*.4,cos(uT*.5+s*7.));a=pow(.5+.5*sin(uT*1.6+s*11.),2.);');fine.add(fly);tags.fly=fly;
  halo=points(LAMPS.length,i=>[LAMPS[i][0],H(...LAMPS[i])+3.2,LAMPS[i][1],0],1500*Math.min(1.4,innerHeight/800),'#ffb347','a=.42;');isle.add(halo);
  // butterflies and gulls: two wings each, one draw call per flock
  const wing=c=>{const s=new T.Shape();s.moveTo(0,-.5);s.quadraticCurveTo(1.1,-.9,1,0);s.quadraticCurveTo(1.3,1,0,.4);const g=new T.ShapeGeometry(s,5).rotateX(-Math.PI/2);return g;},dm=new T.Object3D(),d2=new T.Object3D();dm.add(d2);
  const flock=(n,geo,mat,home,scale,fn)=>{const me=new T.InstancedMesh(geo,mat,n*2);me.frustumCulled=false;fine.add(me);const A=[...Array(n)].map((_,i)=>home(i));ups.push(t=>{A.forEach((a,i)=>{const f=fn(a,t,i,dm);for(const s of [-1,1]){d2.rotation.z=s*f;d2.scale.set(s*scale,scale,scale);dm.updateMatrixWorld(true);me.setMatrixAt(i*2+(s>0?1:0),d2.matrixWorld);}});me.instanceMatrix.needsUpdate=true;});return me;};
  const bf=flock(16,wing(),new T.MeshBasicMaterial({color:'#fff',side:T.DoubleSide}),i=>{const g=i<10;return [g?-34+Math.random()*15:14+Math.random()*22,g?8+Math.random()*17:14+Math.random()*20,Math.random()*9];},.13,(a,t,i,o)=>{const x=a[0]+Math.sin(t*.5+a[2])*1.8,z=a[1]+Math.cos(t*.37+a[2]*2)*1.8;o.position.set(x,H(x,z)+1.25+Math.sin(t*1.7+a[2])*.4,z);o.rotation.y=t*.5+a[2];return .3+Math.abs(Math.sin(t*11+a[2]))*1.1;});
  const bc=['#ff9d2b','#ffd84a','#7cc7ff','#ff7fa8'].map(q=>new Color(q));for(let i=0;i<32;i++)bf.setColorAt(i,bc[(i>>1)%4]);
  const gw=new T.BufferGeometry();gw.setAttribute('position',new T.Float32BufferAttribute([0,0,-.2,0,0,.2,1,.12,.05,1,.12,.05,0,0,.2,1.9,-.1,-.25],3));gw.computeVertexNormals();
  flock(7,gw,new T.MeshBasicMaterial({color:L===0?'#d5d5cc':'#fff',side:T.DoubleSide}),i=>[i*.9,24+i%3*4,34+i*3],.75,(a,t,i,o)=>{const w=t*.13+a[0];o.position.set(Math.cos(w)*a[2],a[1]+Math.sin(t*.4+i)*1.4,Math.sin(w)*a[2]);o.rotation.set(0,-w+Math.PI,0);return Math.sin(t*3.2+i*2)*.32*(Math.sin(t*.5+i)>.1?1:.1);});
  // ducks
  for(let i=0;i<3;i++){const b=new Batch();b.sph('m',i?'yellow':'white',.2,0,.1,0,[.85,.75,1.35]);b.sph('m',i?'yellow':'white',.12,0,.36,.2);b.cyl('m','mari',.02,.05,.12,0,.34,.35,0,Math.PI/2);b.sph('m',i?'yellow':'white',.09,0,.2,-.27,[.7,.7,1.2],0,.6);for(const s of [-1,1])b.sph('m','#1c2a33',.02,s*.09,.4,.27);const d=new T.Mesh(b.geo('m'),charMat);d.scale.setScalar(i?.75:1.15);d.castShadow=true;fine.add(d);ups.push(t=>{const a=t*.16-i*.22;d.position.set(POND[0]+Math.cos(a)*4.1,PY+Math.sin(t*2+i)*.02,POND[1]+Math.sin(a*1)*3.7);d.rotation.y=-a;});}
  // flowers to collect
  FLOWERS.forEach(([x,z],i)=>{const g=new T.Group(),b=new Batch();for(let k=0;k<5;k++)b.sph('m','pea',.17,Math.sin(k*1.2566)*.17,Math.cos(k*1.2566)*.17,0,[1,1,.28],0,0,-k*1.2566);b.sph('m','yellow',.085,0,-.02,.05);b.sph('m','white',.12,0,-.06,.03,[.8,1.2,.3]);const f=new T.Mesh(b.geo('m'),charMat);f.castShadow=true;g.add(f);const y=groundAt(x,z,99)<20?Math.max(H(x,z),i===3?FL:i===4?H(...HILL)+.22:-9):0;g.position.set(x,y,z);g.add(beam('#8fa2ff',.28,3.2));fine.add(g);picks.push({g,f,i});});
  // people
  const cast=[who({skin:3,hair:1,hairCol:6,outfit:2,topCol:4,glasses:1,botCol:9}),who({skin:5,hair:4,hairCol:0,outfit:1,topCol:1,botCol:6,headCol:0}),who({skin:2,head:3,headCol:4,outfit:1,topCol:5,botCol:9}),who({skin:6,hair:7,hairCol:0,head:2,headCol:11,outfit:3,topCol:3,bottom:1,botCol:11}),who({skin:1,hair:2,hairCol:1,outfit:3,topCol:10,bottom:2,botCol:6,pack:0})];
  const WALK=[[[-9,8],[-5,14.5],[5,12.5],[9,6],[6,-1.5],[-6,-1.5]],[[-29,12.5],[-20,16],[-14,12],[-19,16],[-28,18.6],[-28,12.5]],[[14,30],[27,35.6],[36.5,28.5],[27,35.6]],[[-13,-6.6],[4.5,-6.6],[10.4,-9.6],[4.5,-6.6]]];
  WALK.forEach((w,i)=>{const p=person(cast[i+1]);p.position.set(w[0][0],i===3?FL:0,w[0][1]);fine.add(p);npcs.push({p,w,k:1,rest:0,zone:'isle'});});
  }
  halls(mats);
  player=null;dress();
  // glider
  const gg=new T.CylinderGeometry(1.9,1.9,1.25,L===0?8:24,4,true,-.72,1.44),gp=gg.attributes.position,gc=[],ca=kc('red',new Color()).clone(),cb=kc('white',new Color()).clone();for(let i=0;i<gp.count;i++){const a=Math.atan2(gp.getX(i),gp.getZ(i)),c=Math.floor((a+.72)/1.441*5)%2?cb:ca;gc.push(c.r,c.g,c.b);}
  gg.setAttribute('color',new T.Float32BufferAttribute(gc,3));gg.rotateX(-Math.PI/2);gg.translate(0,-1.9,0);glider=new T.Group();const cl=new T.Mesh(gg,mk({vertexColors:true,side:T.DoubleSide}));cl.castShadow=true;glider.add(cl);const gb=mm(new T.CylinderGeometry(.03,.03,1.2,6).rotateZ(Math.PI/2),'wood');gb.position.y=-.72;glider.add(gb);for(const s of [-1,1]){const w=mm(new T.CylinderGeometry(.012,.012,.85,4),'dark');w.position.set(s*.75,-.52,0);w.rotation.z=s*-.6;glider.add(w);}
  glider.position.y=BODY[L].leg+BODY[L].tor+BODY[L].head*2+.92;glider.visible=false;player.add(glider);
  Math.random=realRandom;gateG=new T.Group();world.add(gateG);board();drawRings();light();
}
// a flat sign with its own lettering
function plaque(parent,text,w,h,[x,y,z],ry=0,rx=0,bg='',fg='#fff',lines=1){const c=document.createElement('canvas'),q=Math.min(260,1024/w);c.width=w*q;c.height=h*q;const X=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const draw=()=>{X.clearRect(0,0,c.width,c.height);if(bg){X.fillStyle=bg;X.fillRect(0,0,c.width,c.height);}X.fillStyle=fg;X.textAlign='center';X.textBaseline='middle';const ws=text.split(' '),out=[''];let f=c.height/lines*(lines>1?.62:.74);X.font=`${f}px Marcellus,Georgia,serif`;if(lines>1){for(const v of ws){const a=out.at(-1);if(a&&out.length<lines&&(a+' '+v).length>text.length/lines+3)out.push(v);else out[out.length-1]=a?a+' '+v:v;}}else out[0]=text;while(f>8&&out.some(l=>X.measureText(l).width>c.width*.92)){f-=2;X.font=`${f}px Marcellus,Georgia,serif`;}out.forEach((l,i)=>X.fillText(l,c.width/2,c.height/2+(i-(out.length-1)/2)*f*1.22+f*.05));t.needsUpdate=true;};
  draw();document.fonts?.load('40px Marcellus').then(draw,()=>{});const m=new T.Mesh(new T.PlaneGeometry(w,h),mk({map:t,rough:.7,transparent:!bg,alphaTest:bg?0:.3}));m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');m.receiveShadow=true;parent.add(m);return m;}
// everything a hall is built with. Each hall uses its own coordinates, turned into world ones here
function kitFor(id){
  const Z=ZONES[id],group=zoneG[id]??=new T.Group(),zu=zoneUps[id]=id==='isle'?ups:[],W=(x,y,z)=>Z?toWorld(id,[x,y,z]):[x,y,z];if(!group.parent)world.add(group);flat[id]??=new T.Group();if(!flat[id].parent)world.add(flat[id]);
  if(Z){group.position.set(...Z.o);if(Z.flip)group.rotation.y=Math.PI;}
  return {T,S,K,kc,mk,Batch,mat4,prim,rng,noise,clamp,lerp,ss,group,world,ups:zu,y0:Z||!id?0:FL,person,pose,sit,BODY,DEFAULT,LABS,U,plaque,rand:rng(9),cam,pop,chime,tone,
    solid:(x0,x1,z0,z1,y0,y1)=>{const a=W(x0,y0,z0),b=W(x1,y1,z1);solid(Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[2],b[2]),Math.max(a[2],b[2]),a[1],b[1]);},
    round:(x,z,r,y1,y0=-9)=>{const a=W(x,y1,z);round(a[0],a[2],r,a[1],W(x,y0,z)[1]);},ramp:(x0,x1,z0,z1,a,b)=>{const p=W(x0,a,z0),q=W(x1,b,z1);ramps.push([Math.min(p[0],q[0]),Math.max(p[0],q[0]),Math.min(p[2],q[2]),Math.max(p[2],q[2]),...(p[2]<q[2]?[p[1],q[1]]:[q[1],p[1]])]);},
    dance,live:g=>{for(;g;g=g.parent)if(lab?.rig.g===g)return true;return false;}};
}
const dance=makeDance();
const EXHIBITS=[...STATIONS,'lander','grid']; // everything with working parts
const CREW={isle:['Curator Lin',{skin:3,hair:1,hairCol:6,outfit:2,topCol:4,glasses:1,botCol:9}],hangar:['Engineer Devi',{skin:4,hair:5,hairCol:0,outfit:1,topCol:9,botCol:6,pack:2,headCol:1}],launch:['Flight Director Farid',{skin:4,hair:0,hairCol:0,outfit:3,topCol:1,botCol:9,pack:2}],sea:['Diver Mei',{skin:1,hair:4,hairCol:0,outfit:1,topCol:6,botCol:4,headCol:3}],
  body:['Dr Aisha',{skin:4,head:3,headCol:6,outfit:2,topCol:4,botCol:9,glasses:1}],chem:['Chemist Ravi',{skin:5,hair:1,hairCol:0,outfit:2,topCol:8,botCol:9}],optic:['Technician Grace',{skin:2,hair:4,hairCol:1,outfit:1,topCol:9,botCol:9,headCol:0}],power:['Engineer Hana',{skin:1,hair:2,hairCol:0,head:2,headCol:11,outfit:3,topCol:1,botCol:6}],tcm:['Physician Tan',{skin:2,hair:1,hairCol:6,outfit:2,topCol:4,botCol:9,glasses:1}]};
const BUILD={body:buildBody,chem:buildChem,optic:buildOptic,power:buildPower,tcm:buildTcm};
let doors=[];
// automatic doors: they slide open as a visitor walks up, so everything behind closed doors can be hidden
function makeDoor(z){
  const [x,w,dir,hw,h]=DOORS[z],g=new T.Group();g.position.set(...toWorld(z,[x,0,w]));if(dir==='z')g.rotation.y=Math.PI/2;world.add(g);
  const leaf=s=>{const b=new Batch(),c={body:'#7d3038',chem:'#1f7a55',optic:'#3a2f6b',power:'#b5561a',tcm:'#8e2a22'}[z];b.box('m',c,hw,h,.1,s*hw/2,h/2,0);b.box('m','#fff8e6',.05,h-.5,.13,s*(hw-.2),h/2,0);b.box('m','#fff8e6',.05,h-.5,.13,s*.2,h/2,0);b.cyl('m','#ffb52e',.03,.03,.7,s*.12,1.2,.09);b.cyl('m','#ffb52e',.03,.03,.7,s*.12,1.2,-.09);const m=new T.Mesh(b.geo('m'),charMat);g.add(m);return m;};
  doors.push({z,g,l:[leaf(-1),leaf(1)],hw,at:g.position,o:0,step(dt){const p=P.pos,d=Math.hypot(p.x-g.position.x,p.z-g.position.z),near=d<(z==='tcm'?4.4:6.5)&&Math.abs(p.y-g.position.y)<2.5;this.d=Math.abs(p.y-g.position.y)<4?d:99;this.o=clamp(this.o+(near?dt:-dt)*2.4,0,1);const e=ss(0,1,this.o)*hw*.985;this.l[0].position.x=-e;this.l[1].position.x=e;}});
}
function halls(mats){
  const con=kitFor('con');con.y0=FL;const outer=new Batch(),cb=new Batch();doors=[];buildCampus(con,outer);buildConcourse(con,cb,sign);cb.build(zoneG.con,mats);
  const kh=kitFor('hangar'),hb=new Batch(),sh=new Batch();kh.shell=sh;buildHangar(kh,hb);hb.build(zoneG.hangar,mats);
  const kl=kitFor('launch'),lb=new Batch();buildLaunch(kl,lb);lb.build(zoneG.launch,mats);k0=kl;
  const ks=kitFor('sea'),sb=new Batch();buildSea(ks,sb);sb.build(zoneG.sea,mats);
  const kits={};for(const z of HALL4){const kn=kits[z]=kitFor(z),b=new Batch();outer.base=mat4(...ZONES[z].o);kn.osign=(i,h,x,y,w,r)=>sign(outer,i,h,x,y,w,r);BUILD[z](kn,b,outer);outer.base=null;b.build(zoneG[z],mats);makeDoor(z);}
  const og=zoneG.outer=new T.Group();world.add(og);outer.build(og,mats);const hs=zoneG.shell=new T.Group();hs.position.copy(zoneG.hangar.position);hs.rotation.copy(zoneG.hangar.rotation);world.add(hs);sh.build(hs,mats);
  rigs={...planeRigs(makeKit(kh)),...launchRigs(makeKit(kl)),...seaRigs(makeKit(ks)),...groundRigs(makeKit(kitFor('isle'))),...newRigs(z=>makeKit(kits[z]||kitFor(z)))};
  for(const id of EXHIBITS){const q=SPOTS[id],g=new T.Group(),[x,y,z]=toWorld(q.zone,[q.ring[0],q.at[1],q.ring[1]]);q.w=[x,y,z];g.position.set(x,y+.05,z);g.scale.set(q.r||1,1,q.r||1);flat[q.zone].add(g);if(LABS[id])rings.push({g,h:q.cabin?1.7:3.2,id,zone:q.zone,done:()=>!!S.checks[id]?.ok});const r=rigs[id];r.dressUp?.();r.reset();for(const h of r.hands)if(h.kind==='carry')h.item.position.copy((p=>typeof p==='function'?p():p)(h.spots.find(a=>a.id===h.start).p));r.step(1/30);r.step(1/30);r.g.traverse(m=>{if(m.isMesh&&m.castShadow&&!m.isInstancedMesh){m.geometry.boundingSphere||m.geometry.computeBoundingSphere();if(m.geometry.boundingSphere.radius<.16)m.castShadow=false;}});if(!q.cabin)farCopy(id);}
  for(const z in CREW){const p=person(who(CREW[z][1])),[x,y,w]=toWorld(z,[GUIDES[z][0],z==='isle'?G0:0,GUIDES[z][1]]);p.position.set(x,y,w);flat[z].add(p);const b=new Batch();b.cyl('m','yellow',.13,.06,.42,0,.36,0);b.sph('m','yellow',.085,0,0,0);const bang=new T.Mesh(b.geo('m'),new T.MeshBasicMaterial({vertexColors:true}));bang.position.set(x,y+2.25,w);flat[z].add(bang);guides.push({p,bang,zone:z,at:[x,y,w]});}
  const crew=[{skin:2,head:1,headCol:0,outfit:3,topCol:4,botCol:9,pack:2},{skin:6,hair:6,hairCol:0,outfit:3,topCol:1,botCol:9},{skin:0,hair:3,hairCol:4,outfit:1,topCol:4,botCol:6}];
  [['hangar',[[21,9],[21,-5.5],[9.6,-5.5],[9.6,9]]],['hangar',[[-13,24],[12,24],[12,34],[-13,34]]],['launch',[[-3,45],[-3,24],[3,24],[3,45]]],['launch',[[-26,40],[-26,16],[-26,28]]],['sea',[[20,15.8],[-12,17.4],[-21,17],[-12,17.4]]],['sea',[[-20,-14],[8,-15],[-20,-14],[-21,15]],-5],['body',[[-9.6,10],[-2.6,10],[-2.6,15.6],[-9.6,15.6]]],['chem',[[-15,-8],[-6,-8],[-15,-8],[-15,8],[-7,8],[-15,8]]],['optic',[[-5,-3.5],[6,-3.5],[6,4],[-5,4]]],['power',[[-13,-9],[12,-9],[12,9],[-13,9]]],['tcm',[[6.6,1.4],[1.2,2.2],[-8.6,2.4],[1.2,2.2]]]].forEach(([z,w,y=0],i)=>{const p=person(who(crew[i%3])),pts=w.map(q=>{const a=toWorld(z,[q[0],y,q[1]]);return [a[0],a[2],a[1]];});p.position.set(pts[0][0],pts[0][2],pts[0][1]);flat[z].add(p);npcs.push({p,w:pts,k:1,rest:0,zone:z});});
  for(const n of npcs)farPerson(n.p);for(const g of guides)farPerson(g.p);
  for(const id in PLAY){const [z,at]=PLAY[id],g=new T.Group(),w=toWorld(z,at);g.position.set(w[0],w[1]+.05,w[2]);flat[z].add(g);rings.push({g,h:3.2,play:id,w,zone:z,done:()=>false});}
  FINDS.forEach(([id,z,at])=>{const g=new T.Group(),b=new Batch(),w=toWorld(z,at);if(z==='hangar'){b.box('m','#ef7a2c',.26,.4,.05,0,0,0);b.box('m','white',.18,.12,.056,0,-.06,0);b.tor('m','dark',.05,.014,0,.24,0);}else if(z==='launch'){b.cyl('m','blue',.2,.2,.05,0,0,0,0,Math.PI/2);b.cyl('m','white',.15,.15,.056,0,0,0,0,Math.PI/2);b.add('m','red',new T.ConeGeometry(.06,.2,8),mat4(0,.01,.035));}else if(z==='body'){b.box('m','#101a26',.42,.52,.03,0,0,0);b.box('m','#dfe8ea',.05,.36,.034,0,0,0);for(let i=0;i<4;i++)b.box('m','#dfe8ea',.26-i*.03,.03,.034,0,.12-i*.08,0);}else if(z==='chem'){b.box('m','#e4bd58',.4,.4,.08,0,0,0);b.box('m','#fff8e6',.32,.32,.09,0,0,0);b.box('m','#1f7a55',.18,.06,.1,0,.03,0);b.box('m','#1f7a55',.06,.18,.1,0,-.01,0);}else if(z==='optic'){b.tor('m','#30383c',.2,.03,0,0,0);b.cyl('m',id==='lens1'?'#ff3b30':id==='lens2'?'#36d45c':'#4a55f0',.19,.19,.03,0,0,0,0,Math.PI/2);}else if(z==='power'){b.cyl('m','#dfe8ea',.08,.08,.26,0,0,0,0,0,Math.PI/2);for(const q of [-1,1])b.cyl('m','#d9a520',.095,.095,.1,q*.16,0,0,0,0,Math.PI/2);}else if(z==='tcm'){b.sph('m','#b3261e',.17,0,-.04,0,[1,1,.55]);b.cyl('m','#d9a83a',.075,.05,.07,0,.13,0,0,0,0,12);b.add('m','#b3261e',new T.ConeGeometry(.12,.12,10),mat4(0,.2,0,0,Math.PI));b.tor('m','#d9a83a',.05,.012,0,-.03,.09);b.cyl('m','#d9a83a',.012,.03,.16,0,-.28,0,0,0,0,8);}else{b.cyl('gloss','#5fbf9a',.09,.09,.26,0,0,0);b.cyl('gloss','#5fbf9a',.035,.08,.1,0,.18,0);b.cyl('gloss','wood',.034,.034,.07,0,.25,0);b.cyl('gloss','white',.055,.055,.2,0,0,.05);}
    const f=new T.Mesh(b.geo(z==='sea'?'gloss':'m'),new T.MeshBasicMaterial({vertexColors:true}));g.add(f,beam('#ffd68a',.2,1.5));g.position.set(...w);flat[z].add(g);picks.push({g,f,i:w[0],find:id,zone:z});});
  showPicks();LIFTS.forEach(makeLift);
}
// a lift the visitor stands in. It opens towards -x, and its floor carries whoever is on it
function makeLift(d){
  const [X,,Z]=toWorld(d.zone,[d.x,0,d.z]),Y=d.stops.map(q=>toWorld(d.zone,[0,q[1],0])[1]),top=Math.max(...Y),low=Math.min(...Y),g=new T.Group(),b=new Batch(),LG=d.zone==='isle'?zoneG.isle:flat[d.zone];g.position.set(X,Y[0],Z);LG.add(g);
  b.box('metal','#8d9498',2.3,.1,2.4,0,-.03,0);b.box('metal','#8d9498',2.3,.1,2.4,0,2.45,0);b.box('glow','#fff6df',1.2,.03,1.2,0,2.38,0);for(const x of [-1.1,1.1])for(const z of [-1.15,1.15])b.box('metal','#d9a520',.08,2.45,.08,x,1.2,z);b.box('metal','metal',.05,.06,2.2,1.05,1.05,0);b.box('gloss','#22292c',.05,.5,.3,1.02,1.4,.6);b.sph('glow','#2fd67b',.05,.98,1.5,.6);b.box('gloss','#dfe2dc',.04,.9,2.2,1.1,.5,0);for(const z of [-1.17,1.17])b.box('gloss','#dfe2dc',2.1,.9,.04,0,.5,z);
  for(const c in b.d){const m=new T.Mesh(b.geo(c),c==='glow'?new T.MeshBasicMaterial({vertexColors:true}):mk({vertexColors:true,rough:.4,metal:c==='metal'?.7:0}));m.castShadow=m.receiveShadow=c!=='glow';g.add(m);}
  const S1=new Batch();for(const z of [-1.24,1.24])S1.box('m','#5d6568',.1,top-low+3.2,.1,X+1.2,(top+low)/2+1.6,Z+z);const sm=new T.Mesh(S1.geo('m'),mk({vertexColors:true}));LG.add(sm);
  solid(X-1.1,X+1.1,Z-1.15,Z+1.15,Y[0]-.1,Y[0]);const floor=boxes.at(-1);solid(X-1.24,X-1.14,Z-1.2,Z+1.2,-99,-98);const door=boxes.at(-1);solid(X+1.14,X+1.24,Z-1.2,Z+1.2,low-1,top+2.6);for(const q of [-1,1])solid(X-1.2,X+1.2,Z+q*1.2-.05,Z+q*1.2+.05,low-1,top+2.6);
  const gates=Y.map(()=>{solid(X-1.36,X-1.26,Z-1.2,Z+1.2,-99,-98);return boxes.at(-1);}),doors=Y.map(y=>{const m=new T.Mesh(new T.BoxGeometry(.06,1.1,2.2),new T.MeshBasicMaterial({color:'#d9a520'}));m.position.set(X-1.3,y+.55,Z);LG.add(m);return m;});
  const l={d,X,Z,Y,y:Y[0],to:0,v:0,g,on:p=>Math.abs(p.x-X)<1.2&&Math.abs(p.z-Z)<1.25&&Math.abs(p.y-l.y)<.7,step(dt){const goal=Y[l.to],r=goal-l.y,want=Math.sign(r)*Math.min(5.5,Math.sqrt(2*2.2*Math.abs(r))+.05);l.v=lerp(l.v,want,1-Math.exp(-dt*5));if(Math.abs(r)<.02){l.y=goal;l.v=0;}else l.y+=Math.abs(l.v*dt)>Math.abs(r)?r:l.v*dt;const go=l.y!==goal;l.moving=go;g.position.y=l.y;floor[4]=l.y-.1;floor[5]=l.y;door[4]=go?l.y-.2:-99;door[5]=go?l.y+2.4:-98;Y.forEach((y,i)=>{const shut=go||l.to!==i;gates[i][4]=shut?y-.2:-99;gates[i][5]=shut?y+2.3:-98;doors[i].visible=shut;});}};
  l.step(0);lifts.push(l);
}
const realRandom=Math.random;
const showPicks=()=>{for(const q of picks)q.g.visible=q.find?!S.finds.includes(q.find):S.stage===1&&!S.got.includes(q.i);};
function beam(col,r,h){const m=new T.Mesh(new T.CylinderGeometry(r,r,h,20,1,true).translate(0,h/2,0),new T.ShaderMaterial({uniforms:{c:{value:new Color(col)}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;varying vec2 u;void main(){gl_FragColor=vec4(c,pow(1.-u.y,1.7)*.5);'+GL.end+'}'}));return m;}
function drawRings(){for(const q of rings){const g=q.g;
  while(g.children.length){const c=g.children[0];g.remove(c);c.geometry.dispose();c.material.dispose();}
  const done=q.done(),col=q.play?'#ffbe3d':done?'#2fd67b':'#22d3ee',b=new Batch(),flatShape=p=>b.add('m',col,new T.ShapeGeometry(new T.Shape(p.map(a=>new T.Vector2(...a)))).rotateX(-Math.PI/2),mat4(0,0,0));
  b.add('m',col,new T.TorusGeometry(.8,.055,8,40).rotateX(Math.PI/2),mat4(0,0,0));
  if(q.play)flatShape(Array.from({length:10},(_,i)=>[Math.sin(i*Math.PI/5)*(i%2?.18:.42),Math.cos(i*Math.PI/5)*(i%2?.18:.42)]));
  else if(done)flatShape([[-.42,.02],[-.28,.16],[-.1,-.03],[.34,.4],[.46,.27],[-.1,-.3]]);
  g.add(new T.Mesh(b.geo('m'),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),beam(col,.78,done?q.h*.35:q.h));
}}
const sunD=new V3();
function light(){
  const [top,hor,sc_,si,hs,hg,hi,el,az,far,ex]=SKY[S.look][S.tod],night=S.tod===2;
  sunD.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).normalize();
  sun.color.set(sc_);sun.intensity=si;hemi.color.set(hs);hemi.groundColor.set(hg);hemi.intensity=hi;
  skyU.top.value.set(top);skyU.hor.value.set(hor);skyU.sunC.value.set(sc_);skyU.sunD.value.copy(sunD);skyU.night.value=night?1:0;
  scene.fog=new T.Fog(hor,far*.18,far);for(const u of seaU){u.far.value=far*1.5;u.dim.value=night?.42:S.tod?.85:1;}
  base={far,si,hi,hs,hg,hor:new Color(hor),env:night?.8:.62,night};mood.key='';lampMat.emissiveIntensity=night?2.4:S.tod?1.2:.15;if(halo){halo.visible=S.tod>0;halo.userData.u.o.value=night?1:.45;}if(tags.fly)tags.fly.visible=night;
  const cast=S.look!==0;sun.castShadow=cast;R.shadowMap.enabled=cast;R.toneMapping=S.look===1?T.ACESFilmicToneMapping:T.NoToneMapping;R.toneMappingExposure=ex;
  scene.environment?.dispose?.();scene.environment=null;
  if(S.look===1){const es=new T.Scene(),k=sky.clone();skyU.disc.value=0;es.add(k);const gr=new T.Mesh(new T.CircleGeometry(300,24).rotateX(-Math.PI/2).translate(0,-12,0),new T.MeshBasicMaterial({color:night?'#0b1410':'#6f7350'}));es.add(gr);const pm=new T.PMREMGenerator(R);R.toneMapping=T.NoToneMapping;scene.environment=pm.fromScene(es,.03).texture;R.toneMapping=T.ACESFilmicToneMapping;pm.dispose();gr.geometry.dispose();gr.material.dispose();skyU.disc.value=1;scene.environmentIntensity=base.env;}
  world.traverse(o=>{if(o.material&&!o.material.isShaderMaterial)o.material.needsUpdate=true;});
}

/* ───────── which hall the visitor is in, what is drawn, and how it is lit ───────── */
let zone='isle',base={};
const zoneAt=q=>HALL4.find(h=>inRoom(h,q))||areaAt(q),areaAt=({x,z})=>inBox(x,z,PIT)?'sea':x>CON.x&&z<-30?'hangar':z<CON.z0?'launch':z<CON.z1&&Math.abs(x)<=CON.x?'con':'isle';
// lights for the newer halls: [colour, strength, reach, x, y, z]. The body hall has a set for each part of the body
const partOf=p=>{const q=toLocal('body',p);return q.z<-7.6?(q.x<0&&q.z>-20.6?0:3):q.z<6.4&&q.x>-7.6?2:1;};
const ROOMLIGHT={
  body:(p,lo)=>{const k=lo?.7:1;return [[['#ffd9c6',34*k,18,-5,4.2,-17],['#ffc2ae',20*k,14,-5.2,3.2,-10],['#ffc2ae',22*k,14,-9.7,3.2,0],['#ffe4c9',30*k,18,4,4.6,-20]],[['#ffd9b8',46*k,22,-6,5.2,15],['#ffd2b0',36*k,18,6.8,4.4,15],['#ffc2ae',22*k,14,-9.7,3.2,1],['#ffd2b0',16*k,12,6.5,2.9,7]],
    [['#ffd8c8',54*k,24,2.2,5.4,-1],['#ffd8c8',26*k,16,-5,4.6,2],['#ffc2ae',20*k,12,4.7,3,-10.6],['#ffc2ae',20*k,12,-9.7,3.2,0]],[['#ffe6ea',44*k,20,4.6,4.8,-20],['#ffe6ea',30*k,16,-4.6,4.4,-23.4],['#ffc2ae',22*k,12,4.7,3.2,-11],['#ffd9c6',22*k,14,-5,4,-17]]][partOf(p)];},
  chem:(p,lo)=>{const k=lo?.5:1;return [['#fff1dc',150*k,34,-11,8,-8],['#fff1dc',150*k,34,11,8,-8],['#fff1dc',150*k,34,-11,8,8],['#fff1dc',150*k,34,11,8,8]];},
  optic:(p,lo)=>{const k=lo?.7:1;return [['#a08cff',26*k,20,-7,4.4,-7],['#6f9bff',26*k,20,5,4.4,-7],['#ff9fc0',22*k,20,-6,4.4,6.5],['#8fc4ff',26*k,20,7,4.4,5]];},
  power:(p,lo)=>{const k=lo?.8:1.25;return [['#ffe6c4',130*k,34,-11,7.4,-7.5],['#ffe6c4',130*k,34,11,7.4,-7.5],['#ffe6c4',130*k,34,-9,7.4,8.5],['#ffe6c4',130*k,34,11,7.4,8.5]];},
  tcm:(p,lo)=>{const k=lo?.6:.55;return [['#ffe2b8',60*k,24,-8,4.2,-4.6],['#ffe2b8',60*k,24,-1.6,4.2,-4.6],['#ffdca8',56*k,22,-4,4.2,4.8],['#ffdca8',62*k,22,4.7,4.2,.4]];}};
// [background colour, hemisphere light (light graphics, full graphics), surroundings, fog start, fog end]
const ROOMMOOD={body:['#4a1e24',1.25,.62,.4,14,70],chem:['#b9c4bd',1.0,.8,.5,30,120],optic:['#0d0f1c',.72,.34,.16,20,90],power:['#7d827c',1.45,.95,.55,30,120],tcm:['#b8a288',1.05,.6,.5,30,120]};
const mood={key:'',f:1,want:[],hor:new Color(),lvl:0};
const lampsAt=(z,p)=>{const lo=S.look===0,W=(c,i,d,x,y,q)=>[c,i,d,...toWorld(z,[x,y,q])];
  if(z==='hangar')return [W('#ffe9c4',lo?2.6:4.4,11,0,FY+1.55,6),W('#ffe9c4',lo?2.6:4.4,11,0,FY+1.55,-3),W('#e8f0ff',lo?90:150,46,-14,10.5,-8),W('#e8f0ff',lo?90:150,46,14,10.5,4)];
  if(z==='sea'){const i=clamp(Math.round(-(p.y-FL-.8)/5),0,3),y=LEVEL[i]+(i?4.1:6.4),c=['#fff1dc','#d8f4ff','#9fcfff','#86aefc'][i],q=(lo?.62:1)*[60,46,40,34][i];return [W(c,q,34,2,y,17),W(c,q,34,-13,y,17),W(c,q,34,0,y,-18),W(['#dff6ff','#8fe0ff','#4fa0e8','#ff9a5a'][i],q*[1.2,1.5,.9,.6][i],30,-3,LEVEL[i]+3.4,3.5)];}
  if(ROOMLIGHT[z])return ROOMLIGHT[z](p,lo).map(a=>W(...a));
  if(z==='launch')return p.y>FL+20?[W('#fff1dc',lo?3:5,9,-.2,28.2,0)]:base.night?[W('#dfe8ff',170,60,-18,12,20),W('#dfe8ff',170,60,18,12,20),W('#dfe8ff',150,60,0,11,38)]:[];
  if(z==='con')return base.night?[W2('#ffe2b0',70,40,-16),W2('#ffe2b0',70,40,16)]:[];
  return [['#ffcf85',[75,60,70][S.tod]*(lo?1:1.2),26,0,8,-17.5],['#ffcf85',base.night?70:S.tod?14:0,26,-26,5,15]];},W2=(c,i,d,x)=>[c,i,d,x,FL+6,-36];
function setMood(dt){
  const p=P.pos,lv=zone==='sea'?clamp(-(p.y-FL-.8)/5,0,3):0,key=zone+S.tod+S.look+(zone==='body'?partOf(p):zone==='sea'?Math.round(lv):zone==='launch'&&p.y>FL+20?'c':'');
  if(key!==mood.key){if(!mood.key||mood.f<=0){mood.key=key;mood.want=lampsAt(zone,p);pl.forEach((l,i)=>{const w=mood.want[i];if(w){l.color.set(w[0]);l.distance=w[2];l.position.set(w[3],w[4],w[5]);}});mood.f=Math.max(mood.f,.01);}else mood.f-=dt*5;}else mood.f=Math.min(1,mood.f+dt*3);
  pl.forEach((l,i)=>l.intensity=mood.want[i]?mood.want[i][1]*Math.max(0,mood.f):0);
  const k=1-Math.exp(-dt*4),sea=zone==='sea',i=Math.min(2,Math.floor(lv)),t=lv-i,mix=a=>lerp(a[i],a[i+1],t);
  mood.hor.set(sea?['#a9ccd0','#2f7f95','#123a60','#070f20'][i]:base.hor);if(sea)mood.hor.lerp(_c.set(['#a9ccd0','#2f7f95','#123a60','#070f20'][i+1]),t);
  scene.fog.color.lerp(mood.hor,k);scene.fog.far=lerp(scene.fog.far,sea?mix([150,90,72,64]):base.far,k);scene.fog.near=lerp(scene.fog.near,sea?mix([40,16,10,6]):base.far*.18,k);
  const rm=ROOMMOOD[zone];if(rm){const f=ss(2,9,doors.find(d=>d.z===zone).d),L=S.look;mood.hor.set(base.hor).lerp(_c.set(rm[0]),f);scene.fog.color.lerp(mood.hor,k);scene.fog.near=lerp(scene.fog.near,lerp(base.far*.18,rm[4],f),k);scene.fog.far=lerp(scene.fog.far,lerp(base.far,rm[5],f),k);
    const lit=lab&&zone==='optic'?1.8:1;hemi.intensity=lerp(hemi.intensity,lerp(base.hi,rm[1+L]*lit*(L?2.2:1),f),k);sun.intensity=lerp(sun.intensity,base.si*(1-f),k);scene.environmentIntensity=lerp(scene.environmentIntensity,lerp(base.env,rm[3],f),k);hemi.color.lerp(_c.set(f>.5?'#ffffff':base.hs),k);hemi.groundColor.lerp(_c.set(f>.5?'#9a9088':base.hg),k);sun.shadow.autoUpdate=f<1;return;}
  hemi.color.lerp(_c.set(base.hs),k);hemi.groundColor.lerp(_c.set(base.hg),k);
  const inn=zone==='hangar'&&p.z>-82;hemi.intensity=lerp(hemi.intensity,base.hi*(sea?Math.max(lab?1.15:0,mix([1.3,1.0,.75,.55])):inn?(S.look?1.5:.95):1),k);sun.intensity=lerp(sun.intensity,sea?0:base.si,k);scene.environmentIntensity=lerp(scene.environmentIntensity,base.env*(sea?Math.max(lab?.55:0,mix([.8,.5,.34,.24])):inn?.75:1),k);sun.shadow.autoUpdate=!sea;
}
// From a distance an exhibit is one plain mesh with the same shapes and colours, which costs a single draw call.
function farCopy(id){
  const r=rigs[id];if(r.far){r.far.geometry.dispose();r.far.parent.remove(r.far);}r.g.visible=true;const f=bake(r.g);f.position.copy(r.g.position);f.rotation.copy(r.g.rotation);r.g.parent.add(f);r.far=f;f.visible=false;
}
function farPerson(p){const f=bake(p,.034);f.visible=false;p.add(f);p.userData.far=f;}
function plain(p,on){const f=p.userData.far;if(!f||f.visible===on)return;for(const c of p.children)c.visible=c===f?on:!on;}
function bake(g,cell=0){ // cell: size of the grid that corners are snapped to. Triangles that shrink to nothing are left out
  const pos=[],nor=[],col=[],mi=new T.Matrix4(),mm=new T.Matrix4(),n3=new T.Matrix3(),v=new V3(),c=new Color(),vc=new Color();
  g.updateMatrixWorld(true);mi.copy(g.matrixWorld).invert();
  g.traverseVisible(m=>{if(!m.isMesh||m.material.transparent||m.material.visible===false||m.material.colorWrite===false||!m.material.opacity||!m.geometry.attributes.position)return;const a=m.geometry.attributes,ix=m.geometry.index,n=ix?ix.count:a.position.count,many=m.isInstancedMesh?m.count:1,mat=m.material;if(many*n>40000)return;
    for(let q=0;q<many;q++){mm.copy(mi).multiply(m.matrixWorld);c.copy(mat.color||vc.set('#888'));if(mat.map)try{dot.drawImage(mat.map.image,0,0,1,1);const p=dot.getImageData(0,0,1,1).data;c.setRGB(p[0]/255,p[1]/255,p[2]/255,T.SRGBColorSpace);}catch{c.set('#0f343c');}if(m.isInstancedMesh){m.getMatrixAt(q,lm4);if(lm4.elements[13]<-5||Math.hypot(lm4.elements[0],lm4.elements[1],lm4.elements[2])<.01)continue;mm.multiply(lm4);if(m.instanceColor){m.getColorAt(q,vc);c.multiply(vc);}}
      n3.getNormalMatrix(mm);for(let i=0;i<n;i++){const j=ix?ix.getX(i):i;v.fromBufferAttribute(a.position,j).applyMatrix4(mm);pos.push(v.x,v.y,v.z);if(a.normal)v.fromBufferAttribute(a.normal,j).applyMatrix3(n3).normalize();else v.set(0,1,0);nor.push(v.x,v.y,v.z);if(mat.vertexColors&&a.color)col.push(c.r*a.color.getX(j),c.g*a.color.getY(j),c.b*a.color.getZ(j));else col.push(c.r,c.g,c.b);}}});
  if(cell){let w=0;const q=i=>Math.round(pos[i]/cell);for(let i=0;i<pos.length;i+=9){const k=[0,1,2].map(j=>q(i+j*3)+','+q(i+j*3+1)+','+q(i+j*3+2));if(k[0]===k[1]||k[1]===k[2]||k[0]===k[2])continue;for(let j=0;j<9;j++){pos[w]=q(i+j)*cell;nor[w]=nor[i+j];col[w++]=col[i+j];}}pos.length=nor.length=col.length=w;}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));o.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const f=new T.Mesh(o,mk({vertexColors:true,rough:.7}));f.receiveShadow=true;return f;
}
const lm4=new T.Matrix4(),dot=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
function curtain(){ // hides what cannot be seen from here
  const p=P.pos,z=zone,play=mode==='play',up=p.y>FL+9,inn=z==='hangar'&&p.z>-82,dock=z==='sea'&&p.y>-1&&p.x>-46,nh=HALL4.includes(z),dw=nh&&doors.find(d=>d.z===z),dr=nh?dw.d:0,shut=nh&&(dr>8.5||z==='tcm'&&!dw.o&&dr>4.5),on=shut?{}:{isle:z!=='sea'&&!inn,con:z!=='sea'||dock,hangar:z==='hangar'||z==='con'&&p.x>10||z==='launch'&&(p.z<-74||up),launch:z!=='sea'&&!(inn&&p.x>44&&p.z>-62),sea:z==='sea'||z==='con'&&p.x<-10};
  for(const d of doors){on[d.z]=z===d.z||!nh&&z!=='sea'&&d.d<(d.z==='optic'?14:19);d.g.visible=on[d.z]||!nh&&z!=='sea'&&Math.hypot(d.at.x-p.x,d.at.z-p.z)<70;}
  for(const k of ['isle','con','hangar','launch','sea',...HALL4])zoneG[k].visible=on[k]=!!on[k];zoneG.outer.visible=!shut&&(z!=='sea'||dock);zoneG.shell.visible=!shut&&z!=='sea';sea.visible=sky.visible=!shut&&(z!=='sea'||dock);
  const near=(w,d)=>Math.hypot(w[0]-p.x,w[2]-p.z)<d&&Math.abs(w[1]-p.y)<4;
  flat.isle.visible=z==='isle';flat.con.visible=false;for(const k of ['hangar','launch','sea',...HALL4])flat[k].visible=on[k]&&(k===z||z==='con'||HALL4.includes(k));
  let best=null,bd=11;if(!lab)for(const id of EXHIBITS){const w=SPOTS[id].w,d=Math.hypot(w[0]-p.x,w[2]-p.z);if(d<bd&&Math.abs(w[1]-p.y)<4){bd=d;best=id;}}
  for(const id of EXHIBITS){const q=SPOTS[id],g=rigs[id].g,seen=on[q.zone]&&(q.cabin?P.fp:!P.fp),far=rigs[id].far;g.visible=lab?.id===id||!!seen&&near(q.w,far?lab||id!==best?5:11:26);if(far)far.visible=!!seen&&!g.visible&&near(q.w,34);}
  for(const q of rings)q.g.visible=play&&!lab&&near(q.w||SPOTS[q.id].w,44)&&(!SPOTS[q.id]?.cabin||P.fp);
  for(const g of guides)plain(g.p,Math.hypot(g.at[0]-p.x,g.at[2]-p.z)>20);
  return on;
}

/* ───────── interface ───────── */
const ui={open:null},busy=()=>ui.open!==null;
let mode='title',snd=false,ac;
function tone(f,v,sec=.12){if(!snd||v<=0)return;ac??=new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+sec);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+sec+.02);}
function pop(){if(!snd)return;ac??=new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(420,t);o.frequency.exponentialRampToValueAtTime(70,t+.09);g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.13);}
function chime(a=[660,880]){if(!snd)return;ac??=new (window.AudioContext||window.webkitAudioContext)();a.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.09;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.12,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.6);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.65);});}
function applyGfx(){const l=S.gfx==='light'?0:S.gfx==='full'?1:S.look;if(l!==S.look||!world){S.look=l;size();buildWorld();}save();panelMarks();}
function setGfx(v){S.gfx=v;if(v==='auto'){S.look=weakGpu?0:1;pr=Math.min(devicePixelRatio||1,1.6);const l=S.look;size();buildWorld();S.look=l;}applyGfx();}
function setTod(i){S.tod=i;save();light();panelMarks();}
// panels sit at the side of the view, except on a phone held upright
const sideways=()=>innerWidth>640||innerWidth>innerHeight;
const group=(id,items,now)=>`<div class="row" role="group">${items.map(([v,t])=>`<button class="opt" data-set="${id}" data-v="${v}" aria-pressed="${String(now)===String(v)}">${t}</button>`).join('')}</div>`;
function panelMarks(){$('#setbody').innerHTML='<h3>Graphics</h3>'+group('gfx',[['auto','Automatic'],['full','Full'],['light','Light']],S.gfx)+`<p class="note">Now showing ${S.look?'full':'light'} graphics. Automatic picks light on phones. Elsewhere it starts with full and changes to light if the device struggles.</p>${document.fullscreenEnabled?`<h3>Screen</h3>${group('fs',[[true,'Full screen'],[false,'In the browser']],!!document.fullscreenElement)}`:''}<h3>Time of day</h3>`+group('tod',TOD.map((t,i)=>[i,t]),S.tod)+'<h3>Sound effects</h3>'+group('snd',[[true,'On'],[false,'Off']],snd)+'<h3>Speed meter</h3>'+group('perf',[[true,'Show'],[false,'Hide']],!$('#perf').hidden);}
$('#settings').addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(!b)return;const {set,v}=b.dataset;if(set==='gfx')setGfx(v);if(set==='tod')setTod(+v);if(set==='snd'){snd=v==='true';chime();}if(set==='fs'){(v==='true'?document.documentElement.requestFullscreen():document.exitFullscreen()).catch(()=>{});return;}if(set==='perf')$('#perf').hidden=v!=='true';panelMarks();$(`[data-set="${set}"][data-v="${v}"]`).focus();});
document.addEventListener('fullscreenchange',()=>{if(ui.open==='settings')panelMarks();});
document.addEventListener('click',e=>{if(e.target.closest('[data-close]'))close();});
for(const [b,id] of [['#bPass','pass'],['#bMe','dress'],['#bTop','scores'],['#bSet','settings']])$(b).onclick=()=>ui.open===id?close():open_(id);
function play(){mode='play';$('#title').hidden=true;$('#ui').hidden=false;document.body.classList.add('play');quest();canvas.focus();}
const begin=()=>S.avatar?play():open_('dress');

/* character creator */
let spin=0,face=1,near1=0; // near1: 0 shows the whole outfit, 1 the face
function wardrobe(){const a=S.avatar||DEFAULT;$('#parts').innerHTML=PARTS.map(([k,label,c,kind])=>{if(k==='headCol'&&!a.head&&![4,5].includes(a.hair))return '';if(k==='pack'&&a.outfit===2)return '';if((k==='hair'||k==='hairCol')&&a.head>=3)return '';const name=k==='headCol'&&!a.head?'Hair tie colour':label;return `<fieldset><legend>${name}</legend><div class="row">${c.map((o,i)=>kind==='swatch'?`<button class="sw" data-k="${k}" data-i="${i}" aria-pressed="${a[k]===i}" aria-label="${name}: ${o[0]}" title="${o[0]}" style="background:${o[1]}"></button>`:`<button class="opt" data-k="${k}" data-i="${i}" aria-pressed="${a[k]===i}">${o}</button>`).join('')}</div></fieldset>`;}).join('');}
$('#parts').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const {k,i}=b.dataset;S.avatar={...(S.avatar||DEFAULT),[k]:+i};face=/skin|hair|head|glasses/.test(k)?1:0;dress();wardrobe();$(`[data-k="${k}"][data-i="${i}"]`)?.focus();});
$('#lucky').onclick=()=>{face=0;S.avatar=randomAvatar();dress();wardrobe();chime();};
$('#dressed').onclick=()=>{S.avatar??={...DEFAULT};save();close(mode==='title');if(mode==='title')play();};

/* island dash: run the gates in order, against the clock */
const GATES=[[1.2,27],[16,31],[28,35.6],[38,17],[50.5,2],[42,-8],[-17,16],[-28.3,18.6],[0,13.6]],START=[7.4,16.6];
let run=null,gateG=null;
function board(){const B=new Batch(),[x,z]=START;for(const s of [-1,1])B.box('m','wood',.1,1.7,.1,x+s*.75,G0+.85,z);B.box('m','wood2',1.9,.95,.08,x,G0+1.35,z);B.box('m','roof',1.7,.75,.1,x,G0+1.35,z+.01);
  const me=new T.Mesh(B.geo('m'),mk({vertexColors:true}));me.castShadow=true;world.add(me);round(x,z,.6,G0+1.7);
  const c=document.createElement('canvas');c.width=512;c.height=224;const q=c.getContext('2d');q.fillStyle='#fff';q.textAlign='center';q.font='76px Marcellus,Georgia,serif';q.fillText('Island dash',256,96);q.font='42px "Nunito Sans",sans-serif';q.fillText('Nine gates, one clock',256,166);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const s=new T.Mesh(new T.PlaneGeometry(1.6,.7),new T.MeshBasicMaterial({map:t,transparent:true}));s.position.set(x,G0+1.35,z+.07);world.add(s);
  if(run)gate();}
function gate(){for(const c of [...gateG.children])drop(c);for(let k=0;k<2;k++){const i=run.n+k,p=GATES[i];if(!p)continue;const y=groundAt(p[0],p[1],99),q=GATES[i-1]||START,a=Math.atan2(p[0]-q[0],p[1]-q[1]),m=new T.Mesh(new T.TorusGeometry(1.45,k?.05:.1,10,40),new T.MeshBasicMaterial({color:k?'#ffffff':'#ffbe3d',transparent:!!k,opacity:k?.4:1}));m.position.set(p[0],y+1.45,p[1]);m.rotation.y=a;gateG.add(m);if(!k){const b=beam('#ffbe3d',.5,14);b.position.set(p[0],y,p[1]);gateG.add(b);}}}
const clock=ms=>`${Math.floor(ms/60000)}:${(ms%60000/1000).toFixed(1).padStart(4,'0')}`;
function dash(){run={n:0,t0:performance.now(),id:acct.startRun('dash')};gate();$('#run').hidden=false;chime([523,523,784]);}
function endDash(msg){run=null;for(const c of [...gateG.children])drop(c);$('#run').hidden=true;if(msg)toast(...msg);}
async function finish(){const ms=Math.round(performance.now()-run.t0),id=run.id;endDash();stamp('dash');chime([523,659,784,1047]);toast(showScore('dash',ms),result('dash',ms).join('. '));const res=await acct.score(id,ms);if(res?.error)toast(showScore('dash',ms),res.error);}

/* ───────── XP, levels, quests and class boards. The rules are in rewards.js ───────── */
let earned=null; // the last tally, so new rewards can be announced
function award(){
  const n=tally(progress()),o=earned;earned=n;if(o){
    for(const q of Object.values(QUESTS).flat())if(n.quests.includes(q.id)&&!o.quests.includes(q.id))toast(`Quest complete: ${q.name}`,`+${XP.quest} XP`);
    for(const b of BADGES)if(n.badges.includes(b.id)&&!o.badges.includes(b.id))toast(b.name,'New badge in your passport');
    if(n.level>o.level){toast(`Level ${n.level+1}: ${n.title}`,'You have reached a new level');chime([523,659,784,1047,1319]);}
  }
  $('#lv').textContent=`Level ${n.level+1}: ${n.title}`;$('#xp').textContent=`${n.xp} XP`;$('#lvbar').style.width=`${n.next?(n.xp-n.from)/(n.next-n.from)*100:100}%`;
}
// keeps a mini-game score if it is the best so far, and says how it went
function result(id,v){const was=S.games[id],m0=medal(id,was),m=medal(id,v),pb=better(id,v,was),xp=pb?XP.medal[m]-XP.medal[m0]:0;if(pb){S.games[id]=v;save();quest();}return [m?MEDALS[m]+(xp>0?`, +${xp} XP`:''):'No medal this time',pb?'A new personal best':`Your best is ${showScore(id,S.games[id])}`];}
const target=(id,k)=>GAMES[id].low?`${showScore(id,GAMES[id].medals[k])} or less`:`${GAMES[id].medals[k]} or more`;
let boardId='xp',boards;
async function scoreboard(id=boardId,again=true){
  boardId=id;const b=$('#board'),g=GAMES[id];$('#btabs').innerHTML=[['xp','XP'],...GAME_IDS.map(i=>[i,GAMES[i].name])].map(([i,t])=>`<button class="opt" data-b="${i}" aria-pressed="${i===id}">${t}</button>`).join('');
  $('#gabout').textContent=g?`${g.where}.`:'XP comes from stamps, quests, medals and right answers the first time.';
  $('#mybest').textContent=g?`Your best: ${showScore(id,S.games[id])}${medal(id,S.games[id])?` (${MEDALS[medal(id,S.games[id])].toLowerCase()})`:''}`:`You have ${earned.xp} XP`;
  $('#gmedal').textContent=g?`Bronze ${target(id,0)}, silver ${target(id,1)}, gold ${target(id,2)}.`:'';
  if(again){b.innerHTML='<li>Loading</li>';$('#scnote').textContent='';boards=await acct.scores();}b.innerHTML='';id=boardId;
  if(!boards){$('#scnote').textContent='Join your class to see how your classmates did.';return;}
  const l=boards[id]||[];$('#scnote').textContent=l.length?'Your class only. Nicknames, never real names.':'No one in your class is on this board yet.';
  for(const e of l){const li=document.createElement('li'),x=document.createElement('span'),y=document.createElement('b');if(e.you)li.className='me';x.textContent=`${e.rank}. ${e.nick}`;y.textContent=GAMES[id]?showScore(id,e.score):`${e.score} XP`;li.append(x,y);b.append(li);}
}
$('#btabs').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b){scoreboard(b.dataset.b,false);$(`#btabs [data-b="${b.dataset.b}"]`).focus();}});

const STAMPS=[['hall','Hall of wonders','Walk inside the museum','M10 34h28M13 34V20M20 34V20M28 34V20M35 34V20M10 20h28L24 11z'],['meet','Field assistant','Accept a quest from Curator Lin','M24 10v18M24 34v2'],['bota','Botanist','Find all five butterfly pea flowers','M24 24m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M24 20c-6-9 6-9 0 0M28 24c9-6 9 6 0 0M24 28c6 9-6 9 0 0M20 24c-9 6-9-6 0 0'],['chem','Colour chemist','Pass the indicator station','M20 10h8M22 10v10l-9 15h22l-9-15V10M17 29h14'],['glide','Balanced forces','Glide at a steady speed for five seconds','M10 24c4-14 24-14 28 0M10 24l14 12l14-12M24 14v22'],['dash','Island runner','Finish the island dash','M24 12a14 14 0 1 0 .1 0M24 18v8l6 4M20 8h8'],['roof','Rooftop explorer','Land on the museum roof','M9 32h30M14 32c0-18 20-18 20 0M24 18v-8l7 3l-7 3'],
  ...HALLS.isle.stamps,...HALLS.hangar.stamps,...HALLS.launch.stamps,...HALLS.sea.stamps,...HALL4.flatMap(z=>HALLS[z].stamps)];
function stamp(id,more=0){if(S.stamps.includes(id))return;S.stamps.push(id);const s=STAMPS.find(a=>a[0]===id);toast(s[1],`Passport stamp, +${XP.stamp+more} XP`);save();chime([523,659,784,1047]);}
// messages wait their turn, so a stamp, a quest and a new level can all be read
let tt,tq=[];function toast(a,b){tq.push([a,b]);if(tq.length>8)tq.shift();if(!tt)nextToast();}
function nextToast(){const t=$('#toast'),busy=lab?.game&&/count|play/.test(lab.game.ph),m=busy?null:tq.shift();clearTimeout(tt);tt=null;t.hidden=true;if(busy&&tq.length)tt=setTimeout(nextToast,1000);if(!m)return; // nothing pops up over a game in play
  t.innerHTML='<b></b><span></span>';t.firstChild.textContent=m[0];t.lastChild.textContent=m[1];t.classList.toggle('low',/pass|scores|settings|dress/.test(ui.open||''));void t.offsetWidth;t.hidden=false;tt=setTimeout(nextToast,tq.length?2100:3200);}
function passport(){const n=earned,all=Object.values(QUESTS).flat();$('#pc').textContent=`Level ${n.level+1}: ${n.title}. ${n.xp} XP${n.next?`, ${n.next-n.xp} more to become ${/^[AEIOU]/.test(LEVELS[n.level+1][1])?'an':'a'} ${LEVELS[n.level+1][1]}`:', the top level'}.`;$('#pbar').style.width=$('#lvbar').style.width;
  $('#hq').textContent=`Quests: ${n.quests.length} of ${all.length}`;$('#hb').textContent=`Badges: ${n.badges.length} of ${BADGES.length}`;$('#hs').textContent=`Stamps: ${S.stamps.length} of ${STAMPS.length}`;
  const p=progress();$('#quests').innerHTML=Object.entries(QUESTS).map(([z,l])=>{const d=l.filter(q=>n.quests.includes(q.id)).length;return `<details${z===(QUESTS[zone]?zone:'isle')?' open':''}><summary>${CREW[z][0]} (${d} of ${l.length})</summary><ul>${l.map(q=>{const g=n.quests.includes(q.id);return `<li class="${g?'got':''}"><b>${q.name}${g?' (done)':''}</b>${q.goal}${g?'':` <span>Still to do: ${left(p,q).join(', ')}.</span>`}</li>`;}).join('')}</ul></details>`;}).join('');
  $('#badges').innerHTML=BADGES.map(b=>{const g=n.badges.includes(b.id);return `<li class="${g?'got':''}"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 26l-5 18 12-6 12 6-5-18z" fill="${g?'#0c4a55':'#cdd5cf'}"/><path d="M24 3l5.6 4.2 7-.2 2 6.7 5.7 4-2.3 6.6 2.3 6.6-5.7 4-2 6.7-7-.2L24 45l0-9-5.6 1.4-7 .2-2-6.7-5.7-4L6 20.3l-2.300-6.600 5.700-4 2-6.700 7 .2z" transform="translate(6 1) scale(.75)" fill="${g?'#ffbe3d':'#dfe3dd'}"/></svg><div><b>${b.name}</b>${b.how}${g?' (done)':''}</div></li>`;}).join('');
  $('#stamps').innerHTML=STAMPS.map(([id,n,d,p])=>{const g=S.stamps.includes(id);return `<li class="${g?'got':''}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="${g?'#ffbe3d':'#dfe3dd'}"/><path d="${p}" fill="none" stroke="${g?'#3a2600':'#93a09f'}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><div><b>${n}</b>${d}${g?' (done)':''}</div></li>`;}).join('');}
$('#reset').onclick=()=>{if(acct.user)return;const a=S.avatar;load({avatar:a});save();passport();};
function open_(id){close(true);if(id!=='lab'&&id!=='study')leaveLab();ui.open=id;document.body.classList.add('busy');$('#'+id).hidden=false;if(id==='pass'){passport();$('#reset').hidden=!!acct.user;}if(id==='settings')panelMarks();if(id==='scores')scoreboard();if(id==='dress'){wardrobe();spin=0;face=near1=0;P.yaw=.42;$('#title').hidden=true;$('#dressed').textContent=mode==='title'?'Enter the museum':'Done';}Object.keys(keys).forEach(k=>keys[k]=0);}
function close(q){if(ui.open){if(ui.open==='dress'){save();if(mode==='title'&&!q)$('#title').hidden=false;}$('#'+ui.open).hidden=true;ui.open=null;}if(!q)leaveLab();document.body.classList.remove('busy');if(!q&&mode==='play')canvas.focus();}

/* ───────── hands-on stations: try it, explain it, check it ───────── */
let lab=null;const tagEls=[],markEls=[],hands=makeHands({T,cam,click:()=>chime([520])});
const HELP=$('#lhelp').textContent;
function enterLab(id){
  leaveLab();const rig=rigs[id],d=LABS[id];rig.dressUp?.();rig.reset();hands.start(rig);const was=!!S.checks[id]?.ok;lab={id,rig,d,sel:-1,ok:d.tasks.map(()=>false),was,turn:0,tick:0,from:cam.position.clone(),look:cam.position.clone().sub(ray),in:0};
  document.body.classList.remove('game');$('#lgame').hidden=!GAMES[id];$('#lgame').textContent=GAMES[id]?`Play ${GAMES[id].name}`:'';$('#lhelp').textContent=HELP;
  $('#lq').textContent=d.q;$('#ltasks').innerHTML='';d.tasks.forEach(t=>{const li=document.createElement('li');li.textContent=t;$('#ltasks').append(li);});
  $('#lctl').innerHTML=rig.hands.map((h,i)=>`<button class="chip" data-h="${i}"><kbd>${i+1}</kbd>${h.label}</button>`).join('');$('#lctl').classList.toggle('many',rig.hands.length>5);
  document.body.classList.add('lab');open_('lab');labMarks();$('#lctl button')?.focus();
}
function leaveLab(){if(!lab)return;cam.zoom=1;document.body.classList.remove('lab','game','playing');$('#count').hidden=true;cam.clearViewOffset();cam.updateProjectionMatrix();const old=lab.rig;hands.stop();old.off?.();lab=null;old.step(0);for(const e of [...tagEls,...markEls])e.hidden=true;P.d=.01;}
function choose(i){if(lab&&lab.rig.hands[i]){lab.sel=i;labMarks();$(`#lctl [data-h="${i}"]`)?.focus();}}
function labMarks(){for(const e of $$('#lctl [data-h]')){const i=+e.dataset.h,h=lab.rig.hands[i];e.setAttribute('aria-pressed',String(lab.sel===i));e.setAttribute('aria-disabled',String(!!h.lock?.()));e.hidden=!!((h.tuck||lab.rig.hands.length>5)&&h.lock?.());}}
// the buttons under the exhibit do the same job as working the part by hand
$('#lctl').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;const i=+b.dataset.h,h=lab.rig.hands[i];lab.sel=i;if(!/turn|pull|move/.test(h.kind))hands.key(h,1);labMarks();});
function labKey(e){ // number keys pick a part, arrow keys work it
  const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);if(n){choose(n[1]-1);const h=lab.rig.hands[n[1]-1];if(lab.game&&h?.kind==='tap'&&!e.repeat)hands.key(h,1);return true;}
  const dir=/ArrowRight|ArrowUp/.test(e.code)?1:/ArrowLeft|ArrowDown/.test(e.code)?-1:0;if(!dir)return false;const f=e.target.closest?.('[data-h]');if(f)lab.sel=+f.dataset.h;if(lab.sel<0)lab.sel=0;const h=lab.rig.hands[lab.sel];if(!(e.repeat&&/tap|carry|turn/.test(h.kind)))hands.key(h,dir,e.code);if(h.kind==='turn'&&!e.repeat)lab.crank={h,dir,code:e.code,t:0};labMarks();return true;
}
function floatAt(pool,i,cls,t,x,q){let el=pool[i];if(!el){el=pool[i]=document.createElement('span');el.className=cls;$('#tags').append(el);}if(el.textContent!==t)el.textContent=t;el.hidden=!t;el.style.transform=`translate(-50%,-50%) translate(${x}px,${q}px)`;return el;}
function handMarks(st,placed){const list=st||lab.in<.9?[]:hands.marks(),sel=lab.rig.hands[lab.sel];if(!st&&lab.in>=.9&&sel&&!sel.lock?.()&&!hands.held&&!list.some(a=>a[0]===sel))list.push([sel,sel.label]);list.forEach(([h,verb],i)=>{hands.at(h,lp).project(cam);const x=(lp.x*.5+.5)*innerWidth,q0=(.5-lp.y*.5)*innerHeight,off=lp.z>1||q0>lab.fh+4||x>lab.fw,el=floatAt(markEls,i,'grab',off?'':verb,0,0);if(off)return;if(el.vt!==verb||el.vw!==innerWidth){el.vt=verb;el.vw=innerWidth;el.hw=el.offsetWidth/2+3;el.hh=el.offsetHeight/2+3;}const X=clamp(x,el.hw+4,lab.fw-el.hw-4);let q=q0+30;if(q>lab.fh-el.hh)q=q0-30;for(let n=0;n<4;n++){const c=placed.find(r=>Math.abs(r[0]-X)<r[2]+el.hw&&Math.abs(r[1]-q)<r[3]+el.hh);if(!c)break;q=c[1]+c[3]+el.hh;if(q>lab.fh-el.hh){q=q0-30;break;}}placed.push([X,q,el.hw,el.hh,1]);el.style.transform=`translate(-50%,-50%) translate(${X}px,${q}px)`;});for(let i=list.length;i<markEls.length;i++)markEls[i].hidden=true;}
/* mini-games are played on the same exhibits. A rig's play part adds start, step, read, result and stop */
function enterGame(id){
  leaveLab();const base=rigs[id],pl=base.play,G=GAMES[id],gm={ph:'ready',t:0};base.dressUp?.();base.reset();
  const rig={g:base.g,cam:pl.cam||base.cam,tags:pl.tags,done:[],hands:(pl.hands||base.hands).map(h=>({...h,lock:()=>gm.ph!=='play'||!!h.lock?.()})),read:()=>gm.ph==='ready'?[['Your best',showScore(id,S.games[id])],['Gold medal',target(id,2)]]:gm.ph==='count'?[['Get ready','']]:pl.read(),
    step(dt){base.step(dt);if(gm.ph==='play'||gm.ph==='over')pl.step(dt);},off(){pl.stop();base.off?.();base.reset();}};
  hands.start(rig);lab={id,rig,pl,game:gm,d:{q:G.name,tasks:G.rules},sel:-1,ok:[],was:false,turn:0,tick:0,from:cam.position.clone(),look:cam.position.clone().sub(ray),in:0};
  $('#lq').textContent=G.name;$('#lhelp').textContent=HELP;$('#lgame').hidden=!pl.camera;if(pl.camera)camLabel();rules(G.rules);
  $('#lctl').innerHTML=rig.hands.map((h,i)=>`<button class="chip" data-h="${i}"><kbd>${i+1}</kbd>${h.label}</button>`).join('');$('#lctl').classList.toggle('many',rig.hands.length>5);
  document.body.classList.add('lab','game');open_('lab');labMarks();$('#lnext').disabled=false;$('#lnext').textContent='Start';camLabel();$('#lcam').hidden=true;$('#lnext').focus();
}
// one game can be played in front of the camera. The button turns it on before the game starts, never by itself
function camLabel(){const c=lab?.pl?.camera;if(!c)return;$('#lgame').textContent=c.on()?'Turn the camera off':c.busy()?'Cancel the camera':'Use my camera';$('#lnext').disabled=c.busy();if(lab.game.ph!=='play'&&lab.game.ph!=='count')$('#lnext').textContent=lab.game.ph==='over'?'Play again':c.on()?'Start with the camera':'Start without the camera';}
function toggleCamera(){const l=lab;l.pl.camera.toggle((s,t)=>{if(lab!==l)return;lab.fit=0;camLabel();$('#lcam').hidden=s!=='none';$('#lcam').textContent=s==='none'?t:'';});camLabel();}
function rules(l){$('#ltasks').innerHTML='';for(const t of l){const li=document.createElement('li');li.textContent=t;$('#ltasks').append(li);}}
function startGame(){const gm=lab.game;if(gm.ph==='count'||gm.ph==='play')return;if(gm.ph==='over'){lab.pl.stop();rigs[lab.id].reset();}gm.ph='count';gm.t=3;$('#lq').textContent=GAMES[lab.id].name;document.body.classList.add('playing');lab.fit=0;hands.start(lab.rig);labMarks();chime([523]);}
function gameFrame(dt){
  const gm=lab.game,c=$('#count');if(gm.ph==='count'){const n=Math.ceil(gm.t);gm.t-=dt;const m=Math.ceil(gm.t);if(gm.t<=0){gm.ph='play';gm.run=acct.startRun(lab.id);lab.pl.start();choose(0);labMarks();chime([784]);}else if(m!==n)chime([523]);c.textContent=m;}c.hidden=gm.ph!=='count';if(!c.hidden)c.style.left=`${lab.fw/2}px`;c.style.top=`${lab.fh*.4}px`;
  if(gm.ph==='play'){const v=lab.pl.result();if(v!==null)endGame(v);}
}
async function endGame(v){
  const gm=lab.game,id=lab.id,run=gm.run,words=result(id,v);gm.ph='over';document.body.classList.remove('playing');lab.fit=0;$('#lq').textContent=`${GAMES[id].name}: ${showScore(id,v)}`;rules(words);
  $('#lnext').textContent='Play again';camLabel();$('#lnext').focus();labMarks();chime(medal(id,v)?[523,659,784,1047]:[440,392]);const res=await acct.score(run,v);if(lab?.game===gm)rules([...words,res?.error||(acct.user?.kind==='student'?'Saved to your class board':'Join your class to appear on its board')]);
}
$('#lgame').onclick=()=>lab.game?toggleCamera():enterGame(lab.id);$('#lnext').onclick=()=>lab.game?startGame():study();$('#back').onclick=()=>{open_('lab');labMarks();};
function study(){
  const {id,d}=lab;if(!lab.was&&!lab.ok.every(Boolean))return;open_('study');const c=S.checks[id];$('#sbody').innerHTML=`<h2>${d.q}</h2>${d.svg}${d.explain.map(t=>`<p>${t}</p>`).join('')}`+d.checks.map((q,i)=>`<form class="check" data-i="${i}"><p><b>Check ${i+1}:</b> ${q.q}</p>${q.opts?`<div class="stack">${q.opts.map((t,j)=>`<button type="button" class="opt" data-j="${j}">${t}</button>`).join('')}</div>`:q.bal?balance(q.bal,i):`<div class="numrow"><input type="text" inputmode="decimal" id="n${i}" aria-label="Your answer in ${q.unit}" autocomplete="off"><span>${q.unit}</span><button class="solid">Check</button></div>`}<p class="fb" role="status"></p></form>`).join('');
  $('#study').scrollTop=0;lab.right=d.checks.map(()=>!!c?.ok);if(c?.ok)$$('#sbody .fb').forEach((e,i)=>e.textContent=i?'':'You have already passed this station. You can try the questions again.');$('#back').focus({preventScroll:true});
}
function answer(i,ok,btn){const {id,d}=lab,q=d.checks[i],c=S.checks[id]??={tries:1,ok:0};if(btn)btn.classList.add(ok?'ok':'no');$$('#sbody .fb')[i].textContent=ok?q.right:q.wrong;if(!ok)chime([300,240]);else chime([660,880]);if(c.ok)return;if(!ok)c.tries++;else lab.right[i]=true;if(lab.right.every(Boolean)){c.ok=1;if(id==='indicator'&&S.stage>=2)S.stage=4;drawRings();stamp(id==='indicator'?'chem':id,c.tries<=1?XP.firstTry:0);quest();}save();}
$('#sbody').addEventListener('click',e=>{const b=e.target.closest('[data-j]');if(!b)return;const i=+b.closest('form').dataset.i;b.parentNode.querySelectorAll('.opt').forEach(o=>o.classList.remove('no'));answer(i,+b.dataset.j===lab.d.checks[i].ans,b);});
$('#sbody').addEventListener('submit',e=>{e.preventDefault();const i=+e.target.dataset.i,q=lab.d.checks[i];if(q.bal){if(!balOf(e.target).v.every(Boolean)){$$('#sbody .fb')[i].textContent='Fill every box first.';return;}answer(i,atoms(e.target).every(a=>a.l===a.r));return;}const t=$('#n'+i).value.replace(/[^\d.−-]/g,'').replace('−','-');if(t===''){$$('#sbody .fb')[i].textContent='Type a number first.';return;}answer(i,Math.abs(+t-q.num)<=q.tol);});
const lp=new V3(),lt=new V3(),Y=new V3(0,1,0);
function labFrame(dt){
  const {rig}=lab;if(lab.crank){const c=lab.crank;c.t+=dt;if(c.h.lock?.())lab.crank=null;else if(c.t>.2)c.h.on(c.dir*8.5*dt);}hands.tick(dt);rig.step(dt);const [a,b]=rig.cam();lp.copy(a).sub(b).applyAxisAngle(Y,lab.turn).add(b);rig.g.localToWorld(lp);rig.g.localToWorld(lt.copy(b));lab.in=Math.min(1,lab.in+dt/(calm?.01:.8));const e=ss(0,1,lab.in);cam.position.lerpVectors(lab.from,lp,e);tgt.lerpVectors(lab.look,lt,e);cam.lookAt(tgt);player.visible=false;
  const w=innerWidth,h=innerHeight,st=ui.open==='study';if(st!==lab.st||w!==lab.w||h!==lab.h||!(lab.fit>0)){const r=$(st?'#study':'#lab').getBoundingClientRect();const side=r.left>w*.3;Object.assign(lab,{st,w,h,side,fit:1,fw:side?r.left:w,top:0,fh:side?h:r.top});dance.fit(lab.fw);}
  const zm=clamp(Math.min((lab.fh-lab.top)/h/.7,lab.fw/h/(w>h?1.35:1.2)),.3,1);cam.zoom=lerp(1,zm,e);cam.setViewOffset(w,h,(w-lab.fw)/2*e,(h/2-(lab.fh+lab.top)/2)*e,w,h);cam.updateProjectionMatrix();
  const placed=[];handMarks(st,placed);rig.tags.forEach(([p,txt,at],i)=>{let el=tagEls[i];if(!el){el=tagEls[i]=document.createElement('span');$('#tags').append(el);}const t=txt();lp.copy(at?at():p);rig.g.localToWorld(lp).project(cam);el.hidden=!t||lp.z>1||Math.abs(lp.x)>1||Math.abs(lp.y)>1||(st&&!lab.side)||(lab.side&&(lp.x*.5+.5)*w>lab.fw-20);if(!el.hidden){if(el.textContent!==t||el.vw!==w){el.textContent=t;el.vw=w;el.hw=el.offsetWidth/2+3;el.hh=el.offsetHeight/2+2;}const x=clamp((lp.x*.5+.5)*w,el.hw+4,lab.fw-el.hw-4);let q=(.5-lp.y*.5)*h;if(lab.fw<600&&placed.some(r=>r[4]&&Math.abs(r[0]-x)<64&&Math.abs(r[1]-q)<44)){el.hidden=true;return;}if(!lab.side)q=Math.min(q,lab.fh-el.hh-4);q=Math.max(q,el.hh+6);for(let n=0;n<4;n++){const c=placed.find(r=>Math.abs(r[0]-x)<r[2]+el.hw&&Math.abs(r[1]-q)<r[3]+el.hh);if(!c)break;q=c[1]-c[3]-el.hh;}placed.push([x,q,el.hw,el.hh]);el.style.transform=`translate(-50%,-50%) translate(${x}px,${q}px)`;}});for(let i=rig.tags.length;i<tagEls.length;i++)tagEls[i].hidden=true;
  if((lab.tick-=dt)<0){lab.tick=.12;$('#lread').innerHTML=rig.read().map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');labMarks();}
  if(lab.game){gameFrame(dt);return;}
  rig.done.forEach((f,i)=>{if(!lab.ok[i]&&f()){lab.ok[i]=true;$('#ltasks').children[i].className='done';chime([784,988]);}});const go=lab.was||lab.ok.every(Boolean);$('#lnext').disabled=!go;$('#lnext').textContent=go?'Explain it':'Finish the tasks first';
}
/* balancing an equation with number tiles: drag a tile to a box, or tap it to fill the next empty box */
const balTerms=b=>[...b.left,...b.right];
function balance(b,i){const term=([f],j)=>`<span class="term"><button type="button" class="slot" data-s="${j}" aria-label="Number in front of ${f}, empty"></button>${f}</span>`,n=b.left.length;return `<div class="bal"><div class="eq">${b.left.map((t,j)=>term(t,j)).join('<i>+</i>')}<i>→</i>${b.right.map((t,j)=>term(t,j+n)).join('<i>+</i>')}</div><div class="tiles">${b.tiles.map((t,j)=>`<button type="button" class="tile" data-t="${j}">${t}</button>`).join('')}</div><p class="atoms"></p><button class="solid">Check</button></div>`;}
const balOf=f=>({q:lab.d.checks[+f.dataset.i].bal,v:[...f.querySelectorAll('.slot')].map(s=>s.dataset.v?+s.dataset.v:0)});
function atoms(f){const {q,v}=balOf(f),n=q.left.length,sum=(a,o,e)=>a.reduce((t,[,m],j)=>t+(m[e]||0)*v[j+o],0);return [['C','Carbon'],['H','Hydrogen'],['O','Oxygen']].map(([e,name])=>({name,l:sum(q.left,0,e),r:sum(q.right,n,e)}));}
function setSlot(f,s,t){const q=balOf(f).q,back=s.dataset.t;if(back!==undefined){f.querySelector(`.tile[data-t="${back}"]`).disabled=false;delete s.dataset.t;delete s.dataset.v;s.textContent='';}if(t){s.dataset.t=t.dataset.t;s.dataset.v=t.textContent;s.textContent=t.textContent;t.disabled=true;}s.setAttribute('aria-label',`Number in front of ${balTerms(q)[+s.dataset.s][0]}, ${s.dataset.v||'empty'}`);
  f.querySelector('.fb').textContent='';f.querySelector('.atoms').textContent=balOf(f).v.every(Boolean)?atoms(f).map(a=>`${a.name}: ${a.l} left, ${a.r} right`).join('. ')+'.':'';}
let drag=null;
$('#sbody').addEventListener('pointerdown',e=>{const t=e.target.closest('.tile');if(!t||t.disabled)return;drag={t,id:e.pointerId,x:e.clientX,y:e.clientY,far:0};t.setPointerCapture(e.pointerId);});
$('#sbody').addEventListener('pointermove',e=>{if(e.pointerId!==drag?.id)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.far=Math.max(drag.far,Math.hypot(x,y));if(drag.far>6){drag.t.classList.add('held');drag.t.style.transform=`translate(${x}px,${y}px)`;}});
const endDrag=e=>{if(e.pointerId!==drag?.id)return;const {t,far}=drag,f=t.closest('form');t.classList.remove('held');t.style.transform='';drag=null;if(e.type==='pointercancel'||far<=6)return;t.dataset.moved=1;const s=[...f.querySelectorAll('.slot')].find(s=>{const r=s.getBoundingClientRect();return e.clientX>r.left-14&&e.clientX<r.right+14&&e.clientY>r.top-14&&e.clientY<r.bottom+14;});if(s)setSlot(f,s,t);};
$('#sbody').addEventListener('pointerup',endDrag);$('#sbody').addEventListener('pointercancel',endDrag);
$('#sbody').addEventListener('click',e=>{const t=e.target.closest('.tile'),s=e.target.closest('.slot');if(t){if(t.dataset.moved){delete t.dataset.moved;return;}const f=t.closest('form'),free=[...f.querySelectorAll('.slot')].find(s=>!s.dataset.v);if(free)setSlot(f,free,t);}else if(s?.dataset.v)setSlot(s.closest('form'),s,null);});
let lines=[],after;
function talk(who,l,fn){lines=[...l];after=fn;$('#topts').innerHTML='';$('#tb').hidden=false;open_('talk');$('#tn').textContent=who;step();}
function ask(who,text,opts){open_('talk');$('#tn').textContent=who;$('#tx').textContent=text;$('#tb').hidden=true;$('#topts').innerHTML='';for(const [t,fn] of opts){const b=document.createElement('button');b.className='opt';b.textContent=t;b.onclick=()=>{close();fn();};$('#topts').append(b);}$('#topts button')?.focus();}
function step(){if($('#tb').hidden)return;if(!lines.length){close();const f=after;after=null;f?.();return;}$('#tx').textContent=lines.shift();$('#tb').textContent=lines.length?'Continue':'Right';$('#tb').focus();}
$('#tb').onclick=step;
const passed=z=>HALLS[z].ids.filter(i=>S.checks[i]?.ok).length;
const current=z=>QUESTS[z].find(q=>!q.need.every(n=>isMet(S,n)));
function quest(){
  const n=S.got.length,z=HALLS[zone]?zone:'isle',h=HALLS[z],q=current(z);let t,d;
  if(zone==='con'){t='Concourse';d='Follow the red line to the launch pad, the yellow line to the hangar or the blue line to the deep sea hall.';}
  else if(q?.id==='nature')[t,d]=[['A visitor arrives','Talk to Curator Lin by the fountain, under the gold mark.'],[q.name,`Butterfly pea flowers found: ${n} of 5. Look for tall beams of blue light, one of them on the lookout hill.`],[q.name,'All five found. Take them to the test bench: step into the glowing ring near the herb garden.'],[q.name,'Take them to the test bench.'],[q.name,q.goal]][S.stage];
  else if(q){t=q.name;d=`${q.goal} Still to do: ${left(S,q).join(', ')}.`;}
  else{const fin=S.stamps.includes(h.badge);t=h.finished;d=fin?h.after:`All quests done. Report back to ${CREW[z][0]} for your badge.`;}
  $('#qt').textContent=t;$('#qd').textContent=d;
}
function near(){
  const p=P.pos,d=(x,z)=>Math.hypot(p.x-x,p.z-z);let best=null,far=9;
  for(const id of STATIONS){const q=SPOTS[id],w=q.w,r=Math.hypot(p.x-w[0],p.z-w[2]);if(Math.abs(p.y-w[1])<1&&r<(q.cabin?1.25:1.7)&&(!q.cabin||P.fp)&&r<far){far=r;best=id;}}if(best)return [`Try the ${LABS[best].name.toLowerCase()}`,()=>enterLab(best)];
  for(const q of rings)if(q.play&&Math.abs(p.y-q.w[1])<1&&d(q.w[0],q.w[2])<1.4)return [`Play ${GAMES[q.play].name}`,()=>enterGame(q.play)];
  for(const l of lifts){const n=l.d.stops;if(l.on(p)){if(l.moving)return null;return n.length===2?[`Ride to the ${n[1-l.to][0].toLowerCase()}`,()=>l.to=1-l.to]:['Use the lift',()=>ask('Lift','Which floor?',n.map((q,i)=>[q[0],()=>l.to=i]).filter((_,i)=>i!==l.to))];}
    const i=l.Y.findIndex(y=>Math.abs(p.y-y)<1);if(i>=0&&d(l.X-2,l.Z)<1.9&&(l.to!==i||l.moving))return l.to===i?null:['Call the lift',()=>l.to=i];}
  for(const g of guides)if(Math.abs(p.y-g.at[1])<1&&d(g.at[0],g.at[2])<2.6)return [`Talk to ${CREW[g.zone][0]}`,()=>chat(g.zone)];
  if(zone==='isle'&&d(...START)<1.9)return run?['Stop the island dash',()=>endDash()]:['Start the island dash',dash];
  return null;
}
const heard=new Set(); // quests a guide has already explained
function chat(z){
  const h=HALLS[z],name=CREW[z][0],q=current(z);if(q?.id==='nature')return curate();
  if(passed(z)===h.ids.length&&!S.stamps.includes(h.badge))return talk(name,h.win,()=>{stamp(h.badge);quest();});
  if(!q)return talk(name,h.back);
  const first=!heard.has(z)&&!passed(z)?h.hello.slice(0,1):[];heard.add(z);heard.add(q.id);
  talk(name,[...first,...q.say,`Still to do: ${left(S,q).join(', ')}.`]);
}
function curate(){
  if(S.stage===0)talk('Curator Lin',['Welcome! You must be the new field assistant. This island is a museum you can walk through, and the garden is part of the collection.','I need five butterfly pea flowers. The blue petals hide a secret about acids and alkalis. Follow the beams of blue light, and check the lookout hill.'],()=>{S.stage=1;save();showPicks();quest();stamp('meet');});
  else if(S.stage===1)talk('Curator Lin',[`You have ${S.got.length} of 5 flowers. One is in the herb garden, one is inside the museum and one is up on the lookout hill.`]);
  else talk('Curator Lin',['All five, well done. Take them to the test bench by the herb garden and see what lime juice does to them.']);
}
$('#act').onclick=()=>near()?.[1]();

/* ───────── input ───────── */
const keys={},joy={x:0,y:0,id:null};let touch=matchMedia('(pointer:coarse)').matches,look={id:null,x:0,y:0},idle=9,want=6.4;
const keyHelp=$('#keys').textContent;
function setTouch(v){touch=v;document.body.classList.toggle('touch',v);$('#keys').textContent=v?'Left stick to move, drag the view to look, hold Jump in the air to glide':keyHelp;}
setTouch(touch);
// laptops with a touchscreen switch to whichever way the student is playing
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!touch){setTouch(true);quest();}},true);addEventListener('keydown',e=>{if(touch&&/^(Key[WASDE]|Arrow)/.test(e.code)&&!e.target.matches('input')){setTouch(false);quest();}},true);
for(const n of ['gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false}); // no accidental page zoom
canvas.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden){Object.keys(keys).forEach(k=>keys[k]=0);joy.id=null;joy.x=joy.y=0;save();}});
addEventListener('keydown',e=>{
  if(mode!=='play')return;
  if(e.code==='Escape'&&busy()){close();return;}
  if(e.target.matches('input'))return;
  if(ui.open==='talk'&&e.code==='KeyE'&&!e.repeat){step();e.preventDefault();return;}
  if(e.code==='Tab'){if(!busy()&&e.target===canvas){e.preventDefault();open_('pass');}return;}
  if(ui.open==='lab'){if(labKey(e))e.preventDefault();return;}
  if(busy())return;if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(!e.repeat){if(e.code==='KeyE'){near()?.[1]();e.preventDefault();return;}if(e.code==='KeyT'){setTod((S.tod+1)%3);return;}if(e.code==='Space'&&e.target.closest('button'))return;}
  keys[e.code]=1;if(/Space|Arrow/.test(e.code))e.preventDefault();
});
addEventListener('keyup',e=>{keys[e.code]=0;if(lab?.crank?.code===e.code)lab.crank=null;if(lab&&lab.sel>=0&&/^Arrow/.test(e.code))hands.letGo(lab.rig.hands[lab.sel]);});addEventListener('blur',()=>{Object.keys(keys).forEach(k=>keys[k]=0);if(lab)lab.crank=null;});
canvas.addEventListener('pointerdown',e=>{if(look.id!==null)return;look={id:e.pointerId,x:e.clientX,y:e.clientY};look.hand=lab&&ui.open==='lab'&&hands.down(e);canvas.setPointerCapture(e.pointerId);canvas.focus();});
canvas.addEventListener('pointermove',e=>{if(lab&&ui.open==='lab'&&look.id===null)canvas.style.cursor=hands.hover(e);if(e.pointerId!==look.id)return;if(lab){if(look.hand)hands.move(e);else lab.turn=clamp(lab.turn-(e.clientX-look.x)*.003,-.35,.35);look.x=e.clientX;return;}canvas.style.cursor='';if(ui.open==='dress'){spin+=(e.clientX-look.x)*.01;look.x=e.clientX;look.y=e.clientY;return;}P.cy-=(e.clientX-look.x)*.0052;P.cp=clamp(P.cp+(e.clientY-look.y)*.004,P.fp?-.9:-.25,P.fp?1.1:1.25);look.x=e.clientX;look.y=e.clientY;idle=0;});
const up=e=>{if(e.pointerId!==look.id)return;look.id=null;if(look.hand){hands.up(e);look.hand=false;}};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
canvas.addEventListener('wheel',e=>{want=clamp(want+e.deltaY*.006,2.6,14);e.preventDefault();},{passive:false});
const jy=$('#joy'),kn=jy.firstElementChild,jm=e=>{if(e.pointerId!==joy.id)return;const b=jy.getBoundingClientRect();let x=(e.clientX-b.left-b.width/2)/42,y=(e.clientY-b.top-b.height/2)/42;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}joy.x=x;joy.y=-y;kn.style.transform=`translate(${x*38}px,${y*38}px)`;},ju=e=>{if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;kn.style.transform='';}};
jy.addEventListener('pointerdown',e=>{joy.id=e.pointerId;jy.setPointerCapture(e.pointerId);jm(e);});jy.addEventListener('pointermove',jm);jy.addEventListener('pointerup',ju);jy.addEventListener('pointercancel',ju);
$('#jump').addEventListener('pointerdown',e=>{keys.Space=1;e.preventDefault();});for(const n of ['pointerup','pointercancel','pointerleave'])$('#jump').addEventListener(n,()=>keys.Space=0);

/* ───────── movement and camera ───────── */
const P={pos:new V3(1,H(1,31),31),v:new V3(),yaw:Math.PI,cy:.12,cp:.24,ground:true,jh:0,glide:0,air:0,d:6.4,hall:0};
const tgt=new V3(),cp=new V3(),ray=new V3();
function move(dt){
  let ix=0,iz=0;if(!busy()){ix=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+joy.x;iz=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+joy.y;}
  const l=Math.hypot(ix,iz),run=keys.ShiftLeft||keys.ShiftRight||(joy.id!==null&&l>.92),mag=Math.min(1,l),fp=P.fp=zone==='hangar'&&inCabin(toLocal('hangar',P.pos))||zone==='launch'&&inCapsule(toLocal('launch',P.pos));if(l>1){ix/=l;iz/=l;}
  const gl=!P.ground&&keys.Space&&P.air>.28&&P.v.y<1&&!busy(),sp=(gl?9:fp?(run?3.6:2.6):run?8.2:4.6)*mag,s=Math.sin(P.cy),c=Math.cos(P.cy);
  let vx=(ix*c-iz*s)*sp,vz=(-ix*s-iz*c)*sp;if(gl&&l<.1){vx=Math.sin(P.yaw)*7;vz=Math.cos(P.yaw)*7;}
  const k=1-Math.exp(-dt*(P.ground?12:gl?2.6:4));P.v.x=lerp(P.v.x,vx,k);P.v.z=lerp(P.v.z,vz,k);
  if(P.ground&&keys.Space&&!P.jh&&!busy()&&!fp){P.v.y=8.2;P.ground=false;P.air=0;P.jh=1;}if(!keys.Space)P.jh=0;
  if(gl)P.v.y=lerp(P.v.y,-1.1,1-Math.exp(-dt*5));else if(!P.ground)P.v.y=Math.max(-24,P.v.y-21*dt);
  const p=P.pos,n=Math.ceil(Math.max(Math.hypot(P.v.x,P.v.z),Math.abs(P.v.y))*dt/.25)||1;
  for(let i=0;i<n;i++){const ox=p.x,oz=p.z;p.x+=P.v.x*dt/n;p.z+=P.v.z*dt/n;push(p,fp?.25:.34);if(!inBox(p.x,p.z,PIT)&&H(p.x,p.z)<-.55&&groundAt(p.x,p.z,p.y)<-.5){const r=Math.hypot(p.x,p.z);p.x=H(ox,oz)<-.55?p.x*(1-.2/r):ox;p.z=H(ox,oz)<-.55?p.z*(1-.2/r):oz;}
    if(!P.ground)p.y+=P.v.y*dt/n;const g=groundAt(p.x,p.z,p.y);if(P.ground){if(p.y-g>.5){P.ground=false;P.air=.2;P.v.y=0;}else p.y=lerp(p.y,g,1-Math.exp(-dt/n*22));}else if(p.y<=g){p.y=g;P.ground=true;P.v.y=0;}}
  if(p.y<-30){p.set(1,H(1,31),31);P.v.set(0,0,0);}if(P.ground)P.air=0;else P.air+=dt;
  const hs=Math.hypot(P.v.x,P.v.z);if(hs>.4){let a=Math.atan2(P.v.x,P.v.z)-P.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));P.yaw+=a*(1-Math.exp(-dt*(gl?4:13)));}
  P.glide=gl?P.glide+dt:0;P.gl=gl;$('#forces').hidden=!(P.glide>.8);
  if(P.glide>5)stamp('glide');if(zone==='isle'&&P.ground&&p.y>RT-.3&&Math.abs(p.x)<19&&p.z<-4&&p.z>-29)stamp('roof');if(zone==='isle'&&p.y>1.9&&p.y<5&&Math.abs(p.x)<17&&p.z<-7&&p.z>-28)stamp('hall');
  player.position.copy(p);player.rotation.y=P.yaw;pose(player,dt,hs,gl?'glide':P.ground?'walk':'air');if(player.userData.blob)player.userData.blob.position.y=groundAt(p.x,p.z,p.y)-p.y+.04;
  glider.visible=gl;if(gl)glider.rotation.z=lerp(glider.rotation.z,clamp(-ix*.35,-.4,.4),.08);
  // the camera drifts behind the walker once the view has been left alone
  idle+=dt;if(idle>1.6&&hs>1.5&&iz>=0&&!calm&&!fp){let a=P.yaw+Math.PI-P.cy;a=Math.atan2(Math.sin(a),Math.cos(a));P.cy+=a*(1-Math.exp(-dt*.9))*Math.min(1,Math.abs(ix)+.25);}
  for(const q of picks)if(q.g.visible&&q.g.position.distanceTo(p)<(q.find?1.9:1.5)){q.g.visible=false;if(q.find){S.finds.push(q.find);chime([784,988,1175]);const a=FINDS.filter(f=>f[1]===q.zone);toast(LOST[q.zone],`${a.filter(f=>S.finds.includes(f[0])).length} of ${a.length} found`);save();quest();continue;}S.got.push(q.i);chime([784,988,1175]);if(S.got.length>=5){S.stage=S.checks.indicator?.ok?4:2;stamp('bota');}else toast('Butterfly pea flower',`${S.got.length} of 5 found`);save();quest();}
}
function gates(t){if(!run)return;const p=P.pos,g=GATES[run.n],gy=gateG.children[0]?.position.y-1.45;$('#run').textContent=`Gate ${run.n+1} of ${GATES.length}   ${clock(performance.now()-run.t0)}`;if(Math.hypot(p.x-g[0],p.z-g[1])<1.8&&Math.abs(p.y-gy)<3){run.n++;chime([660+run.n*50]);if(run.n>=GATES.length)finish();else gate();}}
function mirror(){ // the creator's camera: in front of the character, beside the panel
  const h=BODY[S.look].leg+BODY[S.look].tor,wide=sideways();near1=lerp(near1,face,.12);player.position.copy(P.pos);player.rotation.y=P.yaw+spin;tgt.set(P.pos.x,P.pos.y+h*lerp(.72,1.06,near1),P.pos.z);const d=lerp(wide?2.6:3.2,wide?1.15:1.5,near1);cam.position.set(tgt.x+Math.sin(P.yaw)*d,tgt.y+lerp(.25,.06,near1),tgt.z+Math.cos(P.yaw)*d);cam.lookAt(tgt);cam.setViewOffset(innerWidth,innerHeight,wide?Math.min(innerWidth*.17,230):0,wide?0:innerHeight*.24,innerWidth,innerHeight);player.visible=true;
}
function blocked(v){if(v.y<H(v.x,v.z)+.25)return true;for(const b of boxes)if(v.x>b[0]-.2&&v.x<b[1]+.2&&v.z>b[2]-.2&&v.z<b[3]+.2&&v.y>b[4]-.2&&v.y<b[5]+.2)return true;for(const r of ramps)if(v.x>r[0]&&v.x<r[1]&&v.z>r[2]&&v.z<r[3]&&Math.abs(v.y-lerp(r[4],r[5],(v.z-r[2])/(r[3]-r[2])))<.45)return true;return false;}
function camera(dt){
  tgt.set(P.pos.x,P.pos.y+BODY[S.look].leg+BODY[S.look].tor+.15,P.pos.z);const cl=Math.cos(P.cp);ray.set(Math.sin(P.cy)*cl,Math.sin(P.cp),Math.cos(P.cy)*cl);
  let d=P.fp?.01:want+(P.gl?1.8:0);if(!P.fp){P.cp=Math.max(P.cp,-.25);}if(!P.fp)for(let i=1;i<=18;i++){const q=want*i/18;cp.copy(tgt).addScaledVector(ray,q);if(blocked(cp)){d=Math.max(.9,q-want/18);break;}}
  P.d=d<P.d?lerp(P.d,d,1-Math.exp(-dt*22)):lerp(P.d,d,1-Math.exp(-dt*3));cam.position.copy(tgt).addScaledVector(ray,P.d);
  let sx=0;if(ui.open==='station'&&sideways())sx=innerWidth*.16;if(sx)cam.setViewOffset(innerWidth,innerHeight,sx,0,innerWidth,innerHeight);else cam.clearViewOffset();
  cam.lookAt(cp.copy(cam.position).sub(ray));player.visible=P.d>1.1;
}
function people(dt,t){
  for(const g of guides){if(!flat[g.zone].visible)continue;const z=g.zone,at=g.at,c=g.p,dx=P.pos.x-at[0],dz=P.pos.z-at[2],d=Math.hypot(dx,dz),all=passed(z)===HALLS[z].ids.length&&!S.stamps.includes(HALLS[z].badge),cq=current(z),fresh=cq?.id==='nature'?S.stage===0||S.stage===2:!!cq&&!heard.has(cq.id);let a=(d<9?Math.atan2(dx,dz):.1)-c.rotation.y;c.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*4));pose(c,dt,0,d<8&&d>2.6&&fresh&&S.stage!==2?'wave':'walk');g.bang.visible=fresh||all;g.bang.position.y=at[1]+2.2+Math.sin(t*3)*.09;g.bang.rotation.y=t*2;}
  for(const n of npcs){if(!flat[n.zone].visible||!mode)continue;const p=n.p.position,q=n.w[n.k];const dp=Math.hypot(P.pos.x-p.x,P.pos.z-p.z);if(n.near!==dp<13){n.near=dp<13;n.p.traverse(m=>{if(m.isMesh)m.castShadow=n.near;});}plain(n.p,dp>20);n.p.visible=dp<60&&!(lab&&Math.hypot(p.x-lab.rig.g.position.x,p.z-lab.rig.g.position.z)<6.5);if(n.rest>0){n.rest-=dt;pose(n.p,dt,0);continue;}const x=q[0]-p.x,z=q[1]-p.z,l=Math.hypot(x,z),stop=Math.hypot(P.pos.x-p.x,P.pos.z-p.z)<1.1;if(l<.3){n.k=(n.k+1)%n.w.length;if(h2(t,n.k)<.5)n.rest=2+h2(n.k,t)*3;continue;}
    let r=Math.atan2(x,z)-n.p.rotation.y;n.p.rotation.y+=Math.atan2(Math.sin(r),Math.cos(r))*(1-Math.exp(-dt*5));if(!stop){p.x+=x/l*1.5*dt;p.z+=z/l*1.5*dt;}p.y=groundAt(p.x,p.z,p.y+.3);pose(n.p,dt,stop?0:1.5);}
}
let last=performance.now(),fc=0,ft=0,slow=0;
function frame(now){
  requestAnimationFrame(frame);const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;U.t.value+=dt;const t=U.t.value;
  if(ui.open==='dress'){if(mode==='title')P.pos.set(-1,H(-1,19),19);mirror();pose(player,dt,0);}else if(mode==='play'){const z0=zone;for(const l of lifts){const on=l.on(P.pos)&&P.ground;l.step(dt);if(on)P.pos.y=l.y;}move(dt);zone=zoneAt(P.pos);if(z0!==zone)quest();gates();if(lab)labFrame(dt);else camera(dt);}else{const a=calm?.42:.42+Math.sin(t*.07)*.22;player.position.set(-1,H(-1,19),19);player.rotation.y=2.7;pose(player,dt,0);const po=innerWidth/innerHeight<.8;cam.position.set(Math.sin(a)*(po?30:17),po?14:8.5,(po?52:39)-Math.abs(Math.sin(a))*4);cam.lookAt(-1.5,po?7:5.4,2);cam.clearViewOffset();P.pos.set(1,H(1,31),31);P.yaw=Math.PI;}
  if(mode!=='play')zone='isle';for(const d of doors)d.step(dt);const on=curtain();setMood(dt);U.p.value.copy(P.pos);people(dt,t);for(const z in zoneUps)if(z==='isle'?on.isle:on[z])for(const u of zoneUps[z])u(t,dt);
  for(const q of picks)if(q.g.visible){q.f.position.y=(q.find?.7:.95)+Math.sin(t*2+q.i)*.12;q.f.rotation.y=t*1.4;}
  const pu=1+.07*Math.sin(t*Math.PI*2/(calm?3:1.2));for(const q of rings)if(q.g.visible)q.g.children[0]?.scale.set(pu,1,pu);
  sun.target.position.copy(mode==='play'?P.pos:tgt.set(0,2,8));sun.position.copy(sun.target.position).addScaledVector(sunD,85);
  R.render(scene,cam);
  const nr=mode==='play'&&!busy()?near():null;$('#prompt').hidden=!nr;if(nr&&$('#pt').textContent!==nr[0])$('#pt').textContent=nr[0];
  fc++;ft+=raw;if(ft>.6){const f=fc/ft;if(!$('#perf').hidden)$('#perf').textContent=`${Math.round(f)} fps, ${R.info.render.calls} draw calls, ${(R.info.render.triangles/1000).toFixed(0)}k triangles`;if(f<36&&document.hasFocus()&&!document.hidden)slow++;else slow=0;if(slow>4&&pr>.7){pr=Math.max(.7,pr*.8);slow=0;size();}else if(slow>5&&S.gfx==='auto'&&S.look===1&&!run&&!busy()){slow=0;S.look=0;pr=Math.min(devicePixelRatio||1,1.6);size();buildWorld();save();toast('Light graphics on','For smoother play on this device. Change it in Settings.');}fc=ft=0;}
}
const gx=R.getContext(),dbg=gx.getExtension('WEBGL_debug_renderer_info'),phone=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600,weakGpu=phone||/swiftshader|llvmpipe|software|basic render/i.test(dbg?gx.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'');
if(S.gfx==='auto'&&weakGpu)S.look=0;if(S.gfx!=='auto')S.look=S.gfx==='light'?0:1;
load(stored('sc-guest'));size();buildWorld();
acct=await startAccount({progress,load,guest:()=>stored('sc-guest'),clearGuest:()=>store('sc-guest',{}),begin,dress:()=>open_('dress'),open:open_,close,home:()=>{endDash();leaveLab();mode='title';$('#title').hidden=false;$('#ui').hidden=true;document.body.classList.remove('play');}});
quest();$('#load').remove();$('#title').hidden=false;
window.__look={cam,dance,get boxes(){return boxes;},enterLab,study,hands,get lab(){return lab;},get rigs(){return rigs;},get zone(){return zone;},SPOTS,STATIONS,LABS,enterGame,startGame,picks,get earned(){return earned;},lifts,mood,scene,toWorld,put(x,y,z,cy=P.cy){P.pos.set(x,y,z);P.v.set(0,0,0);P.ground=false;P.air=0;P.cy=cy;zone=zoneAt(P.pos);mood.key='';mood.f=1;},wear(a,f){S.avatar={...DEFAULT,...a};face=near1=f;dress();},tris:()=>{const o=[];world.traverse(m=>{if(m.isMesh)o.push([m.material.type,m.isInstancedMesh?m.count:1,(m.geometry.index?.count??m.geometry.attributes.position.count)/3*(m.isInstancedMesh?m.count:1)|0,m.castShadow]);});return o.sort((a,b)=>b[2]-a[2]).slice(0,14);},S,P,setGfx,setTod,acct,gates,GATES,get run(){return run;},R,keys,near,step:n=>{for(let i=0;i<n;i++){for(const l of lifts){const on=l.on(P.pos)&&P.ground;l.step(1/60);if(on)P.pos.y=l.y;}move(1/60);zone=zoneAt(P.pos);U.t.value+=1/60;}camera(1/60);}}; // for automated checks
requestAnimationFrame(frame);
