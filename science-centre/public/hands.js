// Lets a student work an exhibit with a mouse, a finger or the keyboard. A rig lists its hands, each one of:
//   turn   a crank or wheel: on(d) gets the turn in radians, clockwise positive. step: a finer turn for each key press
//   pull   something that slides between two points a and b: get() and set(t) with t from 0 to 1, end() on release
//   pump   a handle pushed down again and again: on(d) gets the share of a stroke pushed
//   carry  a part that is dragged to one of its spots: drop(spot id) when it lands, return false to refuse
//   move   something that goes anywhere on a flat plane facing the visitor: to(point), and nudge(dx, dy) for the arrow keys
//   tap    something to press: go()
export const VERB={turn:'Turn',move:'Drag',pull:'Slide',pump:'Pump',carry:'Drag',tap:'Press'};
export function makeHands({T,cam,click}){
  const rc=new T.Raycaster();rc.params.Points.threshold=0;const m=new T.Vector2(),v=new T.Vector3(),w=new T.Vector3(),pl=new T.Plane(),n=new T.Vector3();
  let rig=null,held=null,used=new Set(),auto=[];
  const px=q=>{const p=q.project(cam);return {x:(p.x*.5+.5)*innerWidth,y:(.5-p.y*.5)*innerHeight,z:p.z};};
  const at=(h,out=v)=>{const o=h.at||h.item||h.o;return h.spot?rig.g.localToWorld(out.copy(h.spot())):o.getWorldPosition(out);};
  const spotAt=s=>typeof s.p==='function'?s.p():s.p,local=(p,out)=>rig.g.localToWorld(out.copy(p));
  const open=h=>!h.lock?.(),ends=h=>[px(local(typeof h.a==='function'?h.a():h.a,v)),px(local(typeof h.b==='function'?h.b():h.b,w))];
  const ray=e=>{m.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);cam.updateMatrixWorld();rc.setFromCamera(m,cam);};
  function find(e){
    ray(e);let best=null,far=1e9;for(const h of rig.hands){if(!open(h))continue;const c=rc.intersectObject(h.o||h.item,true)[0];if(c&&c.distance<far){far=c.distance;best=h;}}
    if(best)return best;far=e.pointerType==='touch'?52:30;for(const h of rig.hands){if(!open(h))continue;const p=px(at(h)),d=Math.hypot(p.x-e.clientX,p.y-e.clientY);if(d<far){far=d;best=h;}}return best;
  }
  const put=(h,id,quiet)=>{const s=h.spots.find(q=>q.id===id);if(!s)return false;if(id!==h.now&&h.drop?.(id,h.now)===false)return false;h.back?h.now=h.start:h.now=id;h.set=false;if(!quiet)click(id);return true;};
  const mark=h=>used.add(h.id);
  const api={
    start(r){rig=r;held=null;used=new Set();auto=[];for(const h of rig.hands){h.t=0;if(h.kind==='carry'){h.now=h.start;h.item.position.copy(spotAt(h.spots.find(s=>s.id===h.now)));h.set=true;}}},
    stop(){rig=null;held=null;auto=[];},
    get held(){return held?.h;},
    down(e){
      const h=find(e);if(!h)return false;held={h,x:e.clientX,y:e.clientY,far:0};mark(h);
      if(h.kind==='turn'){const c=px(h.p.getWorldPosition(v));held.a=Math.atan2(e.clientY-c.y,e.clientX-c.x);}
      if(h.kind==='carry'||h.kind==='move'){h.item.getWorldPosition(w);cam.getWorldDirection(n);pl.setFromNormalAndCoplanarPoint(n,w);held.off=rc.ray.intersectPlane(pl,v)?w.clone().sub(v):new T.Vector3();h.lift?.();h.held=true;}
      if(h.kind==='pull'){held.t=h.get();h.grab?.();}if(h.kind==='tap'){h.go();click('tap');}return true;
    },
    move(e){
      if(!held||!rig)return;const {h}=held,dx=e.clientX-held.x,dy=e.clientY-held.y;held.far+=Math.hypot(dx,dy);held.x=e.clientX;held.y=e.clientY;
      if(h.kind!=='tap'&&!open(h)){api.up(e);return;}
      if(h.kind==='turn'){const c=px(h.p.getWorldPosition(v));if(Math.hypot(e.clientX-c.x,e.clientY-c.y)<9)return;const a=Math.atan2(e.clientY-c.y,e.clientX-c.x);let d=a-held.a;d=Math.atan2(Math.sin(d),Math.cos(d));held.a=a;h.on(d);}
      else if(h.kind==='pull'||h.kind==='pump'){const [A,B]=ends(h),x=B.x-A.x,y=B.y-A.y,l=Math.max(50*50,x*x+y*y),d=(dx*x+dy*y)/l;
        if(h.kind==='pull'){held.t=Math.min(1.15,Math.max(-.15,held.t+d));h.set(Math.min(1,Math.max(0,held.t)));}else{const o=h.t;h.t=Math.min(1,Math.max(0,h.t+d));if(h.t>o)h.on(h.t-o);h.show(h.t);}}
      else if(h.kind==='move'){ray(e);if(rc.ray.intersectPlane(pl,v))h.to(h.item.parent.worldToLocal(v.add(held.off)));}
      else if(h.kind==='carry'){ray(e);if(rc.ray.intersectPlane(pl,v)){v.add(held.off);h.item.parent.worldToLocal(v);h.item.position.copy(v);}h.near=api.close(h,e)?.id;}
    },
    close(h,e){let best=null,far=Math.max(64,innerHeight*.11);const r=h.item.getWorldPosition(w),c=px(r);for(const s of h.spots){const p=px(local(spotAt(s),v)),d=Math.min(Math.hypot(p.x-c.x,p.y-c.y),Math.hypot(p.x-e.clientX,p.y-e.clientY));if(d<far){far=d;best=s;}}return best;},
    up(e){
      if(!held)return;const {h,far}=held;held=null;
      if(h.kind==='carry'){h.held=false;const s=e?.type==='pointercancel'?null:api.close(h,e);if(!s||!put(h,s.id))h.set=false;}
      if(h.kind==='move')h.held=false;if(h.kind==='pull')h.end?.();if(h.kind==='pump'&&far<7)auto.push({h,t:0});
    },
    hover(e){return rig&&find(e)?'grab':'';},
    // one small action from the keyboard. dir is 1 or -1
    key(h,dir,code=''){if(!open(h))return;mark(h);if(h.kind==='move'){const up=/Up|Down/.test(code);h.nudge(up?0:dir,up?dir:0);return;}if(h.kind==='turn')h.on(dir*(h.step||.4));else if(h.kind==='pull'){h.grab?.();h.set(Math.min(1,Math.max(0,h.get()+dir*(h.nudge||.05))));if(!h.spring)h.end?.();}else if(h.kind==='pump')auto.push({h,t:0});else if(h.kind==='tap'){h.go();click('tap');}else{const i=h.spots.findIndex(s=>s.id===h.now);h.lift?.();for(let k=1;k<=h.spots.length;k++)if(put(h,h.spots[(i+dir*k+h.spots.length*2)%h.spots.length].id))break;}},
    letGo(h){if(h.kind==='pull'&&h.spring)h.end?.();},
    tick(dt){if(!rig)return;
      auto=auto.filter(a=>{const was=a.h.t;a.t+=dt/.34;const t=a.t<1?a.t:Math.max(0,2-a.t);if(t>was&&a.t<1.0001)a.h.on(t-was);else if(a.t>=1&&a.t-dt/.34<1&&was<1)a.h.on(1-was);a.h.t=t;a.h.show(t);return a.t<2;});
      for(const h of rig.hands)if(h.kind==='carry'&&!h.held){const p=spotAt(h.spots.find(s=>s.id===h.now));if(h.set||h.item.position.distanceTo(p)<.02){h.item.position.copy(p);h.set=true;}else h.item.position.lerp(p,1-Math.exp(-dt*13));}},
    // yellow markers sit on each part until it has been used once
    marks(){return rig?rig.hands.filter(h=>!used.has(h.id)&&open(h)&&!h.quiet).map(h=>[h,h.verb||VERB[h.kind]]):[];},
    at,used:id=>used.has(id)};
  return api;
}
