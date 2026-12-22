// Exhibits in the museum hall and the grounds. See rigs-plane.js for what a rig returns.
import {SPOTS} from './places.js';

// a food chain to build: drag each living thing to its place. Shared by the pond and the deep sea
export function foodChain(kit,g,list,o){
  const {T,V,carry,pad,fixed,arrow,label,lo}=kit,n=list.length,X=i=>(i-(n-1)/2)*o.gap+(o.dx||0),st={at:Array(n).fill(null)},hands=[];
  for(let i=0;i<n;i++){pad(g,X(i),o.y+.012,o.z,.23);if(i<n-1)fixed(g,b=>{b.box('m','#fff8e6',o.gap*.26,.012,.05,X(i)+o.gap*.46,o.y+.012,o.z);b.add('m','#fff8e6',new T.ConeGeometry(.07,.12,3),kit.mat4(X(i)+o.gap*.62,o.y+.012,o.z,0,0,-Math.PI/2,[1,1,.15]));});label(g,o.names[i],.62,.13,X(i),o.y-.12,o.zf);}
  const order=o.order;list.forEach(([id,name,make],i)=>{const it=new T.Group();fixed(it,make);const tray=V(X(order[i]),o.y+.14,o.z+o.tray);hands.push(carry(g,id,name,it,[['tray',tray],...list.map((_,j)=>['p'+j,V(X(j),o.y+.15,o.z)])],(to,from)=>{const j=to==='tray'?-1:+to[1];if(j>=0&&st.at[j]!==null&&st.at[j]!==i)return false;st.at.forEach((v,q)=>{if(v===i)st.at[q]=null;});if(j>=0)st.at[j]=i;},{lock:()=>o.lock?.()}));});
  st.right=()=>st.at.every((v,i)=>v===i);st.count=()=>st.at.filter((v,i)=>v===i).length;st.wrong=()=>st.at.some((v,i)=>v!==null&&v!==i);st.reset=()=>st.at.fill(null);return {st,hands,X};
}

export function groundRigs(kit){
  const {T,S,k,kc,mk,mat4,clamp,lerp,ss,lo,V,place,me,flat,fixed,pane,hit,arrow,balls,crank,wheel,pump,lever,button,carry,pad,table,screen,thermo,bar,label,f1,num,ease,you,front,post,tank,fishy,mixC,ramp,GR,RD,BL,HAND}=kit,out={};
  const solidAt=(id,w,d,h)=>{const [x,y,z,r]=SPOTS[id].at,q=Math.abs(Math.sin(r))>.5;k.solid(x-(q?d:w)/2,x+(q?d:w)/2,z-(q?w:d)/2,z+(q?w:d)/2,y,y+h);};

  { /* the hand-cranked generator, wired to a motor */
    const g=place('motor'),y=1.42,st={a:0,w:0,acc:0,b:0,on:0,pos:0,neg:0,turned:0,top:0},H=[];table(g,3.5,1,.8);front(g,'motor',2.7,.5,.5);solidAt('motor',3.5,1,2);
    const CO=['#c98a2e','#3f9a6a','#7a5fb0'],mach=(x)=>{fixed(g,b=>{b.tor('m','#30383c',.5,.05,x,y,0);b.box('m','#30383c',.7,.12,.4,x,.87,0);for(const s of [-1,1])b.box('m','#30383c',.08,.3,.12,x+s*.3,1.0,0);for(let i=0;i<3;i++){const a=i*2.0944+Math.PI/2,cx=x+Math.cos(a)*.38,cy=y+Math.sin(a)*.38;b.box('m','#8a9296',.16,.2,.2,cx,cy,0,0,0,a-Math.PI/2);for(let j=0;j<4;j++)b.box('m',CO[i],.24,.03,.27,x+Math.cos(a)*(.3+j*.045),y+Math.sin(a)*(.3+j*.045),0,0,0,a-Math.PI/2);}});
      const r=new T.Group();r.position.set(x,y,0);g.add(r);fixed(r,b=>{b.box('m',RD,.2,.13,.12,.1,0,0);b.box('m',BL,.2,.13,.12,-.1,0,0);b.cyl('metal','metal',.03,.03,.4,0,0,.05,0,Math.PI/2);});return r;};
    const r1=mach(-1.05),r2=mach(1.05),cr=crank(g,-1.05,y,.26,1.05);
    const fan=new T.Group();fan.position.set(1.05,y,.24);g.add(fan);fixed(fan,b=>{b.sph('m','#fff8e6',.05,0,0,0);for(let i=0;i<3;i++)b.box('m','#fff8e6',.05,.24,.012,Math.sin(i*2.094)*.13,Math.cos(i*2.094)*.13,0,0,.35,-i*2.094);b.sph('m',RD,.035,0,.25,0);});
    // the three wires, with a plug and socket half way
    fixed(g,b=>{CO.forEach((c,i)=>{const z=.12+i*.07;b.cyl('m',c,.014,.014,.62,-.52,.835,z,0,0,Math.PI/2);b.cyl('m',c,.014,.014,.5,.62,.835,z,0,0,Math.PI/2);});b.box('m','dark',.16,.12,.3,.34,.87,.19);});
    const plug=new T.Group();fixed(plug,b=>{b.box('m',HAND,.16,.11,.28,0,0,0);CO.forEach((c,i)=>b.cyl('metal','metal',.014,.014,.1,.12,0,(i-1)*.07,0,0,Math.PI/2));});const lead=me(g,new T.CylinderGeometry(.03,.03,1,8).translate(0,.5,0),'dark'),L0=V(-.22,.84,.19),q=new T.Quaternion(),up=V(0,1,0),dv=V();
    const lamp=flat(g,new T.SphereGeometry(.085,16,12),'#5a5038',{},0,1.2,-.1);fixed(g,b=>{b.cyl('m','dark',.07,.09,.12,0,.88,-.1);b.cyl('metal','metal',.055,.055,.16,0,1.05,-.1);});
    const sc=screen(g,1.7,.62,0,2.35,-.25,0,.06);fixed(g,b=>{for(const s of [-1,1])b.cyl('metal','metal',.025,.025,1.3,s*.7,1.45,-.3);});
    out.motor={g,cam:()=>[V(0,1.95,3.75),V(0,1.45,0)],hands:[carry(g,'plug','Motor plug',plug,[['off',V(.02,.86,.42)],['in',V(.2,.87,.19)]],id=>{st.on=id==='in'?1:0;}),cr.hand('crank','Crank',d=>{st.acc+=d;})],
      reset(){Object.assign(st,{w:0,acc:0,on:0,pos:0,neg:0,turned:0,top:0});H.length=0;},
      step(dt){if(dt>0){st.w=lerp(st.w,clamp(st.acc/dt,-22,22),ease(dt,5));}st.a+=st.acc;const w=st.w,s=Math.abs(w);st.acc=0;r1.rotation.z=-st.a;st.top=Math.max(st.top,s);
        if(st.on&&s>.9){let d=st.a-Math.sign(w)*.4-st.b;d=Math.atan2(Math.sin(d),Math.cos(d));const m=d*ease(dt,9);st.b+=m;st.turned+=Math.abs(m);if(m>0)st.pos+=m;else st.neg-=m;}
        r2.rotation.z=fan.rotation.z=-st.b;dv.copy(plug.position).sub(L0);lead.position.copy(L0);lead.scale.y=Math.max(.01,dv.length());lead.quaternion.copy(q.setFromUnitVectors(up,dv.normalize()));
        lamp.material.color.set(mixC('#5a5038','#fff3b0',Math.min(1,s/7)));lamp.scale.setScalar(1+Math.min(.25,s*.03));
        if(k.live(g)||!H.length){H.push([0,1,2].map(i=>w*Math.sin(st.a-i*2.0944)));if(H.length>170)H.shift();
          sc.draw((c,W,h)=>{c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=2;c.beginPath();c.moveTo(0,h*.55);c.lineTo(W,h*.55);for(const v of [6,-6]){c.moveTo(0,h*.55-v*h*.042);c.lineTo(W,h*.55-v*h*.042);}c.stroke();[2,1,0].forEach(i=>{c.strokeStyle=['#ffbe3d','#4fc28a','#a58be0'][i];c.lineWidth=i?2:5;c.beginPath();H.forEach((p,j)=>c.lineTo(j/170*W,h*.55-clamp(p[i],-10,10)*h*.042));c.stroke();});sc.text('e.m.f. of each coil',10,17,19,'#ffe3a1');sc.text('+6 V',W-8,h*.55-6*h*.042-11,15,'#fff','right');sc.text('−6 V',W-8,h*.55+6*h*.042+12,15,'#fff','right');},dt);}},
      read:()=>[['Turning speed',`${f1(Math.abs(st.w)/6.283)} turns each second`],['Largest e.m.f.',`${f1(Math.abs(st.w))} V`],['Frequency',`${f1(Math.abs(st.w)/6.283)} Hz`],['Motor',st.on?Math.abs(st.w)>.9?st.w>0?'Turning clockwise':'Turning anticlockwise':'Stopped':'Not connected']],
      done:[()=>st.on&&st.turned>3,()=>Math.abs(st.w)>6,()=>st.pos>4&&st.neg>4],
      tags:[[V(-1.05,.7,.55),()=>'Generator: turn this'],[V(1.05,.7,.55),()=>'Motor'],[V(0,1.36,-.1),()=>Math.abs(st.w)>1.5?'':'Lamp']]};
  }

  { /* butterfly pea tea */
    const g=place('indicator'),st={n:0,drip:0,kind:0,wash:0,was:0,ph:7};table(g,2.7,1,.8,0,0,'#7a5a3a');front(g,'indicator',2.3,.45,.5);solidAt('indicator',2.7,1,1.3);
    const PH=[2.8,2.9,3.1,3.5,4.0,5.2,7,8.6,9.5,10,10.4,10.6,10.7],CO=[[2.8,'#e0498f'],[3.5,'#b545a6'],[4.4,'#7d3fbd'],[5.8,'#4a48d8'],[7,'#2e54e8'],[8.2,'#2a74c4'],[9,'#1f8f8a'],[10,'#2f9a55'],[10.8,'#5fa63c']];
    pane(g,new T.CylinderGeometry(.21,.19,.42,lo?16:32,1,true),0,1.02,.05,.28);const tea=me(g,new T.CylinderGeometry(.195,.18,.28,lo?16:32),'#2e54e8',{rough:.15},0,.96,.05);fixed(g,b=>{b.cyl('m','white',.24,.26,.02,0,.815,.05);
      b.box('m','#30383c',.24,.5,.1,.42,1.05,-.2);b.cyl('metal','metal',.012,.012,.42,.2,1.16,-.02,0,0,.5);b.box('m','wood',.78,.05,.24,-.85,.83,.15);b.box('m','wood',.78,.05,.24,.95,.83,.15);
      b.cyl('m','#d9c9a6',.17,.12,.09,-.45,.86,-.25);for(let i=0;i<9;i++)b.sph('m',i%3?'#3a5be0':'#5f7cf0',.045,-.45+Math.sin(i*2.4)*.1,.92+(i%2)*.02,-.25+Math.cos(i*2.4)*.1,[1.2,.5,1]);for(const [x,z] of [[-1.05,-.3],[-.82,-.32]]){b.sph('m','#7fb23a',.075,x,.875,z);b.sph('m','#cfe08a',.066,x,.88,z+.02);}});
    const sc=screen(g,.42,.24,.42,1.42,-.2),bottle=(c,t)=>{const b=new T.Group();fixed(b,q=>{q.cyl('m',c,.075,.08,.2,0,0,0);q.cyl('m','#f2efe6',.03,.05,.05,0,.12,0);q.sph('m',HAND,.045,0,.19,0,[1,1.35,1]);q.cyl('m','#f2efe6',.012,.02,.09,0,-.14,0);});label(b,t,.17,.1,0,0,.083);return b;};
    const drop=me(g,new T.SphereGeometry(.022,10,8),'#cfe08a',{},0,-9,.05),add=(d)=>id=>{if(id==='cup'){st.kind=d;st.drip=1;}},fresh=button(g,.47,.8,.36,.7,'#ffffff');
    out.indicator={g,cam:()=>[V(0,1.75,2.55),V(0,1.12,0)],hands:[carry(g,'lime','Lime juice',bottle('#a9cf52','Lime juice'),[['rack',V(-.85,1.0,.15)],['cup',V(-.02,1.5,.05)]],add(-1),{back:1,lock:()=>st.drip>0}),carry(g,'soda','Sodium carbonate solution',bottle('#c9d6dc','Alkali'),[['rack',V(.95,1.0,.15)],['cup',V(.02,1.5,.05)]],add(1),{back:1,lock:()=>st.drip>0}),fresh.hand('fresh','Fresh cup of tea',()=>{st.n=0;st.was=0;st.wash=1;},{quiet:1})],
      reset(){Object.assign(st,{n:0,drip:0,wash:0,was:0,ph:7});},
      step(dt){if(st.drip>0){st.drip-=dt*2.2;drop.position.y=lerp(1.09,1.36,Math.max(0,st.drip));drop.material.color.set(st.kind<0?'#cfe08a':'#e6eef2');if(st.drip<=0){st.n=clamp(st.n+st.kind,-6,6);drop.position.y=-9;}}
        st.wash=Math.max(0,st.wash-dt*1.6);st.ph=lerp(st.ph,PH[st.n+6],ease(dt,3));if(st.ph<4)st.was=1;tea.material.color.set(ramp(CO,st.ph));tea.scale.y=1-Math.sin(st.wash*Math.PI)*.95;fresh.in(st.wash>.5);
        sc.draw((c,W,h)=>{sc.text('pH',10,h/2,20,'#ffe3a1');sc.text(f1(st.ph),W-8,h/2,32,'#fff','right');},dt);},
      read:()=>[['pH',f1(st.ph)],['The tea is',st.ph<6.5?'Acidic':st.ph>7.6?'Alkaline':'Neutral'],['Colour',st.ph<3.7?'Pink':st.ph<5.7?'Purple':st.ph<8?'Blue':st.ph<9?'Blue-green':'Green']],
      done:[()=>st.ph<4&&st.was,()=>st.was&&st.ph>6.6&&st.ph<7.6,()=>st.was&&st.ph>9],
      tags:[[V(-.85,.74,.42),()=>'Lime juice'],[V(.9,.74,.42),()=>'Sodium carbonate solution'],[V(.47,.66,.5),()=>'Fresh cup']]};
  }

  { /* seesaw */
    const g=place('seesaw'),P0=.86,st={d:1.6,a:0,v:0,extra:0,hold:0,first:0};k.round(SPOTS.seesaw.at[0],SPOTS.seesaw.at[2],.5,k.y0+2.4);
    fixed(g,b=>{b.add('m','#58979d',new T.ConeGeometry(.42,P0-.06,4),mat4(0,(P0-.06)/2,0,Math.PI/4));b.cyl('metal','metal',.07,.07,.7,0,P0-.04,0,0,Math.PI/2);b.box('m','#30383c',.1,.05,1.2,-2.3,.025,0);b.box('m','#30383c',.1,.05,1.2,2.3,.025,0);});
    const beam=new T.Group();beam.position.y=P0;g.add(beam);fixed(beam,b=>{b.box('m','wood',4.9,.09,.42,0,.06,0);for(let i=-11;i<=11;i++)if(i)b.box('m',i%5?'#d9c9a6':'white',.015,.012,i%5?.12:.26,i*.2,.108,.12);});for(const m of [.5,1,1.5,2])for(const s of [-1,1])label(beam,`${f1(m)} m`,.26,.1,s*m,-.05,.225,'#fff8e6');
    const crate=(s,c,t)=>{const b=new T.Group();fixed(b,q=>{q.box('m',c,s,s,s,0,s/2,0);for(const u of [-1,1]){q.box('m','#fff8e6',s+.02,.05,s+.02,0,s/2+u*(s/2-.025),0);q.box('m','#fff8e6',.05,s,s+.02,u*(s/2-.02),s/2,0);}});label(b,t,s*.8,s*.36,0,s/2,s/2+.02);return b;};
    const big=crate(.56,HAND,'300 N');beam.add(big);const small=crate(.4,'#58979d','150 N');small.position.set(2,.11,0);beam.add(small);const ex=crate(.4,HAND,'150 N');fixed(big,b=>b.tor('m','#b97a00',.09,.02,0,.62,0));hit(big,.36,0,.3,0);
    const bp=(x,y)=>V(x*Math.cos(st.a)-y*Math.sin(st.a),P0+x*Math.sin(st.a)+y*Math.cos(st.a),0),aL=arrow(g,RD,.035),aR=arrow(g,RD,.035),ML=()=>300*st.d,MR=()=>gm?gm.w*gm.d:150*2*(1+st.extra);
    // Balance it: the beam is held level until the student presses Let go
    let gm=null;const LOADS=[[[150,1],[100,1.5],[200,1.5],[150,1.6]],[[200,1.8],[250,1.2],[100,2.1],[300,1.4]],[[400,.9],[250,1.8],[600,.7],[450,1]],[[450,1.2],[600,.9],[250,.6],[400,1.2]],[[400,1.5],[450,1.4],[350,1.8],[600,1]]];
    const load=crate(.4,'#58979d',' '),rel=new T.Group();load.visible=rel.visible=false;beam.add(load);g.add(rel);fixed(rel,b=>{b.box('m','#30383c',.22,.62,.22,.95,.31,1.15);});const rb=button(rel,.95,.62,1.15,1.1,RD);
    const deal=()=>{const l=LOADS[gm.n],[w,d]=l[Math.floor(Math.random()*l.length)];Object.assign(gm,{w,d,free:0,ok:0});Object.assign(st,{a:0,v:0});load.position.set(d,.11,0);load.scale.setScalar(.75+w/900);};
    const play={cam:()=>[V(0,1.95,5.4),V(0,.8,0)],
      hands:[{id:'crate',label:'300 N crate',kind:'pull',o:big,a:()=>bp(-.3,.4),b:()=>bp(-2.2,.4),get:()=>(st.d-.3)/1.9,set:t=>{st.d=Math.round((.3+t*1.9)*10)/10;},nudge:.1/1.9,lock:()=>!gm||gm.free>0},rb.hand('go','Let go',()=>{gm.free=.001;gm.ok=Math.abs(ML()-MR())<1;},{lock:()=>!gm||gm.free>0})],
      start(){gm={n:0,t:0,miss:0,said:'',end:0};st.d=1.2;small.visible=ex.visible=false;load.visible=rel.visible=true;deal();},
      step(dt){if(!gm)return;if(!gm.end)gm.t+=dt;rb.in(gm.free>0);if(!gm.free||gm.end)return;gm.free+=dt;
        if(gm.ok&&gm.free>1){gm.n++;gm.said='';if(gm.n>=5){gm.end=1;gm.n=4;gm.free=9;}else deal();}
        else if(!gm.ok&&gm.free>1.4){gm.miss++;gm.free=0;Object.assign(st,{a:0,v:0});}},
      result:()=>gm?.end?Math.round((gm.t+gm.miss*5)*1000):null,
      stop(){gm=null;small.visible=ex.visible=true;load.visible=rel.visible=false;},
      read:()=>gm?[['Load',`${gm.n+1} of 5`],['Time',`${f1(gm.t+gm.miss*5)} s`],['Wrong balances',num(gm.miss)],['300 N crate',`${f1(st.d)} m from pivot`]]:[],
      tags:[[V(0,0,0),()=>gm?`${gm.w} N, ${f1(gm.d)} m from the pivot`:'',()=>bp(gm?.d||2,.95)],[V(0,0,0),()=>gm?`300 N, ${f1(st.d)} m`:'',()=>bp(-st.d,.95)],[V(0,1.75,0),()=>gm?.free?gm.ok?'Balanced':gm.free>.5?'Not balanced: 5 s added':'':'']]};
    out.seesaw={g,play,cam:()=>[V(0,1.95,5.1),V(0,.95,0)],hands:[{id:'crate',label:'300 N crate',kind:'pull',o:big,a:()=>bp(-.3,.4),b:()=>bp(-2.2,.4),get:()=>(st.d-.3)/1.9,set:t=>{st.d=Math.round((.3+t*1.9)*20)/20;},nudge:.0264},carry(g,'extra','Extra 150 N crate',ex,[['ground',V(1.25,.0,.85)],['end',()=>bp(2,.51)]],id=>{st.extra=id==='end'?1:0;},{hy:.2,r:.3,lock:()=>!st.first})],
      reset(){Object.assign(st,{d:1.6,a:0,v:0,extra:0,hold:0,first:0});},
      step(dt){const held=gm&&!(gm.free>0),m=held?0:ML()-MR(),lim=.17;st.v+=(m/300*3.2-(m?0:st.a*9)-st.v*(m?1.4:3.2))*dt;st.a+=st.v*dt;if(Math.abs(st.a)>lim){st.a=Math.sign(st.a)*lim;st.v*=-.15;}beam.rotation.z=st.a;big.position.set(-st.d,.11,0);ex.rotation.z=st.extra?st.a:0;
        st.hold=m===0&&Math.abs(st.a)<.03?st.hold+dt:0;if(st.hold>.8&&!st.extra)st.first=1;let p=bp(-st.d,0);aL.up(p.x,p.y-.08,.3,-.3*1.5);p=bp(2,0);aR.up(p.x,p.y-.08,.3,-.15*1.5*(1+st.extra));},
      read:()=>[['300 N crate',`${st.d.toFixed(2)} m from pivot`],['Anticlockwise moment',`${num(ML())} N m`],['Clockwise moment',`${num(MR())} N m`],['Beam',ML()===MR()?'Balanced':ML()>MR()?'Tips left':'Tips right']],
      done:[()=>st.first,()=>st.extra&&st.hold>.8],
      tags:[[V(),()=>'300 N',()=>bp(-st.d,.95)],[V(),()=>`${150*(1+st.extra)} N`,()=>bp(2,1.12)],[V(0,.28,.6),()=>'Pivot']]};
  }

  { /* swing */
    const g=place('swing'),L=2.2,T0=2.85,M=40,st={th:0,w:0,hold:0,h:0,E0:0,free:0,froze:0,rel:0,good:0,ok:0};for(const s of [-1,1])k.solid(SPOTS.swing.at[0]-1.35,SPOTS.swing.at[0]+1.35,SPOTS.swing.at[2]+s*.72-.1,SPOTS.swing.at[2]+s*.72+.1,k.y0,k.y0+1);
    fixed(g,b=>{for(const s of [-1,1]){for(const q of [-1,1])b.cyl('m','red',.055,.065,3.1,q*.62,T0/2,s*.72,0,0,q*.41);b.cyl('m','red',.045,.045,1.1,0,1.2,s*.72,0,0,Math.PI/2);}b.cyl('metal','metal',.05,.05,1.7,0,T0,0,0,Math.PI/2);
      b.box('m','#c9b98f',4.8,.02,2,0,.012,0);b.box('m','#30383c',.12,1.75,.1,2.2,.87,-.6);b.box('m','#fff8e6',1.0,1.2,.05,2.2,1.55,-.56);});
    const s=new T.Group();s.position.y=T0;g.add(s);fixed(s,b=>{for(const q of [-1,1])b.cyl('metal','metal',.012,.012,L-.02,0,-L/2,q*.27);b.box('m',HAND,.34,.05,.62,0,-L,0);});const grip=hit(s,.24,0,-L+.05,0),seat=you(s,p=>{k.sit(p);p.rotation.y=Math.PI/2;p.scale.setScalar(.78);p.position.set(-.02,-L+.03-.78*k.BODY[S.look].leg,0);});
    const B1=bar(g,1.9,1.05,-.52,.2,BL),B2=bar(g,2.2,1.05,-.52,.2,GR),B3=bar(g,2.5,1.05,-.52,.2,'#b9a58a');label(g,'Energy stores',.8,.13,2.2,2.07,-.53,'#fff8e6');const fr=button(g,-1.75,.75,.6,1);post(g,-1.75,.6,.75,.14);
    const hgt=()=>L*(1-Math.cos(st.th)),spd=()=>Math.abs(st.w)*L,pos=t=>V(-Math.sin(t)*L,T0-Math.cos(t)*L,0),TH=h=>Math.acos(1-h/L);
    out.swing={g,dressUp:seat,cam:()=>[V(.25,1.75,5),V(.25,1.42,0)],hands:[{id:'seat',label:'Swing seat',kind:'pull',spring:1,o:grip,at:grip,a:()=>pos(0),b:()=>pos(TH(1)),get:()=>st.hold?st.h:0,grab(){if(st.hold)return;st.hold=1;st.froze=0;st.free=0;st.w=0;st.h=clamp(Math.round(hgt()*20)/20,0,1);},set:t=>{st.h=Math.round(t*20)/20;},end(){if(!st.hold)return;st.hold=0;st.free=1;st.rel=st.h;st.th=TH(st.h);st.E0=M*10*st.h;st.w=0;if(Math.abs(st.h-.8)<.011)st.good=1;}},fr.hand('freeze','Freeze button',()=>{st.froze=st.froze?0:1;if(st.froze&&st.E0>100&&Math.abs(st.th)<.22)st.ok=1;},{lock:()=>!st.free||st.E0<40})],
      reset(){Object.assign(st,{th:0,w:0,hold:0,h:0,E0:0,free:0,froze:0,rel:0,good:0,ok:0});},
      step(dt){if(st.hold)st.th=lerp(st.th,TH(st.h),ease(dt,14));else if(!st.froze){const n=6,h=dt*.55/n;for(let i=0;i<n;i++){st.w+=(-10/L*Math.sin(st.th)-st.w*.035)*h;st.th+=st.w*h;}}
        s.rotation.z=-st.th;fr.in(st.froze);const e=st.hold?M*10*st.h:st.E0,ep=M*10*hgt(),ek=st.hold?0:.5*M*spd()**2;B1.to(ep/400*.86);B2.to(ek/400*.86);B3.to(Math.max(0,e-ep-ek)/400*.86);},
      read:()=>[['Height',`${hgt().toFixed(2)} m`],['Speed',`${f1(st.hold?0:spd())} m/s`],['Potential store',`${num(M*10*hgt())} J`],['Kinetic store',`${num(st.hold?0:.5*M*spd()**2)} J`]],
      done:[()=>st.good,()=>st.ok],
      tags:[[V(1.9,.9,-.5),()=>'Ep'],[V(2.2,.9,-.5),()=>'Ek'],[V(2.52,.9,-.5),()=>'Lost'],[V(),()=>st.hold?`${st.h.toFixed(2)} m`:st.froze?st.ok&&Math.abs(st.th)<.22?'Fastest here':'Not the fastest point. Press to go on':'',()=>pos(st.th).add(V(0,-.3,0))],[V(-1.75,.5,.75),()=>'Freeze']]};
  }

  { /* hot bench */
    const g=place('hotbench'),st={t:0,turn:0,Tb:30,Tw:30,r:[30,30],swap:0,noon:0};solidAt('hotbench',2.9,1.3,.9);
    fixed(g,b=>{b.cyl('m','#5d6568',1.45,1.5,.12,0,.06,0,0,0,0,lo?20:44);b.cyl('metal','metal',.12,.14,.5,0,.3,0);});front(g,'hotbench',2.3,.33,1.5);post(g,-1.71,.36,.58,.44);fixed(g,b=>b.box('m','#30383c',2.4,.5,.08,0,.3,1.46));
    const tt=new T.Group();tt.position.y=.52;g.add(tt);fixed(tt,b=>{b.box('m','#30383c',2.3,.06,.5,0,0,0);b.box('m','#1c2022',1.0,.12,.62,-.62,.1,0);});const w=me(tt,new T.BoxGeometry(1.0,.12,.62),'#ffffff',{rough:.12},.62,.1,0);
    const A0=2.62,sunAt=t=>{const a=lerp(A0,Math.PI/2,t);return V(Math.cos(a)*2.05,.75+Math.sin(a)*2.05,-.25);},sun=new T.Group();g.add(sun);flat(sun,new T.SphereGeometry(.2,20,14),'#ffd257');fixed(sun,b=>{b.tor('m',HAND,.24,.03,0,0,0);b.cyl('m',HAND,.05,.05,.2,0,.32,0);});hit(sun,.32);
    fixed(g,b=>{const n=lo?12:24;for(let i=0;i<n;i++){const t=(i+.5)/n,p=sunAt(t),q=sunAt(t+.01);b.box('metal','metal',2.05*(A0-Math.PI/2)/n+.02,.04,.04,p.x,p.y,-.42,0,0,Math.atan2(q.y-p.y,q.x-p.x));}for(const t of [0,1]){const p=sunAt(t);b.cyl('metal','metal',.03,.03,p.y,p.x,p.y/2,-.42);}});
    const rays=[-.62,.62].map(()=>arrow(g,'#ff8a3a',.022)),lv=lever(g,1.62,.75,.95,1);post(g,1.62,.95,.72,.16);
    const th=()=>{const q=new T.Group();fixed(q,b=>{b.cyl('m','white',.035,.035,.42,0,.2,0);b.sph('m',RD,.05,0,0,0);b.box('m',HAND,.13,.06,.05,0,.44,0);});const c=me(q,new T.CylinderGeometry(.018,.018,1,8).translate(0,.5,0),RD,{},0,.02,.026);q.to=f=>c.scale.y=.05+f*.33;return q;},t1=th(),t2=th(),at=[null,null],hot=i=>(st.turn<.5)===(i===0)?st.Tb:st.Tw;
    const spots=[['b0',V(-.62,.72,.12)],['b1',V(.62,.72,.12)]],dropT=n=>id=>{const i=id==='b0'?0:id==='b1'?1:-1;if(i>=0&&at[i]!==null&&at[i]!==n)return false;at.forEach((v,j)=>{if(v===n)at[j]=null;});if(i>=0){at[i]=n;}};
    out.hotbench={g,cam:()=>[V(0,1.95,4.4),V(0,1.32,0)],hands:[carry(g,'t1','Thermometer 1',t1,[['rack',V(-1.82,.62,.3)],...spots],dropT(0),{hy:.25,r:.2}),carry(g,'t2','Thermometer 2',t2,[['rack',V(-1.6,.62,.42)],...spots],dropT(1),{hy:.25,r:.2}),{id:'sun',label:'Sun lamp',kind:'pull',o:sun,a:sunAt(0),b:sunAt(1),get:()=>st.t,set:t=>{st.t=t;},nudge:.1},lv.hand('swap','Turntable lever',()=>st.goal||0,t=>{st.goal=t;},{end(){st.goal=st.goal>.5?1:0;},nudge:1,lock:()=>st.t<.9})],
      reset(){Object.assign(st,{t:0,turn:0,goal:0,Tb:30,Tw:30,r:[30,30]});at.fill(null);},
      step(dt){st.turn=lerp(st.turn,st.goal||0,ease(dt,4));tt.rotation.y=st.turn*Math.PI;lv.to(st.goal||0);sun.position.copy(sunAt(st.t));const el=Math.PI-lerp(A0,Math.PI/2,st.t),I=Math.sin(el);st.Tb+=(34*I-(st.Tb-30))*dt*.3;st.Tw+=(9*I-(st.Tw-30))*dt*.3;
        [t1,t2].forEach((t,n)=>{const i=at.indexOf(n),v=i<0?30:hot(i);st.r[n]=lerp(st.r[n],v,ease(dt,1.1));t.to(clamp((st.r[n]-20)/50,0,1));});rays.forEach((a,i)=>{const x=i?.62:-.62,p=sun.position,dx=x-p.x,dy=.9-p.y,d=Math.hypot(dx,dy);a.aim(p.x+dx/d*.34,p.y+dy/d*.34,.1,Math.atan2(dy,dx),(d-.5)*(.55+.45*I));});},
      read:()=>[0,1].map(i=>[`${i?'Right':'Left'} seat, ${(st.turn<.5)===(i===0)?'black':'white'}`,at[i]===null?'No thermometer':`${num(st.r[at[i]])} °C`]).concat([['Sun',st.t>.97?'Noon':st.t<.1?'Early morning':'Morning']]),
      done:[()=>at[0]!==null&&at[1]!==null&&st.t>.95&&st.turn<.05&&st.r[at[0]]-st.r[at[1]]>12,()=>at[0]!==null&&at[1]!==null&&st.turn>.95&&st.r[at[1]]-st.r[at[0]]>12],
      tags:[[V(-.62,.5,.5),()=>st.turn<.5?'Dull black':'Shiny white'],[V(.62,.5,.5),()=>st.turn<.5?'Shiny white':'Dull black'],[V(1.62,.5,1.1),()=>'Turntable'],[V(-1.86,1.35,-.2),()=>'Morning'],[V(.38,2.86,-.2),()=>'Noon']]};
  }

  { /* pandan */
    const g=place('pandan'),st={crush:0,T:20,q:20,t:0,acc:0,open:0,hit:0,times:[null,null],n:0},N=70,NOSE=V(1.3,1.5,.12),SRC=V(-1.15,1.12,.05);let seed=1;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    table(g,1.5,.8,.8,-1.15,0,'#7a5a3a');front(g,'pandan',1.5,.45,.4,-1.15);k.solid(SPOTS.pandan.at[0]+.4,SPOTS.pandan.at[0]+1.9,SPOTS.pandan.at[2]-.4,SPOTS.pandan.at[2]+.4,k.y0,k.y0+.8);
    fixed(g,b=>{b.cyl('m','#8d8f8c',.2,.13,.2,-1.15,.9,.05);b.cyl('m','#5d5f5c',.16,.16,.01,-1.15,1.0,.05);b.box('m','#30383c',1.0,.05,.7,1.3,.025,0);});
    const leaf=new T.Group();leaf.position.set(-1.15,1.04,.05);g.add(leaf);fixed(leaf,b=>{for(let i=0;i<4;i++)b.box('m',i%2?'#3f8a35':'#57a645',.05,.012,.44,(i-1.5)*.05,.02+i*.012,0,i*.35-.5,.15);});
    const pes=new T.Group();g.add(pes);fixed(pes,b=>{b.cyl('m','#8d8f8c',.055,.075,.34,0,.17,0);b.sph('m',HAND,.075,0,.38,0);});hit(pes,.2,0,.25,0);const show=t=>pes.position.set(-1.15,1.42-t*.4,.05);show(0);
    const wh=wheel(g,-1.72,1.02,.36,.75);post(g,-1.72,.26,1.0,.14);const tm=thermo(g,-.55,.82,-.2,.7),me_=you(g,p=>{p.rotation.y=-Math.PI/2;p.position.set(1.42,.05,0);p.scale.setScalar(.95);}),fresh=button(g,-.72,.8,.22,.75,'#57a645');
    const bl=balls(g,N,lo?.026:.022),P=Array.from({length:N},()=>({x:0,y:0,z:0,a:0,b:0})),box=[-1.75,1.75,.95,2.35,-.5,.6];
    const clear=()=>{st.crush=st.t=st.acc=st.open=st.hit=0;seed=4711;P.forEach(p=>{p.x=SRC.x+(rnd()-.5)*.18;p.y=SRC.y;p.z=SRC.z+(rnd()-.5)*.18;p.a=rnd()*6.28;p.b=rnd()*2-1;});};
    const tick=h=>{for(let i=0;i<N;i++){const p=P[i];if(rnd()<.05){p.a=rnd()*6.28;p.b=rnd()*2-1;}const c=Math.sqrt(1-p.b*p.b),v=1.5*h;p.x+=Math.cos(p.a)*c*v;p.y+=p.b*v;p.z+=Math.sin(p.a)*c*v;if(p.x<box[0]||p.x>box[1]){p.x=clamp(p.x,box[0],box[1]);p.a=Math.PI-p.a;}if(p.y<box[2]||p.y>box[3]){p.y=clamp(p.y,box[2],box[3]);p.b=-p.b;}if(p.z<box[4]||p.z>box[5]){p.z=clamp(p.z,box[4],box[5]);p.a=-p.a;}if(Math.hypot(p.x-NOSE.x,p.y-NOSE.y,p.z-NOSE.z)<.27)st.hit++;}};
    out.pandan={g,dressUp:me_,cam:()=>[V(0,1.9,4.1),V(0,1.32,0)],hands:[{id:'pestle',label:'Pestle',kind:'pump',verb:'Crush',o:pes,at:pes,spot:()=>V(-1.15,1.8-(st.show||0)*.4,.05),a:()=>V(-1.15,1.8,.05),b:()=>V(-1.15,1.4,.05),show:t=>{st.show=t;show(t);},on:d=>{st.crush=Math.min(3,st.crush+d);}},wh.hand('heat','Air heater',d=>{const o=st.q;st.q=clamp(st.q+d*2.2,20,40);st.T=Math.round(st.q);return st.q===o?0:d;},{lock:()=>st.open&&!st.arr}),fresh.hand('fresh','Fresh leaf',()=>{clear();st.arr=0;},{lock:()=>!st.open})],
      reset(){Object.assign(st,{T:20,q:20,arr:0,times:[null,null]});clear();},
      step(dt){if(st.crush>2.4&&!st.open){st.open=1;}leaf.scale.set(1+st.crush*.05,Math.max(.25,1-st.crush*.25),1-st.crush*.16);tm.to((st.T-10)/40);fresh.in(!st.open);
        if(st.open&&!st.arr){const f=1+(st.T-20)*.035;st.acc+=dt*f;st.t+=dt;while(st.acc>1/60){st.acc-=1/60;tick(1/60);}if(st.hit>10){st.arr=1;st.times[st.T>=38?1:st.T<=22?0:2]=st.t;}}else if(st.open){st.acc+=dt;while(st.acc>1/60){st.acc-=1/60;tick(1/60);}}
        P.forEach((p,i)=>bl.set(i,p.x,st.open?p.y:-9,p.z,st.open?1:.001,'#3fae4a'));bl.done();},
      read:()=>[['Air temperature',`${st.T} °C`],['Scent reaches you after',st.arr?`${f1(st.t)} s`:st.open?`${f1(st.t)} s so far`:'Not crushed yet'],['At 20 °C',st.times[0]?`${f1(st.times[0])} s`:'Not tried'],['At 40 °C',st.times[1]?`${f1(st.times[1])} s`:'Not tried']],
      done:[()=>st.arr,()=>st.times[1]!==null],
      tags:[[V(1.3,2.02,0),()=>st.arr?'I can smell it!':''],[V(-1.15,.72,.5),()=>st.crush<2.4?'Pandan leaf':'Scent particles'],[V(-.72,.72,.5),()=>st.open?'Fresh leaf':''],[V(-1.85,.78,.5),()=>'Heater']]};
  }

  { /* pond food chain */
    const g=place('pond'),st={gone:0,t:0,pop:[1,1,1,1]};table(g,3.3,1.15,.8,0,0,'#5d4a35');solidAt('pond',3.3,1.15,1);
    const list=[['algae','Algae',b=>{for(let i=0;i<9;i++)b.sph('m',i%2?'#5f9a35':'#7ab648',.055,Math.sin(i*2.4)*.09,(i%3)*.03-.03,Math.cos(i*2.4)*.09);b.tor('m',HAND,.15,.012,0,-.07,0,Math.PI/2);}],
      ['tadpole','Tadpole',b=>{b.sph('m','#3b342c',.085,.06,0,0,[1.2,.9,1]);b.add('m','#4d4439',new T.ConeGeometry(.045,.26,6),mat4(-.13,0,0,0,0,Math.PI/2,[1,1,.35]));for(const s of [-1,1])b.sph('m','#fff',.018,.12,.03,s*.05);b.tor('m',HAND,.15,.012,0,-.07,0,Math.PI/2);}],
      ['fish','Small fish',b=>{fishy(b,'#e29a3f',0,.02,0,.95,'#c96f2a');b.tor('m',HAND,.15,.012,0,-.07,0,Math.PI/2);}],
      ['bird','Kingfisher',b=>{b.sph('m','#1f8fc9',.1,0,.03,0,[1.15,1.1,.9]);b.sph('m','#f5efe2',.075,.05,.0,0,[1,1.05,.9]);b.sph('m','#1f8fc9',.07,.08,.15,0);b.add('m','#2b2f30',new T.ConeGeometry(.02,.17,6),mat4(.21,.145,0,0,0,-Math.PI/2));b.add('m','#1673a6',new T.ConeGeometry(.05,.16,4),mat4(-.14,-.03,0,0,0,1.9,[1,1,.4]));for(const s of [-1,1])b.sph('m','#10181b',.012,.12,.17,s*.05);b.tor('m',HAND,.15,.012,0,-.07,0,Math.PI/2);}]];
    const ch=foodChain(kit,g,list,{gap:.78,y:.8,z:-.05,tray:.42,zf:.6,names:['Producer','Eats algae','Eats tadpoles','Eats fish'],order:[2,0,3,1],lock:()=>st.gone});
    const sc=screen(g,1.9,.72,0,2.0,-.45,0,-.02),tk=tank(g,1.7,.5,.34,0,1.02,-.42,'#5aa7a0',.25);fixed(g,b=>{for(const s of [-1,1])b.cyl('metal','metal',.025,.025,.9,s*.8,1.2,-.55);b.box('m','#30383c',1.76,.2,.4,0,.9,-.42);});
    const al=balls(g,24,.035),td=balls(g,12,.032),fs=balls(g,6,.05),net=new T.Group();fixed(net,b=>{b.cyl('m',HAND,.016,.016,.55,.22,.2,0,0,0,-.8);b.tor('m',HAND,.12,.014,0,0,0,Math.PI/2);b.add('m','#e9e6dc',new T.ConeGeometry(.115,.2,10,1,true),mat4(0,-.1,0,Math.PI));});
    out.pond={g,cam:()=>[V(0,2.15,3.9),V(0,1.32,0)],hands:[...ch.hands,carry(g,'net','Net',net,[['hook',V(1.35,1.15,.15)],['tank',V(0,1.4,-.38)]],id=>{if(id==='tank'&&!st.gone){st.gone=1;st.t=0;}},{back:1,r:.24,lock:()=>!ch.st.right()||st.gone})],
      reset(){Object.assign(st,{gone:0,t:0,pop:[1,1,1,1]});ch.st.reset();},
      step(dt){if(st.gone)st.t+=dt;const p=st.pop,T_=st.t;if(st.gone){p[1]=Math.max(0,p[1]-dt*1.4);p[0]=lerp(p[0],1.75,ease(dt,.35));p[2]=lerp(p[2],ss(1,3,T_)>0?.2:1,ease(dt,.45)*ss(1,3,T_));p[3]=lerp(p[3],.3,ease(dt,.4)*ss(4,6.5,T_));}
        const w=performance.now()/1000;for(let i=0;i<24;i++)al.set(i,-.78+(i*.7549%1)*1.56,1.06+(i%3)*.03+(i>13?.05:0),-.42+(i%5-2)*.05,i<p[0]*13.7?1.2:.001,'#6aa84f');for(let i=0;i<12;i++)td.set(i,-.7+((i*.31+w*.03)%1)*1.4,1.18+Math.sin(w+i*2)*.06,-.42+(i%4-1.5)*.07,i<p[1]*12?[1.7,1,1]:.001,'#3b342c');for(let i=0;i<6;i++)fs.set(i,Math.sin(w*.35+i*1.1)*.7,1.33+Math.sin(w*.7+i)*.05,-.42+(i%3-1)*.08,i<Math.round(p[2]*6)?[1.6,.9,.55]:.001,'#e29a3f');al.done();td.done();fs.done();
        sc.draw((c,W,h)=>{sc.text(ch.st.right()?'Numbers in the pond':`Links in the right place: ${ch.st.count()} of 4`,12,20,20,'#ffe3a1');['Algae','Tadpoles','Small fish','Kingfishers'].forEach((n,i)=>{const x=W*(.13+i*.248);c.fillStyle=['#7ab648','#a58f74','#ffae4a','#4fb4ec'][i];const b=(ch.st.right()?p[i]:0)*h*.32;c.fillRect(x-28,h*.82-b,56,Math.max(2,b));sc.text(n,x,h*.92,17,'#fff','center');});c.strokeStyle='rgba(255,255,255,.5)';c.setLineDash([5,5]);c.lineWidth=2;c.beginPath();c.moveTo(12,h*.5);c.lineTo(W-12,h*.5);c.stroke();c.setLineDash([]);},dt);},
      read:()=>ch.st.right()?[['Algae',`${num(st.pop[0]*100)}%`],['Tadpoles',`${num(st.pop[1]*100)}%`],['Small fish',`${num(st.pop[2]*100)}%`],['Kingfishers',`${num(st.pop[3]*100)}%`]]:[['Food chain',`${ch.st.count()} of 4 in place`],['Hint',ch.st.wrong()?'One is in the wrong place':'Start with the living thing that makes its own food']],
      done:[()=>ch.st.right(),()=>st.gone&&st.t>9],
      tags:[[V(1.38,1.62,.15),()=>ch.st.right()&&!st.gone?'Net':'']]};
  }
  return out;
}
