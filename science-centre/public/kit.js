// Shared building parts for every exhibit. Yellow parts are the ones a student can move.
import {SPOTS} from './places.js';
export const GR='#19a368',RD='#d8452f',BL='#2f8fe0',HAND='#ffb52e';
export function makeKit(k){
  const {T,S,kc,mk,mat4,prim,Batch,clamp,lerp,ss}=k,L=S.look,lo=L===0,V=(x,y,z)=>new T.Vector3(x,y,z);
  const spr=document.createElement('canvas');spr.width=spr.height=32;const sx=spr.getContext('2d');sx.fillStyle='#fff';sx.beginPath();sx.arc(16,16,14,0,7);sx.fill();const dot=new T.CanvasTexture(spr);
  const hidden=new T.MeshBasicMaterial({visible:false});
  const place=id=>{const g=new T.Group(),[x,y,z,r]=SPOTS[id].at;g.position.set(x,y,z);g.rotation.y=r;k.group.add(g);return g;};
  const me=(g,geo,col,o={},x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mk({color:kc(col),rough:.45,...o}));m.position.set(x,y,z);m.castShadow=!o.transparent;m.receiveShadow=!o.transparent;g.add(m);return m;};
  const flat=(g,geo,col,o={},x=0,y=0,z=0)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:kc(col),...o}));m.position.set(x,y,z);g.add(m);return m;};
  const fixed=(g,fn,o={})=>{const b=new Batch();fn(b);for(const c in b.d){const m=new T.Mesh(b.geo(c),c==='glow'?new T.MeshBasicMaterial({vertexColors:true}):mk({vertexColors:true,rough:c==='metal'?.35:.6,metal:c==='metal'?.8:0,...o}));m.castShadow=m.receiveShadow=c!=='glow';g.add(m);}return g;};
  const pane=(g,geo,x,y,z,op=.3,col='#a9d3e4')=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,transparent:true,opacity:op,roughness:.05,metalness:0,side:T.DoubleSide,depthWrite:false}));m.position.set(x,y,z);m.renderOrder=3;g.add(m);return m;};
  const hit=(g,r,x=0,y=0,z=0)=>{const h=new T.Mesh(new T.SphereGeometry(r,8,6),hidden);h.position.set(x,y,z);g.add(h);return h;};
  // force arrow along x (put) or y (up) that grows with the force
  const arrow=(g,col,w=.035)=>{const a=new T.Group(),m=new T.MeshBasicMaterial({color:col,depthTest:false,transparent:true}),s=new T.Mesh(new T.CylinderGeometry(w,w,1,12).rotateZ(-Math.PI/2).translate(.5,0,0),m),h=new T.Mesh(new T.ConeGeometry(w*2.6,w*5.5,16).rotateZ(-Math.PI/2).translate(w*2.75,0,0),m);s.renderOrder=h.renderOrder=8;a.add(s,h);a.visible=false;g.add(a);
    a.put=(x,y,z,len)=>{const l=Math.abs(len);a.visible=l>w*3&&k.live(g);a.position.set(x,y,z);a.rotation.set(0,len<0?Math.PI:0,0);const q=Math.max(.001,l-w*5.5);s.scale.x=q;h.position.x=q;};a.up=(x,y,z,len)=>{a.put(x,y,z,Math.abs(len));a.rotation.z=len<0?-Math.PI/2:Math.PI/2;};a.aim=(x,y,z,ang,len)=>{a.put(x,y,z,Math.abs(len));a.rotation.z=ang;};return a;};
  // gas particles bouncing in a box
  const gas=(g,n,b,col,size)=>{const p=new Float32Array(n*3),v=new Float32Array(n*3),geo=new T.BufferGeometry();for(let i=0;i<n*3;i++){const a=i%3;p[i]=lerp(b[a*2],b[a*2+1],k.rand());v[i]=(k.rand()-.5)*.9;}geo.setAttribute('position',new T.BufferAttribute(p,3));
    const m=new T.Points(geo,new T.PointsMaterial({color:col,size,map:dot,alphaTest:.5,sizeAttenuation:true}));m.frustumCulled=false;g.add(m);
    return {m,b,n:c=>geo.setDrawRange(0,Math.round(clamp(c,0,n))),step(dt,ball,sp=1){m.material.size=size*(k.live(g)?k.cam.zoom:1);for(let i=0;i<n;i++){for(let a=0;a<3;a++){const j=i*3+a;p[j]+=v[j]*dt*sp;if(p[j]<b[a*2]){p[j]=b[a*2];v[j]=Math.abs(v[j]);}else if(p[j]>b[a*2+1]){p[j]=b[a*2+1];v[j]=-Math.abs(v[j]);}}
      if(ball){const j=i*3,r=Math.hypot(p[j],p[j+1],p[j+2]);if(r>ball){const q=[p[j]/r,p[j+1]/r,p[j+2]/r],d=v[j]*q[0]+v[j+1]*q[1]+v[j+2]*q[2];if(d>0)for(let a=0;a<3;a++)v[j+a]-=2*d*q[a];for(let a=0;a<3;a++)p[j+a]=q[a]*ball;}}}geo.attributes.position.needsUpdate=true;}};};
  // free particles whose positions the exhibit sets itself
  const cloud=(g,n,col,size,colours)=>{const p=new Float32Array(n*3).fill(-99),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(p,3));if(colours)geo.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3).fill(1),3));const m=new T.Points(geo,new T.PointsMaterial({color:col,size,map:dot,alphaTest:.5,sizeAttenuation:true,vertexColors:!!colours}));m.frustumCulled=false;g.add(m);return {p,m,c:geo.attributes.color?.array,done(){m.material.size=size*(k.live(g)?k.cam.zoom:1);geo.attributes.position.needsUpdate=true;if(colours)geo.attributes.color.needsUpdate=true;}};};
  const balls=(g,n,r,o={})=>{const m=new T.InstancedMesh(new T.SphereGeometry(r,lo||r<.035?8:16,lo||r<.035?6:12),mk({color:'#ffffff',rough:.35,...o}),n),c=new T.Color();m.frustumCulled=false;m.castShadow=true;g.add(m);for(let i=0;i<n;i++){m.setMatrixAt(i,mat4(0,-9,0,0,0,0,.001));m.setColorAt(i,c.set('#fff'));}return {m,set(i,x,y,z,s,col){m.setMatrixAt(i,mat4(x,y,z,0,0,0,Array.isArray(s)?s:s||.001));if(col)m.setColorAt(i,c.set(col));},done(){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;}};};

  /* parts to hold */
  const crank=(g,x,y,z,s=1,ry=0)=>{const h=new T.Group();h.position.set(x,y,z);h.scale.setScalar(s);h.rotation.y=ry;g.add(h);const a=new T.Group();h.add(a);fixed(a,b=>{b.cyl('metal','metal',.035,.035,.22,0,0,0,0,Math.PI/2);b.cyl('m','dark',.07,.07,.05,0,0,.1,0,Math.PI/2);b.box('metal','metal',.07,.4,.03,0,.2,.11);b.cyl('m',HAND,.045,.05,.2,0,.38,.22,0,Math.PI/2);b.sph('m',HAND,.055,0,.38,.32);});const grip=hit(a,.15,0,.38,.2);
    return {h,a,hand:(id,label,on,o={})=>({id,label,kind:'turn',o:h,p:h,at:grip,on(d){const r=on(d);a.rotation.z-=r===undefined?d:r;},...o})};};
  const wheel=(g,x,y,z,s=1,ry=0,rx=0)=>{const h=new T.Group();h.position.set(x,y,z);h.scale.setScalar(s);h.rotation.set(rx,ry,0,'YXZ');g.add(h);const a=new T.Group();h.add(a);fixed(a,b=>{b.tor('m',HAND,.2,.028,0,0,.08);for(let i=0;i<5;i++)b.box('m',HAND,.03,.2,.02,Math.sin(i*1.2566)*.1,Math.cos(i*1.2566)*.1,.08,0,0,-i*1.2566);b.sph('metal','metal',.05,0,0,.09);b.cyl('metal','metal',.025,.03,.16,0,0,0,0,Math.PI/2);});hit(h,.2,0,0,.08);const grip=hit(h,.06,0,-.2,.08);
    return {h,a,hand:(id,label,on,o={})=>({id,label,kind:'turn',o:h,p:h,at:grip,on(d){const r=on(d);a.rotation.z-=r===undefined?d:r;},...o})};};
  const pump=(g,x,y,z,s=1)=>{const h=new T.Group();h.position.set(x,y,z);h.scale.setScalar(s);g.add(h);fixed(h,b=>{b.cyl('m','#30383c',.1,.11,.5,0,.25,0);b.cyl('metal','metal',.115,.115,.04,0,.5,0);b.box('m','#30383c',.34,.04,.3,0,.02,0);b.cyl('metal','metal',.03,.03,.3,.17,.08,0,0,0,Math.PI/2);});const a=new T.Group();h.add(a);fixed(a,b=>{b.cyl('metal','metal',.02,.02,.5,0,.7,0);b.cyl('m',HAND,.04,.04,.42,0,.96,0,0,0,Math.PI/2);});hit(a,.2,0,.95,0);const T0=.4,show=t=>a.position.y=-t*T0,grip=hit(a,.05,0,1.0,0);show(0);
    const end=t=>()=>V(x,y+(.96-t*T0)*s,z);return {h,a,show,hand:(id,label,on,o={})=>({id,label,kind:'pump',o:h,at:grip,a:end(0),b:end(1),show,on,...o})};};
  // a lever that swings from left (0) to right (1)
  const lever=(g,x,y,z,s=1)=>{const h=new T.Group();h.position.set(x,y,z);h.scale.setScalar(s);g.add(h);fixed(h,b=>{b.box('m','#30383c',.36,.1,.2,0,0,0);b.box('m','dark',.3,.012,.05,0,.052,0);});const a=new T.Group();h.add(a);fixed(a,b=>{b.cyl('metal','metal',.018,.022,.34,0,.17,0);b.sph('m',HAND,.062,0,.37,0);});const grip=hit(a,.15,0,.34,0),A=.8;a.to=f=>a.rotation.z=lerp(A,-A,f);const end=f=>V(x-Math.sin(lerp(A,-A,f))*.37*s,y+Math.cos(A)*.37*s,z);
    a.hand=(id,label,get,set,o={})=>({id,label,kind:'pull',o:h,at:grip,a:end(0),b:end(1),get,set,...o});return a;};
  const button=(g,x,y,z,s=1,col=HAND)=>{const h=new T.Group();h.position.set(x,y,z);h.scale.setScalar(s);g.add(h);fixed(h,b=>b.box('m','#30383c',.3,.08,.3,0,.04,0));const m=me(h,new T.CylinderGeometry(.1,.1,.07,20),col,{},0,.11,0);hit(h,.2,0,.12,0);return {h,m,in:v=>m.position.y=v?.08:.11,hand:(id,label,go,o={})=>({id,label,kind:'tap',o:h,go,...o})};};
  // a part to drag. spots: [[id, position], …], the first one is where it starts
  const carry=(g,id,label,item,spots,drop,o={})=>{if(item.parent!==g)g.add(item);const r=o.r||.16;hit(item,r,0,o.hy||0,0);const list=spots.map(([i,p])=>({id:i,p}));return {id,label,kind:'carry',o:item,item,spots:list,start:o.start||list[0].id,drop,...o};};
  // a round pad that shows where a part can go
  const pad=(g,x,y,z,r=.16,col='#ffffff')=>{const m=flat(g,new T.RingGeometry(r*.86,r,lo?16:36).rotateX(-Math.PI/2),col,{transparent:true,opacity:.75,side:T.DoubleSide},x,y,z);return m;};
  // a table for an exhibit to stand on
  const table=(g,w,d,h=.8,x=0,z=0,col='#2f3a3e')=>fixed(g,b=>{b.box('m',col,w,h-.03,d,x,(h-.03)/2,z);b.box('metal','metal',w+.06,.04,d+.06,x,h-.01,z);b.box('m','trim',w+.02,.05,d+.02,x,.08,z);});
  // a small screen the exhibit draws on. draw(ctx, width, height)
  const screen=(g,w,h,x,y,z,ry=0,rx=0,q=240)=>{const c=document.createElement('canvas');c.width=w*q;c.height=h*q;const X=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const p=new T.Group();p.position.set(x,y,z);p.rotation.set(rx,ry,0,'YXZ');g.add(p);fixed(p,b=>b.box('m','#22292c',w+.08,h+.08,.05,0,0,-.03));p.add(new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false})));
    let wait=0;return {p,draw(fn,dt=1){if((wait-=dt)>0)return;wait=.08;X.fillStyle='#0c2f36';X.fillRect(0,0,c.width,c.height);X.lineJoin=X.lineCap='round';fn(X,c.width,c.height);t.needsUpdate=true;},text(s,a,b,size,col='#fff',al='left'){X.fillStyle=col;X.font=`700 ${size}px "Nunito Sans",sans-serif`;X.textAlign=al;X.textBaseline='middle';X.fillText(s,a,b);}};};
  // a thermometer with a red column: to(f) with f from 0 to 1
  const thermo=(g,x,y,z,h=.8)=>{fixed(g,b=>{b.box('m','white',.12,h,.03,x,y+h/2,z);for(let i=0;i<=8;i++)b.box('m','dark',i%2?.03:.05,.006,.004,x+.025,y+h*(.14+i*.095),z+.017);});me(g,new T.SphereGeometry(.035,14,10),RD,{},x-.02,y+h*.08,z+.02);const m=me(g,new T.CylinderGeometry(.013,.013,1,8).translate(0,.5,0),RD,{},x-.02,y+h*.09,z+.02);return {to:f=>m.scale.y=Math.max(.001,h*(.05+clamp(f,0,1)*.76))};};
  const bar=(g,x,y,z,w,col,d=.05)=>{const m=me(g,new T.BoxGeometry(w,1,d).translate(0,.5,0),col,{},x,y,z);m.to=(v,dt)=>m.scale.y=Math.max(.002,dt?lerp(m.scale.y,v,1-Math.exp(-dt*7)):v);m.to(0);return m;};
  const stand=(id,text,x,z,ry=0)=>{const g=place(id),h=1.15;fixed(g,b=>{b.cyl('metal','metal',.03,.03,h,x,h/2,z);b.cyl('m','dark',.2,.24,.05,x,.025,z);});const s=new T.Group();s.position.set(x,h+.25,z);s.rotation.set(-.35,ry,0,'YXZ');g.add(s);k.plaque(s,text,1.15,.46,[0,0,.02],0,0,'#12444d','#fff',2);return g;};
  const label=(g,text,w,h,x,y,z,bg='#fff8e6',fg='#12303a',rx=0)=>k.plaque(g,text,w,h,[x,y,z],0,rx,bg,fg);
  const f1=v=>v.toFixed(1).replace('-','−'),num=(v,d=0)=>v.toLocaleString('en-GB',{maximumFractionDigits:d,minimumFractionDigits:d}).replace(/,/g,Math.abs(v)<9999.5?'':'\u00a0').replace('-','−');
  const ease=(dt,r)=>1-Math.exp(-dt*r);
  // you, seated or standing in an exhibit
  const you=(parent,fn)=>{let p;return ()=>{if(p){parent.remove(p);p.traverse(o=>o.geometry?.dispose());}p=k.person(S.avatar||k.DEFAULT);if(p.userData.blob)p.userData.blob.visible=false;fn(p);parent.add(p);return p;};};
  // the question on the front of the table
  const front=(g,id,w,y,z,x=0)=>k.plaque(g,k.LABS[id].q,w,.34,[x,y,z+.012],0,0,'#12444d','#ffffff');
  // a post that holds a crank or wheel at height h
  const post=(g,x,z,h,w=.2,col='#30383c')=>fixed(g,b=>{b.box('m',col,w,h,w,x,h/2,z);b.box('m','dark',w+.14,.05,w+.14,x,.025,z);b.cyl('metal','metal',w*.32,w*.32,w+.06,x,h-.04,z+.02,0,Math.PI/2);});
  // a tank of water: clear front, coloured back. tint(colour, strength) changes the water
  const tank=(g,w,h,d,x,y,z,col='#4fa3b8',op=.3)=>{fixed(g,b=>{for(const s of [-1,1])for(const q of [-1,1])b.box('metal','metal',.04,h,.04,x+s*w/2,y+h/2,z+q*d/2);for(const v of [0,h])for(const q of [-1,1]){b.box('metal','metal',w+.04,.04,.04,x,y+v,z+q*d/2);b.box('metal','metal',.04,.04,d,x+q*w/2,y+v,z);}b.box('m','dark',w+.06,.05,d+.06,x,y-.03,z);});const back=flat(g,new T.PlaneGeometry(w,h),col,{},x,y+h/2,z-d/2+.01),m=pane(g,new T.BoxGeometry(w,h,d),x,y+h/2,z,op,col);m.renderOrder=4;return {back,m,tint(c,o){back.material.color.set(c);m.material.color.set(c);if(o!==undefined)m.material.opacity=o;}};};
  // little living things and models, drawn into a batch
  const fishy=(b,c,x,y,z,s=1,c2=c)=>{b.sph('m',c,.12*s,x,y,z,[1.5,.85,.5]);b.add('m',c2,new T.ConeGeometry(.08*s,.14*s,4),mat4(x-.22*s,y,z,0,0,-Math.PI/2,[1,1,.35]));b.add('m',c2,new T.ConeGeometry(.05*s,.08*s,4),mat4(x-.01*s,y+.12*s,z,0,0,0,[1.4,1,.3]));for(const q of [-1,1])b.sph('m','#10181b',.016*s,x+.12*s,y+.02*s,z+q*.045*s);};
  const subby=(b,x,y,z,s=1)=>{b.add('m','yellow',new T.CapsuleGeometry(.13*s,.32*s,lo?4:8,lo?10:20),mat4(x,y,z,0,0,Math.PI/2));b.cyl('m','yellow',.06*s,.07*s,.12*s,x+.03*s,y+.16*s,z);b.cyl('m','red',.065*s,.065*s,.02*s,x+.03*s,y+.23*s,z);for(const q of [-.13,.02,.17])b.sph('m','#1d3a46',.036*s,x+q*s,y+.01*s,z+.12*s,[1,1,.4]);b.box('m','red',.09*s,.2*s,.02*s,x-.29*s,y,z);};
  const mixC=(()=>{const a=new T.Color(),q=new T.Color();return (c1,c2,t)=>'#'+a.set(c1).lerp(q.set(c2),clamp(t,0,1)).getHexString();})();
  const ramp=(stops,v)=>{let i=1;while(i<stops.length-1&&v>stops[i][0])i++;const [a,p]=stops[i-1],[b,q]=stops[i];return mixC(p,q,(v-a)/(b-a));};
  return {front,post,tank,fishy,subby,mixC,ramp,T,S,k,kc,mk,mat4,prim,Batch,clamp,lerp,ss,L,lo,V,place,me,flat,fixed,pane,hit,arrow,gas,cloud,balls,crank,wheel,pump,lever,button,carry,pad,table,screen,thermo,bar,stand,label,f1,num,ease,you,GR,RD,BL,HAND};
}
