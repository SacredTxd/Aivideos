// The four Chinese medicine exhibits and the 八段锦 class game. See rigs-plane.js for what a rig returns.
import {solidFor} from './rigs-body.js';
import {puppet} from './puppet.js';
import {CLASS,SONG} from './tcm.js';
import {NEUTRAL,MOVES,LINE,TOTAL,HOLD,POINTS,solve,reach,armOf,poseAt,stepAt,poseOf,blend,scorer,handScore,worth} from './moves.js';
export function tcmRigs(kit){
  const {T,S,k,mat4,clamp,lerp,ss,lo,V,place,me,flat,fixed,pane,hit,balls,wheel,pump,button,carry,table,screen,label,f1,num,ease,front,mixC,ramp,crank,GR,RD,BL,HAND}=kit,out={},C1='#5a3524',solidAt=solidFor(k),E=Math.PI/2,clock=()=>performance.now()/1000;

  { /* tuina: the same push on a large and a small area, then rolling a stiff muscle */
    const g=place('tuina'),st={p:0,t:0,r:0,w:0,ok:0},FM=60,XP=-.62,XT=-.08,XR=[.3,.72],Y0=1.13;solidAt('tuina',2.7,1.1,1.5);front(g,'tuina',2.4,.42,.53);
    fixed(g,b=>{b.box('m',C1,2.5,.6,.96,0,.32,0);b.box('m','#3f6d63',2.66,.14,1.06,0,.72,0);b.box('metal','metal',2.68,.03,1.08,0,.64,0);
      // the practice back: shoulders, ribs, waist and a folded towel
      const nx=lo?14:34,nz=lo?8:18,p=[],ix=[],prof=x=>lerp(.335,.245,ss(-.75,.42,x))+.05*ss(.45,.85,x),wide=x=>lerp(.41,.34,ss(-.7,.4,x))+.05*ss(.45,.8,x)-.3*ss(-.72,-1.0,x);
      for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){const x=-1+1.9*i/nx,u=-1+2*j/nz,e=Math.sqrt(Math.max(0,1-Math.abs(u)**2.8)),end=ss(-1.0,-.86,x);p.push(x,.78+prof(x)*e*Math.max(.05,end)-.028*Math.exp(-((u/.07)**2))+.014*Math.exp(-(((Math.abs(u)-.24)/.12)**2)),wide(x)*u);}
      for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=i*(nz+1)+j;ix.push(a,a+1,a+nz+1,a+1,a+nz+2,a+nz+1);}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setIndex(ix);q.computeVertexNormals();b.add('m','#dba981',q,mat4());
      for(const q of [-1,1]){b.add('m','#dba981',new T.CapsuleGeometry(.085,.62,4,lo?8:16),mat4(-.34,.9,q*.45,0,q*-.03,E));b.sph('m','#dba981',.125,-.68,.95,q*.36,[1.1,1,1]);}b.add('m','#dba981',new T.CapsuleGeometry(.085,.16,4,lo?8:16),mat4(-.93,.97,0,0,0,E));b.box('m','#e9e5d8',.42,.12,1.0,1.06,.99,0,0,0,-.05);b.box('m','#c9d8d2',.42,.05,1.02,1.06,1.07,0,0,0,-.05);b.tor('m','#e9e5d8',.17,.07,-1.14,.86,0,0,E);});
    // the skin under each hand shows how much of it takes the force
    const spot=(x,r)=>{const m=flat(g,new T.CircleGeometry(r,24).rotateX(-E),'#ffd257',{transparent:true,opacity:.0,depthWrite:false},x,Y0+.012,.12);m.renderOrder=2;return m;},sp=[spot(XP,.13),spot(XT,.032)];
    const skin='#c98f6c',cuff='#3f6d63',hp=new T.Group(),ht=new T.Group(),hr=new T.Group();g.add(hp,ht,hr);
    fixed(hp,b=>{b.add('m',skin,new T.CapsuleGeometry(.07,.09,4,12),mat4(0,.05,0,0,E,0,[1.2,1,.55]));for(let i=0;i<4;i++)b.add('m',skin,new T.CapsuleGeometry(.021,.12,3,8),mat4(-.062+i*.042,.045,-.16,0,E+.05));b.add('m',skin,new T.CapsuleGeometry(.024,.09,3,8),mat4(.11,.05,-.03,.9,E));b.cyl('m',skin,.052,.045,.26,0,.19,.06,0,.35);b.cyl('m',cuff,.075,.07,.2,0,.4,.14,0,.35);b.tor('m',HAND,.066,.02,0,.29,.1,0,E+.35);});
    fixed(ht,b=>{b.sph('m',skin,.07,0,.17,.02,[1,.9,1.15]);b.add('m',skin,new T.CapsuleGeometry(.027,.1,3,10),mat4(0,.07,0));for(let i=0;i<3;i++)b.add('m',skin,new T.CapsuleGeometry(.022,.07,3,8),mat4(.055,.15+i*.032,-.03,0,0,E*.8));b.cyl('m',skin,.05,.045,.22,0,.31,.07,0,.3);b.cyl('m',cuff,.075,.07,.18,0,.48,.13,0,.3);b.tor('m',HAND,.064,.02,0,.38,.09,0,E+.3);});
    fixed(hr,b=>{b.add('m',skin,new T.CapsuleGeometry(.055,.1,4,12),mat4(0,.06,0,0,0,E));for(let i=0;i<4;i++)b.sph('m',skin,.026,-.07+i*.045,.05,-.05,[1,1,1.3]);b.cyl('m',skin,.05,.046,.26,0,.17,.12,0,.85);b.cyl('m',cuff,.072,.07,.2,0,.31,.28,0,.85);b.tor('m',HAND,.064,.02,0,.24,.2,0,E+.85);});
    hit(hp,.2,0,.25,.08);hit(ht,.18,0,.32,.06);hit(hr,.2,0,.17,.14);
    const knot=me(g,new T.SphereGeometry(.15,lo?12:26,lo?8:16),'#b8453a',{rough:.6},.51,Y0-.045,.12);
    const sc=screen(g,1.02,.72,1.3,1.78,-.35,-.32);fixed(g,b=>b.box('metal','#59636a',.06,1.5,.05,1.3,.75,-.42));const F=t=>t*FM,Pp=()=>F(st.p)/.008,Pt=()=>F(st.t)/.0004;
    const press=(id,lab,o,x,key)=>({id,label:lab,kind:'pull',verb:'Press',o,at:o,a:V(x,1.5,.2),b:V(x,1.1,.2),get:()=>st[key],set:t=>{st[key]=t;},nudge:1/24});
    out.tuina={g,cam:()=>[V(.1,2.45,2.95),V(.12,1.12,0)],hands:[press('palm','Palm of the hand',hp,XP,'p'),press('thumb','Thumb',ht,XT,'t'),{id:'roll',label:'Rolling hand',kind:'pull',verb:'Roll',o:hr,at:hr,a:V(XR[0]-.03,1.3,.24),b:V(XR[1]+.03,1.3,.24),get:()=>st.r,set:t=>{st.w+=Math.abs(t-st.r);st.r=t;},nudge:.5}],
      reset(){Object.assign(st,{p:0,t:0,r:0,w:0,ok:0});},
      step(dt){hp.position.set(XP,Y0+.02+.2*(1-Math.min(1,st.p*8))-.02*st.p,.12);ht.position.set(XT,Y0+.01+.2*(1-Math.min(1,st.t*8))-.045*st.t,.12);const x=lerp(XR[0],XR[1],st.r);hr.position.set(x,Y0+.03+.03*Math.max(0,1-st.w/7),.12);hr.rotation.z=(.5-st.r)*.9;
        if(Math.abs(F(st.p)-40)<=2.6&&Math.abs(F(st.t)-40)<=2.6)st.ok=1;sp[0].material.color.set(ramp([[0,'#ffd257'],[2e4,'#ff8a3a'],[1.5e5,'#d8261a']],Pp()));sp[1].material.color.set(ramp([[0,'#ffd257'],[2e4,'#ff8a3a'],[1.5e5,'#d8261a']],Pt()));sp[0].material.opacity=st.p>.02?.75:0;sp[1].material.opacity=st.t>.02?.95:0;
        const soft=clamp(st.w/7,0,1);knot.scale.set(1.25+soft*.35,lerp(.62,.42,soft),lerp(.75,1,soft));knot.material.color.set(mixC('#b8453a','#dba981',soft*.85));
        sc.draw((c,w,h)=>{sc.text('Force',w*.05,h*.13,25,'#ffe3a1');sc.text('Pressure',w*.42,h*.13,25,'#ffe3a1');[['Palm',F(st.p),Pp()],['Thumb',F(st.t),Pt()]].forEach(([n,f,p],i)=>{const y=h*(.34+i*.34);sc.text(n,w*.05,y-h*.04,22);sc.text(`${num(f)} N`,w*.05,y+h*.1,28,'#7ff0c0');c.fillStyle='rgba(255,255,255,.15)';c.fillRect(w*.42,y+h*.03,w*.53,h*.1);c.fillStyle=i?'#ff7a4a':'#ffd257';c.fillRect(w*.42,y+h*.03,Math.max(2,w*.53*p/150000),h*.1);sc.text(`${num(p)} Pa`,w*.42,y-h*.03,30);});},dt);},
      read:()=>[['Palm, 0.0080 m²',`${num(F(st.p))} N, ${num(Pp())} Pa`],['Thumb, 0.0004 m²',`${num(F(st.t))} N, ${num(Pt())} Pa`],['Practice muscle',st.w>=7?'Soft':st.w>3?'Softer':'Stiff'],['Rolling',`${num(Math.min(99,Math.floor(st.w)))} strokes`]],
      done:[()=>st.ok,()=>st.w>=7],
      tags:[[V(XP,.86,.62),()=>`Palm: ${num(F(st.p))} N`],[V(XT,.86,.62),()=>`Thumb: ${num(F(st.t))} N`],[V(.51,.86,.62),()=>st.w>=7?'Soft again':'Stiff muscle']]};
  }

  { /* acupuncture: an examination on a bronze figure, and the nerves under the skin */
    const g=place('bronze'),st={lv:0,at:['tray','tray','tray'],ok:0,sig:0,run:-1,hit:0,tw:0},BZ='#9a6a35';solidAt('bronze',2.9,.9,2);front(g,'bronze',2.6,.24,.5);
    fixed(g,b=>{b.box('m',C1,2.9,.44,.9,0,.22,0);b.box('m','#6f4029',3,.05,1,0,.45,0);});const Q=.47;
    // the figure, 1.45 m tall. Joints are [x, y, z] above the plinth
    const J={sL:[-.19,1.19,0],eL:[-.36,.93,.02],wL:[-.49,.7,.09],hL:[-.5235,.6385,.11],sR:[.19,1.19,0],eR:[.37,.95,.0],wR:[.54,.76,.09],hR:[.5865,.7077,.11],tL:[-.09,.72,0],kL:[-.115,.4,.03],aL:[-.12,.07,0],tR:[.09,.72,0],kR:[.115,.4,.03],aR:[.12,.07,0]},limb=(b,a,c,r1,r2)=>{const p=V(...a),q=V(...c),d=q.clone().sub(p),l=d.length();b.add('metal',BZ,new T.CylinderGeometry(r2,r1,l,lo?8:18),new T.Matrix4().compose(p.add(q).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1)));b.sph('metal',BZ,r1,...a);b.sph('metal',BZ,r2,...c);};
    const fig=new T.Group();fig.position.y=Q;g.add(fig);fixed(fig,b=>{const sg=lo?12:28;b.add('metal',BZ,new T.LatheGeometry([[0,.66],[.13,.665],[.165,.73],[.15,.86],[.145,.95],[.185,1.08],[.2,1.17],[.165,1.235],[.06,1.265],[.05,1.33],[0,1.33]].map(a=>new T.Vector2(...a)),sg),mat4(0,0,0,0,0,0,[1,1,.62]));b.sph('metal',BZ,.105,0,1.43,.012,[.88,1.18,1]);b.sph('metal',BZ,.045,0,1.565,-.01);for(const s of [-1,1]){b.sph('metal',BZ,.025,s*.094,1.425,0,[.5,1.1,.8]);b.sph('metal','#5a3a1a',.011,s*.035,1.445,.105);}b.add('metal',BZ,new T.ConeGeometry(.016,.045,6),mat4(0,1.415,.118));b.box('metal','#6e4722',.036,.007,.012,0,1.375,.1);
      b.add('metal','#7a5026',new T.CylinderGeometry(.17,.2,.2,sg),mat4(0,.7,0,0,0,0,[1,1,.68]));limb(b,J.sL,J.eL,.056,.044);limb(b,J.eL,J.wL,.044,.03);limb(b,J.sR,J.eR,.056,.044);limb(b,J.eR,J.wR,.044,.03);limb(b,J.tL,J.kL,.085,.056);limb(b,J.kL,J.aL,.058,.036);limb(b,J.tR,J.kR,.085,.056);limb(b,J.kR,J.aR,.058,.036);
      // the hand at the left shows its back and the hand at the right shows its palm, so both thumbs point to the right
      for(const s of ['L','R']){const w=J['w'+s],h=J['h'+s],l=Math.hypot(h[0]-w[0],h[1]-w[1]),dx=(h[0]-w[0])/l,dy=(h[1]-w[1])/l,at=(u,v)=>[h[0]+dx*v-dy*u,h[1]+dy*v+dx*u,h[2]],a=Math.atan2(dx,-dy),q=s==='L'?-1:1;limb(b,w,at(0,-.02),.03,.03);b.sph('metal',BZ,.044,...at(0,0),[1,1.25,.52],0,0,a);
        for(let i=0;i<4;i++)b.add('metal',BZ,new T.CapsuleGeometry(.0105,.065-Math.abs(i-1.6)*.008,3,7),mat4(...at(-.03+i*.02,.078-Math.abs(i-1.6)*.004),0,0,a));b.add('metal',BZ,new T.CapsuleGeometry(.012,.055,3,7),mat4(...at(.05,.015),0,0,a+.5));b.add('metal',BZ,new T.CapsuleGeometry(.04,.1,4,10),mat4(q*.125,.035,.05,q*.12,E,0,[1,1,.75]));}
      // fine lines, as on the old teaching figures
      if(!lo)for(const s of [-1,1])for(let i=0;i<9;i++)b.sph('metal','#5a3a1a',.0065,s*(.05+.012*Math.sin(i)),.8+i*.045,.1+.012*Math.sin(i*.35));});
    const PT={hegu:V(-.497,.628+Q,.14),neiguan:V(.505,.795+Q,.115),zusanli:V(-.165,.33+Q,.06),crown:V(0,1.56+Q+.03,.03),knee:V(.115,.4+Q,.095)},HOLE=['hegu','neiguan','zusanli','crown'];
    fixed(g,b=>{for(const n of Object.keys(PT))if(n!=='crown')b.tor('metal','#3a2612',.014,.004,PT[n].x,PT[n].y,PT[n].z+.002);});
    const NM=[['hegu','Hegu','合谷','Hand, by the thumb'],['neiguan','Neiguan','内关','Inner forearm'],['zusanli','Zusanli','足三里','Leg, below the knee']];
    // needles with a wound handle. They point into the figure
    const need=NM.map((n,i)=>{const o=new T.Group();fixed(o,b=>{b.cyl('metal','#dfe6ea',.004,.004,.12,0,0,.05,0,E);b.cyl('m',HAND,.014,.014,.1,0,0,.15,0,E);b.sph('m',HAND,.02,0,0,.205);b.sph('m',['#d8452f','#2f8fe0','#19a368'][i],.018,0,0,.1);});return o;});
    const tray=NM.map((n,i)=>V(-1.12+i*.17,.66,.24));fixed(g,b=>{b.box('m','#22292c',.62,.03,.3,-.95,.6,.24);b.box('m','#3a2418',.05,.14,.05,-.95,.53,.24);});NM.forEach((n,i)=>label(g,`${n[2]} ${n[1]}`,.62,.17,-1.12,1.95-i*.28,.05,['#d8452f','#2f6fc0','#14804f'][i],'#fff'));fixed(g,b=>{b.box('m',C1,.7,.92,.04,-1.12,1.67,.02);b.cyl('m',C1,.025,.025,.8,-1.12,.85,.0);});
    const p=pump(g,1.08,.47,.18,.92);fixed(g,b=>{b.cyl('metal','#b98a4a',.02,.02,.7,.75,.52,-.1,0,0,E);b.cyl('m','#30383c',.045,.045,.05,1.36,.49,-.12);});pane(g,new T.CylinderGeometry(.05,.05,.8,lo?10:20),1.36,.91,-.12,.3);const wt=me(g,new T.CylinderGeometry(.042,.042,.78,lo?10:18).translate(0,.39,0),'#4fa9d8',{rough:.2},1.36,.52,-.12);
    const drops=balls(g,18,.011,{rough:.15}),imp=balls(g,9,.02,{emissive:'#ffb000',emissiveIntensity:1.4}),path=[PT.hegu,V(-.49,.7+Q,.13),V(-.37,.93+Q,.08),V(-.19,1.17+Q,.08),V(0,1.2+Q,.13),V(0,1.33+Q,.09),V(0,1.47+Q,.125)],Ls=[0];for(let i=1;i<path.length;i++)Ls.push(Ls[i-1]+path[i].distanceTo(path[i-1]));const LT=Ls.at(-1),along=(s,v)=>{let j=1;while(j<path.length-1&&s>Ls[j])j++;return v.copy(path[j-1]).lerp(path[j],clamp((s-Ls[j-1])/(Ls[j]-Ls[j-1]),0,1));};
    const nerve=flat(g,new T.TubeGeometry(new T.CatmullRomCurve3(path,false,'catmullrom',.2),lo?16:40,.006,5),'#ffe07a',{transparent:true,opacity:0,depthTest:false});nerve.renderOrder=6;const brain=flat(g,new T.SphereGeometry(.075,16,12),'#ffcf4a',{transparent:true,opacity:0,depthTest:false},0,1.47+Q,.05);brain.renderOrder=6;const v=V();
    const tk=wheel(g,PT.hegu.x,PT.hegu.y,PT.hegu.z+.13,.34);
    const right=i=>st.at[i]===NM[i][0],good=()=>NM.every((n,i)=>right(i));
    out.bronze={g,cam:()=>[V(.08,1.55,3.3),V(.08,1.28,0)],hands:[...NM.map((n,i)=>carry(g,'n'+i,n[1]+' needle',need[i],[['tray',tray[i]],...Object.entries(PT)],to=>{if(to!=='tray'&&st.at.some((a,j)=>j!==i&&a===to))return false;st.at[i]=to;},{r:.075,hy:0,lock:()=>st.ok,quiet:i>0})),p.hand('pump','Fill with water',d=>{st.lv=Math.min(1,st.lv+d*.24);}),tk.hand('twirl','Twirl the Hegu needle',d=>{st.tw+=Math.abs(d);if(st.tw>1&&st.run<0){st.run=0;st.tw=0;}},{lock:()=>!st.ok})],
      reset(){Object.assign(st,{lv:0,at:['tray','tray','tray'],ok:0,sig:0,run:-1,hit:0,tw:0});},
      step(dt){for(let i=0;i<3;i++)need[i].rotation.set(st.at[i]==='crown'?-E:st.at[i]==='tray'?-.5:0,st.at[i]==='zusanli'?-.6:0,0);need[0].rotation.z=tk.a.rotation.z;wt.scale.y=lerp(wt.scale.y,Math.max(.01,st.lv),ease(dt,8));if(st.lv>=1&&good())st.ok=1;tk.h.visible=!!st.ok;
        // water runs from every hole that a needle has opened in the wax. Only the hole named on the card earns a tick
        for(let i=0;i<3;i++){const on=st.lv>=1&&HOLE.includes(st.at[i]);for(let j=0;j<6;j++){const t=(clock()*1.1+j/6+i*.13)%1;if(on){const q=PT[st.at[i]];drops.set(i*6+j,q.x,q.y-t*t*.42,q.z+.02+t*.07,1,'#8fd0f0');}else drops.set(i*6+j,0,-9,0,.001);}}drops.done();
        if(st.run>=0){st.run+=dt*.5;if(st.run>1.25){st.run=-1;st.sig++;}}if(st.run>1&&!st.hit)st.hit=1;nerve.material.opacity=lerp(nerve.material.opacity,st.ok?.55:0,ease(dt,4));nerve.visible=nerve.material.opacity>.02;const br=st.run>.95?1:0;brain.material.opacity=lerp(brain.material.opacity,br*.75,ease(dt,8));brain.visible=brain.material.opacity>.02;
        for(let i=0;i<9;i++){const s=st.run-i*.028;if(st.run>=0&&s>0&&s<1){along(s*LT,v);imp.set(i,v.x,v.y,v.z+.02,1-i*.08,'#ffd24a');}else imp.set(i,0,-9,0,.001);}imp.done();},
      read:()=>NM.map((n,i)=>[`${n[2]} ${n[1]}`,st.lv>=1&&st.at[i]!=='tray'?(right(i)?'Correct':st.at[i]==='knee'?'No hole here':'Wrong point'):n[3]]).concat([['Water',`${num(st.lv*100)}%`]]),
      done:[()=>st.ok,()=>st.hit],
      tags:[[V(-.95,.5,.5),()=>st.at.includes('tray')?'Drag each needle to its point':''],[V(1.36,1.42,-.1),()=>st.lv>=1?'Full':'Water level'],[V(0,1.75+Q,.1),()=>st.run>.95?'The brain feels it':''],[V(-.1,1.2+Q,.2),()=>st.run>=0&&st.run<.95?'Nerve impulse':'']]};
  }

  { /* herbs: a herbalist's steelyard, then a pot to brew the tea in */
    const g=place('herbs'),st={w:0,h:-1,n:0,pot:[0,0,0],a:0,T:25,q:0,c:0,sp:0,ang:0,say:0},CM=.115,FX=-.42,FY=1.86;table(g,3.5,1,.82,0,0,C1);front(g,'herbs',2.6,.4,.5);solidAt('herbs',3.5,1,2.3);
    const HB=[['Chrysanthemum','菊花',5,'#f3e3a0'],['Goji berries','枸杞',10,'#c8321f'],['Red dates','红枣',15,'#7a2418']];
    fixed(g,b=>{b.cyl('m','#6f4029',.03,.035,1.25,FX,1.44,-.2);b.box('m','#6f4029',.34,.05,.26,FX,.845,-.2);b.box('m','#6f4029',.05,.05,.26,FX,2.05,-.1);b.cyl('m','#b3261e',.008,.008,.16,FX,1.95,0);});
    const beam=new T.Group();beam.position.set(FX,FY,0);g.add(beam);fixed(beam,b=>{b.cyl('m','#e9dcc0',.016,.022,1.62,.28,0,0,0,0,E);for(const x of [-.53,1.09])b.cyl('metal','#c9a24a',.026,.026,.05,x,0,0,0,0,E);for(let i=0;i<=16;i++)b.sph('metal','#5a3a1a',i%2?.005:.009,i*.5*CM,.016,.008);});
    for(let i=0;i<=8;i+=2)label(beam,`${i} cm`,.17,.065,i*CM,.095,0,'#2a1810','#ffe9c0');
    const pan=new T.Group();g.add(pan);fixed(pan,b=>{b.add('metal','#c9a24a',new T.SphereGeometry(.21,lo?12:28,lo?5:10,0,7,E+.55,E-.55),mat4(0,.1,0,0,0,0,[1,.62,1]));for(let i=0;i<3;i++){const a=i*2.094;b.cyl('m','#b3261e',.004,.004,.5,Math.sin(a)*.09,.28,Math.cos(a)*.09,0,Math.cos(a)*-.36,Math.sin(a)*.36,5);}});
    const bob=new T.Group();g.add(bob);fixed(bob,b=>{b.cyl('m','#b3261e',.005,.005,.22,0,-.1,0);b.cyl('metal','#c9a24a',.04,.065,.11,0,-.26,0,0,0,0,lo?8:18);b.tor('m',HAND,.05,.016,0,-.17,0,0,E);});hit(bob,.13,0,-.2,0);
    // three open drawers of herbs, each with a scoop
    const piece=(b,h,x,y,z,s=1,i=0)=>{if(h===0){b.sph('m','#f6eecb',.026*s,x,y,z,[1.2,.6,1.2]);b.sph('m','#e2b52e',.013*s,x,y+.012,z);}else if(h===1)b.sph('m','#c8321f',.014*s,x,y,z,[1.7,1,1],i*1.7,.3);else b.sph('m','#6e2016',.03*s,x,y,z,[1.5,1,1],i*1.3,.2);};
    const DX=[-.02,.36,.74],DZ=.27;fixed(g,b=>{DX.forEach((x,h)=>{b.box('m','#8a5434',.33,.14,.36,x,.9,DZ);b.box('m','#3a2418',.28,.02,.31,x,.965,DZ);for(let i=0;i<(lo?9:26);i++)piece(b,h,x-.11+(i*.618%1)*.22,.98+(i%3)*.012,DZ-.12+(i*.37%1)*.24,1,i);});});
    DX.forEach((x,i)=>k.plaque(g,`${HB[i][1]} ${HB[i][0]}`,.33,.075,[x,.905,DZ+.182],0,0,'#2a1810','#ffe9c0'));
    const scoop=HB.map((q,h)=>{const o=new T.Group();fixed(o,b=>{b.cyl('metal','#c9a24a',.055,.04,.03,0,0,0,0,0,0,lo?8:18);b.cyl('m',HAND,.012,.012,.17,.06,.05,.09,0,.95,-.4);b.sph('m',HAND,.02,.09,.1,.16);for(let i=0;i<6;i++)piece(b,h,Math.sin(i)*.026,.026,Math.cos(i*1.9)*.026,.9,i);});return o;});
    const heap=HB.map((q,h)=>{const o=new T.Group();fixed(o,b=>{for(let i=0;i<(lo?10:22);i++){const a=i*2.4,r=.11*Math.sqrt(i/22);piece(b,h,Math.sin(a)*r,.0+.03*(1-r/.11),Math.cos(a)*r,1,i);}});o.position.y=.03;pan.add(o);return o;});
    // the pot on its burner
    const PX=1.2;fixed(g,b=>{b.box('m','#30383c',.5,.1,.5,PX,.87,-.02);b.cyl('metal','#59636a',.15,.17,.03,PX,.935,-.02);});const ring=flat(g,new T.TorusGeometry(.13,.012,6,lo?14:30).rotateX(E),'#4a2018',{},PX,.955,-.02);
    pane(g,new T.CylinderGeometry(.215,.2,.33,lo?14:32,1,true),PX,1.14,-.02,.28,'#cfe6ee');fixed(g,b=>{b.tor('metal','#c3cbd0',.215,.012,PX,1.305,-.02,0,E);b.cyl('metal','#c3cbd0',.2,.2,.012,PX,.975,-.02);});const tea=me(g,new T.CylinderGeometry(.2,.19,.24,lo?14:30),'#dff0f0',{transparent:true,opacity:.72,rough:.1,depthWrite:false},PX,1.105,-.02),inpot=HB.map((q,h)=>{const o=new T.Group();fixed(o,b=>{for(let i=0;i<9;i++)piece(b,h,Math.sin(i*2.4+h)*.045*Math.sqrt(i),.0+(i%4)*.012,Math.cos(i*2.4+h)*.045*Math.sqrt(i),1.1,i);});o.position.set(PX,1.2-h*.07,-.02);g.add(o);return o;});
    const spoon=crank(g,PX,1.52,-.02,.62);spoon.h.rotation.x=-1.05;fixed(spoon.a,b=>b.cyl('m','#8a5434',.018,.018,.62,.0,.0,-.32,0,E));const heat=wheel(g,PX+.0,.72,.53,.55),steam=balls(g,10,.035,{transparent:true,opacity:.35,depthWrite:false});
    fixed(g,b=>{for(const [x,w] of [[-.86,.86],[.02,.86],[.9,.86]]){b.box('m','#5a3524',w,1.9,.04,x,1.78,-.44);b.box('m','#2c5a55',w-.09,1.78,.02,x,1.79,-.415);}b.box('m','#2a1810',.84,.68,.02,.92,2.32,-.395);});label(g,'Recipe 药方',.78,.14,.92,2.56,-.375,'#b3261e','#fff');HB.forEach((q,i)=>label(g,`${q[1]} ${q[0]} ${q[2]} g`,.8,.14,.92,2.39-i*.155,-.375,'#2a1810','#ffe9c0'));
    const full=()=>st.pot.every(Boolean),m=()=>st.n*5,diff=()=>m()*4-10*st.w,level=()=>st.n>0&&Math.abs(diff())<.01,rightNow=()=>level()&&m()===HB[st.h][2];
    const tip={id:'tip',label:'Tip into the pot',kind:'tap',verb:'Tip',o:pan,at:pan,lock:()=>!rightNow(),go(){st.pot[st.h]=1;st.n=0;st.h=-1;st.w=0;}};
    out.herbs={g,cam:()=>[V(.12,1.9,3.35),V(.12,1.5,0)],hands:[{id:'bob',label:'Counterweight',kind:'pull',verb:'Slide',o:bob,at:bob,a:V(FX,FY-.26,0),b:V(FX+8*CM,FY-.26,0),get:()=>st.w/8,set:t=>{st.w=Math.round(t*16)/2;},nudge:1/16,lock:full},...HB.map((q,h)=>carry(g,'h'+h,q[0],scoop[h],[['drawer',V(DX[h],1.06,DZ)],['pan',()=>V(pan.position.x,pan.position.y+.12,.02)]],to=>{if(to!=='pan')return;if(st.pot[h]||st.n&&st.h!==h||st.n>=4)return false;st.h=h;st.n++;st.say=0;},{r:.12,back:1,lock:()=>!!st.pot[h],quiet:h>0})),tip,{id:'clear',label:'Empty the pan',kind:'tap',o:pan,quiet:1,lock:()=>!st.n||rightNow(),go(){st.n=0;st.h=-1;}},heat.hand('heat','Burner knob',d=>{const o=st.q;st.q=clamp(st.q+d*.16,0,1);return st.q===o?0:d;},{lock:()=>!full()}),spoon.hand('stir','Stir the pot',d=>{st.sp=Math.min(1,st.sp+Math.abs(d)*.22);},{lock:()=>!full()})],
      reset(){Object.assign(st,{w:0,h:-1,n:0,pot:[0,0,0],T:25,q:0,c:0,sp:0,ang:0});},
      step(dt){const want=st.n||st.w?clamp(diff()/45,-1,1)*.2:0;st.ang=lerp(st.ang,want,ease(dt,4));const a=st.ang,c=Math.cos(a),n=Math.sin(a);beam.rotation.z=a;pan.position.set(FX-4*CM*c,FY-4*CM*n-.56,0);bob.position.set(FX+st.w*CM*c,FY+st.w*CM*n,0);
        heap.forEach((o,i)=>{o.visible=st.h===i&&st.n>0;o.scale.setScalar(.62+st.n*.14);});scoop.forEach((o,i)=>o.visible=!st.pot[i]);inpot.forEach((o,i)=>{o.visible=!!st.pot[i];o.rotation.y+=dt*st.sp*2.2;o.position.y=lerp(1.2-i*.07,1.02+i*.03,st.T>90?.4+.3*Math.sin(clock()*3+i*2):.9);});
        st.sp=Math.max(0,st.sp-dt*.35);st.T+=((25+75*st.q)-st.T)*ease(dt,.35);if(full())st.c=1-(1-st.c)*Math.exp(-dt*.085*2**((st.T-90)/18)*(.45+1.1*st.sp));tea.material.color.set(mixC('#dff0f0','#b8641c',Math.min(1,st.c*1.15)));ring.material.color.set(mixC('#4a2018','#ff5a1a',st.q));
        for(let i=0;i<10;i++){const t=(clock()*.35+i/10)%1,k2=ss(70,98,st.T);steam.set(i,PX+Math.sin(i*2.4+t*3)*.09,1.32+t*.55,-.02+Math.cos(i*2.4)*.08,k2*(1-t)*(.6+t),'#ffffff');}steam.done();},
      read:()=>full()?[['Water',`${num(st.T)} °C`],['Strength of the tea',`${num(st.c*100)}%`],['Burner',`${num(st.q*100)}%`],['Stirring',st.sp>.3?'Yes':'No']]:[['Herbs in the pan',st.n?`${m()} g`:'None'],['Moment of the pan',`${(m()*.01*4).toFixed(2)} N cm`],['Moment of the weight',`${(.1*st.w).toFixed(2)} N cm`],['Into the pot',`${st.pot.filter(Boolean).length} of 3`]],
      done:[full,()=>st.c>=.8],
      tags:[[V(),()=>st.w?`${f1(st.w)} cm`:'10 g weight',()=>V(bob.position.x,bob.position.y-.4,0)],[V(),()=>!st.n?'':level()?(rightNow()?'Level. Tip it in':`Level at ${m()} g. The recipe needs ${HB[st.h][2]} g`):diff()>0?'The herbs are heavier':'The weight is heavier',()=>V(pan.position.x,pan.position.y+.0,.1)],[V(PX,1.36,.2),()=>full()?`${num(st.T)} °C`:''],[V(DX[1],.8,.55),()=>st.n||full()?'':'One scoop is 5 g']]};
  }

  { /* 八段锦: a figure to pose, and the class to follow */
    const g=place('brocade'),D=k.BODY[S.look],[a1,a2]=armOf(D),st={L:[-.1,-.5],R:[.1,-.5],sq:0,st:.12,last:'R',ang:[170,170],dir:0,bent:0,straight:0,push:-1,safe:0,step:0},X=CLASS.gap,HL={L:[-.1,-.5],R:[.1,-.5]};let you=null,gm=null,mode='hand',was=NEUTRAL;
    const own=new T.Group();own.position.x=X;g.add(own);const grip={};for(const s of ['L','R']){const o=grip[s]=new T.Group();g.add(o);fixed(o,b=>{b.tor('m',HAND,.075,.017,0,0,0);b.sph('m',HAND,.03,0,0,.02);});hit(o,.13);}
    const foot=new T.Group(),hipG=new T.Group();g.add(foot,hipG);fixed(foot,b=>{b.tor('m',HAND,.085,.018,0,0,0,0,E);b.sph('m',HAND,.035,.1,0,0);});hit(foot,.13);fixed(hipG,b=>{b.box('m',HAND,.1,.07,.03,0,0,0);b.sph('m',HAND,.032,0,-.06,.02);});hit(hipG,.13);
    fixed(g,b=>{b.cyl('metal','metal',.03,.03,.86,1.85,.43,.55);b.cyl('m','dark',.18,.2,.04,1.85,.02,.55);});const bt=button(g,1.85,.86,.55,.7,HAND);
    const sc=screen(g,.94,.78,2.42,1.42,-.05,-.4);fixed(g,b=>{b.box('metal','#59636a',.05,1.06,.05,2.42,.53,-.1);b.box('m','dark',.5,.04,.4,2.42,.03,-.06);});
    const cg=new T.Group();own.add(cg);const cb=flat(cg,new T.SphereGeometry(.045,14,10),'#ffffff',{depthTest:false,transparent:true});cb.renderOrder=9;const cd=flat(cg,new T.TorusGeometry(.05,.014,6,20),'#12303a',{depthTest:false,transparent:true});cd.renderOrder=9;const ln=flat(g,new T.BoxGeometry(.012,1,.012).translate(0,.5,0),'#ffffff',{depthTest:false,transparent:true});ln.renderOrder=8;const base=flat(g,new T.BoxGeometry(1,.012,.3),'#2fd67b',{transparent:true,opacity:.75},X,.012,.05);
    const CGH=q=>.96-.85*q,half=()=>Math.max(.07,st.st)+.05,crit=()=>Math.atan2(half(),CGH(st.sq))*180/Math.PI,SHOVE=28;
    // a pose with the hands where the student put them. ref: the teacher's pose, which sets the legs, the trunk and how far forward the hands are
    const posed=(q,H,ref)=>{const s=solve({...q,kn:0},D),r=ref&&solve(ref,D),o={...q,kn:0};for(const n of ['L','R']){const sgn=n==='L'?-1:1,sh=s.A[n].sh,z=r?r.A[n].ha[2]-r.A[n].sh[2]:.1,hint=r?r.A[n].u.map((v,i)=>v-(r.A[n].ha[i]-r.A[n].sh[i])*.3):[sgn,-.35,-.25],[u,f]=reach(sh,[sh[0]+H[n][0],sh[1]+H[n][1],sh[2]+z],a1,a2,hint);o[n]=[u,f,f];}return o;};
    const bend=n=>{const [u,f]=you.q[n];return 180-Math.acos(clamp(u[0]*f[0]+u[1]*f[1]+u[2]*f[2],-1,1))*180/Math.PI;};
    const wear=q=>{you.q=q;you.set(q);for(const n of ['L','R']){const [x,y,z]=you.at.A[n].ha;grip[n].position.set(X+x,y,z+.03);}};
    const move=(n,lab)=>({id:n==='L'?'left':'right',label:lab,kind:'move',verb:'Drag',o:grip[n],item:grip[n],to(v){const H=gm?HL:st,sh=you.at.A[n].sh,x=v.x-X-sh[0],y=v.y-sh[1],l=Math.hypot(x,y),k2=Math.min(1,(a1+a2)*.995/(l||1));H[n]=[x*k2,y*k2];st.last=n;},nudge(dx,dy){const H=gm?HL:st,x=H[n][0]+dx*.05,y=H[n][1]+dy*.05,l=Math.hypot(x,y),k2=Math.min(1,(a1+a2)*.995/(l||1));H[n]=[x*k2,y*k2];st.last=n;}});
    const arms=[move('L','Hand on the left'),move('R','Hand on the right')],hold=()=>gm&&mode==='hand'&&gm.ph==='hold'&&gm.i<7,NT=[262,294,330,392,440,392,330,294];
    const arrive=i=>{gm.i=i;gm.ph='go';gm.c=0;gm.from=gm.q;};
    const play={cam:()=>innerHeight>innerWidth?[V(0,1.35,3.1),V(0,1.05,0)]:[V(.1,1.45,4.9),V(.1,1.2,0)],
      camera:{on:()=>k.dance.state==='on',busy:()=>k.dance.state==='asking'||k.dance.state==='loading',toggle(done){if(k.dance.state==='on'||play.camera.busy()){k.dance.close();k.dance.hide();done('off','');}else k.dance.open(done);}},
      hands:[...arms.map(h=>({...h,lock:()=>!hold()})),{id:'heels',label:'Heels up',kind:'pull',verb:'Lift',o:hipG,at:hipG,a:()=>V(X,D.leg+.02,.2),b:()=>V(X,D.leg+.3,.2),get:()=>gm?.heel||0,set:t=>{if(gm)gm.heel=t;},nudge:1,lock:()=>!(gm&&mode==='hand'&&gm.i===7)},bt.hand('ready','Ready',()=>{if(gm)gm.c=99;},{lock:()=>!hold()})],
      start(){mode=play.camera.on()?'camera':'hand';was=NEUTRAL;Object.assign(HL,{L:[-.1,-.5],R:[.1,-.5]});gm={t:0,i:0,ph:'go',c:0,q:NEUTRAL,from:NEUTRAL,pts:[],heel:0,up:0,sc:scorer(),seen:0,lost:0,note:0,end:null,hs:Array.from({length:7},()=>[0,0]),hw:0,buf:[]};k.troupe.drive=1;},
      step(dt){if(!gm||gm.end!==null)return;gm.note-=dt;if(gm.note<0&&gm.ph!=='wait'){gm.note=.85;gm.nn=(gm.nn||0)+1;k.tone?.(NT[gm.nn%8]/(gm.nn%4?1:2),.035,.9);}
        if(mode==='camera'){
          if(!play.camera.on()){gm.ph='wait';k.dance.cue('','The camera has stopped','Close the class, then start again',null);k.troupe.lead(NEUTRAL,dt);return;}
          gm.t+=dt;const i=stepAt(gm.t),l=LINE[i];k.troupe.lead(gm.q=poseAt(gm.t),dt);const now=k.dance.me;
          if(k.dance.fresh!==gm.seen){gm.seen=k.dance.fresh;gm.sc.take(gm.t,now,now?n=>now.seen[n]??1:undefined);}gm.lost=now?0:gm.lost+dt;if(now)gm.want=poseOf(now,was);was=blend(was,gm.want||NEUTRAL,1-Math.exp(-dt*11));wear(was);
          if(l.i!==gm.i){gm.pts[gm.i]=gm.sc.points(gm.i);gm.flash=2.4;gm.i=l.i;}gm.flash=(gm.flash||0)-dt;const nx=LINE[Math.min(LINE.length-1,i+1)],M=MOVES[l.i];k.dance.cue(M.zh,`${l.i+1}. ${M.en}`,gm.lost>1.2?'I cannot see you. Step back into the picture':l.c||nx.c||'Stand tall and breathe out',gm.sc.now);
          if(gm.t>=TOTAL){gm.pts[7]=gm.sc.points(7);gm.end=gm.sc.total();k.dance.close();k.dance.hide();}return;
        }
        gm.c+=dt;const i=gm.i,M=MOVES[i];
        if(i<7){const q=HOLD[i];
          if(gm.ph==='go'){gm.q=blend(gm.from,q,ss(0,1.5,gm.c));if(gm.c>1.5){gm.ph='hold';gm.c=0;}}
          else if(gm.ph==='hold'){if(gm.c>10){gm.pts[i]=Math.round(POINTS*handScore(posed(q,HL,q),q));gm.ph='show';gm.c=0;k.pop?.();}}
          else if(gm.c>1.3)arrive(i+1);
          k.troupe.lead(gm.q,dt);wear(posed(gm.q,HL,gm.q));const f=handScore(you.q,gm.q);if(i<=6&&gm.i===i)k.dance.cue(M.zh,`${i+1}. ${M.en}`,gm.ph==='go'?'Watch the teacher':gm.ph==='show'?`${gm.pts[i]} of ${POINTS} points`:`Move your hands to match. ${Math.max(0,Math.ceil(10-gm.c))} s`,gm.ph==='go'?null:f);
        }else{const t0=M.t0+1,t=gm.c,q=t<1.4?blend(gm.from,NEUTRAL,ss(0,1.4,t)):poseAt(Math.min(TOTAL,t0+t-1.4));gm.q=q;k.troupe.lead(q,dt);gm.up=lerp(gm.up,gm.heel,ease(dt,14));wear({...NEUTRAL,st:.09,up:gm.up});
          if(t>1.4){gm.buf.push(q.up);const n=gm.buf.length,fr=.12/dt;for(let j=0;j<7;j++){const u=gm.buf[Math.max(0,Math.round(n-1-j*fr))];gm.hs[j][0]+=dt*(1-Math.abs(gm.up-u));gm.hs[j][1]+=dt*(1-u);}gm.hw+=dt;}
          const fit=gm.hw?worth(Math.max(...gm.hs.map(a=>a[0]))/gm.hw,Math.max(...gm.hs.map(a=>a[1]))/gm.hw+.04,.86):0;k.dance.cue(M.zh,`8. ${M.en}`,'Lift your heels and drop them in time with the teacher',1-Math.abs(gm.up-q.up));if(t>1.4+TOTAL-t0){gm.pts[7]=Math.round(POINTS*fit);gm.end=gm.pts.reduce((a,b)=>a+b,0);k.dance.hide();}}
      },
      get clock(){return gm?.t||0;},result:()=>gm?.end??null,stop(){gm=null;k.troupe.drive=null;if(k.dance.state!=='on')k.dance.hide();},
      read:()=>gm?[['Movement',`${gm.i+1} of 8`],['Points so far',num(mode==='camera'?gm.sc.total(gm.t):gm.pts.reduce((a,b)=>a+b,0))],['Last movement',gm.pts.length?`${gm.pts.at(-1)} of ${POINTS}`:'–']]:[],
      tags:[[V(-X,.02,.35),()=>'Teacher'],[V(X,.02,.35),()=>'You'],[V(1.85,.7,.6),()=>hold()?'Press when it matches':'']]};
    out.brocade={g,cam:()=>[V(1.32,1.42,3.85),V(1.32,1.02,0)],play,
      hands:[...arms,{id:'feet',label:'Feet apart',kind:'pull',o:foot,at:foot,a:()=>V(X+.16,.13,.05),b:()=>V(X+.5,.13,.05),get:()=>(st.st-.08)/.34,set:t=>{st.st=.08+.34*t;},nudge:.1},{id:'hips',label:'Sink the hips',kind:'pull',o:hipG,at:hipG,a:()=>V(X,D.leg+.02,.2),b:()=>V(X,D.leg-.24,.2),get:()=>st.sq/.26,set:t=>{st.sq=.26*t;},nudge:.1},bt.hand('push','Push from the side',()=>{if(st.push<0)st.push=0;})],
      dressUp(){if(you){own.remove(you);you.traverse(o=>o.geometry?.dispose());}you=puppet(k,S.avatar||k.DEFAULT,{eyes:true});own.add(you);you.q=NEUTRAL;},
      reset(){Object.assign(st,{L:[-.1,-.5],R:[.1,-.5],sq:0,st:.12,last:'R',ang:[170,170],dir:0,bent:0,straight:0,push:-1,safe:0,step:0});},
      off(){k.dance.close();k.dance.hide();gm=null;k.troupe.drive=null;},
      step(dt){const on=k.live(g);own.visible=on;for(const o of [grip.L,grip.R,foot,hipG,base,ln,cg])o.visible=on;if(!on)return;const game=document.body.classList.contains('game');bt.h.visible=!game||mode==='hand';
        if(game){for(const o of [foot,base,ln,cg])o.visible=false;const h=!!gm&&mode==='hand';grip.L.visible=grip.R.visible=h&&gm.i<7;hipG.visible=h&&gm.i===7;if(!gm)wear(blend(you.q,NEUTRAL,ease(dt,5)));own.position.set(X,0,0);own.rotation.z=0;hipG.position.set(X,you.at.hip[1]-.0,.19);
          sc.draw((c,w,h)=>{const i=gm?gm.i:0;c.fillStyle='#ffe3a1';c.textAlign='center';c.textBaseline='middle';c.font=`600 ${w*.115}px ${SONG}`;c.fillText(gm?MOVES[i].zh:'八段锦',w/2,h*.17);sc.text(gm?`Movement ${i+1} of 8`:'Eight movements',w/2,h*.36,22,'#fff','center');sc.text(num(gm?(mode==='camera'?gm.sc.total(gm.t):gm.pts.reduce((a,b)=>a+b,0)):0),w/2,h*.6,64,'#7ff0c0','center');sc.text('points',w/2,h*.82,22,'#fff','center');},dt);return;}
        const q={...NEUTRAL,st:st.st,sq:st.sq};wear(posed(q,st,null));const n=st.last,i=n==='L'?0:1,a=bend(n),d=a-st.ang[i];if(Math.abs(d)>.15)st.dir=d<0?-1:1;st.ang[0]=bend('L');st.ang[1]=bend('R');if(a<72)st.bent=1;if(st.bent&&a>158)st.straight=1;
        // the push tips the whole body about the edge of the outer foot
        let tilt=0;if(st.push>=0){st.push+=dt;const c=crit(),ok=c>SHOVE,t=st.push;tilt=t<.45?ss(0,.45,t)*(ok?SHOVE:Math.min(SHOVE,c+5)):t<1.3?(1-ss(.45,1.3,t))*(ok?SHOVE:Math.min(SHOVE,c+5)):0;if(t>.45&&!st.told){st.told=1;st.step=ok?0:1;if(ok&&st.st>.3)st.safe=1;}if(t>1.5){st.push=-1;st.told=0;}}
        const r=-tilt*Math.PI/180,e=half();own.rotation.z=r;own.position.set(X+e-e*Math.cos(r),e*-Math.sin(r),0);const h=CGH(st.sq);cg.position.set(0,h,.22);const cx=X+e-e*Math.cos(r)-Math.sin(r)*h;ln.position.set(cx,0,.22);ln.scale.y=Math.max(.1,h);const ins=cx<X+e;ln.material.color.set(ins?'#ffffff':'#ff5a4a');base.scale.x=e*2;base.material.color.set(ins?'#2fd67b':'#ff5a4a');foot.position.set(X+you.at.A.R.an[0],.13,.05);hipG.position.set(X,you.at.hip[1]+.02,.19);
        sc.draw((c,w,h)=>{const t=(180-a)*Math.PI/180,x=w*.2,y=h*.24,ex=x+w*.36,b=clamp((165-a)/110,0,1);sc.text(`Elbow: ${num(a)}°`,w*.05,h*.09,24,'#ffe3a1');c.lineCap='round';
          const mus=(yy,f,act)=>{c.fillStyle=act?'#ff6a4a':'#a85a5a';c.beginPath();c.ellipse((x+ex)/2,yy,w*(.16-.03*f),h*(.035+.045*f),0,0,7);c.fill();};mus(y+h*.075-0,b,st.dir<0);mus(y+h*.24,1-b,st.dir>0);c.strokeStyle='#f3ead2';c.lineWidth=15;c.beginPath();c.moveTo(x,y+h*.155);c.lineTo(ex,y+h*.155);c.lineTo(ex+Math.cos(-t)*w*.3,y+h*.155+Math.sin(-t)*w*.3);c.stroke();
          sc.text(`Biceps ${st.dir<0?'contracts':'relaxes'}`,w*.05,h*.72,23,st.dir<0?'#ffb0a0':'#b9d0d0');sc.text(`Triceps ${st.dir>0?'contracts':'relaxes'}`,w*.05,h*.87,23,st.dir>0?'#ffb0a0':'#b9d0d0');},dt);},
      read:()=>[['Elbow angle',`${num(st.ang[st.last==='L'?0:1])}°`],['Centre of gravity',`${CGH(st.sq).toFixed(2)} m high`],['Tips over beyond',`${num(crit())}°`],['Last push',st.safe?'You stayed up':st.step?'You had to step':'None yet']],
      done:[()=>st.straight,()=>st.safe],
      tags:[[V(1.85,.7,.6),()=>'Push'],[V(),()=>'Centre of gravity',()=>V(X+.32,CGH(st.sq)+.02,.25)],[V(),()=>st.push>=0&&st.push<1.3?(crit()>SHOVE?'Still over your feet':'You had to step'):'',()=>V(X,.05,.4)]]};
  }
  return out;
}
