// Stand-in for the server on the private preview page. Everything stays in this browser.
// It never stores or checks PINs and passwords, so any will do.
import {validNick} from './names.js';
import {GAMES,GAME_IDS,better,tally} from './rewards.js';
import {STAMP_IDS} from './stations.js';
const K='sc-demo2',now=Date.now();
let d;try{d=JSON.parse(localStorage.getItem(K));}catch(e){}
d??={who:null,n:10,classes:[{id:1,name:'Sample class',code:'DEMO24',open:true}],students:[['Cosmic Hornbill 41',5,{tries:1,ok:1},71400,0],['Quiet Pangolin 18',4,{tries:2,ok:1},83900,1],['Brave Otter 63',2,{tries:3,ok:0},null,1],['Lunar Gecko 77',3,{tries:0,ok:0},96200,4]].map(([nick,st,check,best,ago],i)=>({id:i+1,cls:1,nick,seen:now-ago*864e5,progress:{stage:0,got:[],stamps:STAMP_IDS.slice(0,st),finds:[],checks:{indicator:check,...(st>3?{hole:{tries:1,ok:1},belt:{tries:3,ok:1},alloy:{tries:2,ok:0}}:{})},games:{...(best&&{dash:best}),...(st>3?{seesaw:58200+i*21400,sonar:910-i*120}:{}),...(i!==2?{lander:760-i*90,ballast:540-i*70}:{})}}}))};
const keep=()=>{try{localStorage.setItem(K,JSON.stringify(d));}catch(e){}},code=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const user=()=>{if(d.who==='teacher')return {kind:'teacher',username:'Preview teacher'};const s=d.students.find(s=>s.id===d.who);return s?{kind:'student',nick:s.nick,className:d.classes.find(c=>c.id===s.cls)?.name,progress:s.progress}:null;};
let play;
export async function demo(method,path,b={}){
  const s=d.students.find(s=>s.id===d.who),cls=d.classes.find(c=>c.code===code(b.code));let r={ok:true};
  switch(path){
    case 'me':r={user:user()};break;
    case 'join':if(!cls)return {error:'That class code was not found. In this preview, use DEMO24.'};if(!/^\d{4}$/.test(b.pin))return {error:'Choose a PIN of exactly four digits.'};d.students.push({id:++d.n,cls:cls.id,nick:b.nick,seen:Date.now(),progress:b.progress||{}});d.who=d.n;r={user:user()};break;
    case 'login':{const q=cls&&d.students.find(s=>s.cls===cls.id&&s.nick.toLowerCase()===String(b.nick).trim().toLowerCase());if(!q||!validNick(q.nick))return {error:'That class code, nickname and PIN do not match. Check all three.'};d.who=q.id;r={user:user()};break;}
    case 'teacher/login':case 'teacher/signup':d.who='teacher';r={user:user()};break;
    case 'logout':d.who=null;break;
    case 'save':if(s)s.progress={...b,games:s.progress.games||{}};break;
    case 'run':play=b.game;r={run:1};break;
    case 'score':if(s&&GAMES[play]){const g=s.progress.games??={};if(better(play,b.score,g[play]))g[play]=b.score;}break;
    case 'scores':{const l=d.students.filter(q=>q.cls===s?.cls),board=(f,low)=>l.map(q=>({nick:q.nick,score:f(q.progress),you:q===s})).filter(q=>q.score!=null).sort((a,b)=>low?a.score-b.score:b.score-a.score).slice(0,10).map((q,i)=>({rank:i+1,...q}));r={boards:{xp:board(p=>tally(p).xp||null),...Object.fromEntries(GAME_IDS.map(g=>[g,board(p=>p.games?.[g],GAMES[g].low)]))}};break;}
    case 'classes':r={classes:d.classes.map(c=>({...c,students:d.students.filter(q=>q.cls===c.id).map(q=>({id:q.id,nick:q.nick,stamps:q.progress.stamps?.length||0,checks:q.progress.checks||{},xp:tally(q.progress).xp,title:tally(q.progress).title,games:q.progress.games||{},seen:q.seen}))}))};break;
    case 'class':d.classes.push({id:++d.n,name:b.name,code:Math.random().toString(36).slice(2,8).toUpperCase(),open:true});break;
    case 'class/open':d.classes.find(c=>c.id===b.id).open=b.open;break;
    case 'class/delete':d.classes=d.classes.filter(c=>c.id!==b.id);d.students=d.students.filter(q=>q.cls!==b.id);break;
    case 'student/pin':r={nick:d.students.find(q=>q.id===b.id).nick,pin:String(1000+Math.floor(Math.random()*9000))};break;
    case 'student/delete':d.students=d.students.filter(q=>q.id!==b.id);break;
  }
  keep();return r;
}
