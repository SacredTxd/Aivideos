// The twelve Deep sea hall exhibits. See rigs-plane.js for what a rig returns.
import {SPOTS} from './places.js';
import {foodChain} from './rigs-grounds.js';
export function seaRigs(kit){
  const {T,S,k,kc,mk,mat4,clamp,lerp,ss,lo,V,place,me,flat,fixed,pane,hit,arrow,gas,balls,crank,wheel,pump,lever,button,carry,pad,table,screen,thermo,bar,label,f1,num,ease,you,front,post,tank,fishy,subby,mixC,ramp,GR,RD,BL,HAND}=kit,out={},C1='#1f4a55';
  const solidAt=(id,w,d,h)=>{const [x,y,z]=SPOTS[id].at;k.solid(x-w/2,x+w/2,z-d/2,z+d/2,y,y+h);},clock=()=>performance.now()/1000;

  { /* depth gauge */
    const g=place('gauge'),st={u:0,s2:0,s1:0},B0=.62,H=1.95,D=()=>2000*st.u**3,PL=()=>D()*10.25,Y=u=>B0+H-.2-u*(H-.45);fixed(g,b=>{b.box('m',C1,2.9,.56,.9,0,.28,0);b.box('metal','metal',2.94,.04,.94,0,.58,0);});front(g,'gauge',2.7,.32,.45);solidAt('gauge',2.9,.9,2.5);
    tank(g,1.0,H,.5,-.35,B0,-.1,'#3a90a8',.22);const col=flat(g,new T.PlaneGeometry(.34,1),'#8fe8ff',{transparent:true,opacity:.4},-.35,1,.02),s=new T.Group();g.add(s);fixed(s,b=>subby(b,0,0,0,1));const wire=me(g,new T.CylinderGeometry(.007,.007,1,6).translate(0,-.5,0),'dark',{},-.35,B0+H+.16,-.1);
    fixed(g,b=>{b.cyl('metal','metal',.05,.05,.16,-.35,B0+H+.16,-.1,0,Math.PI/2);b.box('m','#30383c',1.35,.07,.07,.15,B0+H+.26,-.1);b.box('m','#30383c',.08,H+.3,.08,.86,B0+H/2+.12,-.1);b.box('m','#fff8e6',.36,H,.03,-1.08,B0+H/2,-.1);for(const d of [0,10,100,500,1000,2000])b.box('m','dark',.12,.012,.01,-.95,Y(Math.cbrt(d/2000)),-.08);});for(const d of [0,10,100,500,1000,2000])label(g,`${num(d)} m`,.22,.09,-1.13,Y(Math.cbrt(d/2000)),-.075);
    const cr=crank(g,1.05,1.1,.25,1),sc=screen(g,.62,.62,.98,1.85,.0,-.15);post(g,1.05,.14,1.1,.18);
    out.gauge={g,cam:()=>[V(0,1.75,3.85),V(0,1.32,0)],hands:[cr.hand('winch','Winch',d=>{const o=st.u;st.u=clamp(st.u+d*.02,0,1);return st.u===o?0:d;})],
      reset(){Object.assign(st,{u:0,s2:0,s1:0});},
      step(dt){const y=Y(st.u);s.position.set(-.35,y,-.05);wire.scale.y=Math.max(.01,B0+H+.16-y-.2);const top=Y(0)+.12,bot=y+.2;col.visible=top-bot>.02;col.scale.y=Math.max(.01,top-bot);col.position.y=(top+bot)/2;const d=D();st.s2=Math.abs(d-9.9)<1?st.s2+dt:0;st.s1=Math.abs(d-1000)<26?st.s1+dt:0;if(st.s2>.5)st.d2=1;if(st.s1>.5)st.d1=1;if(!st.u)st.d1=st.d2=0;
        sc.draw((c,w,h)=>{const a=lerp(-2.3,2.3,Math.cbrt((101.3+PL())/20700));c.strokeStyle='#fff';c.lineWidth=7;c.beginPath();c.arc(w/2,h*.46,h*.33,-Math.PI/2-2.3,-Math.PI/2+2.3);c.stroke();c.strokeStyle='#ffbe3d';c.lineWidth=6;c.beginPath();c.moveTo(w/2,h*.46);c.lineTo(w/2+Math.sin(a)*h*.28,h*.46-Math.cos(a)*h*.28);c.stroke();sc.text(`${num(Math.round(101.3+PL()))} kPa`,w/2,h*.82,24,'#fff','center');sc.text('Total pressure',w/2,h*.94,14,'#ffe3a1','center');},dt);},
      read:()=>[['Depth',D()<30?`${f1(D())} m`:`${num(D())} m`],['Atmosphere','101 kPa'],['Water adds',`${num(PL())} kPa`],['Total pressure',`${num(101.3+PL())} kPa`]],
      done:[()=>st.d2,()=>st.d1],
      tags:[[V(1.05,.78,.5),()=>'Winch: turn to go down'],[V(),()=>st.u>.12?'Water above':'',()=>V(-.35,lerp(Y(0),Y(st.u),.5)+.1,.1)]]};
  }

  { /* hull */
    const g=place('hull'),st={p:0,v:0,dent:0,q:0},y=1.45;table(g,3.3,1,.86,0,0,C1);front(g,'hull',2.5,.42,.5);solidAt('hull',3.3,1,1.6);tank(g,2.5,1.1,.8,-.32,.9,-.05,'#2f7f95',.24);
    const bg=new T.BoxGeometry(.62,.62,.5,lo?6:12,lo?6:12,lo?5:10),p0=bg.attributes.position.array.slice(),bx=me(g,bg,'yellow',{rough:.4,flatShading:lo},-.98,y,-.05),rd=me(g,new T.SphereGeometry(.36,lo?14:36,lo?10:24),'yellow',{rough:.35},.35,y,-.05);
    fixed(g,b=>{for(const x of [-.98,.35]){b.tor('metal','metal',.12,.025,x,y,x<0?.215:.29);b.sph('m','#1d3a46',.11,x,y,x<0?.2:.28,[1,1,.35]);}b.cyl('metal','metal',.03,.03,.3,1.1,1.1,.1,0,0,Math.PI/2);});const port=[-.98];
    const pm=pump(g,1.32,.86,.2,.95),rel=button(g,.98,.86,.36,.72,GR),ar=[[-1.42,0,0],[-.54,0,1],[-.98,.44,2],[-.98,-.44,3],[-.09,0,0],[.79,0,1],[.35,.46,2],[.35,-.46,3]].map(a=>[a,arrow(g,RD,.024)]);const F=()=>st.p*10250*.03;
    out.hull={g,cam:()=>[V(0,1.95,3.7),V(0,1.32,0)],hands:[pm.hand('pump','Pressure pump',d=>{st.v=0;st.p=Math.min(1000,st.p+d*95);}),rel.hand('release','Release valve',()=>{st.v=1;},{quiet:1,lock:()=>st.p<=0})],
      reset(){Object.assign(st,{p:0,v:0,dent:0,q:0});},
      step(dt){if(st.v){st.p=Math.max(0,st.p-900*dt);if(!st.p)st.v=0;}rel.in(st.v);st.dent=Math.max(st.dent,ss(380,760,st.p));if(Math.abs(st.q-st.dent)>.003||st.q===0&&!st.dent&&st.z!==0){st.q=lerp(st.q,st.dent,ease(dt||.02,9));if(!st.dent)st.q=0;st.z=st.q;const a=bg.attributes.position;for(let i=0;i<a.count;i++){const x=p0[i*3]/.31,v=p0[i*3+1]/.31,z=p0[i*3+2]/.25,c=q=>1-q*q,k1=st.q*.17;a.setXYZ(i,p0[i*3]*(1-k1*2.4*Math.max(0,c(v)*.8+c(z)*.2)*Math.abs(x)),p0[i*3+1]*(1-k1*2.4*Math.max(0,c(x)*.8+c(z)*.2)*Math.abs(v)),p0[i*3+2]*(1-k1*.5*c(x)*c(v)*(z<0?1:.2)));}a.needsUpdate=true;bg.computeVertexNormals();}
        const l=.05+st.p/1000*.24;ar.forEach(([[x,v,k1],a],i)=>{const x0=i<4&&k1<2?x:x;if(st.p<20){a.visible=false;return;}k1===0?a.put(x-l+.04,y+v,.32,l):k1===1?a.put(x+l-.04,y+v,.32,-l):k1===2?a.up(x,y+v+l-.04,.32,-l):a.up(x,y+v-l+.04,.32,l);});},
      read:()=>[['Same as a depth of',`${num(st.p)} m`],['Water adds',`${num(Math.round(st.p*10.25/10)*10)} kPa`],['Porthole area','0.03 m²'],['Force on the porthole',`${num(Math.round(F()/1000)*1000)} N`]],
      done:[()=>st.dent>.6,()=>st.p>=1000],
      tags:[[V(-.98,.98,.42),()=>st.dent>.6?'The flat sides bent inwards':'Box hull'],[V(.35,.98,.42),()=>st.p>=1000?'Still round':'Round hull'],[V(1.36,.7,.5),()=>'Raises the pressure'],[V(.94,.6,.5),()=>st.p>0?'Release':'']]};
  }

  { /* sonar */
    const g=place('sonar'),st={x:.12,tx:.12,on:0,t:0,D:0,last:0,seen:0,deep:0},M=[],SV=1500,dep=x=>x>.7&&x<.8?3000:x>=.8?lerp(3000,1650,ss(.8,.9,x)):x>.6?lerp(1350,3000,ss(.6,.7,x)):1200+450*Math.sin(x*11)*(1-ss(.4,.6,x))+150*ss(.4,.6,x);table(g,2.7,.85,.86,0,0,C1);front(g,'sonar',2.5,.42,.425);solidAt('sonar',2.7,.85,1.6);
    const sc=screen(g,2.3,1.05,0,1.62,-.2,0,-.06),wh=wheel(g,-.85,1.12,.34,.95),bt=button(g,.75,.86,.18,1.2,RD);post(g,-.85,.24,1.1,.16);
    // Find the seabed: read the echo time, work out the depth, set it with the wheel and drop a marker
    let gm=null;const db=button(g,.28,.86,.18,1.2,HAND),near25=v=>Math.round(v/25)*25;db.h.visible=false;
    const sound=()=>{const old=gm.D;do gm.D=75*(7+Math.floor(Math.random()*30));while(Math.abs(gm.D-old)<300);Object.assign(gm,{ph:'ready',e:0,x:.14+gm.n*.18});};
    const play={cam:()=>[V(0,1.85,3.45),V(0,1.35,0)],
      hands:[bt.hand('ping','Ping',()=>{gm.ph='wait';gm.e=0;k.tone?.(950,.09,.35);},{lock:()=>gm?.ph!=='ready'}),wh.hand('depth','Depth wheel',d=>{gm.raw=clamp(gm.raw+d*125,0,3300);},{lock:()=>!gm||gm.ph==='shown'}),db.hand('drop','Drop',()=>{const err=Math.abs(near25(gm.raw)-gm.D),near=Math.max(0,1-err/600);gm.pts=Math.round(150*near+(err<=50?50*clamp((25-gm.s)/15,0,1):0));gm.sum+=gm.pts;gm.marks.push([gm.x,gm.D]);gm.ph='shown';gm.s=0;k.tone?.(err<=50?880:300,.12,.35);},{lock:()=>gm?.ph!=='set'})],
      start(){gm={n:0,sum:0,raw:0,D:0,s:0,marks:[],pts:0,end:0};db.h.visible=true;sound();},
      step(dt){if(!gm)return;bt.in(gm.ph==='wait');db.in(gm.ph==='shown');if(gm.ph==='wait'){gm.e+=dt;const T_=2*gm.D/SV;if(gm.e>=T_){gm.e=T_;gm.ph='set';gm.s=0;k.tone?.(760,.06,.4);}}else if(gm.ph==='set')gm.s+=dt;else if(gm.ph==='shown'){gm.s+=dt;if(gm.s>2.6&&!gm.end){if(++gm.n>=5){gm.n=4;gm.end=1;}else sound();}}},
      result:()=>gm?.end?gm.sum:null,stop(){gm=null;db.h.visible=false;},
      read:()=>gm?[['Sounding',`${gm.n+1} of 5`],['Echo time',gm.ph==='ready'?'Press Ping':`${f1(gm.e)} s${gm.ph==='wait'?' so far':''}`],['Your depth',`${num(near25(gm.raw))} m`],['Points',num(gm.sum)]]:[],
      tags:[[V(-.85,.76,.5),()=>'Set depth'],[V(.75,.72,.44),()=>'Ping'],[V(.28,.72,.44),()=>'Drop']]};
    const drawGame=(c,w,h)=>{const X=x=>x*w,Yd=d=>h*.13+d/3400*h*.83,x=X(gm.x),y=Yd(near25(gm.raw));c.fillStyle='#8fc7dd';c.fillRect(0,0,w,h*.13);for(const d of [1000,2000,3000]){c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1.5;c.beginPath();c.moveTo(0,Yd(d));c.lineTo(w,Yd(d));c.stroke();sc.text(`${d} m`,w-8,Yd(d)-11,15,'rgba(255,255,255,.75)','right');}
      c.fillStyle='#ffbe3d';gm.marks.forEach(([a,d])=>c.fillRect(X(a)-34,Yd(d),68,7));c.strokeStyle='#ffffff';c.lineWidth=3;c.beginPath();c.moveTo(x,h*.14);c.lineTo(x,y);c.stroke();c.fillStyle='#7dffb0';c.beginPath();c.moveTo(x-13,y-13);c.lineTo(x+13,y-13);c.lineTo(x,y+3);c.fill();
      c.fillStyle='#d8452f';c.beginPath();c.moveTo(x-26,h*.075);c.lineTo(x+26,h*.075);c.lineTo(x+17,h*.145);c.lineTo(x-17,h*.145);c.fill();if(gm.ph==='wait'){c.strokeStyle='#fff';c.lineWidth=4;const r=14+(gm.e*30)%34;c.beginPath();c.arc(x,h*.15,r,.5,Math.PI-.5);c.stroke();}
      const t=gm.ph==='ready'?'Press Ping':gm.ph==='wait'?`Listening ${gm.e.toFixed(1)} s`:gm.ph==='set'?`Echo after ${gm.e.toFixed(1)} s`:`Seabed at ${num(gm.D)} m, +${gm.pts}`;sc.text(t,w*.97,h*.95,26,'#ffe3a1','right');};
    out.sonar={g,play,cam:()=>[V(0,1.85,3.45),V(0,1.35,0)],hands:[wh.hand('steer','Steering wheel',d=>{st.tx=clamp(st.tx+d*.035,.04,.96);},{lock:()=>st.on}),bt.hand('ping','Ping button',()=>{st.on=1;st.t=0;st.D=dep(st.x);k.tone?.(950,.09,.35);},{lock:()=>st.on})],
      reset(){Object.assign(st,{x:.12,tx:.12,on:0,t:0,last:0,seen:0,deep:0});M.length=0;},
      step(dt){if(!st.on)st.x=lerp(st.x,st.tx,ease(dt,8));bt.in(st.on);if(st.on){st.t+=dt;const T_=2*st.D/SV;if(st.t>=T_){st.t=T_;st.on=0;st.last=T_;st.seen=1;if(st.D>=2995)st.deep=1;const i=M.findIndex(m=>Math.abs(m[0]-st.x)<.012);if(i>=0)M.splice(i,1);M.push([st.x,st.D]);k.tone?.(760,.06,.4);}}
        sc.draw((c,w,h)=>{if(gm)return drawGame(c,w,h);const X=x=>x*w,Yd=d=>h*.13+d/3400*h*.83;c.fillStyle='#8fc7dd';c.fillRect(0,0,w,h*.13);c.fillStyle='#ffbe3d';M.forEach(([x,d])=>{c.fillRect(X(x)-13,Yd(d),26,6);});M.slice().sort((a,b)=>a[0]-b[0]).forEach((m,i,a)=>{if(i){c.strokeStyle='rgba(255,190,61,.45)';c.lineWidth=3;c.beginPath();c.moveTo(X(a[i-1][0]),Yd(a[i-1][1])+3);c.lineTo(X(m[0]),Yd(m[1])+3);c.stroke();}});for(const d of [1000,2000,3000]){c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1.5;c.beginPath();c.moveTo(0,Yd(d));c.lineTo(w,Yd(d));c.stroke();sc.text(`${d} m`,w-8,Yd(d)-11,15,'rgba(255,255,255,.75)','right');}
          c.fillStyle='#d8452f';c.beginPath();c.moveTo(X(st.x)-26,h*.075);c.lineTo(X(st.x)+26,h*.075);c.lineTo(X(st.x)+17,h*.145);c.lineTo(X(st.x)-17,h*.145);c.fill();if(st.on){const u=st.t*SV,dn=u<st.D,y=Yd(dn?u:2*st.D-u);c.strokeStyle=dn?'#ffffff':'#7dffb0';c.lineWidth=5;c.beginPath();dn?c.arc(X(st.x),y-16,24,.6,Math.PI-.6):c.arc(X(st.x),y+16,24,Math.PI+.6,-.6);c.stroke();}
          sc.text(`${st.on?st.t.toFixed(1):st.last?st.last.toFixed(1):'0.0'} s`,w*.3,h*.93,30,'#fff');sc.text(st.on?st.t*SV<st.D?'Pulse going down':'Echo coming back':st.last?'Echo received':'Press to send a ping',w*.47,h*.935,17,'#ffe3a1');},dt);},
      read:()=>[['Echo time',st.on?`${f1(st.t)} s so far`:st.last?`${st.last.toFixed(1)} s`:'No ping yet'],['Speed of sound','1500 m/s'],['Depth',st.last&&!st.on?`1500 × ${st.last.toFixed(1)} ÷ 2 = ${num(Math.round(1500*+st.last.toFixed(1)/2))} m`:'Send a ping to find out']],
      done:[()=>st.seen,()=>st.deep],
      tags:[[V(-.85,.76,.5),()=>'Steer'],[V(.75,.72,.44),()=>'Ping']]};
  }

  { /* ballast */
    const g=place('ballast'),st={w:.2,y:1,v:0,hold:0,sunk:0,ok:0},B0=.62,H=1.9,LO=B0+.2,HI=B0+H-.3,mid=(LO+HI)/2;fixed(g,b=>{b.box('m',C1,3.2,.56,1.0,0,.28,0);b.box('metal','metal',3.24,.04,1.04,0,.58,0);});front(g,'ballast',2.5,.32,.5);solidAt('ballast',3.2,1,2.5);tank(g,1.9,H,.7,-.1,B0,-.05,'#3f9fb4',.2);
    const band=new T.Group();band.position.y=mid;g.add(band);fixed(band,b=>{for(const s of [-1,1])b.box('glow','#ffd257',1.8,.018,.012,-.1,s*.24,.3);});
    // Hold the depth: stay between the lines, which move every 12 seconds
    let gm=null;const gb=new T.Group();gb.visible=false;g.add(gb);fixed(gb,b=>{for(const s of [-1,1])b.box('glow','#52f09a',1.84,.03,.014,-.1,s*.24,.31);});
    const aim=()=>{const o=gm.y;do gm.y=lerp(LO+.12,HI-.12,Math.random());while(Math.abs(gm.y-o)<.35);};
    const play={start(){gm={t:0,on:0,k:0,y:HI,end:0};band.visible=false;gb.visible=true;aim();gb.position.y=gm.y;},
      step(dt){if(!gm||gm.end)return;gm.t+=dt;if(Math.floor(gm.t/12)>gm.k&&gm.t<60){gm.k++;aim();k.tone?.(700,.08,.3);}gb.position.y=lerp(gb.position.y,gm.y,1-Math.exp(-dt*3));gm.in=Math.abs(st.y-gb.position.y)<.24;if(gm.in)gm.on+=dt;if(gm.t>=60)gm.end=1;},
      result:()=>gm?.end?Math.min(1000,Math.round(gm.on/60*1000)):null,stop(){gm=null;band.visible=true;gb.visible=false;},
      read:()=>gm?[['Time left',`${Math.max(0,Math.ceil(60-gm.t))} s`],['Points',num(gm.on/60*1000)],['Water in the tanks',`${num(st.w*100)}%`],['Submarine',gm.in?'Between the lines':st.y>gb.position.y?'Too high':'Too low']]:[],
      tags:[[V(-1.35,.72,.7),()=>'Water in'],[V(1.28,.42,.55),()=>'Air in'],[V(0,0,0),()=>gm?gm.in?'In the zone':'Go here':'',()=>V(1.02,gb.position.y,.3)]]};
    fixed(g,b=>{for(let i=0;i<9;i++)b.sph('m','#c9b583',.12+(i%3)*.05,-.95+i*.21,B0+.04,-.1+(i%2)*.12,[1.4,.4,1]);});
    const s=new T.Group();g.add(s);fixed(s,b=>{subby(b,0,0,0,1.55);});const tk=[-1,1].map(q=>{pane(s,new T.BoxGeometry(.2,.2,.05),q*.2,-.02,.24,.35,'#dff1fb');return me(s,new T.BoxGeometry(.18,1,.045).translate(0,.5,0),BL,{},q*.2,-.11,.24);});
    const wh=wheel(g,-1.35,1.05,.4,.95),pm=pump(g,1.28,.6,.25,.95),aU=arrow(g,GR,.035),aW=arrow(g,RD,.035),bub=balls(g,16,.03);post(g,-1.35,.3,1.05,.16);let puff=0;
    out.ballast={g,play,cam:()=>[V(0,1.75,3.8),V(0,1.34,0)],hands:[wh.hand('valve','Water valve',d=>{if(d<=0)return 0;const o=st.w;st.w=Math.min(1,st.w+d*.045);return st.w===o?0:d;}),pm.hand('air','Air pump',d=>{st.w=Math.max(0,st.w-d*.11);puff=1;})],
      reset(){Object.assign(st,{w:.2,y:HI,v:0,hold:0,sunk:0,ok:0});},
      step(dt){let n=.5-st.w;if(Math.abs(n)<.03)n=0;st.v+=(n*2.6-st.v*2.1)*dt;st.y+=st.v*dt;if(st.y<LO){st.y=LO;st.v=Math.max(0,st.v);}if(st.y>HI){st.y=HI;st.v=Math.min(0,st.v);}if(st.y<=LO+.01)st.sunk=1;st.hold=Math.abs(st.y-mid)<.24?st.hold+dt:0;if(st.hold>=4&&st.sunk)st.ok=1;s.position.set(-.1,st.y,-.05);tk.forEach(t=>t.scale.y=Math.max(.002,st.w*.18));
        aU.up(-.1,st.y+.32,.3,.36);aW.up(-.1,st.y-.2,.3,-(.36-(.5-st.w)*.3));puff=Math.max(0,puff-dt*.8);for(let i=0;i<16;i++){const u=(clock()*.7+i/16)%1;bub.set(i,-.1+(i%2?.31:-.31)+Math.sin(i*3+u*6)*.04,st.y-.12+u*(B0+H-st.y),.1,puff>.05&&u<.9?1:.001,'#e9fbff');}bub.done();},
      read:()=>[['Water in the tanks',`${num(st.w*100)}%`],['Weight',`${num(2e6-(.5-st.w)*1e5)} N`],['Upward force','2 000 000 N'],['Submarine',Math.abs(st.v)<.012?st.y<=LO+.01?'Resting on the seabed':st.y>=HI-.01?'At the surface':'Hovering':st.v<0?'Sinking':'Rising']],
      done:[()=>st.sunk,()=>st.ok],
      tags:[[V(-1.35,.74,.55),()=>'Lets water in'],[V(1.28,.46,.5),()=>'Blows water out'],[V(.98,mid,.2),()=>st.hold>0&&st.sunk&&!st.ok?`Hold for ${Math.max(0,4-st.hold).toFixed(1)} s`:''],[V(),()=>'Upthrust',()=>V(.26,st.y+.58,.3)],[V(),()=>'Weight',()=>V(.22,st.y-.42,.3)]]};
  }

  { /* coral */
    const g=place('coral'),st={T:0,q:0,a:1,h:1,t:0,white:0,back:0},B0=.86,H=1.3;table(g,3.1,1,.82,0,0,C1);front(g,'coral',2.3,.4,.5);solidAt('coral',3.1,1,2);tank(g,2.1,H,.8,-.35,B0,-.05,'#58b8c4',.18);
    const cm=mk({color:'#ffffff',rough:.8}),coral=new T.Group();g.add(coral);const b=new kit.Batch(),dots=[];const branch=(x,y,z,a,t,l,r,n)=>{const x2=x+Math.sin(a)*l,y2=y+Math.cos(a)*l,z2=z+Math.sin(t)*l*.3;b.cyl('m','white',r*.72,r,l,(x+x2)/2,(y+y2)/2,(z+z2)/2,0,Math.sin(t)*.3,-a,lo?6:10);b.sph('m','white',r*.74,x2,y2,z2);for(let i=0;i<3;i++){const u=(i+.5)/3,s=i%2?1:-1;dots.push([lerp(x,x2,u)+s*r*.5,lerp(y,y2,u),lerp(z,z2,u)+r*.86]);}if(n>0)for(const s of [-1,1])branch(x2,y2,z2,a+s*(.42+.1*n),t+s,l*.74,r*.74,n-1);};
    [[-.95,.0,0],[-.35,-.12,.6],[.25,.02,1.4]].forEach(([x,z,t],i)=>branch(x,B0+.08,z,0,t,.27+(i===1?.05:0),.075,2));const cg=me(coral,b.geo('m'),'#ffffff',{rough:.8});fixed(g,q=>{for(let i=0;i<8;i++)q.sph('m',i%2?'#b7a889':'#9f9276',.17+(i%3)*.04,-1.2+i*.24,B0+.04,-.08+(i%2)*.14,[1.3,.5,1]);});const al=balls(g,dots.length,.017);
    const tm=thermo(g,.95,.86,.05,1.2),wh=wheel(g,1.3,1.1,.42,1);post(g,1.3,.32,1.1,.16);const neu=button(g,.95,.82,.4,.7,'#ffffff'),fsh=new T.Group();g.add(fsh);fixed(fsh,q=>fishy(q,'#ffb52e',0,0,0,.7,'#e2851e'));
    out.coral={g,cam:()=>[V(0,1.9,3.6),V(0,1.36,0)],hands:[wh.hand('heat','Water heater',d=>{const o=st.q;st.q=clamp(st.q+d*.32,0,3);st.T=Math.round(st.q*10)/10;return st.q===o?0:d;}),neu.hand('new','New coral',()=>{Object.assign(st,{a:1,h:1,t:0,white:0,T:0,q:0});},{lock:()=>st.h>0,verb:'New coral'})],
      reset(){Object.assign(st,{T:0,q:0,a:1,h:1,t:0,white:0,back:0});},
      step(dt){if(st.h>0){if(st.T>=1){st.t+=dt*1.1;st.a=Math.max(0,st.a-dt*.1*st.T);}else{st.t=0;st.a=Math.min(1,st.a+dt*.12);}if(st.a<.12)st.h=Math.max(0,st.h-dt/24);else if(st.T<1)st.h=Math.min(1,st.h+dt*.1);if(st.a<.06)st.white=1;if(st.white&&st.a>.9)st.back=1;}
        cg.material.color.set(st.h<=0?'#8f8d7c':mixC('#fbf8f2','#c07a45',st.a));dots.forEach((p,i)=>{const r=((i*.7549)%1),out_=clamp((r-st.a)*6,0,1);al.set(i,p[0]+Math.sin(i)*out_*.2,p[1]+out_*.5,p[2]+out_*.1,st.h>0&&out_<1?1:.001,'#5f8a2f');});al.done();tm.to(.25+st.T/3*.6);neu.in(st.h>0);const w=clock()*.5;fsh.position.set(-.35+Math.sin(w)*.8,B0+1.05,.05);fsh.rotation.y=Math.cos(w)>0?0:Math.PI;fsh.visible=st.h>.3;},
      read:()=>[['Above the usual summer high',`${f1(st.T)} °C`],['Weeks too warm',num(st.t)],['Algae in the coral',`${num(st.a*100)}%`],['Coral',st.h<=0?'Starved':st.a<.12?`Bleached, ${num(st.h*100)}% of its food left`:st.a<.7?'Losing colour':'Healthy']],
      done:[()=>st.white,()=>st.back],
      tags:[[V(1.32,.8,.6),()=>'Heater'],[V(-.35,2.3,.2),()=>st.h<=0?'Too late: the coral has starved':st.a<.12?'Bleached but still alive':st.T>=1&&st.a<.8?'The coral is pushing out its algae':''],[V(.95,.68,.6),()=>st.h<=0?'New coral':'']]};
  }

  { /* seagrass */
    const g=place('seagrass'),st={u:.02,lamp:0,far:0,ok:0,b:0},B0=.62,H=1.95,D=()=>st.u*80,SUNL=d=>Math.exp(-d/13),I=()=>Math.max(SUNL(D()),st.lamp?.75:0),R=i=>i/(i+.16)*1.16;fixed(g,b=>{b.box('m',C1,3.1,.56,.95,0,.28,0);b.box('metal','metal',3.14,.04,.99,0,.58,0);});front(g,'seagrass',2.8,.32,.475);solidAt('seagrass',3.1,.95,2.5);
    tank(g,1.15,H,.62,-.72,B0,-.08,'#ffffff',.06);{const m=new T.PlaneGeometry(1.13,H,1,12),c=[],a=new T.Color();for(let i=0;i<m.attributes.position.count;i++){const v=1-(m.attributes.position.getY(i)/H+.5);a.set(ramp([[0,'#8fe0e6'],[.25,'#2f93b0'],[.55,'#134f7c'],[1,'#071a38']],v));c.push(a.r,a.g,a.b);}m.setAttribute('color',new T.Float32BufferAttribute(c,3));const q=new T.Mesh(m,new T.MeshBasicMaterial({vertexColors:true}));q.position.set(-.72,B0+H/2,-.37);g.add(q);}
    const Y=()=>lerp(B0+H-.68,B0+.12,st.u),pot=new T.Group();g.add(pot);fixed(pot,b=>{b.cyl('m','#8a6a3f',.17,.13,.14,0,0,0);b.cyl('m','#4d3b26',.155,.155,.01,0,.07,0);for(const s of [-1,1])b.cyl('metal','metal',.008,.008,.5,s*.16,.3,0);b.box('metal','metal',.34,.02,.02,0,.55,0);});const gr=[];for(let i=0;i<9;i++){const l=me(pot,new T.BoxGeometry(.03,.4,.006).translate(0,.2,0),i%2?'#4f9a3c':'#6bb24a',{},Math.sin(i*2.4)*.09,.07,Math.cos(i*2.4)*.07);gr.push(l);}
    const wire=me(g,new T.CylinderGeometry(.006,.006,1,6).translate(0,-.5,0),'dark',{},-.72,B0+H+.16,-.05);fixed(g,b=>{b.cyl('metal','metal',.05,.05,.16,-.72,B0+H+.16,-.05,0,Math.PI/2);b.box('m','#30383c',.9,.06,.06,-.32,B0+H+.26,-.05);b.box('m','#30383c',.07,H+.3,.07,.1,B0+H/2+.12,-.05);});
    const cr=crank(g,.42,1.08,.3,.95),bl=balls(g,30,.018),P=Array.from({length:30},(_,i)=>({y:-9,x:0,z:0})),sc=screen(g,1.0,.78,.98,1.88,-.1);post(g,.42,.18,1.08,.16);fixed(g,b=>b.box('m','#30383c',.06,.9,.06,.98,1.05,-.16));
    const lamp=new T.Group();fixed(lamp,b=>{b.cyl('m',HAND,.06,.09,.14,0,0,0,0,0,Math.PI/2);b.cyl('glow','#fffbe0',.085,.085,.012,-.075,0,0,0,0,Math.PI/2);b.tor('m',HAND,.05,.012,.02,.1,0);});const cone=flat(g,new T.ConeGeometry(.3,.6,20,1,true).rotateZ(-Math.PI/2),'#fff3b0',{transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide});
    out.seagrass={g,cam:()=>[V(0,1.75,3.75),V(0,1.36,0)],hands:[cr.hand('winch','Winch',d=>{const o=st.u;st.u=clamp(st.u+d*.03,0,1);return st.u===o?0:d;}),carry(g,'lamp','Lamp',lamp,[['hook',V(1.25,.78,.36)],['grass',()=>V(-.72+.46,Y()+.32,.14)]],id=>{st.lamp=id==='grass'?1:0;},{lock:()=>!st.far})],
      reset(){Object.assign(st,{u:.02,lamp:0,far:0,ok:0,b:0});P.forEach(p=>p.y=-9);},
      step(dt){const y=Y(),r=R(I());pot.position.set(-.72,y,-.05);wire.scale.y=Math.max(.01,B0+H+.16-y-.55);if(r<.05&&!st.lamp)st.far=1;if(st.lamp&&st.u>.7&&r>.6)st.ok+=dt;cone.visible=!!st.lamp;cone.position.set(-.62,y+.32,.06);const w=clock();gr.forEach((l,i)=>{l.rotation.z=Math.sin(w*1.1+i)*.13+Math.sin(i*2.4)*.2;const c=clamp(.25+I()*1.3,0,1);l.material.color.set(mixC('#0f2a2a',i%2?'#4f9a3c':'#6bb24a',c));});
        st.b+=dt*r*12;P.forEach(p=>{if(p.y>-5){p.y+=dt*.55;p.x+=Math.sin(w*5+p.z*50)*.0015;if(p.y>B0+H-.03)p.y=-9;}else if(st.b>1){st.b-=1;p.x=-.72+(Math.random()-.5)*.2;p.y=y+.2+Math.random()*.25;p.z=(Math.random()-.5)*.14;}});if(st.b>1)st.b=1;P.forEach((p,i)=>bl.set(i,p.x,p.y,p.z,p.y>-5?1:.001,'#eafcff'));bl.done();
        sc.draw((c,W_,h)=>{const X=i=>W_*.14+i*W_*.8,Yv=v=>h*.82-v*h*.62;c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.moveTo(X(0),h*.14);c.lineTo(X(0),Yv(0));c.lineTo(X(1),Yv(0));c.stroke();c.strokeStyle='#6fd08a';c.lineWidth=5;c.beginPath();for(let i=0;i<=40;i++)c.lineTo(X(i/40),Yv(R(i/40)));c.stroke();c.fillStyle='#ffbe3d';c.beginPath();c.arc(X(I()),Yv(r),10,0,7);c.fill();sc.text('Rate of photosynthesis',W_*.05,h*.07,18,'#ffe3a1');sc.text('Light intensity',W_*.95,h*.92,18,'#ffe3a1','right');},dt);},
      read:()=>[['Depth',`${num(D())} m`],['Light',st.lamp?'From the lamp':I()<.01?'Less than 1% of surface':`${num(I()*100)}% of surface`],['Oxygen bubbles',`${num(R(I())*60)} each minute`]],
      done:[()=>st.far,()=>st.ok>1],
      tags:[[V(.42,.76,.5),()=>'Winch: turn to go down'],[V(1.25,.6,.5),()=>st.far?st.lamp?'':'Lamp':''],[V(-.72,2.4,.3),()=>'Sunlit surface']]};
  }

  { /* shells */
    const g=place('shells'),st={c:1,ph:8.1,m:1,wash:0,low:0},B0=.86,H=1.15;table(g,3.0,1,.82,0,0,C1);front(g,'shells',2.55,.4,.5);solidAt('shells',3,1,1.8);const tk=tank(g,1.7,H,.75,-.45,B0,-.05,'#58b8c4',.2);
    fixed(g,b=>{for(let i=0;i<8;i++)b.sph('m','#d9c79c',.2,-1.15+i*.2,B0-.02,-.05,[1.2,.4,1.4]);});const sh=new T.Group();sh.position.set(-.45,B0+.28,-.02);g.add(sh);
    // a snail shell: a widening tube wound round an axis
    const sb=new kit.Batch(),n=lo?46:96;for(let i=0;i<n;i++){const u=i/n,a=u*Math.PI*7,r=.02+.13*u**1.5,q=.012+.15*u**1.4,h=.34-.5*u**1.15;sb.sph('m',i%5===0?'#c9825a':'#f0dcc0',r,Math.cos(a)*q,h,Math.sin(a)*q,[1,.86,1]);}sb.sph('m','#8a4f38',.09,Math.cos(7*Math.PI)*.2,-.2,.09,[.8,1.1,.6]);const sm=me(sh,sb.geo('m'),'#ffffff',{vertexColors:true,rough:.5});sm.rotation.z=.5;const bl=balls(g,34,.02),P=Array.from({length:34},()=>({y:-9,x:0,z:0,s:1}));let puff=0;
    const sc=screen(g,.72,.72,.88,1.78,-.1,-.12),pm=pump(g,1.2,.82,.32,.72),fr=button(g,.62,.82,.36,.75,BL);fixed(g,b=>{b.cyl('m','dark',.02,.02,1.0,.62,.87,.0,0,0,Math.PI/2);b.cyl('m','#8a9296',.12,.12,.44,1.34,1.05,-.2);b.sph('m','#8a9296',.12,1.34,1.27,-.2);b.box('m','#30383c',.06,.5,.05,.88,1.1,-.15);});label(g,'CO₂',.2,.12,1.34,1.06,-.07);
    out.shells={g,cam:()=>[V(0,1.9,3.5),V(0,1.32,0)],hands:[pm.hand('pump','Carbon dioxide pump',d=>{st.c=Math.min(24,st.c*Math.exp(.34*d));puff=1;}),fr.hand('fresh','Fresh seawater',()=>{st.wash=1;st.c=1;if(st.m<.25)st.m=1;},{quiet:1,lock:()=>st.c<1.05})],
      reset(){Object.assign(st,{c:1,ph:8.1,m:1,wash:0,low:0});},
      step(dt){st.ph=lerp(st.ph,8.1-.3*Math.log2(st.c),ease(dt,2.4));if(st.ph<7.8)st.low=1;const r=clamp((7.6-st.ph)*.09,0,.08);st.m=Math.max(.12,st.m-r*dt);st.wash=Math.max(0,st.wash-dt);fr.in(st.wash>.4);puff=Math.max(0,puff-dt*.9);sm.scale.setScalar(.55+.45*st.m);sm.material.color.set(mixC('#b9b2a0','#ffffff',st.m));tk.tint(ramp([[6.8,'#8fb8a0'],[8.1,'#58b8c4']],st.ph));
        P.forEach((p,i)=>{if(p.y>-5){p.y+=dt*(p.s>.7?.7:.35);if(p.y>B0+H-.03)p.y=-9;}else if(puff>.1&&Math.random()<.2){p.s=1;p.x=-.05+(Math.random()-.5)*.3;p.y=B0+.12;p.z=(Math.random()-.5)*.3;}else if(r>0&&Math.random()<.04){p.s=.5;const a=Math.random()*6.28;p.x=-.45+Math.cos(a)*.14;p.y=B0+.3+Math.random()*.15;p.z=.1;}bl.set(i,p.x,p.y,p.z,p.y>-5?p.s:.001,'#f2fdff');});bl.done();
        sc.draw((c,w,h)=>{sc.text('pH of the water',w/2,h*.1,18,'#ffe3a1','center');sc.text(st.ph.toFixed(2),w/2,h*.36,50,'#fff','center');const X=v=>w*.08+(v-6.6)/2*w*.84,G=c.createLinearGradient(X(6.6),0,X(8.6),0);[['#e2b23a',0],['#7ab648',.25],['#2f9a7a',.6],['#2f6fb0',1]].forEach(([q,o])=>G.addColorStop(o,q));c.fillStyle=G;c.fillRect(X(6.6),h*.62,w*.84,h*.12);c.fillStyle='#fff';c.beginPath();c.moveTo(X(st.ph),h*.61);c.lineTo(X(st.ph)-9,h*.53);c.lineTo(X(st.ph)+9,h*.53);c.fill();for(const v of [7,8])sc.text(String(v),X(v),h*.82,18,'#fff','center');sc.text('neutral',X(7),h*.93,14,'#fff','center');},dt);},
      read:()=>[['Carbon dioxide in the air',st.c<1.05?'As today':`${f1(st.c)} × today`],['pH',st.ph.toFixed(2)],['Shell left',`${num(st.m*100)}%`]],
      done:[()=>st.low,()=>st.m<.93],
      tags:[[V(1.12,.66,.55),()=>'Pumps in carbon dioxide'],[V(-.45,B0+.95,.2),()=>st.m<.93?'The shell is dissolving':''],[V(.55,.52,.55),()=>st.c>1.05?'Fresh seawater':'']]};
  }

  { /* fading light */
    const g=place('light'),st={u:0,torch:0,dark:0,back:0,s:0},D=()=>1000*st.u**3,CH=[['#ff3b2f',3],['#ff9a2f',8],['#ffe04a',16],['#3fd06b',28],['#3f8fff',45]],Tr=(i,d=D())=>Math.exp(-d/CH[i][1]),vis=v=>clamp(v,0,1)**.42;fixed(g,b=>{b.box('m',C1,3.2,.56,.95,0,.28,0);b.box('metal','metal',3.24,.04,.99,0,.58,0);});front(g,'light',2.8,.32,.475);solidAt('light',3.2,.95,2.4);
    const B0=.62,H=1.7,tk=tank(g,1.75,H,.7,-.62,B0,-.08,'#8fe0e6',.05),fish=[['red',0,'#ff3b2f',-.95,1.95],['yellow',2,'#ffe04a',-.2,1.62],['blue',4,'#3f8fff',-.95,1.25],['white',-1,'#ffffff',-.2,.95]].map(([n,i,c,x,y])=>{const q=new T.Group(),b=new kit.Batch();fishy(b,'white',0,0,0,1.45);const m=flat(q,b.geo('m'),c,{vertexColors:false});q.position.set(x,y,.0);g.add(q);return {n,i,m,q,x,y};});
    const cr=crank(g,.62,1.08,.3,.95),sc=screen(g,.98,.7,1.02,1.85,-.1);post(g,.62,.18,1.08,.16);fixed(g,b=>b.box('m','#30383c',.06,.95,.06,1.02,1.05,-.16));const torch=new T.Group();fixed(torch,b=>{b.cyl('m',HAND,.045,.045,.22,0,0,0,0,0,Math.PI/2);b.cyl('m',HAND,.075,.05,.07,-.14,0,0,0,0,Math.PI/2);b.cyl('glow','#fffbe0',.07,.07,.01,-.18,0,0,0,0,Math.PI/2);});const cone=flat(g,new T.ConeGeometry(.52,1.1,24,1,true).rotateZ(-Math.PI/2),'#fff3b0',{transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide},-.45,1.62,.12);cone.rotation.z=-.3;
    const c0=new T.Color();out.light={g,cam:()=>[V(0,1.75,3.75),V(0,1.32,0)],hands:[cr.hand('winch','Winch',d=>{const o=st.u;st.u=clamp(st.u+d*.022,0,1);return st.u===o?0:d;}),carry(g,'torch','Torch',torch,[['hook',V(1.2,.78,.36)],['tank',V(.18,1.42,.28)]],id=>{st.torch=id==='tank'?1:0;},{lock:()=>!st.dark})],
      reset(){Object.assign(st,{u:0,torch:0,dark:0,back:0,s:0});},
      step(dt){const t=CH.map((_,i)=>Tr(i)),L=st.torch?.92:0;st.s=t[0]<.045&&!st.torch?st.s+dt:0;if(st.s>.5)st.dark=1;if(st.torch&&D()>9)st.back+=dt;cone.visible=!!st.torch;
        const rgb=[vis(t[0]*.8+t[1]*.12),vis(t[3]*.7+t[2]*.25),vis(t[4])];c0.setRGB(rgb[0]*.5,rgb[1]*.78,rgb[2]*.86,T.SRGBColorSpace);tk.back.material.color.copy(c0);tk.m.material.color.copy(c0);
        const w=clock();fish.forEach((f,j)=>{const m=[Math.max(rgb[0],L),Math.max(rgb[1],L),Math.max(rgb[2],L)],b={0:[1,.1,.08],2:[1,.86,.12],4:[.12,.42,1],'-1':[1,1,1]}[f.i];f.m.material.color.setRGB(Math.max(.03,b[0]*m[0]),Math.max(.035,b[1]*m[1]),Math.max(.045,b[2]*m[2]),T.SRGBColorSpace);f.q.position.set(f.x+Math.sin(w*.6+j*2)*.1,f.y+Math.sin(w+j)*.03,0);});
        sc.draw((c,W,h)=>{sc.text('Sunlight left',W*.05,h*.1,20,'#ffe3a1');CH.forEach(([q],i)=>{const x=W*(.08+i*.18),v=vis(t[i])*h*.62;c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x,h*.22,W*.13,h*.62);c.fillStyle=q;c.fillRect(x,h*.84-v,W*.13,v);sc.text(['Red','Orange','Yellow','Green','Blue'][i],x+W*.065,h*.92,12,'#fff','center');});},dt);},
      read:()=>[['Depth',D()<30?`${f1(D())} m`:`${num(D())} m`],['Zone',D()<200?'Sunlit':D()<999?'Twilight':'Dark from here down'],['Red fish looks',st.torch||Tr(0)>.3?'Red':Tr(0)>.045?'Dull red':'Dark grey']],
      done:[()=>st.dark,()=>st.back>1],
      tags:[[V(.62,.76,.5),()=>'Winch: turn to go down'],[V(1.2,.62,.5),()=>st.dark&&!st.torch?'Torch':''],[V(-.95,2.14,.1),()=>'Red fish']]};
  }

  { /* diver */
    const g=place('diver'),st={d:30,n:16,warn:0,burst:0,safe:1,ok:0,ex:0,f:0},B0=.62,H=2.0,P=(d=st.d)=>1+d/10,VL=()=>st.n/P(),MAX=6;fixed(g,b=>{b.box('m',C1,3.2,.56,.95,0,.28,0);b.box('metal','metal',3.24,.04,.99,0,.58,0);});front(g,'diver',2.5,.32,.475);solidAt('diver',3.2,.95,2.5);tank(g,1.15,H,.66,-.95,B0,-.08,'#3f9fb4',.16);
    const Y=()=>lerp(B0+H-.42,B0+.42,st.d/30),dv=new T.Group();g.add(dv);fixed(dv,b=>{b.sph('m','#d59a68',.075,0,.23,0);b.box('gloss','#1d3a46',.11,.06,.05,0,.24,.055);b.sph('m','#1f2a30',.12,0,.05,0,[.85,1.25,.65]);for(const s of [-1,1]){b.cyl('m','#1f2a30',.03,.035,.26,s*.14,.03,.04,0,-.3,s*.5);b.cyl('m','#1f2a30',.035,.045,.32,s*.05,-.24,0);b.box('m',HAND,.08,.02,.2,s*.055,-.41,.08);}b.cyl('m',HAND,.05,.05,.26,0,.07,-.1);b.box('m',HAND,.12,.04,.04,0,.19,.08);});hit(dv,.24);const lng=[-1,1].map(s=>flat(dv,new T.SphereGeometry(.05,14,10),'#ffb8a8',{},s*.045,.07,.085));
    const wire=me(g,new T.CylinderGeometry(.006,.006,1,6).translate(0,-.5,0),'dark',{},-.72,B0+H,-.05);fixed(g,b=>{b.box('m','#fff8e6',.2,H,.03,-1.68,B0+H/2,-.1);for(let i=0;i<=6;i++)b.box('m','dark',.08,.01,.01,-1.62,lerp(B0+H-.42,B0+.42,i/6),-.08);});for(const d of [0,10,20,30])label(g,`${d} m`,.17,.08,-1.7,lerp(B0+H-.42,B0+.42,d/30)+.055,-.075);
    // a large see-through model of the lungs with the same air particles inside
    const big=pane(g,new T.SphereGeometry(1,lo?16:32,lo?12:22),.42,1.72,0,.35,'#ffb8a8'),lim=flat(g,new T.TorusGeometry(1,.012,6,48),RD,{},.42,1.72,0),dots=gas(g,60,[-1,1,-1,1,-1,1],RD,.03);dots.m.position.set(.42,1.72,0);const rad=v=>.16*Math.cbrt(v),cr=crank(g,1.3,1.12,.3,1);post(g,1.3,.18,1.12,.18);lim.scale.setScalar(rad(MAX));fixed(g,b=>b.cyl('m','#30383c',.02,.02,.6,.42,.92,-.05));const bub=balls(g,14,.025);
    out.diver={g,cam:()=>[V(0,1.8,3.85),V(0,1.34,0)],hands:[cr.hand('line','Diver’s line',d=>{const o=st.d,q=clamp(st.d-d*.9,0,30);if(q<o&&st.warn)return 0;st.d=q;return q===o?0:d;}),{id:'breathe',label:'Breathe out',kind:'tap',verb:'Breathe out',o:dv,at:dv,go(){st.n=Math.max(2.4*P(),st.n*.72);st.ex=1;st.warn=0;}}],
      reset(){Object.assign(st,{d:30,n:16,warn:0,burst:0,safe:1,ok:0,ex:0});},
      step(dt){if(st.d>29.5&&!st.ex){st.n=lerp(st.n,16,ease(dt,3));st.safe=1;}else if(VL()<2.4)st.n=2.4*P();if(VL()>=MAX){st.n=MAX*P();st.warn=st.burst=1;st.safe=0;}if(st.d<.05&&st.safe)st.ok=1;st.ex=Math.max(0,st.ex-dt*.8);const v=VL(),y=Y();dv.position.set(-.95,y,-.05);wire.position.x=-.95;wire.scale.y=Math.max(.01,B0+H-y-.3);lng.forEach(l=>l.scale.setScalar(.75+Math.cbrt(v)*.28));const r=rad(v);big.scale.setScalar(r);dots.n(clamp(st.n*3.4,4,60));dots.step(dt,r*.93);
        lim.material.color.set(st.warn&&clock()%0.5<.25?'#ffffff':RD);const w=clock();for(let i=0;i<14;i++){const u=(w*.8+i/14)%1;bub.set(i,-.95+.06+Math.sin(i*2+u*5)*.05,y+.22+u*(B0+H-y-.25),.06,st.ex>.05&&u<.92?1:.001,'#eafcff');}bub.done();},
      read:()=>[['Depth',`${num(st.d)} m`],['Pressure',`${num(Math.round(P()*10)*10)} kPa`],['Air in the lungs',`${f1(VL())} litres`],['Limit','6.0 litres']],
      done:[()=>st.burst,()=>st.ok],
      tags:[[V(1.3,.78,.5),()=>'Turn to rise'],[V(.42,2.42,0),()=>st.warn?'Too full! Breathe out':'Air in the lungs'],[V(-.95,2.76,0),()=>st.ok?'Safe at the surface':!st.safe&&st.d<1?'Go back to 30 m and try again':'']]};
  }

  { /* ocean warming */
    const g=place('warm'),st={E:0,w:0,t:0,acc:0},Cw=4200,Cr=790,Tr=()=>st.E/Cr,Tw=()=>st.E/Cw;table(g,3.3,1,.82,0,0,C1);front(g,'warm',2.75,.4,.5);solidAt('warm',3.3,1,1.7);
    fixed(g,b=>{for(const x of [-.55,.65]){b.box('m','#30383c',.62,.12,.6,x,.88,-.05);b.box('m','#8a4a30',.5,.02,.48,x,.945,-.05);}b.cyl('m','dark',.014,.014,.8,-1.1,.86,.1,0,0,Math.PI/2);b.cyl('m','dark',.014,.014,1.9,-.4,.85,.2,0,0,Math.PI/2);});const rock=me(g,new T.IcosahedronGeometry(.26,lo?0:1),'#8d857c',{rough:.95,flatShading:true},-.55,1.17,-.05);rock.scale.set(1,.85,.9);
    pane(g,new T.CylinderGeometry(.24,.22,.5,lo?16:32,1,true),.65,1.2,-.05,.3);const wat=me(g,new T.CylinderGeometry(.225,.21,.36,lo?16:32),BL,{transparent:true,opacity:.75,rough:.1},.65,1.14,-.05);const t1=thermo(g,-.1,.95,-.05,1.15),t2=thermo(g,1.1,.95,-.05,1.15),cr=crank(g,-1.3,1.12,.25,1.15);post(g,-1.3,.12,1.12,.22);const heat=[-.55,.65].map(x=>me(g,new T.TorusGeometry(.17,.016,6,28).rotateX(Math.PI/2),'#5a2a22',{},x,.962,-.05));label(g,'Granite, 1 kg',.52,.11,-.55,.89,.26);label(g,'Water, 1 kg',.46,.11,.65,.89,.26);
    out.warm={g,cam:()=>[V(0,1.95,3.7),V(0,1.36,0)],hands:[cr.hand('crank','Generator crank',d=>{const o=st.E;st.E=Math.min(63000,st.E+Math.abs(d)*900);st.acc+=Math.abs(d);return st.E===o?0:d;})],
      reset(){Object.assign(st,{E:0,w:0,acc:0});},
      step(dt){if(dt>0)st.w=lerp(st.w,Math.min(1,st.acc/dt/7),ease(dt,5));st.acc=0;t1.to(Tr()/80);t2.to(Tw()/80);heat.forEach(h=>h.material.color.set(mixC('#5a2a22','#ff7a3a',st.w)));rock.material.color.set(mixC('#8d857c','#c4623c',Tr()/90));},
      read:()=>[['Energy into each',`${num(Math.round(st.E/100)*100)} J`],['Rock has warmed by',`${f1(Tr())} °C`],['Water has warmed by',`${f1(Tw())} °C`]],
      done:[()=>Tr()>=20,()=>Tw()>=10],
      tags:[[V(-1.3,.78,.5),()=>'Each turn heats both'],[V(-.1,2.26,0),()=>`+${f1(Tr())} °C`],[V(1.1,2.26,0),()=>`+${f1(Tw())} °C`]]};
  }

  { /* deep sea food chain */
    const g=place('chain'),st={snow:0,t:0};table(g,3.6,1.2,.8,0,0,'#243a4a');front(g,'chain',2.75,.4,.6);solidAt('chain',3.6,1.2,1);const ringd=(b)=>b.tor('m',HAND,.15,.012,0,-.07,0,Math.PI/2);
    const list=[['plankton','Phytoplankton',b=>{for(let i=0;i<12;i++)b.sph('m',i%3?'#7fc46a':'#4f9a5a',.026+(i%3)*.008,Math.sin(i*2.4)*.1,(i%4)*.03-.04,Math.cos(i*2.4)*.1);ringd(b);}],
      ['copepod','Copepod',b=>{b.sph('m','#e88a6a',.075,0,.01,0,[1.5,.9,.9]);b.add('m','#d9704f',new T.ConeGeometry(.035,.14,6),mat4(-.16,0,0,0,0,Math.PI/2));for(const s of [-1,1])b.cyl('m','#d9704f',.006,.006,.24,.08,.02,s*.1,s*.5,Math.PI/2);b.sph('m','#30100a',.018,.1,.04,0);ringd(b);}],
      ['lantern','Lanternfish',b=>{fishy(b,'#5f7f9a',0,.02,0,.95,'#48637a');for(let i=0;i<5;i++)b.sph('glow','#8ff0ff',.012,-.1+i*.05,-.055,.05);ringd(b);}],
      ['angler','Anglerfish',b=>{b.sph('m','#4a3a34',.12,-.01,.03,0,[1.15,1,.9]);b.add('m','#3a2d28',new T.ConeGeometry(.07,.12,4),mat4(-.18,.03,0,0,0,-Math.PI/2,[1,1,.35]));b.box('m','#1a1210',.06,.05,.13,.1,-.01,0);for(let i=0;i<4;i++)b.add('m','#fff',new T.ConeGeometry(.009,.04,4),mat4(.125,.015,-.045+i*.03,0,Math.PI));b.cyl('m','#4a3a34',.006,.006,.16,.08,.2,0,0,0,-.6);b.sph('glow','#aef7ff',.024,.13,.26,0);for(const s of [-1,1])b.sph('m','#e9f2f6',.013,.09,.09,s*.055);ringd(b);}]];
    const ch=foodChain(kit,g,list,{gap:.72,y:.8,z:-.1,tray:.44,zf:.63,names:['Producer','Eats plankton','Eats copepods','Eats lanternfish'],order:[3,1,0,2],dx:-.3});
    const snow=new T.Group();fixed(snow,b=>{for(let i=0;i<10;i++)b.sph('m','#f2f4f0',.024+(i%3)*.01,Math.sin(i*2.4)*.08,(i%4)*.03-.03,Math.cos(i*2.4)*.08);ringd(b);});fixed(g,b=>{b.cyl('m','#8a7a5a',.3,.32,.04,1.45,.83,-.08);b.sph('m','#b5627a',.1,1.42,.93,-.1,[1.9,.85,1]);for(let i=0;i<8;i++)b.add('m','#d98aa0',new T.ConeGeometry(.016,.05,5),mat4(1.28+i*.04,1.0+(i%2)*.01,-.1+(i%2-.5)*.08));for(let i=0;i<5;i++)b.cyl('m','#e8a8b8',.008,.008,.07,1.62,.92+Math.sin(i*1.25)*.03,-.1+Math.cos(i*1.25)*.03,0,0,Math.PI/2);});label(g,'Sea cucumber',.56,.13,1.45,.68,.63);
    const sc=screen(g,2.3,.84,-.1,1.86,-.45,0,-.02);fixed(g,b=>{for(const s of [-1,1])b.box('m','#30383c',.06,.8,.06,-.1+s*.9,1.15,-.52);});const fl=balls(g,30,.012);
    out.chain={g,cam:()=>[V(0,2.15,3.85),V(0,1.24,0)],hands:[...ch.hands,carry(g,'snow','Marine snow',snow,[['tray',V(1.45,.94,.42)],['cuke',V(1.66,.95,-.02)]],id=>{st.snow=id==='cuke'?1:0;},{})],
      reset(){Object.assign(st,{snow:0,t:0});ch.st.reset();},
      step(dt){const w=clock();for(let i=0;i<30;i++){const u=(w*.06+i*.7549)%1;fl.set(i,-1.7+(i*.5698%1)*3.4,2.75-u*1.9,-.35+(i%5)*.12,1,'#e9eef2');}fl.done();if(st.snow)st.t+=dt;
        sc.draw((c,W,h)=>{sc.text('Energy at each step, if a tenth is passed on',W/2,h*.09,19,'#ffe3a1','center');const E=['10 000 kJ','1000 kJ','100 kJ','10 kJ'],Q=['#6aa84f','#e88a6a','#6f9fc0','#9a7ab0'];for(let i=0;i<4;i++){const on=ch.st.at.slice(0,i+1).every((v,j)=>v===j),wd=W*[.54,.36,.18,.06][i],y=h*(.8-i*.195);c.fillStyle=on?Q[i]:'rgba(255,255,255,.1)';c.fillRect(W*.3-wd/2,y,wd,h*.17);sc.text(on?`${list[i][1]}, ${E[i]}`:'?',W*.98,y+h*.085,17,on?'#fff':'rgba(255,255,255,.4)','right');}},dt);},
      read:()=>[['Food chain',`${ch.st.count()} of 4 in place`],['Hint',ch.st.right()?st.snow?'Both done':'The sea cucumber is waiting':ch.st.wrong()?'One is in the wrong place':'Start with the producer'],['Sea cucumber',st.snow?'Feeding':'Hungry']],
      done:[()=>ch.st.right(),()=>st.snow],
      tags:[[V(1.45,1.22,.4),()=>st.snow?'':'Marine snow'],[V(1.45,1.2,-.1),()=>st.snow?'Eats what sinks from above':'']]};
  }

  { /* hydrothermal vent */
    const g=place('vent'),st={q:0,s:0,run:0,dye:0,td:0},B0=.86,W=2.3,H=1.35,cx=-.25;table(g,3.4,1,.82,0,0,'#243a4a');front(g,'vent',2.2,.4,.5);solidAt('vent',3.4,1,1.8);tank(g,W,H,.7,cx,B0,-.05,'#0f3550',.22);
    fixed(g,b=>{for(let i=0;i<9;i++)b.sph('m',i%2?'#3a332e':'#4a4038',.2,cx-1.0+i*.25,B0,-.05,[1.2,.35,1.5]);b.cyl('m','#4a4038',.06,.17,.3,cx,B0+.14,-.05,0,0,0,lo?8:14);});const glow=flat(g,new T.CylinderGeometry(.055,.055,.02,16),'#3a2018',{},cx,B0+.295,-.05);
    const N=lo?90:170,pt=balls(g,N,.022),Q=Array.from({length:N},(_,i)=>({x:(i*.7549%1)*2-1,y:i*.5698%1,z:(i%5-2)*.1,T:0,d:0})),DY=22,dye=balls(g,DY,.03),R=Array.from({length:DY},(_,i)=>({x:0,y:0,z:0}));
    // two mirror-image loops: up over the vent, out along the top, down the sides, in along the bottom
    const flow=(p,dt)=>{const s=Math.sign(p.x)||1,u=Math.min(1,Math.abs(p.x)),v=clamp(p.y,0,1),k1=st.s*dt*.62;p.x+=-s*k1*Math.sin(Math.PI*u)*Math.cos(Math.PI*v)*.72;p.y+=k1*Math.cos(Math.PI*u)*Math.sin(Math.PI*v)*1.15;if(Math.abs(p.x)<.02)p.x=s*.02;p.x=clamp(p.x,-.985,.985);p.y=clamp(p.y,.02,.98);};
    const wh=wheel(g,1.3,1.1,.42,1),drop=new T.Group();post(g,1.3,.32,1.1,.16);fixed(drop,b=>{b.cyl('m','#8a3fd1',.05,.05,.18,0,0,0);b.cyl('m','#d9c9ee',.012,.03,.1,0,-.13,0);b.sph('m',HAND,.045,0,.14,0,[1,1.35,1]);});const ar=[0,1,2,3,4,5].map(()=>arrow(g,'#ffffff',.02));
    out.vent={g,cam:()=>[V(0,1.95,3.65),V(0,1.36,0)],hands:[wh.hand('heat','Rock heater',d=>{const o=st.q;st.q=clamp(st.q+d*.07,0,1);return st.q===o?0:d;}),carry(g,'dye','Dye',drop,[['rack',V(1.02,1.02,.36)],['tank',V(cx-.62,B0+.34,.2)]],id=>{if(id==='tank'){st.dye=1;st.td=0;R.forEach((p,i)=>{p.x=-.54+Math.sin(i*2.4)*.06;p.y=.13+Math.cos(i*1.7)*.05;p.z=.12+(i%3)*.05;});}},{back:1,lock:()=>st.s<.45})],
      reset(){Object.assign(st,{q:0,s:0,run:0,dye:0,td:0});},
      step(dt){st.s=lerp(st.s,st.q>.08?.25+st.q*.9:0,ease(dt,.9));if(st.s>.6)st.run+=dt;glow.material.color.set(mixC('#3a2018','#ff7a3a',st.q));Q.forEach((p,i)=>{flow(p,dt);if(!st.s)p.y=clamp(p.y+Math.sin(clock()+i)*.0004,.02,.98);const near=Math.exp(-((p.x*p.x)/.03+Math.max(0,p.y-.12)**2/.02));p.T=clamp(p.T+(near*3.5*st.q-p.T*.42)*dt,0,1);pt.set(i,cx+p.x*(W/2-.06),B0+.12+p.y*(H-.2),p.z-.1,1,mixC('#3f8fe0','#ff6a3a',p.T*1.5));});pt.done();
        if(st.dye){st.td+=dt*st.s;R.forEach(p=>flow(p,dt));}R.forEach((p,i)=>dye.set(i,cx+p.x*(W/2-.06),B0+.12+p.y*(H-.2),p.z,st.dye?1:.001,'#b05cff'));dye.done();const a=st.s>.4?1:0,l=.2+st.s*.12;if(a){ar[0].up(cx,B0+.62,.34,l);[-1,1].forEach((s,i)=>{ar[1+i].put(cx+s*.42,B0+H-.12,.34,s*l);ar[3+i].up(cx+s*(W/2-.12),B0+.86,.34,-l);});ar[5].put(cx-.62,B0+.13,.34,l);}else ar.forEach(q=>q.visible=false);},
      read:()=>[['Heater',`${num(st.q*100)}%`],['Water above the vent',st.s>.3?'Hot, less dense, rising':'Still'],['Water at the sides',st.s>.3?'Cold, denser, sinking':'Still']],
      done:[()=>st.run>2,()=>st.dye&&st.td>4],
      tags:[[V(1.32,.78,.6),()=>'Heats the rock'],[V(1.02,.72,.5),()=>st.s<.45?'':'Dye'],[V(cx,B0+1.14,.34),()=>st.s>.4?'Hot':''],[V(cx-W/2+.16,B0+.42,.34),()=>st.s>.4?'Cold':''],[V(cx+W/2-.16,B0+.42,.34),()=>st.s>.4?'Cold':'']]};
  }
  return out;
}
