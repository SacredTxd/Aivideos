// The seven Launch pad exhibits. See rigs-plane.js for what a rig returns.
import {SPOTS} from './places.js';
export function launchRigs(kit){
  const {T,S,k,kc,mk,mat4,clamp,lerp,ss,lo,V,place,me,flat,fixed,pane,hit,arrow,gas,balls,crank,wheel,pump,lever,button,carry,pad,table,screen,thermo,bar,label,f1,num,ease,you,front,post,mixC,ramp,GR,RD,BL,HAND}=kit,out={};
  const solidAt=(id,w,d,h)=>{const [x,y,z]=SPOTS[id].at;k.solid(x-w/2,x+w/2,z-d/2,z+d/2,y,y+h);};

  { /* lift-off: the real rocket on the pad answers this console */
    const g=place('liftoff'),st={f:0,on:0,t:0,m:5e5,v:0,y:0,a:0,over:0,best:0,full:0},H=[],F=()=>7.5e6*st.f,W=()=>st.m*10;table(g,2.5,.8,.86,0,0,'#25444c');front(g,'liftoff',2.35,.45,.4);solidAt('liftoff',2.5,.8,1);
    const lv=lever(g,-.85,.93,.1,1.25),bt=button(g,-.2,.86,.12,1.1,RD),sc=screen(g,1.15,.62,.72,1.3,-.1,0,-.12);label(g,'Engine',.4,.1,-.85,.89,.34,'#fff8e6','#12303a',-Math.PI/2);
    const aT=arrow(g,GR,.11),aW=arrow(g,RD,.11),R0=V(7.5,0,-37),clear=()=>{k.rocket.position.y=0;k.flame.visible=false;k.smoke.set(0);};
    out.liftoff={g,cam:()=>{const u=ss(0,1,st.on?clamp((st.t-1)/4,0,1):0),y=Math.min(st.y,900);return [V(-1.7,2.55,4.7),V(lerp(1.7,3.2,u),lerp(2.65,2.4+Math.min(9,y*.2),u),-6)];},hands:[lv.hand('engine','Engine lever',()=>st.f,t=>{st.f=Math.round(t*50)/50;},{lock:()=>st.on,nudge:.1}),bt.hand('go','Launch button',()=>{if(st.on===2||st.on===1&&st.t>60){st.on=0;out.liftoff.again();}else if(!st.on&&F()>W()){st.on=1;st.full=st.f>=.995;}},{lock:()=>st.on===1||!st.on&&F()<=W()})],
      again(){Object.assign(st,{on:0,t:0,m:5e5,v:0,y:0,a:0,f:0});H.length=0;clear();},reset(){this.again();st.over=st.best=0;},off(){clear();st.on=0;st.y=0;},
      step(dt){if(F()>W()&&!st.on)st.over=1;const live=k.live(g);
        if(st.on===1){const q=dt*(st.t<5?1:6);st.t+=q;st.m=Math.max(3.2e5,st.m-2600*st.f*q);st.a=(F()-W())/st.m;st.v+=st.a*q;st.y+=st.v*q;if(st.full)st.best=Math.max(st.best,st.a);H.push([st.t,st.a]);if(st.t>=60)st.on=2;}
        else if(!st.on)st.a=Math.max(0,(F()-W())/st.m);
        bt.in(st.on===1);if(live){const vis=st.y<1500&&st.on!==2;k.rocket.position.y=st.on===2?0:st.y;k.flame.visible=st.f>.05&&st.on!==2;k.flame.scale.set(1,.12+st.f*(st.on?.95:.3)+Math.sin(performance.now()*.05)*.03,1);k.smoke.set(st.on===1?Math.min(13.9,st.t*1.2+.2):st.on?0:st.f>.05?.35:0);
          const u=st.on===2?0:st.y;aT.up(R0.x-4.6,R0.y+u+12,R0.z,(vis?F():0)/7.5e6*9);aW.up(R0.x-4.6,R0.y+u+11,R0.z,-(vis?W():0)/7.5e6*9);lv.to(st.f);}
        sc.draw((c,w,h)=>{const X=t=>w*.13+t/60*w*.83,Y=a=>h*.84-a/14*h*.66;c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.moveTo(X(0),h*.14);c.lineTo(X(0),Y(0));c.lineTo(X(60),Y(0));c.stroke();c.strokeStyle='rgba(255,255,255,.22)';c.lineWidth=1.5;c.beginPath();for(const a of [5,10]){c.moveTo(X(0),Y(a));c.lineTo(X(60),Y(a));}c.stroke();sc.text('Acceleration, m/s²',w*.16,h*.09,17,'#ffe3a1');for(const a of [0,5,10])sc.text(String(a),X(0)-6,Y(a),15,'#fff','right');for(const t of [20,40,60])sc.text(`${t}`,X(t),h*.92,14,'#fff','center');sc.text('Time, s',X(10),h*.92,14,'#fff','center');c.strokeStyle='#ffbe3d';c.lineWidth=5;c.beginPath();H.forEach(([t,a])=>c.lineTo(X(t),Y(a)));c.stroke();},dt);},
      read:()=>[['Mass',`${num(Math.round(st.m/1000)*1000)} kg`],['Thrust',`${num(Math.round(F()/1e4)*1e4)} N`],['Weight',`${num(Math.round(W()/1e4)*1e4)} N`],['Resultant force',F()>W()?`${num(Math.round((F()-W())/1e4)*1e4)} N up`:'0 N, held by the pad'],['Acceleration',`${f1(st.a)} m/s²`]],
      done:[()=>st.over,()=>st.best>10.5],
      tags:[[V(-.85,.66,.45),()=>'Engine lever'],[V(-.2,.66,.45),()=>st.on===2?'Set up again':st.on?'':F()>W()?'Launch':'Not enough thrust'],[V(),()=>st.on===2?'':'Thrust',()=>V(R0.x-6.8,R0.y+st.y+18,R0.z)],[V(),()=>st.on===2?'':'Weight',()=>V(R0.x-6.8,R0.y+st.y+5,R0.z)],[V(),()=>st.on===1&&st.t>5?'Time × 6':st.on===2?'One minute after lift-off':'',()=>V(.72,1.75,-.1)]]};
  }

  { /* exhaust: a rocket in a tunnel that can be emptied of air */
    const g=place('exhaust'),y=1.45,L=2.9,st={air:100,x:0,v:0,on:0,t:0,runs:[null,null],vent:0,rest:0};table(g,3.5,.95,.86,0,0,'#25444c');front(g,'exhaust',2.6,.42,.475);solidAt('exhaust',3.5,.95,1.8);
    pane(g,new T.CylinderGeometry(.33,.33,L+.4,lo?16:36,1,true).rotateZ(Math.PI/2),0,y,-.12,.22);fixed(g,b=>{for(const s of [-1,1]){b.cyl('metal','metal',.36,.36,.08,s*(L/2+.2),y,-.12,0,0,Math.PI/2);b.box('m','#30383c',.1,.36,.5,s*(L/2+.2),1.02,-.12);}b.cyl('metal','metal',.02,.02,L+.3,0,y-.17,-.12,0,0,Math.PI/2);for(let i=0;i<=10;i++)b.box('m',i%5?'#8a9296':'white',.012,.05,.01,-L/2+.25+i*.25,y-.3,.13);b.cyl('m','dark',.03,.03,.5,1.35,1.1,.1);});
    const air=gas(g,90,[-L/2,L/2,y-.27,y+.27,-.34,.1],'#7fc0dd',.03),r=new T.Group();g.add(r);fixed(r,b=>{b.cyl('m','white',.075,.075,.42,0,0,0,0,0,Math.PI/2,lo?10:24);b.add('m','red',new T.ConeGeometry(.075,.18,lo?10:24),mat4(.3,0,0,0,0,-Math.PI/2));b.cyl('m','#4b5257',.06,.04,.08,-.24,0,0,0,0,-Math.PI/2);for(const q of [0,1,2])b.box('m','red',.13,.12,.012,-.15,Math.cos(q*2.09)*.1,Math.sin(q*2.09)*.1,0,q*2.09);b.box('metal','metal',.06,.1,.03,0,-.12,0);});
    const N=40,jet=kit.cloud(g,N,'#ff9a3a',.045),Q=Array.from({length:N},(_,i)=>i/N);const pm=pump(g,1.35,.86,.28,.78),fire=button(g,-1.4,.86,.28,1,RD),vent=button(g,-.95,.86,.28,.8,GR),aR=arrow(g,GR,.03),aG=arrow(g,RD,.03),X=()=>-1.2+st.x;
    out.exhaust={g,cam:()=>[V(0,2.0,3.9),V(0,1.3,0)],hands:[fire.hand('fire','Fire button',()=>{if(st.x>0){st.x=st.v=st.t=0;st.rest=0;}st.on=1;},{lock:()=>st.on}),pm.hand('pump','Vacuum pump',d=>{st.vent=0;st.air=Math.max(.5,st.air*Math.exp(-.85*d));},{lock:()=>st.on}),vent.hand('vent','Let the air back in',()=>{st.vent=1;},{lock:()=>st.on,quiet:1})],
      reset(){Object.assign(st,{air:100,x:0,v:0,on:0,t:0,runs:[null,null],vent:0,rest:0});},
      step(dt){if(st.vent){st.air=Math.min(100,st.air+90*dt);if(st.air>=100)st.vent=0;}vent.in(st.vent);fire.in(st.on);air.n(st.air*.9);air.step(dt);if(st.on){st.t+=dt;st.v+=.9*dt;st.x+=st.v*dt;if(st.x>=2.3){st.x=2.3;st.on=0;st.rest=2;const t=Math.sqrt(2*2.3/.9);if(st.air>90)st.runs[0]=t;else if(st.air<4)st.runs[1]=t;}}
        r.position.set(X(),y,-.12);if(st.on){aR.put(X()+.1,y+.17,.1,.42);aG.put(X()-.34,y+.17,.1,-.42);}else aR.visible=aG.visible=false;for(let i=0;i<N;i++){Q[i]=(Q[i]+dt*1.7)%1;const u=Q[i],s=u*.16;jet.p[i*3]=st.on?X()-.3-u*.75:-99;jet.p[i*3+1]=y+Math.sin(i*2.4)*s;jet.p[i*3+2]=-.12+Math.cos(i*2.4)*s;}jet.done();},
      read:()=>[['Air in the tunnel',`${num(st.air)}%`],['Force on the rocket',st.on?'20 N':'0 N'],['Time with air',st.runs[0]?`${st.runs[0].toFixed(2)} s`:'Not tried'],['Time with no air',st.runs[1]?`${st.runs[1].toFixed(2)} s`:'Not tried']],
      done:[()=>st.runs[0],()=>st.runs[0]&&st.runs[1]],
      tags:[[V(),()=>st.on?'Gas pushes rocket':'',()=>V(X()+.5,y+.44,0)],[V(),()=>st.on&&X()>-.75?'Rocket pushes gas':'',()=>V(X()-.62,y+.44,0)],[V(-1.4,.72,.5),()=>st.x>0&&!st.on?'Fire again':'Fire'],[V(-.92,.72,.5),()=>st.air<99?'Air in':''],[V(1.35,.72,.5),()=>'Pumps the air out']]};
  }

  { /* fuel: break bonds, make water, then cool the gas */
    const g=place('fuel'),st={b:[0,0,0],t:[0,0,0],at:[null,null,null,null],T:20,liq:0,E:0},TRAIL=[];table(g,3.7,.9,.8,0,0,'#25444c');front(g,'fuel',2.7,.4,.45);solidAt('fuel',3.7,.9,2);
    fixed(g,b=>{b.box('m','#f3ecd9',2.1,1.3,.05,-.8,1.6,-.3);for(const s of [-1,1])b.box('m','#30383c',.06,1.5,.06,-.8+s*.95,1.5,-.35);});
    const broke=i=>st.b[i],all=()=>st.b.every(Boolean),Hp=[[-1.62,1.95],[-1.62,1.42]],Op=[-.72,1.68],WS=[[-1.32,1.86],[-.42,1.86]],HH=.085,made=()=>st.at.filter(a=>a!==null).length;
    const atom=(c,r)=>{const q=new T.Group();me(q,new T.SphereGeometry(r,lo?10:22,lo?8:16),c);return q;},O=[atom(RD,.13),atom(RD,.13)];O.forEach(o=>g.add(o));
    const bond=()=>me(g,new T.CylinderGeometry(.022,.022,1,8).rotateZ(Math.PI/2),'#5d6568'),bn=[bond(),bond(),bond(),bond()];
    const home=i=>{const m=i>>1,[x,y]=Hp[m],r=i%2;if(all())return V(-1.68+i*.26,1.14,0);return V(x+(r?.15+st.t[m]*.3:0),y,0);},w4=[0,1,2,3].map(j=>{const [x,y]=WS[j>>1],s=j%2?1:-1;return V(x+s*.13,y-.12,.02);});
    const Hs=[0,1,2,3].map(i=>carry(g,'h'+i,`Hydrogen atom ${i+1}`,atom('#ffffff',HH),[['free',()=>home(i)],...w4.map((p,j)=>['w'+j,p])],id=>{if(id==='free')return false;const j=+id[1];if(st.at.includes(j))return false;st.at[i]=j;},{lock:()=>!all()||st.at[i]!==null,r:.12,tuck:1,quiet:i>0,verb:'Drag to oxygen'}));
    const g3=me(O[1],new T.TorusGeometry(.15,.014,6,24),HAND),hr=[1,3].map(i=>me(Hs[i].item,new T.TorusGeometry(.105,.013,6,24),HAND)),pull=(i,o,at,lab)=>({id:'b'+i,label:lab,kind:'pull',verb:'Pull apart',o,at:o,a:at(0),b:at(1),get:()=>st.t[i],set:t=>{if(st.b[i])return;st.t[i]=t;if(t>.97)st.b[i]=1;},end(){if(!st.b[i])st.t[i]=0;},nudge:1,spring:1,tuck:1,lock:()=>st.b[i]});
    const Hx=m=>t=>V(Hp[m][0]+.15+t*.3,Hp[m][1],0),Ox=t=>V(Op[0]+.11+t*.34,Op[1],0);
    const sc=screen(g,1.05,.8,.92,1.62,-.3);fixed(g,b=>b.box('m','#30383c',.06,.6,.05,.92,1.05,-.35));
    // the hydrogen tank
    const tx=1.62,ty=.82;pane(g,new T.CylinderGeometry(.2,.2,1.3,lo?14:30,1,true),tx,ty+.68,-.05,.25);fixed(g,b=>{for(const v of [0,1.33])b.cyl('metal','metal',.22,.22,.05,tx,ty+v,-.05);});const wh=wheel(g,1.35,1.0,.42,.62);post(g,1.35,.36,.98,.12);
    const bl=balls(g,26,.032),P=Array.from({length:26},(_,i)=>({x:Math.sin(i*2.4)*.14,y:.1+(i*.7549%1)*1.1,z:Math.cos(i*2.4)*.14,v:V(Math.sin(i*7),Math.cos(i*5),Math.sin(i*3)).multiplyScalar(.5)}));
    const energy=()=>{const f=(i,e)=>(st.b[i]?1:st.t[i])*e;return f(0,436)+f(1,436)+f(2,498)-463*made();};
    out.fuel={g,cam:()=>[V(0,1.9,4.0),V(0,1.36,0)],hands:[pull(0,Hs[1].item,Hx(0),'First H₂ molecule'),pull(1,Hs[3].item,Hx(1),'Second H₂ molecule'),pull(2,O[1],Ox,'O₂ molecule'),...Hs,wh.hand('cool','Cooler',d=>{const o=st.T;st.T=clamp(st.T-d*17,-253,20);return st.T===o?0:d;},{tuck:1,lock:()=>made()<4})],
      reset(){Object.assign(st,{b:[0,0,0],t:[0,0,0],at:[null,null,null,null],T:20,liq:0,E:0});TRAIL.length=0;},
      step(dt){const A=all();O.forEach((o,i)=>{const p=A?V(WS[i][0],WS[i][1],0):V(Op[0]+(i?.22+st.t[2]*.34:0)-.11,Op[1],0);dt>0?o.position.lerp(p,A?ease(dt,5):1):o.position.copy(p);});g3.visible=!st.b[2];hr[0].visible=!st.b[0]||A&&st.at[1]===null;hr[1].visible=!st.b[1]||A&&st.at[3]===null;
        const lk=(b,p,q,on)=>{b.visible=on;if(!on)return;b.position.lerpVectors(p,q,.5);b.scale.x=Math.max(.01,p.distanceTo(q));b.rotation.z=Math.atan2(q.y-p.y,q.x-p.x);};if(!A){lk(bn[0],home(0),home(1),!st.b[0]);lk(bn[1],home(2),home(3),!st.b[1]);lk(bn[2],O[0].position,O[1].position,!st.b[2]);bn[3].visible=false;}else for(let j=0;j<4;j++)lk(bn[j],O[j>>1].position,w4[j],st.at.includes(j));
        const e=energy();st.E=lerp(st.E,e,ease(dt,6));const pr=(st.b.reduce((a,b,i)=>a+(b||st.t[i]*.9),0))+made();if(!TRAIL.length||pr>TRAIL.at(-1)[0]+.04||Math.abs(e-TRAIL.at(-1)[1])>20&&pr>=TRAIL.at(-1)[0])TRAIL.push([pr,e]);while(TRAIL.length>1&&TRAIL.at(-1)[0]>pr+.01)TRAIL.pop();
        sc.draw((c,w,h)=>{const X=p=>w*.12+p/7.6*w*.84,Y=v=>h*.6-v/1500*h*.42;if(made()<4)sc.text('Energy',w*.05,h*.07,20,'#ffe3a1');c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.moveTo(w*.08,h*.12);c.lineTo(w*.08,h*.93);c.lineTo(w*.97,h*.93);c.stroke();c.setLineDash([6,6]);c.strokeStyle='rgba(255,255,255,.4)';c.beginPath();c.moveTo(X(0),Y(0));c.lineTo(X(7.4),Y(0));c.stroke();c.setLineDash([]);c.strokeStyle='#ffbe3d';c.lineWidth=5;c.beginPath();TRAIL.forEach(([p,v])=>c.lineTo(X(p),Y(v)));c.lineTo(X(pr),Y(st.E));c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(X(pr),Y(st.E),7,0,7);c.fill();sc.text(made()===4?'482 kJ given out overall':`${num(st.E)} kJ`,w*.95,h*.07,made()===4?17:20,'#fff','right');sc.text('Start',X(0)+4,Y(0)+14,15);},dt);
        st.liq=lerp(st.liq,st.T<=-252.5?1:0,ease(dt,1.6));const sp=Math.sqrt((st.T+273)/293);P.forEach((p,i)=>{if(dt>0&&st.liq<.5){p.x+=p.v.x*dt*sp;p.y+=p.v.y*dt*sp*1.6;p.z+=p.v.z*dt*sp;const r=Math.hypot(p.x,p.z);if(r>.16){const nx=p.x/r,nz=p.z/r,d=p.v.x*nx+p.v.z*nz;if(d>0){p.v.x-=2*d*nx;p.v.z-=2*d*nz;}p.x=nx*.16;p.z=nz*.16;}if(p.y<.06||p.y>1.28){p.y=clamp(p.y,.06,1.28);p.v.y=-p.v.y;}}
          const L=i%13,a=L<1?0:L<5?(L-1)*1.57:(L-5)*.785,R=L<1?0:L<5?.07:.145,w=performance.now()*.002+i;bl.set(i,tx+lerp(p.x,Math.cos(a+(i>12?.4:0))*R+Math.sin(w)*.008,st.liq),ty+lerp(p.y,.06+(i>12?.06:0)+Math.cos(w)*.006,st.liq),-.05+lerp(p.z,Math.sin(a+(i>12?.4:0))*R,st.liq),1,mixC('#ffffff','#8fd0ff',st.liq));});bl.done();},
      read:()=>[['Energy taken in',`${num(st.b[0]*436+st.b[1]*436+st.b[2]*498)} kJ`],['O–H bonds made',`${made()} of 4`],['Energy given out',`${num(made()*463)} kJ`],['Hydrogen tank',`${num(st.T)} °C, ${st.liq>.5?'liquid':'gas'}`]],
      done:[()=>all(),()=>made()===4,()=>st.liq>.9],
      tags:[[V(-1.52,2.14,0),()=>!st.b[0]?'H₂':''],[V(-1.52,1.61,0),()=>!st.b[1]?'H₂':''],[V(-.6,1.92,0),()=>!st.b[2]?'O₂':''],[V(-1.32,2.1,0),()=>made()===4?'H₂O':''],[V(-.42,2.1,0),()=>made()===4?'H₂O':''],[V(1.62,2.28,0),()=>st.liq>.5?'Liquid hydrogen':'Hydrogen gas'],[V(1.35,.72,.55),()=>made()<4?'':'Cooler']]};
  }

  { /* weigh yourself */
    const g=place('weigh'),WD=[['Earth',10,'#8fc7ea','#6fa65a'],['The Moon',1.6,'#05070d','#8d9094'],['Mars',3.7,'#d99a72','#b5623c']],st={a:0,w:0,seen:new Set(),n:0,y:0,v:0,top:0,N:0,peak:0},on=[0,0,0],M=()=>50+10*(on[0]+on[1]+on[2]),G=()=>WD[st.w][1];
    const back=flat(g,new T.CylinderGeometry(2.3,2.3,3.4,lo?20:44,1,true,Math.PI*.62,Math.PI*.76),'#8fc7ea',{side:T.BackSide},0,1.75,.2),ground=me(g,new T.CylinderGeometry(2.25,2.3,.05,lo?20:44),'#6fa65a',{rough:.95},0,.04,.2),stars=new T.Group();g.add(stars);
    fixed(stars,b=>{for(let i=0;i<50;i++){const a=Math.PI*(1.04+(i*.7549%1)*.68)-Math.PI/2+Math.PI,y=.7+(i*.5698%1)*2.6;b.sph('glow','white',.012+(i%3)*.006,Math.cos(a)*2.22,y,.2-Math.abs(Math.sin(a))*2.22);}b.sph('glow','#5aa7e8',.17,-.95,2.75,-1.75);b.sph('glow','#e9f2e4',.09,-.9,2.8,-1.62,[1.2,.5,1]);});
    fixed(g,b=>{for(let i=0;i<9;i++)b.sph('m','#8a8378',.1+(i%3)*.06,Math.cos(3.6+i*.3)*1.95,.06,.2+Math.sin(3.6+i*.3)*1.75,[1.3,.6,1]);b.box('m','#30383c',1.5,.1,1.0,0,.11,.1);b.box('m','#9fd6d0',1.42,.02,.92,0,.17,.1);b.box('metal','metal',.07,1.25,.07,-1.05,.7,-.2);});
    const sc=screen(g,.86,.52,-1.05,1.55,-.18,.25),me_=you(g,p=>{p.position.set(0,.18,0);p.scale.setScalar(.9);st.p=p;}),wh=wheel(g,1.25,1.1,.55,1.1);post(g,1.25,.46,1.08,.18);
    const box=()=>{const b=new T.Group();fixed(b,q=>{q.box('m',HAND,.26,.22,.26,0,0,0);q.box('m','#b97a00',.27,.03,.27,0,.05,0);});label(b,'10 kg',.2,.09,0,-.03,.133);return b;};
    const crates=[0,1,2].map(i=>carry(g,'c'+i,`10 kg box ${i+1}`,box(),[['floor',V(-1.35+i*.32,.18,1.2)],['scale',()=>V([.47,-.47,.47][i],.3+(i===2?.23:0)+0,.32)]],id=>{if(i===2&&id==='scale'&&!on[0])return false;if(i===0&&id==='floor'&&on[2])return false;on[i]=id==='scale'?1:0;},{r:.2,quiet:i>0})),jb=button(g,1.0,.06,1.15,1,GR);const aW=arrow(g,RD,.035);
    out.weigh={g,dressUp:me_,cam:()=>[V(0,1.95,4.9),V(0,1.2,0)],hands:[wh.hand('dial','World dial',d=>{st.a+=d;const w=((Math.round(st.a/1.6)%3)+3)%3;if(w!==st.w){st.w=w;st.N=0;}}),...crates,jb.hand('jump','Jump button',()=>{if(st.y<=0){st.v=2.6;st.y=.001;st.top=0;}},{quiet:0,lock:()=>st.y>0})],
      reset(){Object.assign(st,{a:0,w:0,n:0,y:0,v:0,top:0,N:0,seen:new Set(),peak:0});on.fill(0);},
      step(dt){if(st.y>0){st.v-=G()*dt;st.y+=st.v*dt;st.top=Math.max(st.top,st.y);if(st.y<=0){st.y=0;st.v=0;st.peak=st.top;}}if(st.p)st.p.position.y=.18+Math.max(0,st.y);jb.in(st.y>0);const F=st.y>0?(M()-50)*G():M()*G();st.N=lerp(st.N,F,ease(dt,8));if(Math.abs(st.N-M()*G())<1&&k.live(g))st.seen.add(st.w);
        const c=WD[st.w];back.material.color.lerp(kit.T&&new T.Color(c[2]),ease(dt,6));ground.material.color.lerp(new T.Color(c[3]),ease(dt,6));stars.visible=st.w===1;aW.up(-.52,1.2,.35,-M()*G()/800*1.02-.12);
        sc.draw((q,w,h)=>{sc.text(c[0],w/2,h*.17,24,'#ffe3a1','center');sc.text(`${num(st.N)} N`,w/2,h*.5,46,'#fff','center');sc.text(`g = ${G()} N/kg`,w/2,h*.84,22,'#fff','center');},dt);},
      read:()=>[['World',WD[st.w][0]],['Mass on the scales',`${M()} kg`],['Weight',st.y>0?'You are in the air':`${num(M()*G())} N`],['Last jump',st.peak?`${st.peak.toFixed(2)} m high`:'Not jumped yet']],
      done:[()=>st.seen.size===3,()=>st.w===1&&M()===80&&st.y<=0&&Math.abs(st.N-128)<1.5],
      tags:[[V(1.25,.74,.7),()=>'Earth, Moon, Mars'],[V(1.0,.34,1.35),()=>'Jump'],[V(-.98,.3,1.5),()=>'10 kg each'],[V(-.86,1.0,.35),()=>'Weight']]};
  }

  { /* heat shield */
    const g=place('shield'),MT=[['Aluminium','#c3cdd2',.34],['Steel','#7d8890',.11],['Silica tile','#2b2f31',.0011]],st={on:0,at:null,C:22,H:22,t:0,metal:0,good:0};table(g,3.3,1,.86,0,0,'#25444c');front(g,'shield',2.3,.42,.5);solidAt('shield',3.3,1,1.6);
    const y=1.5;fixed(g,b=>{b.box('m','#e4e2da',1.05,.06,.8,.5,y+.42,-.1);b.box('m','#e4e2da',1.05,.06,.8,.5,y-.42,-.1);b.box('m','#cfd3cf',1.0,.8,.04,.5,y,-.48);b.add('m','#e4e2da',new T.CylinderGeometry(.16,.45,.42,4,1,false,Math.PI/4),mat4(1.22,y,-.1,0,0,-Math.PI/2,[1,1,.9]));b.box('m','#30383c',.1,.24,.5,.2,1.0,-.1);b.box('m','#30383c',.1,.24,.5,.85,1.0,-.1);
      b.box('m','#2f5560',.34,.08,.36,.62,y-.22,-.12);b.box('m','#2f5560',.08,.4,.36,.8,y-.02,-.12);b.box('m','#4b5257',.26,.14,.3,.62,y-.33,-.12);
      for(const s of [-1,1])b.box('metal','metal',.12,.05,.74,-.12,y+s*.4,-.1);b.box('m','#30383c',.24,.7,.6,-1.42,1.21,-.1);for(let i=0;i<9;i++)b.cyl('metal','dark',.04,.05,.16,-1.26,y+(i/3|0)*.2-.2,-.1+(i%3-1)*.18,0,0,-Math.PI/2);});
    const plate=(c)=>{const q=new T.Group();fixed(q,b=>{b.box('m',c,.13,.72,.66,0,0,0);b.box('m',HAND,.14,.03,.68,0,.375,0);b.tor('m',HAND,.07,.016,0,.45,0);});q.face=flat(q,new T.PlaneGeometry(.64,.7).rotateY(-Math.PI/2),'#ff6a2a',{transparent:true,opacity:0},-.068,0,0);return q;},plates=MT.map(m=>plate(m[1])),lv=lever(g,-1.35,.92,.38,1),fl=[];
    for(let i=0;i<9;i++){const f=flat(g,new T.ConeGeometry(.075,.9,8,1,true).rotateZ(-Math.PI/2).translate(.45,0,0),i%2?'#ffb04a':'#ff7a2a',{transparent:true,opacity:.75,depthWrite:false},-1.18,y+(i/3|0)*.2-.2,-.1+(i%3-1)*.18);fl.push(f);}
    const tm=thermo(g,.32,y-.36,.1,.7);
    out.shield={g,cam:()=>[V(-.05,2.05,3.9),V(-.05,1.32,0)],hands:[...plates.map((p,i)=>carry(g,'m'+i,MT[i][0],p,[['rack',V(.62+i*.36,.92+.36,.72)],['slot',V(-.12,y,-.1)]],(id)=>{if(id==='slot'){if(st.at!==null&&st.at!==i){const o=out.shield.hands[st.at];o.now='rack';o.set=false;}st.at=i;}else if(st.at===i)st.at=null;},{lock:()=>st.on>.5,r:.26})),lv.hand('heat','Heater lever',()=>st.on,t=>{st.on=t;},{end(){st.on=st.on>.5?1:0;},nudge:1,lock:()=>st.at===null&&st.on<.5})],
      reset(){Object.assign(st,{on:0,at:null,C:22,H:22,t:0,metal:0,good:0});},
      step(dt){const h=st.on>.5&&st.at!==null;st.H=lerp(st.H,h?600:22,ease(dt,h?.9:2.2));if(h){st.t+=dt;st.C=Math.min(MT[st.at][2]>.2?420:st.C<400?400:400,st.C+(st.H-st.C)*MT[st.at][2]*.09*dt);if(st.at<2&&st.C>60)st.metal=1;if(st.at===2&&st.t>12&&st.C<30)st.good=1;}else{st.t=0;st.C=lerp(st.C,22,ease(dt,1.1));}
        lv.to(st.on);fl.forEach((f,i)=>{f.visible=h;f.scale.set(1+Math.sin(performance.now()*.03+i*2)*.12,1,1);});plates.forEach((p,i)=>p.face.material.opacity=st.at===i?clamp((st.H-250)/500,0,1)*.6:0);tm.to((st.C)/120);},
      read:()=>[['Shield',st.at===null?'None fitted':MT[st.at][0]],['Outside of the shield',`${num(Math.round(st.H/10)*10)} °C`],['Cabin',st.C>120?'Over 120 °C':`${num(st.C)} °C`],['Time in the heat',`${num(st.t)} s`]],
      done:[()=>st.metal,()=>st.good],
      tags:[[V(.5,2.08,0),()=>'Crew cabin'],[V(.62,.74,.8),()=>'Aluminium'],[V(1.02,.6,.8),()=>'Steel'],[V(1.42,.74,.8),()=>'Silica tile'],[V(-1.35,.74,.5),()=>st.at===null?'Fit a shield first':'Heater'],[V(-.42,2.08,0),()=>st.on>.5?'Keep going for 12 s':'']]};
  }

  { /* power in space */
    const g=place('solar'),SUN=.85,st={a:-1.1,orb:0,o:0,gas:0,q:0,water:0,best:0,done2:0};table(g,3.3,1,.8,0,0,'#25444c');front(g,'solar',2.3,.4,.5);solidAt('solar',3.3,1,2);
    const back=flat(g,new T.PlaneGeometry(3.2,1.7),'#070b18',{},0,1.85,-.45);fixed(g,b=>{b.box('m','#30383c',3.3,.06,.1,0,2.72,-.45);for(let i=0;i<46;i++)b.sph('glow','white',.006+(i%3)*.003,-1.55+(i*.7549%1)*3.1,1.05+(i*.5698%1)*1.6,-.435);});
    const sun=flat(g,new T.SphereGeometry(.2,20,14),'#ffd257',{},-1.35,2.3,.1),earth=new T.Group();g.add(earth);fixed(earth,b=>{b.sph('m','#2f7fc4',.3,0,0,0);b.sph('m','#5fa65a',.2,.08,.1,.14,[1,.8,.9]);b.sph('m','#5fa65a',.14,-.12,-.1,.2,[1.2,.7,.7]);b.tor('m','#e9f2f6',.29,.012,0,0,0,.4,1.4);});
    const sat=new T.Group();sat.position.set(.25,1.75,.05);g.add(sat);fixed(sat,b=>{b.box('m','#d9d2bd',.34,.4,.34,0,0,0);b.box('m','#c98a2e',.35,.1,.35,0,.08,0);b.cyl('metal','metal',.02,.02,.18,0,.28,0);b.add('m','white',new T.ConeGeometry(.12,.08,14,1,true),mat4(0,.36,0,0,Math.PI));b.cyl('metal','metal',.015,.015,1.5,0,0,0,0,0,Math.PI/2);});
    const wing=[-1,1].map(s=>{const w=new T.Group();w.position.x=s*.52;sat.add(w);fixed(w,b=>{b.box('m','#c9d1d4',.56,.5,.02,0,0,-.012);for(let i=0;i<4;i++)for(let j=0;j<3;j++)b.box('m','#1f3f8f',.125,.145,.012,-.2+i*.135,-.16+j*.16,.008);});return w;}),beam=[-.52,.52].map(()=>arrow(g,'#ffd257',.018));
    const wh=wheel(g,-1.35,1.02,.42,.85),lv=lever(g,-.45,.86,.32,1),gv=wheel(g,.5,1.02,.42,.85);post(g,-1.35,.34,1.0,.12);post(g,.5,.34,1.0,.12);
    fixed(g,b=>{b.box('m','#58979d',.42,.3,.3,1.0,.96,.2);b.cyl('m',BL,.02,.02,.32,.7,1.02,.2,0,0,Math.PI/2);b.cyl('m',RD,.02,.02,.32,.7,.92,.2,0,0,Math.PI/2);b.cyl('metal','metal',.015,.015,.2,1.3,.98,.2,0,0,Math.PI/2);});label(g,'Fuel cell',.36,.1,1.0,1.0,.355);pane(g,new T.CylinderGeometry(.09,.09,.26,20,1,true),1.42,.93,.2,.35);const wat=me(g,new T.CylinderGeometry(.08,.08,1,20).translate(0,.5,0),BL,{rough:.1},1.42,.81,.2),drop=me(g,new T.SphereGeometry(.018,8,6),BL,{},1.42,-9,.2);
    const meter=bar(g,1.5,1.25,-.2,.13,GR);fixed(g,b=>{b.box('m','#fff8e6',.2,1.12,.02,1.5,1.8,-.25);});
    const dark=()=>st.o>.85,P1=()=>dark()?0:10*Math.max(0,Math.cos(st.a-SUN))*(1-ss(.6,.85,st.o)),P2=()=>4*st.gas,lampE=earth;
    out.solar={g,cam:()=>[V(0,1.95,4.0),V(0,1.42,0)],hands:[wh.hand('panel','Panel wheel',d=>{st.a=clamp(st.a+d*.32,-1.5,1.5);}),lv.hand('orbit','Orbit lever',()=>st.orb,t=>{st.orb=t;},{end(){st.orb=st.orb>.5?1:0;},nudge:1,lock:()=>st.best<9.8&&st.orb<.5}),gv.hand('gas','Gas valve',d=>{const o=st.gas;st.gas=clamp(st.gas+d*.16,0,1);return st.gas===o?0:d;})],
      reset(){Object.assign(st,{a:-1.1,orb:0,o:0,gas:0,q:0,water:0,best:0,done2:0});},
      step(dt){st.o=lerp(st.o,st.orb,ease(dt,2.2));lv.to(st.orb);earth.position.set(lerp(-1.75,-.72,st.o),lerp(1.15,2.02,st.o),lerp(.0,.22,st.o));earth.scale.setScalar(lerp(.7,1.15,st.o));earth.rotation.y+=dt*.2;wing.forEach(w=>w.rotation.y=-st.a);
        if(!st.orb)st.best=Math.max(st.best,P1());if(st.orb&&dark()&&P2()>=3)st.done2+=dt;if(st.gas>.03){st.water=Math.min(1,st.water+dt*.05*st.gas);st.q=(st.q+dt*1.4*st.gas)%1;drop.position.y=lerp(1.0,.85,st.q);}else drop.position.y=-9;wat.scale.y=Math.max(.001,st.water*.2);
        const L=1-ss(.6,.85,st.o);[-.52,.52].forEach((x,i)=>{const p=V(.25+x,1.75,.1),d=p.clone().sub(sun.position),l=d.length(),n=L*(l-.62);n>.1?beam[i].aim(sun.position.x+d.x/l*.24,sun.position.y+d.y/l*.24,.3,Math.atan2(d.y,d.x),n):beam[i].visible=false;});meter.to((P1()+P2())/14*1.1,dt);},
      read:()=>[['Solar panels',`${f1(P1())} kW`],['Fuel cell',`${f1(P2())} kW`],['Total power',`${f1(P1()+P2())} kW`],['Water made',st.water>.01?`${num(st.water*500)} g`:'None yet']],
      done:[()=>st.best>=9.8,()=>st.done2>2],
      tags:[[V(-1.35,2.62,.1),()=>'Sun'],[V(-1.35,.68,.55),()=>'Turn the panels'],[V(-.45,.7,.55),()=>st.best<9.8?'':'Move behind the Earth'],[V(.5,.68,.55),()=>'Hydrogen and oxygen'],[V(1.42,.68,.4),()=>'Water'],[V(1.5,2.5,-.2),()=>'Power']]};
  }

  { /* space radio, inside the capsule */
    const g=place('radio'),y=.8,st={air:100,ring:0,sent:0,wave:-1,said:0,next:0};fixed(g,b=>{b.box('m','#30383c',1.5,.05,.5,0,y,.02);b.cyl('metal','metal',.2,.22,.03,0,y+.04,0);b.box('m','#30383c',.05,.16,.05,0,y+.12,0);b.tor('metal','metal',.075,.016,0,y+.28,0);b.cyl('m','#c98a2e',.03,.085,.1,0,y+.27,0);b.cyl('m','#c98a2e',.085,.09,.014,0,y+.215,0);b.sph('m','#c98a2e',.03,0,y+.32,0);
      b.box('m','#22292c',.24,.3,.14,-.52,y+.17,0);for(let i=0;i<4;i++)b.box('m','#5d6568',.16,.012,.01,-.52,y+.13+i*.03,.072);b.cyl('metal','metal',.008,.008,.34,-.6,y+.46,0);b.sph('m',RD,.016,-.6,y+.63,0);});
    pane(g,new T.CylinderGeometry(.18,.18,.36,lo?16:32,1,true),0,y+.22,0,.2);pane(g,new T.SphereGeometry(.18,lo?16:32,10,0,Math.PI*2,0,Math.PI/2),0,y+.4,0,.2);
    const air=gas(g,50,[-.15,.15,y+.07,y+.5,-.13,.13],'#8fd0ee',.013),ham=new T.Group();ham.position.set(.13,y+.34,0);g.add(ham);fixed(ham,b=>{b.cyl('metal','metal',.006,.006,.13,0,-.06,0);b.sph('metal','metal',.016,0,-.13,0);});const pm=pump(g,.46,y+.03,.08,.44),rb=button(g,-.3,y+.03,.17,.45,GR);
    const rings=Array.from({length:5},()=>{const m=flat(g,new T.TorusGeometry(1,.012,6,40),'#ffbe3d',{transparent:true,depthWrite:false},0,y+.27,.0);return m;}),wv=Array.from({length:4},()=>flat(g,new T.TorusGeometry(1,.02,6,30,Math.PI*.7).rotateZ(-Math.PI*.35),'#39d98a',{transparent:true,depthWrite:false},-.6,y+.63,.05)),lampR=flat(g,new T.SphereGeometry(.028,12,8),'#5a2a22',{},.62,y+.46,-.1);fixed(g,b=>{b.cyl('metal','metal',.008,.008,.3,.62,y+.28,-.1);b.box('m','#22292c',.2,.14,.12,.62,y+.1,-.1);});const loud=()=>clamp((st.air-1.5)/98.5,0,1)**.45;
    out.radio={g,cam:()=>[V(0,1.5,1.55),V(0,1.05,0)],hands:[pm.hand('pump','Vacuum pump',d=>{st.air=Math.max(.5,st.air*Math.exp(-.75*d));}),rb.hand('radio','Radio button',()=>{st.wave=0;},{lock:()=>st.wave>=0})],
      reset(){Object.assign(st,{air:100,ring:0,sent:0,wave:-1});},
      step(dt){st.ring+=dt;const live=k.live(g);ham.rotation.z=-.36+Math.abs(Math.sin(st.ring*14))*.34;if(live&&(st.next-=dt)<0){st.next=.24;k.tone?.(1240,.05*loud(),.2);}air.n(st.air*.5);air.step(dt);rings.forEach((m,i)=>{const u=(st.ring*.9+i/5)%1;m.scale.setScalar(.1+u*.48);m.material.opacity=(1-u)*.8*loud();m.visible=loud()>.02;});
        if(st.wave>=0){st.wave+=dt;if(st.wave>1&&st.wave-dt<=1){k.tone?.(660,.06,.3);if(st.air<5)st.sent=1;}if(st.wave>2.4)st.wave=-1;}wv.forEach((m,i)=>{const u=st.wave-i*.16;m.visible=u>0&&u<1.1;m.scale.setScalar(.06+u*1.2);m.material.opacity=1-u*.8;});lampR.material.color.set(st.wave>1?'#7dffb0':'#5a2a22');},
      read:()=>[['Air in the jar',st.air<1?'Less than 1%':`${num(st.air)}%`],['Loudness of the bell',loud()<.05?'Silent':`${num(loud()*100)}%`],['Radio message',st.wave>1?'Received':st.wave>=0?'Sending':st.sent?'Received in a vacuum':'Not sent']],
      done:[()=>loud()<.05,()=>st.sent],
      tags:[[V(0,y+.66,0),()=>loud()<.05?'The bell is still ringing':'Bell'],[V(-.55,y-.09,.2),()=>'Radio'],[V(.62,y+.62,-.1),()=>'Receiver'],[V(.46,y-.09,.24),()=>'Pumps the air out']]};
  }
  { /* Moon landing: a mini-game, not a station. A model lander on a mast, 120 m of height to 1.7 m of mast */
    const g=place('lander'),MW=3200,MM=2000,FM=8000,BURN=20,B=.86,U=1.7/120,yOf=h=>B+.3+h*U;solidAt('lander',2.5,.8,1.6);table(g,2.5,.8,B,0,0,'#25444c');k.plaque(g,'Moon landing',1.5,.3,[0,.45,.412],0,0,'#12444d','#ffffff');
    fixed(g,b=>{b.cyl('m','#a9adb0',.52,.56,.1,.25,B+.03,-.02);for(const [x,z,r] of [[.02,.1,.09],[.5,.14,.07],[.42,-.24,.11],[.08,-.2,.06]])b.tor('m','#8d9195',r,.018,x,B+.085,z,Math.PI/2);b.cyl('metal','metal',.02,.02,2.15,.25,B+1.1,-.34);for(let i=0;i<=6;i++)b.box('m','white',i%3?.07:.13,.014,.02,.25,yOf(i*20)-.13,-.31);});
    for(const h of [60,120])label(g,`${h} m`,.24,.09,.46,yOf(h)-.13,-.31);
    const ship=new T.Group();g.add(ship);fixed(ship,b=>{b.cyl('m','#d9a520',.15,.17,.11,0,.02,0,0,0,0,8);b.cyl('m','white',.09,.13,.12,0,.13,0,0,0,0,8);b.sph('m','#1d3a46',.045,0,.14,.1);b.cyl('metal','metal',.035,.055,.05,0,-.06,0);for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;b.cyl('metal','metal',.012,.012,.2,Math.cos(a)*.17,-.05,Math.sin(a)*.17,0,Math.sin(a)*.45,-Math.cos(a)*-.45);b.cyl('metal','metal',.035,.035,.014,Math.cos(a)*.21,-.135,Math.sin(a)*.21);}});
    const fl=flat(ship,new T.ConeGeometry(.05,.3,12).rotateX(Math.PI).translate(0,-.15,0),'#ffb52e',{transparent:true,opacity:.85},0,-.08,0),aT=arrow(g,GR,.026),aW=arrow(g,RD,.026),lv=lever(g,-.8,B+.06,.1,1.25),sc=screen(g,.62,.78,.92,B+.62,-.12,-.2,-.06,430);label(g,'Thrust',.4,.1,-.8,B+.015,.34,'#fff8e6','#12303a',-Math.PI/2);
    // each landing starts from a different height and speed
    const RUNS=[[80,4],[100,8],[120,3]],idle={h:60,v:0,f:.4,fuel:1,n:0,sum:0,say:'',wait:0,crash:0};let gm=null,q={...idle},t0=0;
    const begin=()=>{const [h,v]=RUNS[gm.n];Object.assign(gm,{h,v,f:0,fuel:1,wait:0,say:'',crash:0});};
    const play={hands:[lv.hand('thrust','Thrust lever',()=>gm?.f||0,t=>{if(gm)gm.f=Math.round(t*40)/40;},{lock:()=>!gm||!!gm.wait,nudge:.1})],
      start(){gm={...idle};q=gm;begin();},
      step(dt){if(!gm||gm.end)return;if(gm.wait){gm.wait+=dt;if(gm.wait>2.4){if(gm.n>=2)gm.end=1;else{gm.n++;begin();}}return;}
        if(gm.fuel<=0)gm.f=0;gm.fuel=Math.max(0,gm.fuel-gm.f*dt/BURN);const a=(MW-gm.f*FM)/MM;gm.v+=a*dt;gm.h=Math.min(125,gm.h-gm.v*dt);if(gm.h>=125)gm.v=Math.max(0,gm.v);
        if(gm.h<=0){gm.h=0;const safe=gm.v<=2.05,p=safe?Math.round(200+83*Math.min(1,gm.fuel/.6)+50*clamp(1-gm.v/2,0,1)):0;gm.sum+=p;gm.crash=safe?0:1;gm.f=0;gm.wait=.001;gm.say=safe?`Landed at ${f1(Math.max(0,gm.v))} m/s, +${p}`:`Too fast: ${f1(gm.v)} m/s`;k.tone?.(safe?880:180,.2,.35);}},
      result:()=>gm?.end?Math.min(1000,gm.sum):null,stop(){gm=null;q={...idle};},
      read:()=>gm?[['Landing',`${gm.n+1} of 3`],['Height',`${num(gm.h)} m`],['Speed',gm.v>=-.05?`${f1(Math.max(0,gm.v))} m/s down`:`${f1(-gm.v)} m/s up`],['Thrust',`${num(gm.f*FM)} N`],['Fuel',`${num(gm.fuel*100)}%`],['Points',num(gm.sum)]]:[],
      tags:[[V(0,0,0),()=>gm?gm.say||(gm.fuel<=0?'No fuel left':''):'',()=>V(-.3,yOf(q.h)+.34,0)],[V(0,0,0),()=>gm&&!gm.wait&&gm.f*FM>0?'Thrust':'',()=>V(-.24,yOf(q.h)+.1+q.f*.3,.1)],[V(0,0,0),()=>gm&&!gm.wait?'Weight 3200 N':'',()=>V(-.42,yOf(q.h)-.2,.1)]]};
    out.lander={g,play,cam:()=>[V(0,2.0,4.0),V(.08,1.72,0)],hands:[],reset(){},
      step(dt){t0+=dt;const y=yOf(q.h)+(gm?0:Math.sin(t0*.8)*.12);ship.position.set(.25,y-.16,0);ship.rotation.z=lerp(ship.rotation.z,q.crash?.5:0,ease(dt,7));fl.visible=q.f>.01;fl.scale.set(1,.3+q.f*(.95+.1*Math.sin(t0*50)),1);lv.to(q.f);
        aT.up(.0,y-.02,.1,gm&&!q.wait?q.f*.75:0);aW.up(.0,y-.02,.1,gm&&!q.wait?-.3:0);
        sc.draw((c,w,h)=>{const v=q.v,ok=v<=2;sc.text('Speed, m/s',w*.08,h*.09,27,'#ffe3a1');sc.text(f1(Math.max(0,v)),w*.08,h*.24,66,ok?'#7dffb0':'#ff9b8a');sc.text('Height, m',w*.08,h*.42,27,'#ffe3a1');sc.text(num(q.h),w*.08,h*.56,58,'#fff');sc.text('Fuel',w*.08,h*.73,27,'#ffe3a1');c.fillStyle='rgba(255,255,255,.2)';c.fillRect(w*.08,h*.81,w*.84,h*.1);c.fillStyle=q.fuel>.2?'#ffbe3d':'#ff7a66';c.fillRect(w*.08,h*.81,w*.84*q.fuel,h*.1);},dt);},
      read:()=>[],done:[],tags:[]};
  }
  return out;
}
