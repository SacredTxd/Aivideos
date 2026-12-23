// Virtual science centre server: serves the game and handles sign-in, saving and class leaderboards.
// No packages to install. Needs Node 22.13 or later. See README.md for the settings.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {mkdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes,randomInt,scrypt,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {gzip} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {dirname,join,extname,normalize} from 'node:path';
import {cleanAvatar} from './public/avatar.js';
import {validNick} from './public/names.js';
import {STAMP_IDS as STAMPS,CHECK_IDS as CHECKS} from './public/stations.js';
import {FIND_IDS,GAMES,GAME_IDS,better,tally} from './public/rewards.js';

const PUBLIC=join(dirname(fileURLToPath(import.meta.url)),'public');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.wasm':'application/wasm','.bin':'application/octet-stream'};
const CSP="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'";
const kdf=promisify(scrypt),sha=t=>createHash('sha256').update(t).digest('hex');
const hash=async s=>{const salt=randomBytes(16);return salt.toString('hex')+':'+(await kdf(s,salt,32)).toString('hex');};
const DUMMY=await hash('nobody');
const verify=async(s,stored)=>{const [salt,key]=(stored||DUMMY).split(':');const ok=timingSafeEqual(await kdf(String(s),Buffer.from(salt,'hex'),32),Buffer.from(key,'hex'));return ok&&!!stored;};
const LETTERS='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no I, L, O, 0 or 1, which are easy to misread
const newCode=()=>Array.from({length:6},()=>LETTERS[randomInt(LETTERS.length)]).join('');
const newPin=()=>{let p;do p=String(randomInt(1000,10000));while(weakPin(p));return p;};
const weakPin=p=>/^(\d)\1{3}$/.test(p)||'0123456789'.includes(p)||'9876543210'.includes(p);
const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b?v:null;
class Refuse extends Error{constructor(status,msg,extra){super(msg);this.status=status;this.extra=extra;}}
const no=(status,msg,extra)=>{throw new Refuse(status,msg,extra);};

// Saved progress only ever grows, so an old tab cannot undo newer work.
export function merge(old={},p={}){
  p=p&&typeof p==='object'?p:{};const list=(a,ok)=>Array.isArray(a)?a.filter(ok):[],checks={...(old.checks||{})};
  for(const id of CHECKS){const n=p.checks?.[id],o=checks[id]||{tries:0,ok:0};if(n)checks[id]={tries:Math.max(o.tries,int(n.tries,0,999)??0),ok:o.ok||n.ok?1:0};}
  return {stage:Math.max(old.stage||0,int(p.stage,0,4)??0),got:[...new Set([...(old.got||[]),...list(p.got,v=>int(v,0,4)!==null)])],stamps:[...new Set([...(old.stamps||[]),...list(p.stamps,v=>STAMPS.includes(v))])],checks,finds:[...new Set([...(old.finds||[]),...list(p.finds,v=>FIND_IDS.includes(v))])],avatar:cleanAvatar(p.avatar)||old.avatar||null};
}

export function createApp({dbPath=':memory:',invite='',secure=true,trustProxy=false,now=Date.now}={}){
  const db=new DatabaseSync(dbPath);
  db.exec(`PRAGMA journal_mode=WAL;PRAGMA foreign_keys=ON;PRAGMA busy_timeout=3000;
   CREATE TABLE IF NOT EXISTS teachers(id INTEGER PRIMARY KEY,username TEXT UNIQUE COLLATE NOCASE NOT NULL,pass TEXT NOT NULL,fails INT DEFAULT 0,locked INT DEFAULT 0,created INT);
   CREATE TABLE IF NOT EXISTS classes(id INTEGER PRIMARY KEY,teacher INT NOT NULL REFERENCES teachers ON DELETE CASCADE,name TEXT NOT NULL,code TEXT UNIQUE NOT NULL,open INT DEFAULT 1,created INT);
   CREATE TABLE IF NOT EXISTS students(id INTEGER PRIMARY KEY,class INT NOT NULL REFERENCES classes ON DELETE CASCADE,nick TEXT NOT NULL COLLATE NOCASE,pin TEXT NOT NULL,progress TEXT DEFAULT '{}',fails INT DEFAULT 0,locked INT DEFAULT 0,created INT,seen INT,UNIQUE(class,nick));
   CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,kind TEXT NOT NULL,uid INT NOT NULL,expires INT NOT NULL);
   CREATE TABLE IF NOT EXISTS plays(id TEXT PRIMARY KEY,student INT NOT NULL REFERENCES students ON DELETE CASCADE,game TEXT NOT NULL,started INT NOT NULL);
   CREATE TABLE IF NOT EXISTS scores(student INT NOT NULL REFERENCES students ON DELETE CASCADE,game TEXT NOT NULL,score INT NOT NULL,PRIMARY KEY(student,game));
   DROP TABLE IF EXISTS runs;`);
  const get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a);
  // databases made before the mini-games kept the island dash time with the student
  if(all('PRAGMA table_info(students)').some(c=>c.name==='best')){db.exec("INSERT OR IGNORE INTO scores SELECT id,'dash',best FROM students WHERE best IS NOT NULL;ALTER TABLE students DROP COLUMN best;");}
  const gamesOf=id=>Object.fromEntries(all('SELECT game,score FROM scores WHERE student=?',id).filter(r=>GAMES[r.game]).map(r=>[r.game,r.score]));
  const full=s=>({...JSON.parse(s.progress),games:gamesOf(s.id)}); // saved progress with the scores the server timed itself
  const HOUR=36e5,DAY=864e5,hits=new Map();
  const sweep=setInterval(()=>{run('DELETE FROM sessions WHERE expires<?',now());run('DELETE FROM plays WHERE started<?',now()-DAY);hits.clear();},HOUR);sweep.unref();
  // A whole class can share one school address, so this limit is wide. The lock on each account is the strict one.
  const limit=(ip,what,max)=>{const k=ip+what+Math.floor(now()/60000),n=(hits.get(k)||0)+1;hits.set(k,n);if(n>max)no(429,'Too many tries from this network. Wait a minute, then try again.');};

  const studentUser=s=>({kind:'student',nick:s.nick,className:get('SELECT name FROM classes WHERE id=?',s.class).name,progress:full(s)});
  const userOf=se=>{if(!se)return null;if(se.kind==='teacher'){const t=get('SELECT username FROM teachers WHERE id=?',se.uid);return t?{kind:'teacher',username:t.username}:null;}const s=get('SELECT * FROM students WHERE id=?',se.uid);return s?studentUser(s):null;};
  const session=(c,kind,uid,keep)=>{if(c.token)run('DELETE FROM sessions WHERE token=?',sha(c.token));const t=randomBytes(32).toString('base64url'),life=keep?30*DAY:10*HOUR;run('INSERT INTO sessions VALUES(?,?,?,?)',sha(t),kind,uid,now()+life);c.cookie=`sc=${t}; Path=/; HttpOnly; SameSite=Strict${secure?'; Secure':''}${keep?`; Max-Age=${30*DAY/1000}`:''}`;};
  async function check(table,row,secret,wrong){ // five misses lock the account, and each further five double the wait
    if(row&&row.locked>now())no(429,`Too many wrong tries. Wait ${Math.ceil((row.locked-now())/60000)} min, or ask for help.`);
    if(await verify(secret,row?.[table==='teachers'?'pass':'pin'])){run(`UPDATE ${table} SET fails=0,locked=0 WHERE id=?`,row.id);return;}
    if(row){run(`UPDATE ${table} SET fails=fails+1 WHERE id=?`,row.id);const f=get(`SELECT fails FROM ${table} WHERE id=?`,row.id).fails;if(f%5===0)run(`UPDATE ${table} SET locked=? WHERE id=?`,now()+Math.min(DAY,3e5*2**(f/5-1)),row.id);}
    no(401,wrong);
  }
  const text=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'',code=v=>text(v,20).toUpperCase().replace(/[^A-Z0-9]/g,'');
  const pupil=c=>c.se?.kind==='student'&&get('SELECT * FROM students WHERE id=?',c.se.uid)||no(401,'You have been signed out. Sign in again.',{signedOut:true});
  const teacher=c=>c.se?.kind==='teacher'&&get('SELECT * FROM teachers WHERE id=?',c.se.uid)||no(401,'You have been signed out. Sign in again.',{signedOut:true});
  const ownClass=(c,id)=>get('SELECT * FROM classes WHERE id=? AND teacher=?',int(id,1,1e12)??0,teacher(c).id)||no(404,'That class was not found.');
  const ownStudent=(c,id)=>get('SELECT s.* FROM students s JOIN classes k ON k.id=s.class WHERE s.id=? AND k.teacher=?',int(id,1,1e12)??0,teacher(c).id)||no(404,'That student was not found.');

  const routes={
    'GET me':c=>({user:userOf(c.se)}),
    async 'POST join'(c,b){
      limit(c.ip,'join',90);const k=get('SELECT * FROM classes WHERE code=?',code(b.code))||no(404,'That class code was not found. Check it with your teacher.');
      if(!k.open)no(403,'This class is closed to new students. Ask your teacher to open it.');
      if(!validNick(b.nick))no(400,'Pick one of the suggested nicknames.');
      if(!/^\d{4}$/.test(b.pin||''))no(400,'Choose a PIN of exactly four digits.');if(weakPin(b.pin))no(400,'That PIN is too easy to guess. Choose another.');
      if(get('SELECT COUNT(*) n FROM students WHERE class=?',k.id).n>=200)no(403,'This class is full.');
      const pin=await hash(b.pin);let id;
      try{id=run('INSERT INTO students(class,nick,pin,progress,created,seen) VALUES(?,?,?,?,?,?)',k.id,b.nick,pin,JSON.stringify(merge({},b.progress)),now(),now()).lastInsertRowid;}
      catch(e){if(/UNIQUE/.test(e.message))no(409,'Someone in your class has that nickname. Try another.');throw e;}
      session(c,'student',id,b.keep===true);return {user:studentUser(get('SELECT * FROM students WHERE id=?',id))};
    },
    async 'POST login'(c,b){
      limit(c.ip,'login',120);const s=get('SELECT s.* FROM students s JOIN classes k ON k.id=s.class WHERE k.code=? AND s.nick=?',code(b.code),text(b.nick).replace(/\s+/g,' '));
      await check('students',s,text(b.pin,10),'That class code, nickname and PIN do not match. Check all three.');
      run('UPDATE students SET seen=? WHERE id=?',now(),s.id);session(c,'student',s.id,b.keep===true);return {user:studentUser(s)};
    },
    'POST logout'(c){if(c.token)run('DELETE FROM sessions WHERE token=?',sha(c.token));c.cookie='sc=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0';return {ok:true};},
    'PUT save'(c,b){const s=pupil(c);run('UPDATE students SET progress=?,seen=? WHERE id=?',JSON.stringify(merge(JSON.parse(s.progress),b)),now(),s.id);return {ok:true};},
    'POST run'(c,b){const s=pupil(c),g=text(b.game,20);if(!GAME_IDS.includes(g))no(400,'That mini-game was not found.');const id=randomBytes(12).toString('hex');run('DELETE FROM plays WHERE student=?',s.id);run('INSERT INTO plays VALUES(?,?,?,?)',id,s.id,g,now());return {run:id};},
    'POST score'(c,b){ // the server timed the game too, so a made-up score is refused
      const s=pupil(c),r=get('SELECT * FROM plays WHERE id=? AND student=?',text(b.run,40),s.id)||no(400,'That game was not recorded, so it was not saved.');
      run('DELETE FROM plays WHERE id=?',r.id);const g=GAMES[r.game],v=int(b.score,g.low?1:0,g.max),took=now()-r.started;
      // a time may be longer than the clock because of penalties, but never shorter
      if(v===null||took<g.secs*1000-1500||g.low&&(v<g.secs*1000||v<took-4000||v>took+(r.game==='dash'?4000:g.max)))no(400,'That score could not be confirmed, so it was not saved.');
      const old=get('SELECT score FROM scores WHERE student=? AND game=?',s.id,r.game)?.score;if(better(r.game,v,old))run('INSERT OR REPLACE INTO scores VALUES(?,?,?)',s.id,r.game,v);return {ok:true};
    },
    'GET scores'(c){ // one board for XP and one for each mini-game: the top ten, and your own place if you are lower
      const s=pupil(c),all_=all('SELECT id,nick,progress FROM students WHERE class=?',s.class).map(q=>({id:q.id,nick:q.nick,p:full(q)}));
      const board=(f,low)=>{const l=all_.map(q=>({nick:q.nick,score:f(q),you:q.id===s.id})).filter(q=>q.score!=null).sort((a,b)=>low?a.score-b.score:b.score-a.score).map((q,i,a)=>({rank:a.findIndex(z=>z.score===q.score)+1,...q}));return l.filter((q,i)=>i<10||q.you);};
      return {boards:{xp:board(q=>tally(q.p).xp||null),...Object.fromEntries(GAME_IDS.map(g=>[g,board(q=>q.p.games[g],GAMES[g].low)]))}};
    },
    async 'POST teacher/signup'(c,b){
      limit(c.ip,'invite',10);const a=Buffer.from(sha(text(b.invite))),z=Buffer.from(sha(invite));
      if(!invite||!timingSafeEqual(a,z))no(403,invite?'That invitation code is not right.':'Teacher accounts are switched off on this site.');
      const u=text(b.username,40);if(!/^[\w.-]{3,30}$/.test(u))no(400,'Use 3 to 30 letters, numbers, dots or dashes for the username.');
      if(typeof b.password!=='string'||b.password.length<10||b.password.length>200)no(400,'Use a password of at least 10 characters.');
      const pass=await hash(b.password);let id;try{id=run('INSERT INTO teachers(username,pass,created) VALUES(?,?,?)',u,pass,now()).lastInsertRowid;}catch(e){if(/UNIQUE/.test(e.message))no(409,'That username is taken.');throw e;}
      session(c,'teacher',id,false);return {user:{kind:'teacher',username:u}};
    },
    async 'POST teacher/login'(c,b){limit(c.ip,'login',120);const t=get('SELECT * FROM teachers WHERE username=?',text(b.username,40));await check('teachers',t,typeof b.password==='string'?b.password.slice(0,200):'','That username and password do not match.');session(c,'teacher',t.id,false);return {user:{kind:'teacher',username:t.username}};},
    'GET classes'(c){const t=teacher(c);return {classes:all('SELECT id,name,code,open FROM classes WHERE teacher=? ORDER BY name',t.id).map(k=>({...k,open:!!k.open,students:all('SELECT id,nick,progress,seen FROM students WHERE class=? ORDER BY nick',k.id).map(s=>{const p=full(s),t=tally(p);return {id:s.id,nick:s.nick,stamps:p.stamps?.length||0,checks:p.checks||{},xp:t.xp,title:t.title,games:p.games,seen:s.seen};})}))};},
    'POST class'(c,b){const t=teacher(c),n=text(b.name,40)||no(400,'Give the class a name.');if(get('SELECT COUNT(*) n FROM classes WHERE teacher=?',t.id).n>=40)no(403,'You already have 40 classes. Delete one first.');for(let i=0;;i++)try{run('INSERT INTO classes(teacher,name,code,created) VALUES(?,?,?,?)',t.id,n,newCode(),now());return {ok:true};}catch(e){if(i>5)throw e;}},
    'POST class/open'(c,b){run('UPDATE classes SET open=? WHERE id=?',b.open?1:0,ownClass(c,b.id).id);return {ok:true};},
    'POST class/delete'(c,b){const k=ownClass(c,b.id);run("DELETE FROM sessions WHERE kind='student' AND uid IN (SELECT id FROM students WHERE class=?)",k.id);run('DELETE FROM classes WHERE id=?',k.id);return {ok:true};},
    async 'POST student/pin'(c,b){const s=ownStudent(c,b.id),pin=newPin(),p=await hash(pin);run('UPDATE students SET pin=?,fails=0,locked=0 WHERE id=?',p,s.id);run("DELETE FROM sessions WHERE kind='student' AND uid=?",s.id);return {nick:s.nick,pin};},
    'POST student/delete'(c,b){const s=ownStudent(c,b.id);run("DELETE FROM sessions WHERE kind='student' AND uid=?",s.id);run('DELETE FROM students WHERE id=?',s.id);return {ok:true};}
  };
  const read=req=>new Promise((ok,bad)=>{let n=0;const a=[];req.on('data',d=>{n+=d.length;if(n>16384){bad(new Refuse(413,'That is too much data.'));req.destroy();}else a.push(d);});req.on('end',()=>{try{const v=JSON.parse(Buffer.concat(a).toString()||'{}');ok(v&&typeof v==='object'?v:{});}catch(e){bad(new Refuse(400,'That request could not be read.'));}});req.on('error',bad);});
  const zipped=new Map(); // compressed copies of the page files, so phones download about a quarter as much
  const server=createServer(async(req,res)=>{
    const head={'content-security-policy':CSP,'x-content-type-options':'nosniff','referrer-policy':'same-origin'};
    try{
      const url=new URL(req.url,'http://x'),path=decodeURIComponent(url.pathname);
      if(path.startsWith('/api/')){
        head['content-type']='application/json';head['cache-control']='no-store';const fn=routes[`${req.method} ${path.slice(5)}`]||no(404,'Not found.');let b={};
        if(req.method!=='GET'){ // only this site's own pages may change anything
          if(!/^application\/json/.test(req.headers['content-type']||''))no(415,'Send JSON.');const o=req.headers.origin;if(o&&new URL(o).host!==req.headers.host)no(403,'Wrong site.');b=await read(req);}
        const token=/(?:^|;\s*)sc=([\w-]+)/.exec(req.headers.cookie||'')?.[1],c={token,ip:trustProxy&&req.headers['x-forwarded-for']?.split(',').pop().trim()||req.socket.remoteAddress,se:token?get('SELECT * FROM sessions WHERE token=? AND expires>?',sha(token),now()):null};
        const out=await fn(c,b);if(c.cookie)head['set-cookie']=c.cookie;res.writeHead(200,head);res.end(JSON.stringify(out));return;
      }
      if(req.method!=='GET'&&req.method!=='HEAD')no(405,'Not allowed.');
      const file=normalize(join(PUBLIC,path==='/'?'index.html':path));if(!file.startsWith(PUBLIC+'/')||!MIME[extname(file)])no(404,'Not found.');
      const data=await readFile(file).catch(()=>no(404,'Not found.'));const h={...head,'content-type':MIME[extname(file)],'cache-control':'no-cache',etag:`"${sha(data).slice(0,24)}"`,vary:'accept-encoding'};
      if(req.headers['if-none-match']===h.etag){res.writeHead(304,h);return res.end();} // already on the student's device
      let out=data;if(/\bgzip\b/.test(req.headers['accept-encoding']||'')&&/html|javascript|css|svg|wasm/.test(h['content-type'])){out=zipped.get(h.etag);if(!out){out=await promisify(gzip)(data);zipped.set(h.etag,out);}h['content-encoding']='gzip';}
      res.writeHead(200,h);res.end(req.method==='HEAD'?undefined:out);
    }catch(e){
      if(!(e instanceof Refuse)&&!(e instanceof URIError))console.error(e);if(res.headersSent)return res.end();
      res.writeHead(e.status||(e instanceof URIError?400:500),{...head,'content-type':'application/json'});res.end(JSON.stringify({error:e instanceof Refuse?e.message:'Something went wrong on the server. Try again.',...e.extra}));
    }
  });
  server.on('close',()=>{clearInterval(sweep);db.close();});return server;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const e=process.env,dbPath=e.DB_PATH||join(dirname(fileURLToPath(import.meta.url)),'data','centre.db');mkdirSync(dirname(dbPath),{recursive:true});
  const port=+e.PORT||8080;if(!e.TEACHER_INVITE)console.warn('TEACHER_INVITE is not set, so nobody can create a teacher account.');
  createApp({dbPath,invite:e.TEACHER_INVITE||'',secure:e.INSECURE_COOKIES!=='1',trustProxy:e.TRUST_PROXY==='1'}).listen(port,()=>console.log(`Science centre is open on http://localhost:${port}`));
}
