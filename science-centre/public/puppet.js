// A character that can hold any pose. The parts of a normal character are joined into one mesh on a skeleton, so a whole
// class of people costs one draw call each.
import {solve,NEUTRAL} from './moves.js';
export function puppet(k,avatar,{eyes=false}={}){
  const {T,S}=k,g=k.person(avatar),P=g.userData.parts,D=k.BODY[S.look],shin=D.leg*.45,al=D.tor*.54,bones=[],pos=[],nor=[],col=[],uv=[],ix=[],si=[],sw=[],v=new T.Vector3();let mat;
  if(g.userData.blob)g.userData.blob.visible=true;
  for(const s of ['L','R']){const f=new T.Group(),h=new T.Group();f.position.y=-shin*.86;P['shin'+s].add(f);P['foot'+s]=f;h.position.y=-al*.8;P['fore'+s].add(h);P['hand'+s]=h;}
  g.updateMatrixWorld(true);const names=Object.keys(P);for(const n of names)bones.push(P[n]);
  for(const n of names){const p=P[n],me=p.children.find(c=>c.isMesh);if(!me)continue;mat=me.material;const a=me.geometry.attributes,base=pos.length/3,b=names.indexOf(n),s=n.at(-1),low=n.startsWith('shin')?[-shin*.7,names.indexOf('foot'+s)]:n.startsWith('fore')?[-al*.86,names.indexOf('hand'+s)]:null;
    for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i);si.push(low&&v.y<low[0]?low[1]:b,0,0,0);sw.push(1,0,0,0);v.applyMatrix4(p.matrixWorld);pos.push(v.x,v.y,v.z);nor.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));col.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i));uv.push(0,0);}
    const x=me.geometry.index;for(let i=0;i<x.count;i++)ix.push(x.getX(i)+base);
    p.remove(me);me.geometry.dispose();if(!eyes)for(const c of [...p.children])if(c.children.length===1&&c.children[0].isMesh&&!c.children[0].castShadow&&n==='head'){p.remove(c);c.children[0].geometry.dispose();}}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nor,3));o.setAttribute('color',new T.Float32BufferAttribute(col,3));o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));o.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));o.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));o.setIndex(ix);
  const body=new T.SkinnedMesh(o,mat);body.castShadow=body.receiveShadow=true;body.frustumCulled=false;g.add(body);body.bind(new T.Skeleton(bones));
  const Q=()=>new T.Quaternion(),qa=Q(),qb=Q(),qi=Q(),qt=Q(),qf=Q(),e=new T.Euler(),dn=new T.Vector3(0,-1,0),a=new T.Vector3(),b=new T.Vector3(),arc=(q,x,y)=>q.setFromUnitVectors(x,y);
  g.body=body;g.set=q=>{const s=solve(q,D),hp=P.hips;g.at=s;hp.position.y=s.hip[1];e.set(q.p,q.y,q.r,'YXZ');hp.quaternion.setFromEuler(e);qt.copy(hp.quaternion);P.head.rotation.set(q.p*.25,q.h,0,'YXZ');
    for(const n of ['L','R']){const m=s.A[n],sgn=n==='L'?-1:1;
      a.set(...m.u);arc(qa,dn,a);P['arm'+n].quaternion.copy(qi.copy(qt).invert().multiply(qa));b.set(...m.f);arc(qb,a,b).multiply(qa);P['fore'+n].quaternion.copy(qi.copy(qa).invert().multiply(qb));a.set(...m.h);arc(qa,b,a).multiply(qb);P['hand'+n].quaternion.copy(qi.copy(qb).invert().multiply(qa));
      const L=P['leg'+n];L.position.y=s.hip[1];a.set(...m.t);arc(qa,dn,a);L.quaternion.copy(qa);b.set(...m.b);arc(qb,a,b).multiply(qa);P['shin'+n].quaternion.copy(qi.copy(qa).invert().multiply(qb));e.set(q.up*.42,sgn*(.12+q.st*.6),0,'YXZ');qf.setFromEuler(e);P['foot'+n].quaternion.copy(qi.copy(qb).invert().multiply(qf));}
    return s;};
  g.set(NEUTRAL);return g;
}
