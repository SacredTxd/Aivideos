// Shared building tools for the five newer halls. A hall is a list of rooms (see ROOMS in places.js).
// carve() turns the list into floors, walls, ceilings and collisions, all on the same half-metre grid.
import {ROOMS} from './places.js';
const Q=.5;
export function quad(T,p,n){const g=new T.BufferGeometry(),a=[...p[0],...p[1],...p[2],...p[3]];g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('normal',new T.Float32BufferAttribute([...n,...n,...n,...n],3));g.setIndex([0,1,2,0,2,3]);return g;}
// styles: {name: {wall, floor, ceil, cls, skirt}}. o.open: rooms with no walls, for the way in. o.top: how high the solid parts go.
// o.solid(x, z): other places nobody can walk, for example inside a sculpture
export function carve(k,B,id,styles,o={}){
  const {T,mat4,solid}=k,R=ROOMS[id],M=o.margin??1,open=o.open||[],top=o.top||8,bx=o.box||[Math.min(...R.map(r=>r[0]))-M,Math.max(...R.map(r=>r[1]))+M,Math.min(...R.map(r=>r[2]))-M,Math.max(...R.map(r=>r[3]))+M];
  const nx=Math.round((bx[1]-bx[0])/Q),nz=Math.round((bx[3]-bx[2])/Q),c=new Int16Array(nx*nz).fill(-1),X=i=>bx[0]+i*Q,Z=j=>bx[2]+j*Q,m4=mat4(),inn=(r,x,z)=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=X(i)+Q/2,z=Z(j)+Q/2;let v=-1;if(open.some(r=>inn(r,x,z)))v=-2;else R.forEach((r,n)=>{if(inn(r,x,z))v=n;});if(v===-1&&o.solid&&!o.solid(x,z))v=-3;c[j*nx+i]=v;}
  const at=(i,j)=>i<0||j<0||i>=nx||j>=nz?-3:c[j*nx+i],face=(col,cls,p,n)=>B.add(cls||'matte',col,quad(T,p,n),m4);
  const patches=(want,fn)=>{const done=new Uint8Array(nx*nz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const v=c[j*nx+i];if(done[j*nx+i]||!want(v))continue;let w=1;while(i+w<nx&&!done[j*nx+i+w]&&c[j*nx+i+w]===v)w++;let h=1;for(;j+h<nz;h++){let ok=true;for(let q=0;q<w;q++)if(done[(j+h)*nx+i+q]||c[(j+h)*nx+i+q]!==v){ok=false;break;}if(!ok)break;}for(let b=0;b<h;b++)for(let a=0;a<w;a++)done[(j+b)*nx+i+a]=1;fn(v,X(i),X(i+w),Z(j),Z(j+h));}};
  patches(v=>v>=0,(v,x0,x1,z0,z1)=>{const h=R[v][4],s=styles[R[v][5]];face(s.floor,s.fcls,[[x0,0,z1],[x1,0,z1],[x1,0,z0],[x0,0,z0]],[0,1,0]);face(s.ceil,s.cls,[[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]],[0,-1,0]);solid(x0,x1,z0,z1,h,Math.max(h+.3,top));});
  patches(v=>v===-1,(v,x0,x1,z0,z1)=>solid(x0,x1,z0,z1,-1,top));
  // walls: a face wherever a room meets something solid, or a lower room
  const wall=(a,b)=>{if(a===b)return null;const A=a>=0,Bb=b>=0;if(A&&b===-1)return [a,0,R[a][4],-1];if(Bb&&a===-1)return [b,0,R[b][4],1];if(A&&Bb&&R[a][4]!==R[b][4])return R[a][4]>R[b][4]?[a,R[b][4],R[a][4],-1]:[b,R[a][4],R[b][4],1];if(A&&(b===-2))return null;return null;};
  const run=(n,m,get,put)=>{for(let i=0;i<=n;i++){let s=null,from=0;for(let j=0;j<=m;j++){const w=j<m?get(i,j):null,q=w?w.join():'';if((s?s.join():'')!==q){if(s)put(i,from,j,s);s=w;from=j;}}}};
  const skirt=(s,x0,x1,z0,z1,low)=>{if(low===0&&s.skirt)B.box('matte',s.skirt,Math.max(.06,x1-x0),.16,Math.max(.06,z1-z0),(x0+x1)/2,.08,(z0+z1)/2);};
  run(nx,nz,(i,j)=>wall(at(i-1,j),at(i,j)),(i,a,b,[r,lo,hi,d])=>{const s=styles[R[r][5]],x=X(i),z0=Z(a),z1=Z(b);face(s.wall,s.cls,d>0?[[x,lo,z1],[x,lo,z0],[x,hi,z0],[x,hi,z1]]:[[x,lo,z0],[x,lo,z1],[x,hi,z1],[x,hi,z0]],[d,0,0]);skirt(s,x,x,z0,z1,lo);});
  run(nz,nx,(j,i)=>wall(at(i,j-1),at(i,j)),(j,a,b,[r,lo,hi,d])=>{const s=styles[R[r][5]],z=Z(j),x0=X(a),x1=X(b);face(s.wall,s.cls,d>0?[[x0,lo,z],[x1,lo,z],[x1,hi,z],[x0,hi,z]]:[[x1,lo,z],[x0,lo,z],[x0,hi,z],[x1,hi,z]],[0,0,d]);skirt(s,x0,x1,z,z,lo);});
}
// a rounded shape between a box and an egg: half sizes a, b, c and squareness n. skip(x, y, z) leaves faces out
export function puff(T,a,b,c,n=4,nu=28,nv=14,skip){
  const p=[],q=[],ix=[],pw=(v,e)=>Math.sign(v)*Math.abs(v)**e,e=2/n;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const t=-Math.PI/2+Math.PI*j/nv,u=-Math.PI+2*Math.PI*i/nu,x=pw(Math.cos(t),e)*pw(Math.cos(u),e),y=pw(Math.sin(t),e),z=pw(Math.cos(t),e)*pw(Math.sin(u),e);p.push(x*a,y*b,z*c);const g=[pw(x,n-1)/a,pw(y,n-1)/b,pw(z,n-1)/c],l=Math.hypot(...g)||1;q.push(g[0]/l,g[1]/l,g[2]/l);}
  const w=nu+1;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const A=j*w+i,C=A+w;if(skip){const o=[A,A+1,C,C+1].reduce((s,v)=>[s[0]+p[v*3]/4,s[1]+p[v*3+1]/4,s[2]+p[v*3+2]/4],[0,0,0]);if(skip(...o))continue;}ix.push(A,C,A+1,A+1,C,C+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q,3));g.setIndex(ix);return g;
}
export const inPuff=(x,z,a,c,n=4)=>Math.abs(x/a)**n+Math.abs(z/c)**n<1;

// the outside walls and flat roof of a hall, with a gap for the door. gap: [side 'e' or 'n', from, to, height]
export function casing(O,cls,col,[x0,x1,z0,z1],h,gap,t=.4){
  const wall=(a,b,c,d,y0=0,y1=h)=>{if(b-a>.01&&d-c>.01)O.box(cls,col,b-a,y1-y0,d-c,(a+b)/2,(y0+y1)/2,(c+d)/2);},[side,g0,g1,gh]=gap;
  wall(x0,x0+t,z0,z1);wall(x0+t,x1-t,z1-t,z1);if(side==='e'){wall(x0+t,x1-t,z0,z0+t);wall(x1-t,x1,z0,g0);wall(x1-t,x1,g1,z1);wall(x1-t,x1,g0,g1,gh);}else{wall(x1-t,x1,z0,z1);wall(x0+t,g0,z0,z0+t);wall(g1,x1-t,z0,z0+t);wall(g0,g1,z0,z0+t,gh);}
  O.box('matte','roof',x1-x0+.9,.35,z1-z0+.9,(x0+x1)/2,h+.1,(z0+z1)/2);
}
