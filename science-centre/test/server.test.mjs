import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createApp,merge} from '../server.mjs';
import {DEFAULT} from '../public/avatar.js';
import {STATIONS,STAMP_IDS} from '../public/stations.js';
import {FINDS} from '../public/places.js';
import {tally,medal,QUESTS,QUEST_IDS,BADGES,SUBJECT,FIND_IDS,GAME_IDS} from '../public/rewards.js';
import {MOVES,TOTAL,HOLD,POINTS,REST,NEUTRAL,poseAt,shape,scorer,handScore,mirrored} from '../public/moves.js';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join as join_} from 'node:path';
let server,base,t=1.8e12;
const client=()=>{let jar='';return async(method,path,body,headers={})=>{const r=await fetch(base+path,{method,headers:{cookie:jar,...(body?{'content-type':'application/json'}:{}),...headers},body:body&&JSON.stringify(body)});const c=r.headers.get('set-cookie');if(c)jar=c.split(';')[0];return {status:r.status,cookie:c,...await r.json()};};};
const api=(c,m,p,b,h)=>c(m,'/api/'+p,b,h);
before(async()=>{server=createApp({invite:'let-me-in',now:()=>t});await new Promise(r=>server.listen(0,r));base='http://localhost:'+server.address().port;});
after(()=>server.close());
const teacher=async name=>{const c=client();const r=await api(c,'POST','teacher/signup',{invite:'let-me-in',username:name,password:'correct horse'});assert.equal(r.user.kind,'teacher');await api(c,'POST','class',{name:'3A '+name});const k=(await api(c,'GET','classes')).classes[0];return {c,k};};
const join=async(k,nick,extra={})=>{const c=client();return {c,r:await api(c,'POST','join',{code:k.code,nick,pin:'4827',...extra})};};

test('teacher sign-up needs the invitation code and a long password',async()=>{
  const c=client();assert.equal((await api(c,'POST','teacher/signup',{invite:'no',username:'abc',password:'correct horse'})).status,403);
  assert.equal((await api(c,'POST','teacher/signup',{invite:'let-me-in',username:'abc',password:'short'})).status,400);});
test('a student can join, save, sign out and come back to the same progress',async()=>{
  const {k}=await teacher('ann'),{c,r}=await join({code:k.code.toLowerCase()},'Curious Otter 27');
  assert.equal(r.user.nick,'Curious Otter 27');assert.match(r.cookie,/HttpOnly; SameSite=Strict; Secure/);
  await api(c,'PUT','save',{stage:2,got:[0,1],stamps:['meet','made-up'],finds:['tag1','nope'],avatar:{...DEFAULT,hair:3},checks:{indicator:{tries:2,ok:1}}});
  await api(c,'POST','logout',{});assert.equal((await api(c,'GET','me')).user,null);
  const back=await api(client(),'POST','login',{code:k.code,nick:'curious otter 27',pin:'4827'});
  assert.equal(back.user.progress.stage,2);assert.deepEqual(back.user.progress.stamps,['meet']);assert.deepEqual(back.user.progress.finds,['tag1']);assert.equal(back.user.progress.avatar.hair,3);});
test('joining refuses bad codes, free-text names, weak PINs, duplicates and closed classes',async()=>{
  const {c,k}=await teacher('ben');
  assert.equal((await join({code:'ZZZZZZ'},'Wise Owl 11')).r.status,404);assert.equal((await join(k,'John Tan')).r.status,400);
  for(const pin of ['1234','7777','12','abcd'])assert.equal((await join(k,'Wise Owl 11',{pin})).r.status,400);
  assert.equal((await join(k,'Wise Owl 11')).r.status,200);assert.equal((await join(k,'Wise Owl 11')).r.status,409);
  await api(c,'POST','class/open',{id:k.id,open:false});assert.equal((await join(k,'Wise Owl 12')).r.status,403);});
test('five wrong PINs lock the account, and a new PIN from the teacher unlocks it',async()=>{
  const {c,k}=await teacher('cat');await join(k,'Swift Heron 30');const l=pin=>api(client(),'POST','login',{code:k.code,nick:'Swift Heron 30',pin});
  for(let i=0;i<5;i++)assert.equal((await l('0001')).status,401);assert.equal((await l('4827')).status,429);
  const s=(await api(c,'GET','classes')).classes[0].students[0],n=await api(c,'POST','student/pin',{id:s.id});assert.match(n.pin,/^\d{4}$/);
  assert.equal((await l(n.pin)).status,200);assert.equal((await l('4827')).status,401);});
test('a teacher cannot see or change another teacher\'s class',async()=>{
  const a=await teacher('dan'),b=await teacher('eve');await join(a.k,'Calm Crab 21');const id=(await api(a.c,'GET','classes')).classes[0].students[0].id;
  assert.equal((await api(b.c,'GET','classes')).classes.length,1);for(const [p,x] of [['class/delete',{id:a.k.id}],['class/open',{id:a.k.id,open:false}],['student/pin',{id}],['student/delete',{id}]])assert.equal((await api(b.c,'POST',p,x)).status,404);
  const pupil=(await join(a.k,'Calm Crab 22')).c;assert.equal((await api(pupil,'GET','classes')).status,401);assert.equal((await api(pupil,'POST','class',{name:'x'})).status,401);});
test('each mini-game has a class board that keeps the best score and refuses made-up ones',async()=>{
  const a=await teacher('fay'),b=await teacher('gus'),p=(await join(a.k,'Lucky Gecko 40')).c,q=(await join(b.k,'Lucky Gecko 40')).c;
  const go=async(game,took,score)=>{const {run}=await api(p,'POST','run',{game});t+=took;return (await api(p,'POST','score',{run,score})).status;},boards=async c=>(await api(c,'GET','scores')).boards;
  assert.equal(await go('dash',70000,69000),200);assert.equal(await go('dash',90000,89500),200);assert.equal(await go('dash',70000,31000),400);assert.equal(await go('dash',5000,5000),400);assert.equal(await go('dash',60000,75000),400);
  assert.equal(await go('seesaw',50000,60000),200);assert.equal(await go('seesaw',50000,20000),400);
  assert.equal(await go('sonar',40000,700),200);assert.equal(await go('sonar',40000,650),200);assert.equal(await go('sonar',40000,1001),400);assert.equal(await go('sonar',3000,900),400);assert.equal(await go('ballast',20000,900),400);
  assert.equal((await api(p,'POST','run',{game:'nope'})).status,400);
  const m=await boards(p);assert.deepEqual(m.dash,[{rank:1,nick:'Lucky Gecko 40',score:69000,you:true}]);assert.equal(m.seesaw[0].score,60000);assert.equal(m.sonar[0].score,700);assert.deepEqual(m.ballast,[]);assert.deepEqual((await boards(q)).dash,[]);
  const {run}=await api(p,'POST','run',{game:'dash'});t+=60000;assert.equal((await api(q,'POST','score',{run,score:60000})).status,400);
  assert.deepEqual((await api(p,'GET','me')).user.progress.games,{dash:69000,seesaw:60000,sonar:700});});
test('the XP board ranks the class, and a student outside the top ten still sees their place',async()=>{
  const {k}=await teacher('kay');const S=['hall','meet','bota','glide','dash','roof','hole','fog','mask','engine','belt'];let last;
  for(let i=0;i<11;i++){last=(await join(k,`Keen Owl ${20+i}`)).c;await api(last,'PUT','save',{stamps:S.slice(0,11-i),games:{dash:20000}});}
  const {xp,dash}=(await api(last,'GET','scores')).boards;assert.equal(xp.length,11);assert.deepEqual(xp[0],{rank:1,nick:'Keen Owl 20',score:110,you:false});assert.deepEqual(xp[10],{rank:11,nick:'Keen Owl 30',score:10,you:true});assert.deepEqual(dash,[]);});
test('XP comes from stamps, first-time answers, quests and medals, and replaying adds nothing',()=>{
  assert.equal(tally({}).xp,0);assert.equal(tally({}).title,'Visitor');
  const p={stamps:['hole','fog'],checks:{hole:{tries:1,ok:1},fog:{tries:3,ok:1}}},r=tally(p);assert.deepEqual(r.quests,['window']);assert.equal(r.xp,2*10+5+30);
  assert.equal(tally({...p,games:{sonar:400}}).xp,r.xp+10);assert.equal(tally({...p,games:{sonar:950}}).xp,r.xp+30);assert.equal(tally({...p,games:{sonar:10}}).xp,r.xp);
  assert.equal(medal('seesaw',50000),3);assert.equal(medal('seesaw',50001),2);assert.equal(medal('seesaw',null),0);
  const all=tally({stamps:STAMP_IDS,checks:Object.fromEntries(STATIONS.map(i=>[i,{tries:1,ok:1}])),finds:FIND_IDS,games:{seesaw:4e4,sonar:999,ballast:999,lander:999,dash:3e4,heart:999,titrate:999,mirror:3e4,grid:999,brocade:999}});assert.equal(all.quests.length,QUEST_IDS.length);assert.equal(all.badges.length,BADGES.length);assert.equal(all.next,null);});
test('every quest and subject list uses real stations, stamps, halls and games',()=>{
  assert.deepEqual(Object.values(SUBJECT).flat().sort(),[...STATIONS].sort());assert.equal(new Set(QUEST_IDS).size,QUEST_IDS.length);
  for(const n of Object.values(QUESTS).flat().flatMap(q=>q.need)){const [k,v]=n.split(':');assert.ok({c:STATIONS,s:STAMP_IDS,f:FINDS.map(f=>f[1]),m:GAME_IDS}[k].includes(v),n);}});
test('an older database keeps its island dash times',async()=>{
  const dir=mkdtempSync(join_(tmpdir(),'sc-')),f=join_(dir,'a.db'),o=new DatabaseSync(f);
  o.exec("CREATE TABLE teachers(id INTEGER PRIMARY KEY,username TEXT UNIQUE COLLATE NOCASE NOT NULL,pass TEXT NOT NULL,fails INT DEFAULT 0,locked INT DEFAULT 0,created INT);CREATE TABLE classes(id INTEGER PRIMARY KEY,teacher INT NOT NULL REFERENCES teachers ON DELETE CASCADE,name TEXT NOT NULL,code TEXT UNIQUE NOT NULL,open INT DEFAULT 1,created INT);CREATE TABLE students(id INTEGER PRIMARY KEY,class INT NOT NULL REFERENCES classes ON DELETE CASCADE,nick TEXT NOT NULL COLLATE NOCASE,pin TEXT NOT NULL,progress TEXT DEFAULT '{}',best INT,fails INT DEFAULT 0,locked INT DEFAULT 0,created INT,seen INT,UNIQUE(class,nick));INSERT INTO teachers(id,username,pass) VALUES(1,'x','y');INSERT INTO classes(id,teacher,name,code) VALUES(1,1,'a','AAAAAA');INSERT INTO students(id,class,nick,pin,best) VALUES(1,1,'Wise Owl 11','z',61000),(2,1,'Wise Owl 12','z',NULL)");o.close();
  for(let i=0;i<2;i++){const s=createApp({dbPath:f});await new Promise(r=>s.listen(0,r));await new Promise(r=>s.close(r));}
  const n=new DatabaseSync(f);assert.deepEqual(n.prepare('SELECT * FROM scores').all().map(r=>({...r})),[{student:1,game:'dash',score:61000}]);assert.equal(n.prepare('SELECT COUNT(*) n FROM students').get().n,2);n.close();rmSync(dir,{recursive:true});});
test('deleting a class removes its students and signs them out',async()=>{
  const {c,k}=await teacher('hal'),p=(await join(k,'Solar Crab 15')).c;await api(c,'POST','class/delete',{id:k.id});assert.equal((await api(p,'GET','me')).user,null);});
test('sessions run out',async()=>{const {k}=await teacher('ivy'),p=(await join(k,'Keen Owl 90')).c;t+=11*36e5;assert.equal((await api(p,'GET','me')).user,null);assert.equal((await api(p,'PUT','save',{})).signedOut,true);});
test('requests from other sites and odd paths are refused',async()=>{
  const {c}=await teacher('jon');assert.equal((await api(c,'POST','class',{name:'x'},{origin:'https://evil.example'})).status,403);
  for(const p of ['/..%2fserver.mjs','/%2e%2e/server.mjs','/../data/centre.db','/nope.js'])assert.equal((await fetch(base+p)).status,404);
  assert.equal((await fetch(base+'/%')).status,400);assert.match((await fetch(base+'/')).headers.get('content-security-policy'),/script-src 'self' 'wasm-unsafe-eval';/);});
test('merging never loses progress',()=>{const m=merge({stage:4,got:[1],stamps:['chem'],checks:{indicator:{tries:2,ok:1}}},{stage:1,got:[2,9],stamps:'x',checks:{indicator:{tries:1,ok:0}},avatar:{skin:99}});assert.deepEqual(m,{stage:4,got:[1,2],stamps:['chem'],checks:{indicator:{tries:2,ok:1}},finds:[],avatar:null});});
test('hangar results are saved and the teacher sees them, and made-up stations are dropped',async()=>{
  const {c,k}=await teacher('una'),j=await join(k,'Calm Heron 44');
  await api(j.c,'PUT','save',{stage:0,got:[],stamps:['hole','crew','nope'],checks:{hole:{tries:3,ok:1},belt:{tries:2,ok:0},nope:{tries:1,ok:1}}});
  const s=(await api(c,'GET','classes')).classes[0].students[0];assert.equal(s.stamps,2);assert.deepEqual(Object.keys(s.checks).sort(),['belt','hole']);assert.equal(s.checks.hole.ok,1);assert.equal(s.checks.belt.tries,2);});
test('page files are compressed, and not sent again when the device already has them',async()=>{
  const r=await fetch(base+'/three.module.min.js',{headers:{'accept-encoding':'gzip'}}),n=(await r.arrayBuffer()).byteLength;assert.equal(r.headers.get('content-encoding'),'gzip');assert.ok(n>600000);
  const again=await fetch(base+'/three.module.min.js',{headers:{'if-none-match':r.headers.get('etag')}});assert.equal(again.status,304);
  const plain=await fetch(base+'/',{headers:{'accept-encoding':'identity'}});assert.equal(plain.headers.get('content-encoding'),null);assert.match(await plain.text(),/^<!DOCTYPE html>/);});
test('the Baduanjin class gives more points for closer movements, and none for standing still',()=>{
  const play=f=>{const s=scorer();for(let t=0;t<TOTAL;t+=.1)s.take(t,f(t));return s.total();};
  assert.equal(MOVES.length*POINTS,1000);assert.equal(play(t=>shape(poseAt(t))),1000);assert.ok(play(t=>shape(poseAt(t-.6)))>950);assert.ok(play(()=>REST)<20);assert.equal(play(()=>null),0);
  const bad=play(t=>shape(poseAt(t-4))),half=play(t=>t<TOTAL/2?shape(poseAt(t)):null);assert.ok(bad<500,`${bad}`);assert.ok(half>400&&half<600,`${half}`);
  for(const q of HOLD.slice(0,7)){assert.equal(Math.round(handScore(q,q)*100),100);assert.ok(handScore(NEUTRAL,q)<.05);}assert.ok(handScore(mirrored(HOLD[2]),HOLD[2])<.5);});
test('the movement tracker is served in a form browsers accept, and nothing may load from elsewhere',async()=>{
  const r=await fetch(base+'/pose/vision_wasm_internal.wasm');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/wasm');const csp=r.headers.get('content-security-policy');assert.match(csp,/script-src 'self' 'wasm-unsafe-eval'/);assert.match(csp,/connect-src 'self'/);await r.arrayBuffer();
  const m=await fetch(base+'/pose/pose_landmarker_lite.bin',{method:'HEAD'});assert.equal(m.status,200);});
