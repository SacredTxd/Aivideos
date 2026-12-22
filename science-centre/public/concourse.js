// The concourse joins the museum hall to the three halls behind it. It has no doors to open and nothing to load.
import {CON,FL,CAMPUS,PIT,toWorld} from './places.js';
// a wall with an open arched doorway. dir 'x' runs along x, 'z' runs along z
export function archway(k,B,cls,col,x,z,len,h,dir='x',hw=1.8,spring=3.7,d=.5){
  const {T}=k,s=new T.Shape([[-len/2,0],[len/2,0],[len/2,h],[-len/2,h]].map(a=>new T.Vector2(...a))),p=new T.Path();p.moveTo(-hw,.001);p.lineTo(-hw,spring);p.absarc(0,spring,hw,Math.PI,0,true);p.lineTo(hw,.001);p.lineTo(-hw,.001);s.holes.push(p);
  // the opening reaches the floor, so the shape is two legs and an arch
  const q=new T.Shape();q.moveTo(-len/2,0);q.lineTo(-hw,0);q.lineTo(-hw,spring);q.absarc(0,spring,hw,Math.PI,0,true);q.lineTo(hw,0);q.lineTo(len/2,0);q.lineTo(len/2,h);q.lineTo(-len/2,h);q.lineTo(-len/2,0);
  const ry=dir==='x'?0:Math.PI/2,c=Math.cos(ry),n=Math.sin(ry);B.add(cls,col,new T.ExtrudeGeometry(q,{depth:d,bevelEnabled:false,curveSegments:k.S.look?14:6}),k.mat4(x-n*d/2,k.y0,z-c*d/2,ry));
  for(const e of [-1,1]){const a=e*(hw+.13);B.box('matte','trim',.26,spring,d+.16,x+a*c,k.y0+spring/2,z-a*n,ry);const u0=e<0?-len/2:hw,u1=e<0?-hw:len/2;dir==='x'?k.solid(x+u0,x+u1,z-d/2,z+d/2,k.y0-1,k.y0+h):k.solid(x-d/2,x+d/2,z+u0,z+u1,k.y0-1,k.y0+h);}
  B.add('matte','trim',new T.TorusGeometry(hw+.13,.14,6,k.S.look?22:10,Math.PI),k.mat4(x,k.y0+spring,z,ry));
  dir==='x'?k.solid(x-hw,x+hw,z-d/2,z+d/2,k.y0+spring+hw*.7,k.y0+h):k.solid(x-d/2,x+d/2,z-hw,z+hw,k.y0+spring+hw*.7,k.y0+h);
}
// paving under the halls, and the runway out at sea. It is seen from everywhere outside.
export function buildCampus(k,B){
  const c='#aba89d';CAMPUS.forEach(([x0,x1,z0,z1],i)=>{if(i!==3)B.box('matte',c,x1-x0,6,z1-z0,(x0+x1)/2,FL-3.004-i*.003,(z0+z1)/2);});
  const [x0,x1,z0,z1]=CAMPUS[3],[a,b,p,q]=PIT;for(const [u,v,w,e] of [[x0,a,z0,z1],[b,x1,z0,z1],[a,b,z0,p],[a,b,q,z1]])if(v-u>.01)B.box('matte',c,v-u,6,e-w,(u+v)/2,FL-3.013,(w+e)/2);
  // outsides of the halls: the deep sea hall is a low building with a curved roof
  const mx=(a+b)/2,mz=(p+q)/2,w=b-a,d=q-p;B.box('matte','roof',w+1,.5,d+1,mx,FL+8.7,mz);for(let i=0;i<9;i++)B.add('gloss',i%2?'#3f7f88':'#58979d',new k.T.CylinderGeometry(3,3,d+1.2,k.S.look?18:8,1,false,-Math.PI/2,Math.PI),k.mat4(a+w*(i+.5)/9,FL+8.8,mz,0,Math.PI/2,0,[1.06,1,1]));
  // runway and control tower on their own ground
  B.box('matte','#6d6c68',200,4,32,150,FL-2.1,-148);B.box('matte',c,24,4,40,66,FL-2.12,-114);for(let i=0;i<9;i++)B.box('matte','#e9e6dc',11,.03,.7,62+i*21,FL-.08,-148);for(const s of [-1,1])B.box('matte','#e9e6dc',198,.03,.4,150,FL-.08,-148+s*14);
  const [tx,,tz]=[104,0,-116];B.cyl('matte',c,9,10,5,tx,FL-2.6,tz);B.cyl('matte','#d7d1c2',2,2.6,17,tx,FL+8.5,tz);B.cyl('gloss','#24414a',4.2,3.1,3,tx,FL+18.4,tz);B.cyl('matte','roof',2.6,4.6,1,tx,FL+20.4,tz);B.cyl('metal','red',.06,.1,5,tx,FL+23.4,tz);
}
export function buildConcourse(k,B,sign){
  const {T,S,mat4}=k,lo=S.look===0,{x:X,z0,z1,h}=CON,y=FL,mz=(z0+z1)/2;k.y0=FL;
  // south side: the museum's back wall fills the middle, so only the two wings need a wall
  for(const s of [-1,1]){B.box('wall','wall',X-18.2,h,.5,s*(X+18.2)/2,y+h/2,z1);k.solid(s<0?-X:18.2,s<0?-18.2:X,z1-.25,z1+.25,y-1,y+h);}
  // short side walls between the museum and the halls
  for(const s of [-1,1]){const zz=s>0?-30:-31.4,d=z1-zz+.5;B.box('wall','wall',.4,h,d,s*(X+.2),y+h/2,zz+d/2-.25);k.solid(s>0?X:-X-.4,s>0?X+.4:-X,zz-.3,z1+.25,y-1,y+h);}
  // north side: glass, with a view of the launch pad
  archway(k,B,'wall','wall',0,z0,7,h);
  for(const s of [-1,1]){const w=X-3.5,m=s*(X+3.5)/2;B.box('wall','wall',w,.8,.5,m,y+.4,z0);B.box('wall','wall',w,1,.5,m,y+h-.5,z0);B.box('glass','blue',w,h-1.8,.06,m,y+h/2-.1,z0);k.solid(m-w/2,m+w/2,z0-.25,z0+.25,y-1,y+h);for(let i=0;i<=6;i++)B.box('metal','dark',.12,h-1.8,.2,m-w/2+i*w/6,y+h/2-.1,z0);}
  // floor, with a coloured line to each hall
  B.box('matte','#c3bbab',X*2,.02,z1-z0,0,y+.002,mz);for(let i=-7;i<=7;i++)B.box('matte','#a99f8c',.06,.006,z1-z0,i*4.3,y+.014,mz);
  const line=(c,pts)=>{for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[p,q]=pts[i];B.box('gloss',c,Math.abs(p-a)+.24,.012,Math.abs(q-b)+.24,(a+p)/2,y+.022,(b+q)/2);}};
  line('red',[[0,z1+.6],[0,z0-6]]);line('yellow',[[11,z1+.6],[11,-36],[X+1,-36]]);line('blue',[[-11,z1+.6],[-11,-36],[-X-1,-36]]);
  // roof of glass and steel
  B.box('glass','white',X*2,.05,z1-z0,0,y+h+.55,mz);k.solid(-X,X,z0,z1,y+h,y+h+.7);
  for(let i=0;i<=12;i++){const x=-X+i*X/6;B.box('metal','white',.18,.5,z1-z0,x,y+h+.2,mz);}for(const z of [z0+.3,mz,z1-.3])B.box('metal','white',X*2,.16,.16,0,y+h+.4,z);
  B.box('matte','trim',X*2+.6,.3,.7,0,y+h+.1,z0-.05);
  // signs over the two side doorways and the launch pad door
  sign(B,1,.9,X-.42,y+6.1,-36,-Math.PI/2);sign(B,3,.9,-X+.42,y+6.1,-36,Math.PI/2);sign(B,2,.9,0,y+6.35,z0+.28);
  // planters, benches and hanging pennants
  for(const [x,z] of [[-22,-42.6],[22,-42.6],[-6,-42.6],[6,-42.6],[-25,-30],[25,-30]]){B.cyl('matte','trim',.8,.62,.8,x,y+.4,z);for(let i=0;i<7;i++)B.sph('leaf',i%2?'leaf':'leaf2',.42,x+Math.sin(i*.9)*.42,y+1.1+(i%3)*.32,z+Math.cos(i*.9)*.42,[1,.9,1]);k.round(x,z,.85,y+.8);}
  for(const [x,z] of [[-16,-40],[16,-40],[-20,-31],[20,-31]]){B.box('matte','wood',3.2,.14,.9,x,y+.5,z);for(const s of [-1,1])B.box('matte','dark',.16,.44,.7,x+s*1.3,y+.22,z);k.solid(x-1.6,x+1.6,z-.45,z+.45,y,y+.57);}
  ['red','yellow','blue','roof'].forEach((c,j)=>{for(const s of [-1,1]){const x=s*(6.5+j*6.6);B.box('gloss',c,1.1,2.1,.03,x,y+5.3,-36);B.cyl('metal','dark',.02,.02,1.3,x,y+6.4,-36,0,0,Math.PI/2);B.cyl('metal','dark',.012,.012,.9,x,y+6.85,-36);}});
}
