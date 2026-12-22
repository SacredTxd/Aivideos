// The nine working exhibits. Each one returns:
//   cam   where the camera stands, in the exhibit's own space: () => [position, target]
//   ctl   its controls: {id: {min, max, step, val, unit}} for a slider, {id: {on}} for a switch, {id: {press}} for a button
//   set   reacts to a control, step(dt,t) runs it, read() gives the live figures, done[i]() says if task i is met
//   tags  labels that float over the scene: [position, () => text]
//   grab  parts the student can drag, tap parts the student can press: [mesh, control id]
import {SPOTS} from './hangar.js';
export const airPressure=h=>101.3*Math.pow(1-2.25577e-5*h,5.25588); // standard atmosphere, in kPa
const GR='#19a368',RD='#d8452f',BL='#2f8fe0';

export function buildRigs(k){
  const {T,S,kc,mk,mat4,prim,Batch,clamp,lerp,ss,world,solid,round,person,pose}=k,L=S.look,lo=L===0,V=(x,y,z)=>new T.Vector3(x,y,z),out={};
  const spr=document.createElement('canvas');spr.width=spr.height=32;const sx=spr.getContext('2d');sx.fillStyle='#fff';sx.beginPath();sx.arc(16,16,14,0,7);sx.fill();
  const place=id=>{const g=new T.Group(),[x,y,z,r]=SPOTS[id].at;g.position.set(x,y,z);g.rotation.y=r;world.add(g);return g;};
  const me=(g,geo,col,o={},x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mk({color:kc(col),rough:.45,...o}));m.position.set(x,y,z);m.castShadow=!o.transparent;m.receiveShadow=!o.transparent;g.add(m);return m;};
  const fixed=(g,fn,o={})=>{const b=new Batch();fn(b);for(const c in b.d){const m=new T.Mesh(b.geo(c),mk({vertexColors:true,rough:c==='metal'?.35:.6,metal:c==='metal'?.8:0,...o}));m.castShadow=m.receiveShadow=true;g.add(m);}};
  const pane=(g,geo,x,y,z,op=.3,col='#a9d3e4')=>{const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,transparent:true,opacity:op,roughness:.05,metalness:0,side:T.DoubleSide,depthWrite:false}));m.position.set(x,y,z);m.renderOrder=3;g.add(m);return m;};
  // force arrow along ±x that grows with the force
  const arrow=(g,col,w=.035)=>{const a=new T.Group(),m=new T.MeshBasicMaterial({color:col,depthTest:false,transparent:true}),s=new T.Mesh(new T.CylinderGeometry(w,w,1,12).rotateZ(-Math.PI/2).translate(.5,0,0),m),h=new T.Mesh(new T.ConeGeometry(w*2.6,w*5.5,16).rotateZ(-Math.PI/2).translate(w*2.75,0,0),m);s.renderOrder=h.renderOrder=8;a.add(s,h);g.add(a);
    a.put=(x,y,z,len)=>{const l=Math.abs(len);a.visible=l>w*3&&k.live(g);a.position.set(x,y,z);a.rotation.set(0,len<0?Math.PI:0,0);const q=Math.max(.001,l-w*5.5);s.scale.x=q;h.position.x=q;};a.up=(x,y,z,len)=>{a.put(x,y,z,Math.abs(len));a.rotation.z=len<0?-Math.PI/2:Math.PI/2;};return a;};
  // gas particles bouncing in a box
  const gas=(g,n,b,col,size)=>{const p=new Float32Array(n*3),v=new Float32Array(n*3),geo=new T.BufferGeometry();for(let i=0;i<n*3;i++){const a=i%3;p[i]=lerp(b[a*2],b[a*2+1],k.rand());v[i]=(k.rand()-.5)*.9;}geo.setAttribute('position',new T.BufferAttribute(p,3));
    const m=new T.Points(geo,new T.PointsMaterial({color:col,size,map:new T.CanvasTexture(spr),alphaTest:.5,sizeAttenuation:true}));m.frustumCulled=false;g.add(m);
    return {n:c=>geo.setDrawRange(0,Math.round(clamp(c,0,n))),step(dt,ball){m.material.size=size*(k.live(g)?k.cam.zoom:1);for(let i=0;i<n;i++){for(let a=0;a<3;a++){const j=i*3+a;p[j]+=v[j]*dt;if(p[j]<b[a*2]){p[j]=b[a*2];v[j]=Math.abs(v[j]);}else if(p[j]>b[a*2+1]){p[j]=b[a*2+1];v[j]=-Math.abs(v[j]);}}
      if(ball){const j=i*3,r=Math.hypot(p[j],p[j+1],p[j+2]);if(r>ball){const q=[p[j]/r,p[j+1]/r,p[j+2]/r],d=v[j]*q[0]+v[j+1]*q[1]+v[j+2]*q[2];if(d>0)for(let a=0;a<3;a++)v[j+a]-=2*d*q[a];for(let a=0;a<3;a++)p[j+a]=q[a]*ball;}}}geo.attributes.position.needsUpdate=true;}};};
  // a lever the student can drag; its angle follows the control
  const lever=(g,x,y,z,s=1,col=RD)=>{const h=new T.Group();h.position.set(x,y,z);h.scale.setScalar(s);fixed(h,b=>{b.box('m','#30383c',.2,.1,.34,0,0,0);b.box('m','yellow',.05,.012,.3,0,.052,0);});const a=new T.Group();me(a,new T.CylinderGeometry(.018,.022,.34,10).translate(0,.17,0),'metal',{metal:.8,rough:.3});me(a,new T.SphereGeometry(.055,lo?10:20,lo?8:14),col,{rough:.25},0,.36,0);const hit=new T.Mesh(new T.SphereGeometry(.17,8,6),new T.MeshBasicMaterial({visible:false}));hit.position.y=.3;a.add(hit);h.add(a);g.add(h);a.to=f=>a.rotation.x=lerp(.75,-.75,f);return a;};
  const stand=(id,text,x,z,ry=0)=>{const g=place(id),h=1.15;fixed(g,b=>{b.cyl('metal','metal',.03,.03,h,x,h/2,z);b.cyl('m','dark',.2,.24,.05,x,.025,z);});const s=new T.Group();s.position.set(x,h+.25,z);s.rotation.set(-.35,ry,0,'YXZ');g.add(s);k.plaque(s,text,1.15,.46,[0,0,.02],0,0,'#12444d','#fff',2);return g;};
  const f1=v=>v.toFixed(1),num=(v,d=0)=>v.toLocaleString('en-GB',{maximumFractionDigits:d,minimumFractionDigits:d}).replace(/,/g,Math.abs(v)<9999.5?'':' ');

  { /* 1. window hole: the three panes pulled apart, cabin on the left and outside on the right */
    const g=place('hole'),y=1.3,st={alt:0,shut:false,gap:101.3},X=[-.34,0,.34];
    fixed(g,b=>{b.box('m','#3b474c',1.3,.08,.62,0,.72,0);for(const s of [-1,1])b.box('m','#2f3a3e',.08,.7,.5,s*.5,.35,0);b.box('metal','metal',1.32,.03,.64,0,.77,0);});
    const sh=(w,h)=>{const s=new T.Shape(),r=.12;s.moveTo(-w+r,-h);s.lineTo(w-r,-h);s.quadraticCurveTo(w,-h,w,-h+r);s.lineTo(w,h-r);s.quadraticCurveTo(w,h,w-r,h);s.lineTo(-w+r,h);s.quadraticCurveTo(-w,h,-w,h-r);s.lineTo(-w,-h+r);s.quadraticCurveTo(-w,-h,-w+r,-h);return s;};
    [.012,.03,.045].forEach((d,i)=>{const s=sh(.24,.36);if(i===1){const p=new T.Path();p.absarc(0,-.2,.022,0,7,true);s.holes.push(p);}const e=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8}).rotateY(Math.PI/2);pane(g,e,X[i]-d/2,y,0,.36);const f=sh(.265,.385);f.holes.push(new T.Path(sh(.24,.36).getPoints(8)));me(g,new T.ExtrudeGeometry(f,{depth:.05,bevelEnabled:false,curveSegments:8}).rotateY(Math.PI/2),i===2?'#5b6a70':'#d8d4c8',{},X[i]-.025,y,0);});
    const ring=me(g,new T.TorusGeometry(.036,.009,8,24).rotateY(Math.PI/2),'yellow',{},.018,y-.2,0),plug=me(g,new T.SphereGeometry(.036,16,12),RD,{},-.03,y-.2,0);ring.castShadow=false;const hit=new T.Mesh(new T.SphereGeometry(.12,8,6),new T.MeshBasicMaterial({visible:false}));hit.position.set(0,y-.2,0);g.add(hit);
    const c=.013,z=.22,h=.33,gs=[gas(g,150,[-.62,X[0]-.03,y-h,y+h,-z,z],'#e0962e',c*1.6),gas(g,80,[X[0]+.03,X[1]-.03,y-h,y+h,-z,z],'#e0962e',c*1.6),gas(g,80,[X[1]+.04,X[2]-.04,y-h,y+h,-z,z],'#e0962e',c*1.6),gas(g,150,[X[2]+.04,.66,y-h,y+h,-z,z],BL,c*1.6)];
    const a1=arrow(g,RD,.026),a2=arrow(g,'#8a3fd1',.026),lv=lever(g,-.5,.8,.24,.6);stand('hole','Why is there a tiny hole in the plane window?',-.82,.72,.5).visible=false;
    const po=()=>airPressure(st.alt),pc=()=>Math.max(75,po()),gp=()=>st.shut?st.gap:pc();
    out.hole={g,cam:()=>[V(-.5,y+.3,1.55),V(.02,y-.04,0)],ctl:{alt:{min:0,max:11000,step:100,val:0,unit:'m'},hole:{on:false}},grab:[[lv,'alt']],tap:[[hit,'hole']],
      set(id,v){if(id==='alt')st.alt=v;else{if(v&&!st.shut)st.gap=pc();st.shut=v;}},reset(){st.alt=0;st.shut=false;},
      step(dt){const o=gp()-po(),m=pc()-gp();gs[0].n(pc()*1.45);gs[1].n(pc()*.75);gs[2].n(gp()*.75);gs[3].n(po()*1.45);gs.forEach(q=>q.step(dt));a1.put(X[2]+.03,y+.08,.1,o*.0062);a2.put(X[1]+(m<0?-.03:.03),y+.08,.1,m*.0085);plug.visible=st.shut;lv.to(st.alt/11000);},
      read:()=>[['Cabin',`${num(pc())} kPa`],['Gap',`${num(gp())} kPa`],['Outside',`${num(po())} kPa`],['Across outer pane',`${num(Math.abs(Math.round(gp())-Math.round(po())))} kPa`],['Across middle pane',`${num(Math.abs(Math.round(pc())-Math.round(gp())))} kPa`]],
      done:[()=>st.alt>=11000&&!st.shut,()=>st.shut&&Math.abs(pc()-gp())>20],
      tags:[[V(-.62,y+.16,.1),()=>'Cabin'],[V(X[0],y+.41,0),()=>'Inner pane'],[V(X[1],y+.49,0),()=>'Middle pane'],[V(X[2],y+.41,0),()=>'Outer pane'],[V(.74,y+.16,0),()=>'Outside']]};
  }
  { /* 2. foggy window: looking out through the gap, with droplets on the cold outer pane */
    const g=place('fog'),y=1.36,st={temp:20,open:false,f:0};
    const cv=document.createElement('canvas');cv.width=256;cv.height=320;const q=cv.getContext('2d'),gd=q.createLinearGradient(0,0,0,320);gd.addColorStop(0,'#1d59ad');gd.addColorStop(.55,'#8fc0e6');gd.addColorStop(.62,'#eef4f8');gd.addColorStop(1,'#c4d4e2');q.fillStyle=gd;q.fillRect(0,0,256,320);q.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<46;i++){q.beginPath();q.ellipse(k.rand()*256,190+k.rand()*120,20+k.rand()*34,7+k.rand()*9,0,0,7);q.fill();}
    const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const sky=new T.Mesh(new T.PlaneGeometry(.94,1.12),new T.MeshBasicMaterial({map:tx}));sky.position.set(0,y,-.3);g.add(sky);
    const fr=new T.Shape([[-.62,-.74],[.62,-.74],[.62,.74],[-.62,.74]].map(a=>new T.Vector2(...a))),ho=new T.Path();ho.absellipse(0,0,.4,.52,0,Math.PI*2,true);fr.holes.push(ho);me(g,new T.ExtrudeGeometry(fr,{depth:.12,bevelEnabled:!lo,bevelSize:.02,bevelThickness:.02,curveSegments:lo?12:36}),'#e6e2d7',{},0,y,-.1);
    fixed(g,b=>{b.box('m','#3b474c',1.1,.62,.3,0,.31,-.06);});
    const fogM=pane(g,new T.PlaneGeometry(.84,1.08),0,y,-.13,0,'#f2f6f8');pane(g,new T.PlaneGeometry(.84,1.08),0,y,-.03,.12);
    const N=lo?150:420,dr=new T.InstancedMesh(new T.SphereGeometry(1,8,6),mk({color:'#e6f3fa',rough:.08,transparent:true,opacity:.85}),N),D=[];for(let i=0;i<N;i++){const a=k.rand()*6.28,r=Math.sqrt(k.rand());D.push([Math.cos(a)*r*.4,Math.sin(a)*r*.52,.004+k.rand()**3*.013,k.rand()]);}dr.position.set(0,y,-.115);dr.frustumCulled=false;g.add(dr);
    const rim=me(g,new T.TorusGeometry(.034,.009,8,22),'yellow',{},0,y-.4,-.015),plug=me(g,new T.SphereGeometry(.033,14,10),RD,{},0,y-.4,-.01);rim.castShadow=false;const hit=new T.Mesh(new T.SphereGeometry(.1,8,6),new T.MeshBasicMaterial({visible:false}));hit.position.copy(plug.position);g.add(hit);
    // thermometer
    fixed(g,b=>{b.box('m','white',.12,.8,.03,.74,y,.02);for(let i=0;i<=7;i++)b.box('m','dark',i%2?.03:.05,.006,.004,.765,y-.3+i*.09,.037);});me(g,new T.SphereGeometry(.035,14,10),RD,{},.72,y-.35,.045);const mer=me(g,new T.CylinderGeometry(.013,.013,1,8).translate(0,.5,0),RD,{},.72,y-.34,.045);
    const lv=lever(g,-.76,.98,.12,.62,BL);fixed(g,b=>b.box('m','#3b474c',.18,.96,.22,-.76,.48,.1));
    out.fog={g,cam:()=>[V(.06,y+.05,1.34),V(0,y-.03,0)],ctl:{temp:{min:-50,max:20,step:1,val:20,unit:'°C'},hole:{on:false}},grab:[[lv,'temp']],tap:[[hit,'hole']],set(id,v){if(id==='temp')st.temp=v;else st.open=v;},reset(){st.temp=20;st.open=false;st.f=0;},
      step(dt){const goal=st.open?0:ss(8,-30,st.temp);st.f=lerp(st.f,goal,1-Math.exp(-dt*(goal<st.f?.75:1.1)));fogM.material.opacity=st.f*.82;for(let i=0;i<N;i++){const [x,w,r,h]=D[i],s=r*ss(h*.8,h*.8+.25,st.f)+1e-5;dr.setMatrixAt(i,mat4(x,w-(r>.012?st.f*.03:0),0,0,0,0,[s,s*1.12,s*.5]));}dr.instanceMatrix.needsUpdate=true;plug.visible=!st.open;mer.scale.y=.04+(st.temp+50)/70*.63;lv.to((st.temp+50)/70);},
      read:()=>[['Outer pane',`${st.temp} °C`.replace('-','−')],['Air in the gap',st.open?'Exchanged with the cabin':'Moist and trapped'],['Window',st.f>.8?'Fogged up':st.f>.12?'Misty':'Clear']],
      done:[()=>st.f>.8&&!st.open,()=>st.open&&st.f<.12&&st.temp<0],tags:[[V(.24,y-.4,.05),()=>st.open?'Hole open':'Hole blocked'],[V(.74,y+.5,.05),()=>'Outer pane temperature']]};
  }
  { /* 4. oxygen mask: you, in the seat, with one breath of air beside you */
    const g=place('mask'),st={alt:0,mask:false,sat:98,drop:0};let you;
    const chair=new T.Mesh(k.seat,mk({vertexColors:true,rough:.9}));chair.position.set(.12,0,-.1);g.add(chair);chair.castShadow=true;
    const seated=()=>{if(you){g.remove(you);you.traverse(o=>o.geometry?.dispose());}you=person(S.avatar||k.DEFAULT);k.sit(you);you.scale.setScalar(.92);you.position.set(.12,.54-.92*k.BODY[L].leg,-.06);g.add(you);if(you.userData.blob)you.userData.blob.visible=false;};
    const ball=new T.Group();ball.position.set(-.62,1.32,.1);g.add(ball);const R=.36;pane(ball,new T.SphereGeometry(R,lo?16:32,lo?12:22),0,0,0,.2);fixed(ball,b=>{b.tor('metal','metal',R*1.01,.012,0,0,0);b.cyl('metal','metal',.02,.02,1,0,-R-.48,0);b.cyl('m','dark',.16,.2,.05,0,-1.3,0);});
    const b=[-R,R,-R,R,-R,R],n2=gas(ball,90,b,'#6f93a8',.024),o2=gas(ball,30,b,RD,.044);
    fixed(g,q=>{q.box('m','white',.2,1.1,.05,.86,1.2,0);q.cyl('metal','metal',.02,.02,.7,.86,.35,0);q.cyl('m','dark',.14,.18,.05,.86,.03,0);for(let i=0;i<=5;i++)q.box('m','dark',.05,.006,.005,.92,.76+i*.17,.028);});const bar=me(g,new T.BoxGeometry(.075,1,.03).translate(0,.5,0),RD,{},.83,.76,.03),low=me(g,new T.BoxGeometry(.2,.01,.02),'yellow',{},.86,.76+.9*.85,.03);
    const flap=me(g,new T.BoxGeometry(.34,.02,.24).translate(.17,0,0),'#e9e5da',{},-.05,1.86,.12);fixed(g,q=>q.box('m','#d9d4c6',.42,.1,.3,.12,1.93,.12));
    const mk_=new T.Group();fixed(mk_,q=>{q.cyl('m','yellow',.062,.045,.075,0,0,0,0,Math.PI/2);q.add('m','#e8e4da',new T.TorusGeometry(.062,.008,6,18),mat4(0,0,-.038));});const hose=me(mk_,new T.CylinderGeometry(.007,.007,1,6).translate(0,.5,0),'#e8e4da',{},0,.03,.02),hit=new T.Mesh(new T.SphereGeometry(.16,8,6),new T.MeshBasicMaterial({visible:false}));mk_.add(hit);g.add(mk_);
    const lv=lever(g,-.62,.86,.42,.62),breath=()=>airPressure(st.alt)/101.3,oxy=()=>st.mask?21:Math.round(21*breath()),face=V(),up=1.84;fixed(g,q=>q.box('m','#3b474c',.18,.84,.24,-.62,.42,.42));
    out.mask={g,dressUp:seated,cam:()=>[V(.1,1.42,1.62),V(.1,1.16,0)],ctl:{alt:{min:0,max:11000,step:100,val:0,unit:'m'},mask:{on:false,lock:()=>st.alt<4200&&!st.mask}},grab:[[lv,'alt']],tap:[[hit,'mask']],set(id,v){if(id==='alt')st.alt=v;else st.mask=v;},reset(){st.alt=0;st.mask=false;st.sat=98;},
      step(dt){const w=st.alt>=4200||st.mask;st.drop=lerp(st.drop,w?1:0,1-Math.exp(-dt*5));flap.rotation.z=-st.drop*1.9;const o=oxy();n2.n(79*breath());o2.n(o);n2.step(dt,R*.93);o2.step(dt,R*.9);
        const goal=clamp(98.5/(1+Math.exp(-(o/21-.42)*12)),48,98);st.sat=lerp(st.sat,goal,1-Math.exp(-dt*(goal>st.sat?.55:.2)));bar.scale.y=Math.max(.01,st.sat/100*.85);
        you.userData.parts.head.getWorldPosition(face);g.worldToLocal(face);const r=k.BODY[L].head*.92,tx=st.mask?face.x:.12,ty=st.mask?face.y+r*.62:lerp(1.83,1.5,st.drop),tz=st.mask?face.z+r*1.06:.24;mk_.visible=st.drop>.05;const e=1-Math.exp(-dt*7);mk_.position.x=lerp(mk_.position.x,tx,e);mk_.position.y=lerp(mk_.position.y||ty,ty,e);mk_.position.z=lerp(mk_.position.z,tz,e);const d=V(.12-mk_.position.x,up-mk_.position.y-.03,.12-mk_.position.z-.02);hose.scale.y=Math.max(.01,d.length());hose.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());lv.to(st.alt/11000);},
      read:()=>[['Air pressure',`${num(airPressure(st.alt))} kPa`],['Oxygen in one breath',`${oxy()} molecules`],['Share of oxygen',st.mask?'Extra from the mask':'21%'],['Blood oxygen',`${num(st.sat)}%`]],
      done:[()=>st.sat<75&&!st.mask,()=>st.mask&&st.sat>90&&st.alt>=8000],tags:[[V(-.62,1.0,.12),()=>'One breath of air'],[V(.86,.7,.05),()=>`Blood oxygen ${num(st.sat)}%`]]};
    seated();
  }
  { /* 5. jet engine: the real engine behind, and a model plane in level flight in front */
    const g=place('engine'),st={thr:72,v:150},M=60000,K=3.2,y=1.62;
    fixed(g,b=>{b.box('m','#2f3a3e',3.7,.12,1.3,0,.72,0);b.box('metal','metal',3.74,.04,1.34,0,.8,0);for(const x of [-1.6,1.6])for(const z of [-.5,.5])b.box('m','#2f3a3e',.1,.7,.1,x,.35,z);});solid(-10.7,-9.3,1.7,5.5,0,1.2);
    const N=512,cv=document.createElement('canvas');cv.width=N;cv.height=180;const q=cv.getContext('2d');['#5d7a37','#7f8b45','#4d6b33','#8f8a4c'].forEach((c,i)=>{q.fillStyle=c;q.fillRect(i*128,0,128,180);});for(let i=0;i<40;i++){q.fillStyle=['#6c8740','#a39a58','#456030','#7b8f4e'][i%4];q.fillRect(k.rand()*N,k.rand()*180,30+k.rand()*50,20+k.rand()*30);}q.strokeStyle='#c9c3ae';q.lineWidth=5;q.beginPath();q.moveTo(0,120);q.bezierCurveTo(150,70,350,160,N,120);q.moveTo(90,0);q.lineTo(120,180);q.stroke();q.fillStyle='#7ea9bd';q.beginPath();q.ellipse(360,46,38,16,.3,0,7);q.fill();
    const bt=new T.CanvasTexture(cv);bt.colorSpace=T.SRGBColorSpace;bt.wrapS=T.RepeatWrapping;bt.repeat.x=1.4;const belt=new T.Mesh(new T.PlaneGeometry(3.5,1.1).rotateX(-Math.PI/2),mk({map:bt,rough:.9}));belt.position.y=.83;belt.receiveShadow=true;g.add(belt);
    const pl=new T.Group();pl.position.set(0,y,0);pl.rotation.y=Math.PI/2;g.add(pl);
    fixed(pl,b=>{const w=a=>new T.ExtrudeGeometry(new T.Shape(a.map(p=>new T.Vector2(...p))),{depth:.022,bevelEnabled:false});b.add('m','white',new T.CapsuleGeometry(.105,.95,lo?4:8,lo?10:24),mat4(0,0,0,0,Math.PI/2));b.add('m','roof',new T.CapsuleGeometry(.1065,.95,lo?4:8,lo?10:24,),mat4(0,-.004,0,0,Math.PI/2,0,[1,1,.5]));
      for(const s of [-1,1]){b.add('m','#dfe2e0',w(s>0?[[0,.24],[.62,-.18],[.62,-.27],[0,-.08]]:[[0,.24],[0,-.08],[-.62,-.27],[-.62,-.18]]),mat4(0,-.05,0,0,Math.PI/2));b.add('m','roof',w(s>0?[[0,.1],[.24,-.05],[.24,-.1],[0,-.03]]:[[0,.1],[0,-.03],[-.24,-.1],[-.24,-.05]]),mat4(0,.03,-.52,0,Math.PI/2));b.cyl('m','white',.042,.05,.18,s*.25,-.1,.1,0,Math.PI/2);b.cyl('m','dark',.036,.036,.185,s*.25,-.1,.1,0,Math.PI/2);for(let i=0;i<12;i++)b.sph('m','dark',.012,s*.103,.022,.38-i*.065,[.4,1,.9]);}
      b.add('m','roof',w([[-.06,0],[.12,0],[.22,.24],[.13,.24]]),mat4(.011,.07,-.45,Math.PI/2));b.sph('m','dark',.055,0,.045,.525,[1.1,.5,.8]);});
    fixed(g,b=>b.cyl('metal','metal',.012,.012,.7,0,y-.42,0));
    // air: streaks past the model, and air drawn through the real engine
    const flow=(n,box,len,col)=>{const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.55,depthWrite:false}),n),A=[];for(let i=0;i<n;i++)A.push([lerp(box[0],box[1],k.rand()),lerp(box[2],box[3],k.rand()),lerp(box[4],box[5],k.rand())]);m.frustumCulled=false;g.add(m);return (dt,v,l)=>{A.forEach((a,i)=>{a[0]-=v*dt;if(a[0]<box[0])a[0]=box[1];m.setMatrixAt(i,mat4(a[0],a[1],a[2],0,0,0,[Math.max(.02,l*len),.006,.006]));});m.instanceMatrix.needsUpdate=true;};};
    const w1=flow(34,[-1.7,1.7,1.2,2.05,-.5,.5],1,'#ffffff'),w2=flow(60,[-7.2,-2.6,1.5,2.4,-4.6,-3.8],3,'#ffd9a0'),w3=flow(30,[2.3,5,1.3,2.6,-4.7,-3.7],2,'#cfe9ff');
    const aT=arrow(g,GR,.03),aD=arrow(g,RD,.03),pB=arrow(g,BL,.09),pF=arrow(g,GR,.09),lv=lever(g,1.35,.9,.42,1.15);
    const thr=()=>st.thr*1000,drag=()=>K*st.v*st.v,net=()=>thr()-drag(),even=()=>Math.abs(net())<.02*thr();let up=0,dn=0;
    out.engine={g,cam:()=>[V(.15,2.35,4.1),V(.1,1.55,-.6)],ctl:{thr:{min:40,max:200,step:4,val:72,unit:'kN'}},grab:[[lv,'thr']],tap:[],set(id,v){if(v>st.thr)up=0;st.thr=v;},reset(){st.thr=72;st.v=150;up=dn=0;},
      step(dt){for(let i=0;i<4;i++)st.v+=net()/M*dt*10/4;if(even()&&st.v>200)up=1;if(up&&even()&&st.v<185)dn=1;bt.offset.x+=st.v*dt*.0022;const f=st.thr/200;w1(dt,st.v*.022,st.v*.0011);w2(dt,3+f*9,.15+f*.35);w3(dt,1+f*4,.1+f*.25);k.fans[0].userData.v=2+f*26;pl.rotation.z=Math.sin(k.U.t.value*.9)*.03;pl.position.y=y+Math.sin(k.U.t.value*1.3)*.012;
        aT.put(.62,y,.02,thr()*4.2e-6);aD.put(-.62,y,.02,-drag()*4.2e-6);pB.put(-2.9,1.95,-2.55,-.5-f*1.7);pF.put(1.4,1.95,-2.55,.5+f*1.7);lv.to((st.thr-40)/160);},
      off(){k.fans[0].userData.v=.6;},
      read:()=>[['Thrust',`${num(st.thr)} kN`],['Drag',`${num(drag()/1000)} kN`],['Resultant force',even()?'0, balanced':`${num(Math.abs(net())/1000)} kN ${net()>0?'forwards':'backwards'}`],['Speed',`${num(st.v)} m/s`]],
      done:[()=>up,()=>dn],tags:[[V(1.15,y+.17,0),()=>'Thrust'],[V(-1.15,y+.17,0),()=>'Drag'],[V(-3.4,2.42,-2.6),()=>'Engine pushes air back'],[V(2.3,2.42,-2.6),()=>'Air pushes engine forward']]};
  }
  { /* 6. seatbelt sled: you ride it, on 28 m of rail */
    const g=place('belt'),st={dec:2,mass:60,x:-13,v:0,ph:'ready',t:0,lean:0,F:0,last:0},V0=6;let you;
    fixed(g,b=>{for(const z of [-.42,.42])b.box('metal','metal',29,.09,.09,0,.1,z);for(let i=0;i<30;i++)b.box('m','#4b4f50',.16,.05,1.2,-14.5+i,.03,0);for(const x of [-14.6,14.6]){b.box('m','yellow',.3,.8,1.3,x,.4,0);for(let i=0;i<3;i++)b.box('m','dark',.31,.12,1.31,x,.18+i*.26,0);}for(let i=0;i<=28;i++)b.box('m','white',.03,.01,i%5?.16:.36,-14+i,.012,.95);b.box('m','yellow',.12,.012,1.6,-6,.058,0);});solid(-20,-18.8,-15.8,13.8,0,.14);for(const q of [-15.6,13.6])solid(-20.1,-18.7,q-.3,q+.3,0,.9);solid(-20,-18.8,-14.9,-13.1,0,1.4);
    const c=new T.Group();g.add(c);fixed(c,b=>{b.box('m','roof',1.5,.12,1,0,.26,0);b.box('m','yellow',1.52,.04,1.02,0,.2,0);for(const x of [-.5,.5])for(const z of [-.42,.42])b.cyl('metal','dark',.09,.09,.08,x,.17,z,0,Math.PI/2);});
    const ch=new T.Mesh(k.seat,mk({vertexColors:true,rough:.9}));ch.rotation.y=Math.PI/2;ch.position.set(0,.32,0);ch.castShadow=true;c.add(ch);
    const seated=()=>{if(you){c.remove(you);you.traverse(o=>o.geometry?.dispose());}you=person(S.avatar||k.DEFAULT);k.sit(you);you.scale.setScalar(.92);you.rotation.y=Math.PI/2;you.position.set(-.02,.86-.92*k.BODY[L].leg,0);c.add(you);if(you.userData.blob)you.userData.blob.visible=false;};
    const strap=me(c,new T.TorusGeometry(.2,.022,8,24,Math.PI*1.1),RD,{},.07,.92,0);strap.rotation.set(Math.PI/2,0,-Math.PI*.55);
    const load=new T.Group();c.add(load);const blocks=[...Array(3)].map((_,i)=>me(load,new T.BoxGeometry(.26,.16,.5),['blue','yellow','red'][i],{},-.6,.4+i*.17,0));
    const aF=arrow(c,RD,.035),aV=arrow(c,BL,.035),go=new T.Group();go.position.set(-13,0,1.7);g.add(go);fixed(go,b=>{b.cyl('metal','metal',.05,.07,.95,0,.48,0);b.box('m','#30383c',.3,.08,.3,0,.98,0);});const btn=me(go,new T.CylinderGeometry(.1,.1,.07,20),GR,{},0,1.05,0),hit=new T.Mesh(new T.SphereGeometry(.24,8,6),new T.MeshBasicMaterial({visible:false}));hit.position.y=1.05;go.add(hit);let ran=0,hit400=0;
    out.belt={g,dressUp:seated,cam:()=>[V(clamp(st.x,-12,12)+.5,1.75,3.9),V(clamp(st.x,-12,12)+.5,.95,0)],ctl:{dec:{min:1,max:6,step:.5,val:2,unit:'m/s²'},mass:{min:40,max:100,step:5,val:60,unit:'kg'},go:{press:1,lock:()=>st.ph!=='ready'}},grab:[],tap:[[hit,'go']],set(id,v){if(id==='go'){if(st.ph==='ready')Object.assign(st,{ph:'go',x:-13,v:0,F:0});}else if(st.ph==='ready')st[id]=v;else return false;},reset(){Object.assign(st,{ph:'ready',x:-13,v:0,F:0});},
      step(dt){btn.position.y=st.ph==='ready'?1.05:1.02;blocks.forEach((b,i)=>b.visible=st.mass>45+i*20);
        if(st.ph==='go'){st.v=Math.min(V0,st.v+4*dt);st.x+=st.v*dt;if(st.x>=-6){st.ph='brake';}}
        else if(st.ph==='brake'){st.v-=st.dec*dt;st.x+=Math.max(0,st.v)*dt;st.F=st.mass*st.dec;if(st.v<=0){st.v=0;st.ph='stop';st.t=2.2;st.last=st.F;ran=1;if(st.F===400)hit400=1;}}
        else if(st.ph==='stop'){st.t-=dt;if(st.t<1.6)st.F=0;if(st.t<=0)st.ph='back';}
        else if(st.ph==='back'){st.x=lerp(st.x,-13.05,1-Math.exp(-dt*3));if(st.x<-13){st.x=-13;st.ph='ready';}}
        c.position.x=st.x;const goal=st.ph==='brake'?.16+st.dec*.075:st.ph==='go'&&st.v<V0?-.08:0;st.lean=lerp(st.lean,goal,1-Math.exp(-dt*9));const p=you.userData.parts;p.hips.rotation.x=st.lean;for(const a of ['armL','armR'])p[a].rotation.x=-.45-Math.max(0,st.lean)*2.1;p.head.rotation.x=Math.max(0,st.lean)*.7;
        aF.put(-.02,1.0,.42,st.ph==='brake'||st.F?-st.F*.0022:0);aV.put(.35,1.75,.1,st.v*.16);},
      read:()=>[['Speed',`${f1(st.v)} m/s`],['Deceleration',st.ph==='brake'?`${f1(st.dec)} m/s²`:'0 m/s²'],['Belt force now',`${num(st.F)} N`],['Last run',st.last?`${num(st.last)} N`:'Not run yet']],
      done:[()=>ran,()=>hit400],tags:[[V(0,0,0),()=>st.F?`Belt force ${num(st.F)} N`:'',()=>V(st.x-.75,1.18,.45)],[V(0,0,0),()=>st.v>.1?'Velocity':'',()=>V(st.x+.8,1.95,.1)]]};
    seated();
  }
  { /* 8. alloy press: push the top layers of a metal sideways */
    const g=place('alloy'),st={push:0,mix:false,slip:[null,null],off:0,vel:0,bend:0},R=.17,D=R*2,NX=8,NY=4,NZ=lo?1:2,base=1.02,H=D*.866;
    fixed(g,b=>{b.box('m','#2f3a3e',3.9,.9,1.2,0,.45,0);b.box('metal','metal',3.95,.05,1.25,0,.92,0);b.box('m','yellow',3.96,.06,1.26,0,.1,0);for(const s of [-1,1])b.box('metal','metal',.1,D*2,.8,s*1.63,base-.04+D*.8,0);});solid(13,17,-14.65,-13.35,0,2.6);
    const atoms=new T.InstancedMesh(new T.SphereGeometry(1,lo?12:24,lo?9:16),mk({color:'#ffffff',rough:.3,metal:.35}),NX*NY*NZ);atoms.castShadow=true;atoms.frustumCulled=false;g.add(atoms);const big=new Set([2,13,19,30,36,45,54,59]),small=new Set([6,9,23,26,33,48,63,40]),C=new T.Color();
    const ram=new T.Group();g.add(ram);fixed(ram,b=>{b.box('metal','metal',.09,D*1.9,.8,0,0,0);b.cyl('metal','metal',.07,.07,1.1,-.55,0,0,0,0,Math.PI/2);b.cyl('m',RD,.14,.14,.4,-1.0,0,0,0,0,Math.PI/2);});
    fixed(g,b=>{for(const x of [2.55,3.05]){b.box('m','white',.3,1.5,.06,x,1.35,-.1);for(let i=0;i<=5;i++)b.box('m','dark',.08,.008,.01,x+.1,.66+i*.27,-.065);}b.cyl('metal','metal',.05,.05,.65,2.8,.33,-.1);b.box('m','dark',.7,.05,.5,2.8,.03,-.1);});const bars=[2.5,3.0].map((x,i)=>me(g,new T.BoxGeometry(.13,1,.04).translate(0,.5,0),i?'mari':'#8fa9b5',{},x,.66,-.06));
    const lv=lever(g,-1.55,.98,.78,1.1);fixed(g,b=>b.box('m','#2f3a3e',.3,.94,.4,-1.55,.47,.78));const a=arrow(g,GR,.05),need=()=>st.mix?82:24;
    out.alloy={g,cam:()=>[V(.45,2.05,4.0),V(.45,1.42,0)],ctl:{push:{min:0,max:100,step:1,val:0,unit:'%'},mix:{on:false}},grab:[[lv,'push']],tap:[],set(id,v){if(id==='push')st.push=v;else{st.mix=v;st.off=0;st.vel=0;}},reset(){st.push=0;st.off=0;},
      step(dt){const over=st.push-need(),sl=over>=0;if(sl&&st.slip[+st.mix]===null)st.slip[+st.mix]=st.push;st.vel=lerp(st.vel,sl?.12+over*.006:0,1-Math.exp(-dt*6));st.off+=st.vel*dt;if(!sl&&st.vel<.02)st.off=lerp(st.off,Math.round(st.off/D)*D,1-Math.exp(-dt*5));if(st.off>D*3)st.off=0;st.bend=lerp(st.bend,Math.min(st.push,need())/need()*(st.mix?.05:.035),1-Math.exp(-dt*8));
        let n=0;for(let l=0;l<NZ;l++)for(let j=0;j<NY;j++)for(let i=0;i<NX;i++,n++){const b=st.mix&&big.has(n),s=st.mix&&small.has(n),r=R*(b?1.2:s?.68:1),top=j>=2,w=st.mix?Math.sin(n*12.9)*.028:0,hop=top?Math.abs(Math.sin(st.off/D*Math.PI))*D*.13:0;atoms.setMatrixAt(n,mat4((i-(NX-1)/2)*D+(j%2)*R-R/2+(top?st.off+st.bend:st.bend*.2)+w,base+R+j*H+hop+(st.mix?Math.cos(n*7.7)*.02:0),(l-(NZ-1)/2)*D,0,0,0,r));atoms.setColorAt(n,C.set(b?'#c98a2e':s?'#a34a33':'#a9bcc5'));}atoms.instanceMatrix.needsUpdate=true;atoms.instanceColor.needsUpdate=true;
        ram.position.set(-(NX/2)*D-.1+st.off+st.bend,base+R+2.5*H,0);a.put(ram.position.x-1.35-st.push*.007,ram.position.y,.1,st.push*.007);bars.forEach((b,i)=>b.scale.y=Math.max(.004,(st.slip[i]||0)/100*1.35));lv.to(st.push/100);},
      read:()=>[['Sample',st.mix?'Aluminium alloy':'Pure aluminium'],['Push',`${st.push}% of full`],['Layers',st.vel>.05?'Sliding':'Holding'],['Pure slid at',st.slip[0]===null?'Not found yet':`${st.slip[0]}%`],['Alloy slid at',st.slip[1]===null?'Not found yet':`${st.slip[1]}%`]],
      done:[()=>st.slip[0]!==null,()=>st.slip[1]!==null],tags:[[V(2.5,2.22,0),()=>'Pure'],[V(3.05,2.22,0),()=>'Alloy'],[V(-.1,.72,.66),()=>st.mix?'Orange and red: other metals':'All aluminium atoms']]};
  }
  { /* 3. popping ears: a cutaway ear, with the eardrum, middle ear and the tube to the throat */
    const g=place('ears'),y=1.3,st={des:0,ear:75,open:0,b:0,popped:0},P0=()=>75+26.3*st.des/100;
    fixed(g,b=>{b.box('m','#3b474c',1.7,.72,.42,0,.36,-.02);b.box('metal','metal',1.74,.03,.62,0,.735,.06);
      const s=a=>new T.ExtrudeGeometry(new T.Shape(a.map(p=>new T.Vector2(...p))),{depth:.24,bevelEnabled:!lo,bevelSize:.008,bevelThickness:.008,bevelSegments:2});
      b.add('m','#d59482',s([[-.7,.12],[-.02,.12],[-.02,.2],[.1,.24],[.28,.2],[.38,.05],[.43,-.08],[.51,-.27],[.62,-.52],[.8,-.52],[.8,.44],[.72,.5],[-.6,.5],[-.7,.42]]),mat4(0,y,-.2));
      b.add('m','#d59482',s([[-.7,-.12],[-.7,-.44],[-.62,-.52],[.5,-.52],[.41,-.32],[.32,-.14],[.22,-.2],[.1,-.24],[-.02,-.2],[-.02,-.12]]),mat4(0,y,-.2));
      b.box('m','#8f4f45',1.46,.98,.02,.05,y-.01,-.21);b.box('m','#f0e6d2',.24,.1,.02,-.3,y+.3,.05);b.box('m','#f0e6d2',.3,.09,.02,-.36,y-.3,.05);
      for(const [a,h,r] of [[.27,.2,.35],[-.25,.17,-.3]])b.add('m','#e0a48f',prim('s'),mat4(-.76,y+a,-.08,0,0,r,[.085,h,.17]));});
    const drumG=new T.BoxGeometry(.02,.25,.25,1,20,1),drum=me(g,drumG,'#f0b429',{rough:.5},0,y,-.08),D0=drumG.attributes.position.array.slice(),bone=new T.Group();
    fixed(bone,b=>{b.cyl('m','#f4eedd',.012,.016,.17,.075,.05,0,0,0,-1);b.sph('m','#f4eedd',.03,.15,.1,0);b.cyl('m','#f4eedd',.01,.012,.12,.2,.07,0,0,0,1);b.tor('m','#f4eedd',.028,.008,.26,.04,0,Math.PI/2);});bone.position.set(.01,y,-.06);g.add(bone);
    const lip=[-1,1].map(s=>me(g,new T.SphereGeometry(.075,lo?8:16,lo?6:12),'#b9604f',{},.42+s*.03,y-.2,-.08)),flow=[...Array(9)].map((_,i)=>{const m=me(g,new T.SphereGeometry(.014,8,6),'#fff1c9',{},0,0,.03);m.userData.i=i/9;return m;});
    const c=.021,g1=gas(g,130,[-.68,-.05,y-.1,y+.1,-.17,.03],'#2b7fd0',c),g2=gas(g,90,[.05,.29,y-.16,y+.16,-.17,.03],'#ffe2a0',c);
    const lv=lever(g,-.66,.79,.24,.58),bt=new T.Group();bt.position.set(.62,.76,.24);g.add(bt);fixed(bt,b=>b.box('m','#30383c',.2,.05,.2,0,.025,0));const btn=me(bt,new T.CylinderGeometry(.065,.065,.05,20),GR,{},0,.07,0),hit=new T.Mesh(new T.SphereGeometry(.15,8,6),new T.MeshBasicMaterial({visible:false}));hit.position.y=.08;bt.add(hit);
    const a=arrow(g,RD,.022),dif=()=>P0()-st.ear;
    out.ears={g,cam:()=>[V(.12,y+.12,1.62),V(.03,y-.1,0)],ctl:{des:{min:0,max:100,step:1,val:0,unit:'%'},swallow:{press:1,lock:()=>st.open>0}},grab:[[lv,'des']],tap:[[hit,'swallow']],
      set(id,v){if(id==='des')st.des=v;else{if(Math.abs(dif())>9)st.popped=1;if(Math.abs(dif())>3)k.pop();st.open=1.1;}},reset(){Object.assign(st,{des:0,ear:75,open:0,b:0,popped:0});},
      step(dt){if(st.open>0){st.open=Math.max(0,st.open-dt);const e=1-Math.exp(-dt*6);st.ear=lerp(st.ear,P0(),e);if(st.open<.2)st.ear=P0();}
        st.b=lerp(st.b,clamp(dif()/26,-1,1)*.115,1-Math.exp(-dt*12));const q=drumG.attributes.position;for(let i=0;i<q.count;i++){const v=D0[i*3+1]/.125;q.setX(i,D0[i*3]+st.b*(1-v*v));}q.needsUpdate=true;if(!lo)drumG.computeVertexNormals();bone.position.x=.01+st.b*.8;
        const o=ss(0,.25,st.open);lip.forEach((m,i)=>m.position.x=.42+(i?1:-1)*lerp(.03,.105,o));flow.forEach(m=>{m.visible=st.open>.05;const t=(m.userData.i+st.open*1.6)%1;m.position.set(lerp(.33,.56,1-t),lerp(y-.05,y-.5,1-t),-.08);});
        g1.n(P0()*1.15);g2.n(st.ear*.8);g1.step(dt);g2.step(dt);const d=dif();a.put(d>0?-.05-d*.0115:.06-d*.0115,y,.08,d*.0115);btn.position.y=st.open>0?.055:.07;lv.to(st.des/100);},
      read:()=>[['Cabin',`${num(P0())} kPa`],['Middle ear',`${num(st.ear)} kPa`],['Difference',`${num(Math.abs(Math.round(P0())-Math.round(st.ear)))} kPa`],['Eardrum',Math.abs(dif())<2?'Flat':dif()>0?'Pushed inwards':'Pushed outwards'],['Tube',st.open>0?'Open':'Closed']],
      done:[()=>dif()>9,()=>st.popped&&Math.abs(dif())<1],
      tags:[[V(-.42,y+.2,.06),()=>'Ear canal'],[V(-.04,y+.32,.06),()=>'Eardrum'],[V(.36,y+.32,.06),()=>'Middle ear'],[V(.6,y-.2,.06),()=>'Tube to the throat']]};
  }
  { /* 7. wing fuel: the plane from the front, with the wings cut open */
    const g=place('wing'),y=1.72,N=8,W=.235,st={f:100,b:.2,was:0,hold:0},lift=2400,M=()=>lift-6*st.f; // moments in kN m about the wing root
    fixed(g,b=>{b.box('m','#2f3a3e',2.2,.78,.95,0,.39,0);b.box('metal','metal',2.26,.04,1.0,0,.8,0);b.box('m','yellow',2.22,.05,.96,0,.08,0);b.cyl('metal','metal',.05,.07,.6,0,1.1,-.12);
      b.add('m','white',new T.TorusGeometry(.35,.035,lo?6:12,lo?20:48),mat4(0,y,.26));b.add('m','white',new T.CylinderGeometry(.38,.38,.62,lo?16:40,1,true),mat4(0,y,-.05,0,Math.PI/2));b.add('m','#c9d2d4',new T.CircleGeometry(.36,lo?16:40),mat4(0,y,-.3));b.box('m','#8d9498',.68,.02,.5,0,y-.06,-.02);
      for(const s of [-1,1])for(const x of [.12,.25]){b.box('m','#27545f',.09,.03,.09,s*x,y+.03,.1);b.box('m','#27545f',.09,.12,.025,s*x,y+.09,.05);}b.box('m','#5f7075',.5,.02,.44,0,y-.29,0);});solid(12.4,14.8,.9,1.9,0,1.3);
    const blue=mk({color:'#2f8fe0',rough:.2,transparent:true,opacity:.92}),tank=new T.Mesh(new T.BoxGeometry(.46,1,.42).translate(0,.5,0),blue);tank.position.set(0,y-.28,.02);g.add(tank);
    const wings=[-1,1].map(s=>{const J=[],F=[];let p=g;for(let i=0;i<N;i++){const j=new T.Group();j.position.set(i?s*W:s*.36,i?0:y-.12,0);p.add(j);const t0=lerp(.15,.05,i/N),d=lerp(.5,.2,i/N);fixed(j,b=>{for(const q of [-1,1])b.box('m',i===N-1?'roof':'white',W+.012,.014,d,s*W/2,q*t0/2,0);b.box('m','#c9d2d4',W+.01,t0,.014,s*W/2,0,-d/2);});
        if(i<6){const f=new T.Mesh(new T.BoxGeometry(W+.004,1,d*.86).translate(0,.5,0),blue);f.position.set(s*W/2,-t0/2+.008,.02);j.add(f);F.push([f,t0-.018]);}J.push(j);p=j;}
      const A=[1,3,5,7].map(i=>[arrow(J[i],GR,.022),lerp(.44,.2,i/N)]),w=arrow(J[2],RD,.03);return {s,J,F,A,w};});
    fixed(g,b=>{b.box('m','white',.26,1.2,.06,2.35,1.5,-.1);b.cyl('metal','metal',.04,.05,.95,2.35,.45,-.1);b.box('m','dark',.5,.05,.4,2.35,.03,-.1);for(let i=0;i<=6;i++)b.box('m','dark',.07,.007,.01,2.43,.96+i*.18,-.065);});const bar=me(g,new T.BoxGeometry(.13,1,.04).translate(0,.5,0),'mari',{},2.31,.96,-.06);me(g,new T.BoxGeometry(.28,.014,.03),RD,{},2.35,.96+1.08*2100/2500,-.05);
    const body=arrow(g,RD,.04),lv=lever(g,-.8,.84,.3,1.05,BL);
    out.wing={g,cam:()=>[V(.25,1.95,4.25),V(.2,1.62,0)],ctl:{fuel:{min:0,max:100,step:5,val:100,unit:'%'}},grab:[[lv,'fuel']],tap:[],set(id,v){st.f=v;st.hold=0;},reset(){Object.assign(st,{f:100,b:.2,was:0,hold:0});},
      step(dt){st.b=lerp(st.b,.16+(M()-1800)/600*.62,1-Math.exp(-dt*5));if(st.f===0)st.was=1;st.hold=st.was&&M()===2100?st.hold+dt:0;const f=st.f/100;
        for(const {s,J,F,A,w} of wings){J.forEach((j,i)=>j.rotation.z=s*st.b*(1-i/N)*.17);F.forEach(([m,h])=>{m.visible=f>0;m.scale.y=Math.max(.001,h*f);});for(const [a,l] of A)a.up(s*W/2,.06,.1,l);w.up(s*W/2,-.06,.16,-f*.42);}
        tank.visible=f<1;tank.scale.y=Math.max(.001,.2*(1-f));body.up(0,y-.4,.34,-(.2+.16*(1-f)));bar.scale.y=lerp(bar.scale.y,1.08*M()/2500,1-Math.exp(-dt*7));lv.to(f);},
      read:()=>[['Fuel in each wing',`${num(1.2*st.f)} kN`],['Fuel in the body',`${num(240-2.4*st.f)} kN`],['Moment of the lift',`${num(lift)} kN m up`],['Moment of the fuel',`${num(6*st.f)} kN m down`],['At the wing root',`${num(M())} kN m`]],
      done:[()=>st.was&&st.b>.7,()=>st.hold>.6],tags:[[V(1.25,y+.72,0),()=>'Lift'],[V(-1.25,y+.72,0),()=>'Lift'],[V(1.12,y-.5,.2),()=>st.f?'Weight of fuel':''],[V(0,y+.5,.2),()=>'Body'],[V(2.35,2.22,0),()=>'Moment at the root']]};
  }
  { /* 9. jet fuel burner: change the oxygen and see the flame, the products and the soot */
    const g=place('burn'),st={o:100,soot:0,t:0,x:0,cut:0},bad=()=>clamp((100-st.o)/60,0,1);
    fixed(g,b=>{b.box('m','#2f3a3e',2.7,.78,1,0,.39,0);b.box('metal','metal',2.76,.04,1.06,0,.8,0);b.box('m','yellow',2.72,.05,1.02,0,.08,0);b.cyl('metal','metal',.09,.13,.28,0,.95,0);b.cyl('metal','dark',.11,.11,.03,0,1.09,0);b.cyl('m','blue',.17,.17,.5,-1.0,1.08,-.12);b.cyl('metal','metal',.025,.025,.95,-.5,.92,-.05,0,0,Math.PI/2);
      for(const s of [-1,1])b.cyl('metal','metal',.02,.02,1.55,s*.62,1.58,-.2);b.box('metal','metal',1.28,.03,.03,0,2.35,-.2);b.box('m','white',.95,.03,.62,0,2.2,-.04,0,-1.05);
      b.box('m','white',.2,1.1,.05,1.62,1.4,-.1);b.cyl('metal','metal',.03,.03,.9,1.62,.43,-.1);b.cyl('m','dark',.16,.2,.05,1.62,.03,-.1);for(let i=0;i<=5;i++)b.box('m','dark',.05,.006,.005,1.68,.92+i*.18,-.072);});solid(-10.4,-7.6,-13.95,-12.85,0,1.4);
    pane(g,new T.CylinderGeometry(.5,.5,.95,lo?16:40,1,true),0,1.4,0,.14);pane(g,new T.CylinderGeometry(.06,.06,.95,14,1,true).rotateZ(Math.PI/2),.6,.96,0,.3);
    const sc=document.createElement('canvas');sc.width=sc.height=128;const q=sc.getContext('2d'),gr=q.createRadialGradient(64,64,6,64,64,64);gr.addColorStop(0,'rgba(12,11,10,1)');gr.addColorStop(.55,'rgba(20,18,16,.85)');gr.addColorStop(1,'rgba(30,26,22,0)');q.fillStyle=gr;q.fillRect(0,0,128,128);
    const soot=new T.Mesh(new T.PlaneGeometry(.9,.58).rotateX(Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(sc),transparent:true,depthWrite:false,side:T.DoubleSide}));soot.position.set(0,2.2,-.04);soot.rotation.x=-1.05;soot.translateY(-.02);soot.renderOrder=2;g.add(soot);
    const tear=new T.LatheGeometry([[0,0],[.6,.02],[.95,.16],[1,.3],[.82,.5],[.45,.76],[.14,.94],[0,1]].map(a=>new T.Vector2(...a)),lo?10:24),flame=[[.13,'#2a7ff0','#f08a1c',.5],[.09,'#59b4ff','#ffb62e',.62],[.045,'#dcf3ff','#fff0a8',.9]].map(([r,a,b,o],i)=>{const m=new T.Mesh(tear,new T.MeshBasicMaterial({transparent:true,opacity:o,depthWrite:false}));m.position.set(0,1.1,i*.002);m.renderOrder=4+i;g.add(m);return {m,r,a:new T.Color(a),b:new T.Color(b),h:1-i*.27};});
    // atoms: black carbon, red oxygen, white hydrogen
    const CC='#23262a',OO='#d8392b',HH='#f4f4f0',MOL={co2:[[0,0,CC,1],[-.075,0,OO,.95],[.075,0,OO,.95]],h2o:[[0,0,OO,1],[-.05,-.045,HH,.68],[.05,-.045,HH,.68]],co:[[-.035,0,CC,1],[.04,0,OO,.95]],soot:[[0,0,CC,1],[.06,.03,CC,1],[-.05,.04,CC,1],[.01,-.06,CC,1],[.03,.08,CC,1]],o2:[[-.035,0,OO,.95],[.035,0,OO,.95]]};
    const NM=lo?16:24,NO=9,atoms=new T.InstancedMesh(new T.SphereGeometry(.043,lo?8:14,lo?6:10),mk({color:'#ffffff',rough:.35}),NM*5+NO*2),col={},rk=[...Array(NM)].map(()=>[k.rand(),k.rand(),k.rand(),k.rand()]);for(const c of [CC,OO,HH])col[c]=new T.Color(c);atoms.frustumCulled=false;g.add(atoms);
    const bar=me(g,new T.BoxGeometry(.075,1,.03).translate(0,.5,0),RD,{},1.59,.92,-.06),lv=lever(g,.95,.84,.28,.95);let near0=0;
    out.burn={g,cam:()=>[V(.25,1.75,3.55),V(.2,1.52,0)],ctl:{oxy:{min:40,max:120,step:5,val:100,unit:'%'}},grab:[[lv,'oxy']],tap:[],set(id,v){st.o=v;},reset(){Object.assign(st,{o:100,soot:0,x:0,cut:0});},
      step(dt){st.t+=dt;st.x=lerp(st.x,bad(),1-Math.exp(-dt*4));st.soot=clamp(st.soot+(st.x>.08?st.x*.32:-.5)*dt,0,1);if(st.soot>.7)st.cut=1;soot.material.opacity=st.soot*.95;
        for(const {m,r,a,b,h} of flame){const f=1+Math.sin(st.t*(9+st.x*4)+h*5)*(.03+st.x*.09);m.material.color.lerpColors(a,b,ss(.03,.4,st.x));m.scale.set(r*(1+st.x*.45),h*lerp(.4,.78,st.x)*f,r*(1+st.x*.45));m.position.x=Math.sin(st.t*5+h*3)*.02*st.x;}
        let n=0;const put=(mol,x,w,z,rot,s)=>{const c=Math.cos(rot),d=Math.sin(rot);for(const [ax,ay,cl,r] of mol){atoms.setMatrixAt(n,mat4(x+(ax*c-ay*d)*s,w+(ax*d+ay*c)*s,z,0,0,0,r*s));atoms.setColorAt(n++,col[cl]);}};
        for(let i=0;i<NM;i++){const [a,b,c,d]=rk[i],t=(st.t*.2+i/NM)%1,kind=(i*7%NM)/NM,mol=kind<st.x*.3?MOL.soot:kind<st.x*.62?MOL.co:i%2?MOL.h2o:MOL.co2;put(mol,(a-.5)*.75*ss(0,.5,t),1.3+t*.72,.05+(b-.2)*.3,c*6+st.t*(d-.5),Math.min(1,t*6)*Math.min(1,(1-t)*8)*.92);}
        const c=Math.round(NO*st.o/120);for(let i=0;i<c;i++){const t=(st.t*(.18+st.o*.0012)+i/c)%1;put(MOL.o2,lerp(1.07,.14,t),.96,0,i,.72);}while(n<atoms.count)atoms.setMatrixAt(n++,mat4(0,-9,0,0,0,0,.001));atoms.instanceMatrix.needsUpdate=true;if(atoms.instanceColor)atoms.instanceColor.needsUpdate=true;
        bar.scale.y=lerp(bar.scale.y,(1-st.x*.5)*.9,1-Math.exp(-dt*6));lv.to((st.o-40)/80);},
      read:()=>[['Combustion',bad()>0?'Incomplete':'Complete'],['Carbon dioxide and water','Made'],['Carbon monoxide',bad()>0?'Made':'None'],['Soot',bad()>0?'Made':'None'],['Energy released',bad()>0?'Less':'Most']],
      done:[()=>st.cut,()=>st.cut&&bad()===0&&st.x<.05],tags:[[V(-1.0,1.46,0),()=>'Jet fuel'],[V(.86,1.12,.05),()=>'Oxygen'],[V(.72,2.3,0),()=>st.soot>.25?'Soot on the tile':'White tile'],[V(1.62,2.04,0),()=>'Energy released'],[V(-.86,1.86,0),()=>bad()>0?'CO₂, H₂O, CO and soot':'CO₂ and H₂O']]};
  }
  // signs in the hall that ask each question
  for(const [id,x,z,r] of [['engine',2.4,1.0,-.4],['belt',-9.4,-1.6,0],['alloy',-2.5,1.9,.35],['wing',-2.3,1.5,.35],['burn',-2.2,1.5,.35]])stand(id,k.LABS[id].q,x,z,r);
  return out;
}
