// The chemistry lab: benches round a two-storey fractionating tower that visitors climb. A glass walkway
// brings them in from the herb garden. Rooms are in places.js.
import {carve,casing} from './rooms.js';
const SYM='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
// row and column of element number n
export const cellOf=n=>{if(n===1)return [0,0];if(n===2)return [0,17];for(const [a,row] of [[3,1],[11,2]])if(n>=a&&n<a+8)return [row,n<a+2?n-a:n-a+10];if(n<=36)return [3,n-19];if(n<=54)return [4,n-37];for(const [a,row] of [[55,5],[87,6]])if(n<a+32){const i=n-a;return i<2?[row,i]:i<17?[row+3,i]:[row,i-14];}};
export function buildChem(k,B,O){
  const {T,S,mat4,solid,round,ramp}=k,lo=S.look===0,E=Math.PI/2;
  casing(O,'wall','#cfd6cf',[-19.5,18.6,-17.5,17.5],11.4,['e',3,6.5,3.6]);
  // windows high up, seen from outside
  for(let i=0;i<8;i++)for(const s of [-1,1])O.box('gloss','#31565c',3,3,.1,-16.4+i*4.6,7.6,s*17.52);for(let i=0;i<4;i++)if(i!==2)O.box('gloss','#31565c',.1,3,3.4,18.62,7.6,-13.4+i*8.4);
  // the glass walkway
  O.box('matte','tile',22,.3,3.6,29.6,-.13,4.75);for(const s of [-1,1]){O.box('matte','col',21.9,.5,.24,29.55,.25,4.75+s*1.8);O.box('glass','mint',21.9,1.9,.05,29.55,1.4,4.75+s*1.8);solid(18.6,40.5,4.75+s*1.8-.14,4.75+s*1.8+.14,-1,2.5);}
  O.add('glass','mint',new T.CylinderGeometry(1.8,1.8,21.9,lo?8:18,1,true,0,Math.PI),mat4(29.55,2.35,4.75,E,0,E));solid(18.6,40.5,3,6.5,4.1,4.4);
  for(let i=0;i<=9;i++){const x=18.7+i*2.42;for(const s of [-1,1])O.box('metal','white',.1,2.4,.1,x,1.2,4.75+s*1.8);O.add('metal','white',new T.TorusGeometry(1.8,.055,5,lo?9:18,Math.PI),mat4(x,2.35,4.75,E));}
  for(let i=0;i<10;i++)for(const s of [-1,1]){O.sph('leaf',i%3?'leaf2':'leaf3',.42+(i%3)*.12,20+i*2.1,.35,4.75+s*2.5,[1,.9,.8]);}
  k.osign(13,.62,40.7,4.55,4.75,E);
  /* inside */
  carve(k,B,'chem',{lab:{wall:'#dfe5de',floor:'#a9b5b0',ceil:'#c4ccc6',skirt:'#41585c'}},{open:[[19.5,21,2.5,7]],top:11.4});
  for(let i=-9;i<=9;i++)B.box('matte','#93a19c',.05,.006,34,i*2,.006,0);for(let i=-8;i<=8;i++)B.box('matte','#93a19c',37,.006,.05,-.5,.007,i*2);
  // the fractionating tower
  const H=9.4;B.cyl('metal','#a9b1b4',1.75,1.75,H,0,H/2+.3,-1,0,0,0,lo?12:36);B.add('metal','#a9b1b4',new T.SphereGeometry(1.75,lo?12:36,lo?5:12,0,Math.PI*2,0,E),mat4(0,H+.3,-1,0,0,0,[1,.6,1]));B.cyl('matte','#41585c',2.1,2.2,.3,0,.15,-1,0,0,0,lo?12:36);round(0,-1,1.95,H+1);
  const FR=[['Bitumen',.95,'#2a2320'],['Lubricating oil',2.4,'#4a3320'],['Diesel oil',3.85,'#8a5a1e'],['Kerosene',5.3,'#c98a2e'],['Petrol',6.75,'#e4bd58'],['Petroleum gas',8.2,'#dfe8ea']];
  FR.forEach(([n,y,c],i)=>{B.cyl('gloss',c,1.8,1.8,.3,0,y,-1,0,0,0,lo?12:36);const s=i%2?1:-1;B.cyl('metal','#8a9296',.09,.09,1.1,s*2.2,y,-1,0,0,E);B.tor('gloss','red',.16,.035,s*2.5,y+.2,-1,0,E);for(const [z,r] of [[.8,0],[-2.8,2*E]])k.plaque(k.group,n,1.7,.34,[0,y+.42,z],r,0,'#12444d','#fff');});
  B.cyl('metal','#8a9296',.16,.16,6,-4.7,.5,-1,0,0,E);
  // stairs up the tower: east side, back landing, west side, top deck
  const deck='#7f8a8c',slope=(x0,x1,za,zb,ya,yb)=>{const L=Math.hypot(zb-za,yb-ya);B.add('metal',deck,k.prim('b'),mat4((x0+x1)/2,(ya+yb)/2-.07,(za+zb)/2,0,Math.atan2(ya-yb,zb-za),0,[x1-x0,.12,L]));ramp(x0,x1,Math.min(za,zb),Math.max(za,zb),za<zb?ya:yb,za<zb?yb:ya);for(let i=0;i<16;i++){const t=(i+.5)/16;B.box('metal','#d9a520',x1-x0,.02,.05,(x0+x1)/2,ya+(yb-ya)*t+.02,za+(zb-za)*t);}
    for(const x of [x0,x1]){B.add('metal','#d9a520',k.prim('b'),mat4(x,(ya+yb)/2+1.05,(za+zb)/2,0,Math.atan2(ya-yb,zb-za),0,[.06,.06,L]));for(let i=0;i<=5;i++){const t=i/5;B.cyl('metal','#d9a520',.025,.025,1.05,x,ya+(yb-ya)*t+.52,za+(zb-za)*t,0,0,0,6);}
      const n=8;for(let i=0;i<n;i++){const a=i/n,b=(i+1)/n,y0=ya+(yb-ya)*a,y1=ya+(yb-ya)*b,z0=za+(zb-za)*a,z1=za+(zb-za)*b;solid(x-.04,x+.04,Math.min(z0,z1),Math.max(z0,z1),Math.min(y0,y1)-.1,Math.max(y0,y1)+1.05);}}};
  slope(2.7,4.3,4.4,-4,0,3.2);slope(-4.3,-2.7,-4,4,3.2,6.4);
  const land=(x0,x1,z0,z1,y)=>{B.box('metal',deck,x1-x0,.14,z1-z0,(x0+x1)/2,y-.07,(z0+z1)/2);solid(x0,x1,z0,z1,y-.2,y);},rail=(x0,x1,z0,z1,y)=>{const w=x1-x0,d=z1-z0;B.box('metal','#d9a520',Math.max(.06,w),.06,Math.max(.06,d),(x0+x1)/2,y+1.05,(z0+z1)/2);B.box('glass','white',Math.max(.03,w),.9,Math.max(.03,d),(x0+x1)/2,y+.52,(z0+z1)/2);solid(x0-.05,x1+.05,z0-.05,z1+.05,y-.1,y+1.1);};
  land(-4.3,4.3,-5.8,-4,3.2);rail(-4.3,4.3,-5.8,-5.8,3.2);rail(-4.3,-4.3,-5.8,-4,3.2);rail(4.3,4.3,-5.8,-4,3.2);rail(-2.7,2.7,-4,-4,3.2);
  land(-4.3,2.4,4,6.2,6.4);rail(-4.3,2.4,6.2,6.2,6.4);rail(-4.3,-4.3,4,6.2,6.4);rail(2.4,2.4,4,6.2,6.4);rail(-2.7,2.4,4,4,6.4);
  for(const [x,z,y] of [[-4.2,-5.7,3.1],[4.2,-5.7,3.1],[-4.2,6.1,6.3],[2.3,6.1,6.3],[2.3,4.1,6.3]]){B.cyl('metal','#8a9296',.09,.09,y,x,y/2,z);round(x,z,.12,y);}
  // the periodic table on the far wall
  const c=document.createElement('canvas');c.width=1440;c.height=800;const x=c.getContext('2d');x.fillStyle='#0f343c';x.fillRect(0,0,1440,800);const kind=n=>[1,6,7,8,9,15,16,17,34,35,53].includes(n)?'#4fb286':[2,10,18,36,54,86].includes(n)?'#8f7fd6':[5,14,32,33,51,52].includes(n)?'#c79a3a':n>=57&&n<=71||n>=89&&n<=103?'#3f7f9a':[3,11,19,37,55,87].includes(n)?'#d4614e':[4,12,20,38,56,88].includes(n)?'#d98a3f':'#5f8f9c';
  const paint=()=>{SYM.forEach((s,i)=>{const [r,q]=cellOf(i+1),X=q*78+18,Y=r*82+(r>7?30:14);x.fillStyle=kind(i+1);x.fillRect(X,Y,74,78);x.fillStyle='#fff';x.textAlign='center';x.font='700 32px "Nunito Sans",sans-serif';x.fillText(s,X+37,Y+54);x.font='600 16px "Nunito Sans",sans-serif';x.textAlign='left';x.fillText(i+1,X+6,Y+18);});t.needsUpdate=true;},t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;paint();document.fonts?.load('700 32px "Nunito Sans"').then(paint,()=>{});
  const m=new T.Mesh(new T.PlaneGeometry(12.6,7),k.mk({map:t,rough:.8}));m.position.set(-18.9,5.4,0);m.rotation.y=E;k.group.add(m);B.box('matte','#41585c',.08,7.4,13,-18.97,5.4,0);
  // shelves of bottles between the stations, sinks and stools
  const CO=['#58979d','#d98a3f','#8f7fd6','#4fb286','#c9483a','#e4bd58'];for(const [X,Z] of [[-8.8,-16.6],[0,-16.6],[8.8,-16.6],[-5.3,16.6],[5.2,16.6],[-16,16.6],[15.8,16.6]]){const s=Math.sign(Z);B.box('matte','#41585c',2.6,.08,.5,X,1.6,Z);B.box('matte','#41585c',2.6,.08,.5,X,2.4,Z);B.box('matte','#41585c',2.6,1,.8,X,.5,Z-s*.1);B.box('matte','#cfd6cf',2.7,.06,.86,X,1.02,Z-s*.1);solid(X-1.3,X+1.3,Math.min(Z-s*.55,s*17),Math.max(Z-s*.55,s*17),0,2.6);for(let i=0;i<7;i++)for(const y of [1.05,1.64,2.44]){B.cyl('gloss',CO[(i*5+y*7|0)%6],.1,.11,.26,X-1+i*.34,y+.13,Z);B.cyl('gloss','white',.045,.045,.08,X-1+i*.34,y+.3,Z);}}
  // hanging lamps
  for(const X of [-12,0,12])for(const Z of [-9,9]){B.cyl('metal','dark',.02,.02,3,X,9.5,Z,0,0,0,5);B.cyl('metal','#41585c',.3,.8,.5,X,7.9,Z);B.cyl('glow','#fff3d6',.7,.7,.04,X,7.64,Z);}
}
