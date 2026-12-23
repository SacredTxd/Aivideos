// The eight movements of 八段锦 (Baduanjin), how a body stands in each pose, and how a student's pose is scored.
// Nothing here draws anything, so the page and the tests can both use it.
//
// Everything is written the way a mirror shows it: x runs to the right of the screen, y up, z towards the viewer.
// L is the side on the left of the screen, which is also the student's own left hand. The teacher faces the student
// and moves like a mirror image, so there is never any need to swap left and right.
//
// A pose is {L:[upper arm, forearm, hand], R:[…], p, r, y, h, sq, st, up, kn}. Arms are directions. p, r and y tip, lean and
// turn the trunk, h turns the head (radians). sq is how far the hips sink in metres, st is half the distance between
// the feet, up is the heels from 0 to 1, and kn puts the hands on the thighs.
const n3=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];},add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,mv=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const flip=a=>a.map(v=>[-v[0],v[1],v[2]]);
const arm=(u,f,h=f)=>[n3(u),n3(f),n3(h)];
const DOWN=arm([-.17,-1,.02],[-.06,-1,.14]);
const both=(a,o={})=>({L:a,R:flip(a),p:0,r:0,y:0,h:0,sq:0,st:.12,up:0,kn:0,...o}),pose=(L,R,o)=>({...both(L,o),R:flip(R)});
export const NEUTRAL=both(DOWN);
export const mirrored=q=>({...q,L:flip(q.R),R:flip(q.L),r:-q.r,y:-q.y,h:-q.h});
// building blocks. Right arms are written as left arms and flipped, so each line reads the same way
const BELLY=arm([-.45,-.85,.25],[.75,-.2,.6],[1,0,.2]),CHEST=arm([-.55,-.7,.45],[.75,.45,.45],[1,.1,0]),OVER=arm([-.22,.97,.07],[.18,.98,.02],[1,.12,0]),SIDE=arm([-1,.02,.12],[-1,.02,.12]);
const CROSS=arm([-.5,-.75,.4],[.75,.55,.35]),BOW=arm([-1,.03,.05],[-1,.05,.05],[-.3,1,.1]),STRING=arm([-1,.04,-.12],[.93,.12,.35]),PRESS=arm([-.42,-.9,-.08],[.02,-.88,.46],[0,-.1,1]),RAISE=arm([-.3,.95,.04],[.26,.96,.02],[1,.15,0]);
const LOOK=arm([-.6,-.8,-.05],[-.6,-.8,-.05]),TALL=arm([-.12,1,.05],[.02,1,.05]),FRONT=arm([-.1,-.1,1],[.04,.05,1]),TOES=arm([-.06,-.97,.22],[.02,-.97,.22]),WAIST=arm([-.35,-.75,-.55],[.12,.12,1]),PUNCH=arm([.06,-.14,1],[.14,.02,1]);
const bow=pose(BOW,STRING,{sq:.17,st:.36,h:-1.15}),lift=pose(RAISE,PRESS),back=both(LOOK,{h:-1.2,y:-.12}),lean=both(DOWN,{sq:.19,st:.38,kn:1,p:.42,r:.42,h:.2}),punch=pose(PUNCH,WAIST,{sq:.15,st:.34});
const N=[1,NEUTRAL,.25,''];
// each step: [seconds to move there, the pose, seconds to hold it, what to do]. id is used in the class to show the shape
const two=(steps)=>[...steps,...steps.map(([a,q,h,c])=>[a,mirrored(q),h,c&&c.replace(/\b(left|right)\b/g,w=>w==='left'?'right':'left')])];
export const MOVES=[
  {zh:'两手托天理三焦',en:'Two hands hold up the heavens',key:both(OVER),steps:[1,2].flatMap(()=>[[1.1,both(BELLY),.1,'Bring your hands together in front of your belly'],[1.1,both(CHEST),0,'Lift them to your chest'],[1.3,both(OVER),1.7,'Turn your palms up and push the sky'],[1.2,both(SIDE),0,'Open your arms out and down'],N])},
  {zh:'左右开弓似射雕',en:'Draw the bow to both sides',key:bow,steps:two([[1.3,both(CROSS,{sq:.06,st:.36}),.2,'Step wide and cross your wrists at your chest'],[1.3,bow,1.9,'Stretch your left arm out and pull back with your right hand'],[1.1,both(DOWN,{st:.36}),.1,'Lower your arms']])},
  {zh:'调理脾胃须单举',en:'Raise one arm at a time',key:lift,steps:two([[1.1,both(BELLY),.1,'Hands in front of your belly'],[1.5,lift,1.9,'Push up with your left palm and down with your right palm'],[1.2,both(BELLY),0,'Bring them back to the middle'],N])},
  {zh:'五劳七伤往后瞧',en:'Look back over your shoulder',key:back,steps:two([[1.5,back,2,'Open your arms low and look over your left shoulder'],[1.2,NEUTRAL,.4,'Face the front again']])},
  {zh:'摇头摆尾去心火',en:'Sway the head and shake the tail',key:lean,steps:two([[1.3,both(DOWN,{sq:.18,st:.38,kn:1}),.4,'Feet wide, knees bent, hands on your thighs'],[1.4,lean,1.2,'Lean to the left'],[1.2,{...lean,r:0,h:0,p:.6},.1,'Sweep round through the front']])},
  {zh:'两手攀足固肾腰',en:'Two hands reach for the feet',key:both(TOES,{p:1.25}),steps:[1,2].flatMap(()=>[[1.2,both(FRONT),0,'Lift your arms in front'],[1.1,both(TALL),1,'Stretch both arms up'],[1.2,both(CHEST),0,'Bring your hands down past your chest'],[1.7,both(TOES,{p:1.25}),1.2,'Bend forward slowly. Reach only as far as is comfortable'],[1.5,NEUTRAL,.2,'Come up slowly']])},
  {zh:'攒拳怒目增气力',en:'Clench the fists and punch slowly',key:punch,steps:[1,2].flatMap(()=>two([[.9,both(WAIST,{sq:.14,st:.34}),.2,'Knees bent, fists at your waist'],[1,punch,1,'Push your left fist forward slowly']]))},
  {zh:'背后七颠百病消',en:'Seven bounces on the toes',key:both(DOWN,{up:1,st:.09}),steps:[1,2,3,4,5,6,7].flatMap(()=>[[.7,both(DOWN,{up:1,st:.09}),.6,'Lift your heels'],[.4,both(DOWN,{st:.09}),.3,'Drop gently']])}];
// the whole routine on one clock
export const LINE=[];{let t=0;MOVES.forEach((m,i)=>{m.t0=t;for(const [a,q,h,c] of [N.slice(),...m.steps]){LINE.push({i,t,a,h,q,c,rest:q===NEUTRAL&&!c});t+=a+h;}m.t1=t;});}
export const TOTAL=MOVES.at(-1).t1;
export function blend(a,b,t){const o={};for(const s of ['L','R'])o[s]=a[s].map((v,i)=>n3(mv(v,b[s][i],t)));for(const k of ['p','r','y','h','sq','st','up','kn'])o[k]=mix(a[k],b[k],t);return o;}
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function stepAt(t){let i=0;while(i<LINE.length-1&&LINE[i+1].t<=t)i++;return i;}
export function poseAt(t){t=clamp(t,0,TOTAL);const i=stepAt(t),s=LINE[i],from=i?LINE[i-1].q:NEUTRAL;return blend(from,s.q,s.a?smooth((t-s.t)/s.a):1);}

/* where the joints are. dims: leg, tor and sh from the character model */
const rot=(q,v)=>{const cz=Math.cos(q.r),sz=Math.sin(q.r),cx=Math.cos(q.p),sx=Math.sin(q.p),cy=Math.cos(q.y),sy=Math.sin(q.y);let [x,y,z]=v;[x,y]=[x*cz-y*sz,x*sz+y*cz];[y,z]=[y*cx-z*sx,y*sx+z*cx];return [x*cy+z*sy,y,-x*sy+z*cy];};
export const DIM={leg:.86,tor:.58,sh:.185};
// bends a two-part limb from a to reach b. hint is the way the middle joint points
export function reach(a,b,l1,l2,hint){let d=add(b,a,-1),l=Math.hypot(...d);const m=clamp(l,Math.abs(l1-l2)+.01,l1+l2-.002),u=n3(d),c=(l1*l1+m*m-l2*l2)/(2*l1*m),dot=hint[0]*u[0]+hint[1]*u[1]+hint[2]*u[2],h=n3(add(hint,u,-dot)),s=Math.sqrt(Math.max(0,1-c*c)),up=n3(add(u.map(v=>v*c),h,s)),k=add(a,up,l1),e=add(a,u,m);return [up,n3(add(e,k,-1)),k,e];}
export const armOf=D=>[D.tor*.459,D.tor*.5];
export function solve(q,D=DIM){
  const hip=[0,D.leg-q.sq+q.up*.075,0],o={q,hip,A:{}},[a1,a2]=armOf(D),l1=D.leg*.47,l2=D.leg*.387,foot=D.leg-l1-l2;o.mid=add(hip,rot(q,[0,D.tor*.8,0]));
  for(const s of ['L','R']){const k=s==='L'?-1:1,hj=[k*D.sh*.48,hip[1],0],an=[k*Math.max(q.st,.07),foot+q.up*.075,q.up*.02],[t,b,kn]=reach(hj,an,l1,l2,[k*(.25+q.st*1.6),0,1]);
    const sh=add(hip,rot(q,[k*D.sh*.99,D.tor*.8,0]));let [u,f,h]=q[s];if(q.kn>.001){const g=add(mv(hj,kn,.72),[k*.02,.09,.02]),[u2,f2]=reach(sh,g,a1,a2,[k,.15,-.25]);u=n3(mv(u,u2,q.kn));f=n3(mv(f,f2,q.kn));h=n3(mv(h,[-k*.3,-.4,1],q.kn));}
    o.A[s]={sh,u,f,h,el:add(sh,u,a1),ha:add(add(sh,u,a1),f,a2),t,b,kn,an};}
  return o;
}

/* scoring. Limbs are compared as the camera sees them: flat, with x and y only. A limb that points at the camera looks short,
   and the comparison allows for that. */
const PARTS=['uL','fL','uR','fR','tr','tL','tR','bL','bR'];
export function shape(q){const s=solve(q),x=v=>[v[0],v[1]];return {uL:x(s.A.L.u),fL:x(s.A.L.f),uR:x(s.A.R.u),fR:x(s.A.R.f),tr:x(add(s.mid,s.hip,-1)).map(v=>v/(DIM.tor*.8)),tL:x(s.A.L.t),tR:x(s.A.R.t),bL:x(s.A.L.b),bR:x(s.A.R.b),h:Math.sin(q.h),up:q.up};}
const near=(e,[a,b])=>clamp(1-(e-a)/(b-a),0,1);
export const TOL={camera:[.17,.8],hand:[.07,.6]};
// how far apart two limbs are. A camera judges direction well but length badly, above all for raised arms, so slack forgives length
const gap=(a,b,slack)=>{const l=a[0]*a[0]+a[1]*a[1],m=l>.02?clamp((a[0]*b[0]+a[1]*b[1])/l,1/(1+slack),1+slack):1;return Math.hypot(a[0]*m-b[0],a[1]*m-b[1]);};
// how alike two shapes are, from 0 to 1. see(part) says whether that part can be seen. Parts the teacher is using count more
export function alike(me,it,tol=TOL.camera,see=()=>1,part=PARTS,slack=.8){
  let sum=0,w=0;for(const k of part){if(!me[k]||!see(k))continue;const g=k==='tr'?1.2:k[0]==='t'||k[0]==='b'?.35:slack&&k[0]==='u'?.4:slack?.7:1;w+=g;sum+=g*near(gap(me[k],it[k],k==='tr'?.15:slack),tol);}
  // where the whole arm points is the surest sign of all
  if(slack)for(const s of ['L','R']){const u='u'+s,f='f'+s;if(!part.includes(u)||!me[u]||!me[f]||!see(u)||!see(f))continue;const a=[me[u][0]+me[f][0],me[u][1]+me[f][1]],b=[it[u][0]+it[f][0],it[u][1]+it[f][1]];w+=.9;sum+=.9*near(gap(a,b,slack),[tol[0]*1.8,tol[1]*1.8]);}
  if(part!==PARTS)return w?sum/w:0;
  if(me.h!==undefined&&see('h')){const g=Math.abs(it.h)>.4?3:.4;w+=g;sum+=g*near(Math.abs(me.h-it.h),[.3,1]);}
  if(me.up!==undefined&&see('up')&&it.up>.02){w+=5;sum+=5*near(Math.abs(me.up-it.up),[.3,1]);}
  return w?sum/w:0;
}
export const ARMS=['uL','fL','uR','fR'];
// standing still already matches part of every movement, so that much is taken off before points are given
export const worth=(avg,idle,top=.9)=>clamp((avg-idle)/(top-idle),0,1);
export const REST=shape(NEUTRAL);
export function weight(t){const l=LINE[stepAt(t)];return l.rest?.1:t>l.t+l.a?1.6:1;}
// a student may follow up to 0.9 s behind the teacher. Each movement is scored at the one delay that suits it best
const LAGS=[0,.15,.3,.45,.6,.75,.9],times=(i,t,me,see)=>LAGS.map(g=>alike(me,shape(poseAt(Math.max(MOVES[i].t0,t-g))),TOL.camera,see));
const STILL=MOVES.map((m,i)=>{const s=LAGS.map(()=>0);let w=0;for(let t=m.t0;t<m.t1;t+=.1){const g=weight(t);times(i,t,REST).forEach((v,j)=>s[j]+=g*v);w+=g;}return Math.max(...s)/w;});
export const POINTS=125; // for each of the eight movements

// Collects a student's score while the routine runs. me is null when the camera cannot see the student
export function scorer(){
  const sum=MOVES.map(()=>LAGS.map(()=>0)),w=MOVES.map(()=>0),o={now:0,
    take(t,me,see){const i=LINE[stepAt(t)].i,g=weight(t);let best=0;if(me)times(i,t,me,see).forEach((v,j)=>{sum[i][j]+=g*v;best=Math.max(best,v);});w[i]+=g;o.now=mix(o.now,best,.25);return best;},
    acc:i=>w[i]?worth(Math.max(...sum[i])/w[i],STILL[i]):0,points:i=>Math.round(POINTS*o.acc(i)),
    // part-way through a movement, only the part already done counts
    total:(t=TOTAL)=>Math.round(MOVES.reduce((a,m,i)=>a+o.points(i)*clamp((t-m.t0)/(m.t1-m.t0),0,1),0))};
  return o;
}
// without a camera the student sets the two hands of their figure to match a held pose. The last movement follows the heels instead
export const HOLD=MOVES.map((m,i)=>i===5?both(TALL):m.key);
export const handIdle=q=>alike(REST,shape(q),TOL.hand,()=>1,ARMS,0);
export const handScore=(mine,q)=>worth(alike(shape(mine),shape(q),TOL.hand,()=>1,ARMS,0),handIdle(q),.97);

/* from the tracker's 33 body points (x and y from 0 to 1 across the picture) to a shape and a pose for the student's own figure */
export function reader(){
  let sw=0;const len={},ys=[];
  return (P,aspect,t)=>{
    // students always face the camera. If the tracker takes a front for a back, it swaps left and right, so swap them back
    if(P[11].x<P[12].x)P=P.map((q,i)=>i<7?q:P[i%2?i+1:i-1]||q);
    const p=i=>[(1-P[i].x)*aspect,-P[i].y],v=i=>P[i].visibility??1,inside=i=>P[i].x>-.03&&P[i].x<1.03&&P[i].y>-.03&&P[i].y<1.03,ok=(...a)=>a.every(i=>v(i)>.5&&inside(i)),sub=(a,b)=>{const m=p(a),q=p(b);return [q[0]-m[0],q[1]-m[1]];},size=a=>Math.hypot(a[0],a[1]);
    if(!ok(11,12))return null;sw=Math.max(sw*.9985,size(sub(11,12)));if(sw<.03)return null;
    const seen={uL:ok(11,13),fL:ok(13,15),uR:ok(12,14),fR:ok(14,16),tr:ok(23,24),tL:ok(23,25),tR:ok(24,26),bL:ok(25,27),bR:ok(26,28),h:v(0)>.5,up:1};
    // each limb is measured against the longest it has looked so far, with limits that fit most people
    const unit=(k,a,lo,hi)=>{const l=size(a)/sw;len[k]=clamp(Math.max((len[k]||0)*.9995,l),lo,hi);const s=Math.min(1/len[k]/sw,1/(size(a)||1));return [a[0]*s,a[1]*s];};
    const me={seen,uL:unit('u',sub(11,13),.68,1.05),uR:unit('u',sub(12,14),.68,1.05),fL:unit('f',sub(13,15),.6,.95),fR:unit('f',sub(14,16),.6,.95)};
    if(seen.tr){const a=p(11),b=p(12),c=p(23),d=p(24);me.tr=unit('t',[(a[0]+b[0]-c[0]-d[0])/2,(a[1]+b[1]-c[1]-d[1])/2],1.1,1.9);}
    me.tL=unit('l',sub(23,25),.9,1.5);me.tR=unit('l',sub(24,26),.9,1.5);me.bL=unit('b',sub(25,27),.9,1.5);me.bR=unit('b',sub(26,28),.9,1.5);
    me.h=clamp((p(0)[0]-(p(7)[0]+p(8)[0])/2)/sw/.24,-1,1);
    const y=(p(11)[1]+p(12)[1])/2;ys.push([t,y]);while(ys[0][0]<t-2.6||ys[0][0]>t)ys.shift();me.up=clamp((y-Math.min(...ys.map(a=>a[1])))/sw/.13,0,1);
    me.full=seen.tr&&seen.uL&&seen.uR;me.arms=seen.uL&&seen.uR&&seen.fL&&seen.fR;me.legs=seen.bL&&seen.bR;
    return me;
  };
}
const deep=(a,s=1)=>n3([a[0],a[1],s*Math.sqrt(Math.max(0,1-a[0]**2-a[1]**2))]);
export function poseOf(me,was){
  const q={...NEUTRAL},A=(u,f)=>[deep(u),deep(f),deep(f)];q.L=me.seen.uL?A(me.uL,me.seen.fL?me.fL:me.uL):was.L;q.R=me.seen.uR?A(me.uR,me.seen.fR?me.fR:me.uR):was.R;
  if(me.tr){const l=Math.min(1,Math.hypot(...me.tr));q.p=Math.acos(Math.min(1,l/.84));q.r=clamp(Math.atan2(-me.tr[0],Math.max(.2,me.tr[1])),-.8,.8);}
  q.h=Math.asin(clamp(me.h,-1,1))*.8;q.up=me.up>.35?me.up:0;
  if(me.legs){const w=Math.abs(me.tR[0]-me.tL[0])+Math.abs(me.bR[0]-me.bL[0]),v=-(me.tL[1]+me.tR[1]+me.bL[1]+me.bR[1])/4;q.st=clamp(.09+w*.17,.09,.42);q.sq=clamp((1-v)*.8-.04,0,.26)*clamp((w-.25)/.5,0,1);}
  return q;
}
