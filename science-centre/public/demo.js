// Stand-in for the server on the private preview page. Everything stays in this browser.
// It never stores or checks PINs and passwords, so any will do.
import {validNick} from './names.js';
const K='sc-demo',now=Date.now();
let d;try{d=JSON.parse(localStorage.getItem(K));}catch(e){}
d??={who:null,n:10,classes:[{id:1,name:'Sample class',code:'DEMO24',open:true}],students:[['Cosmic Hornbill 41',5,{tries:1,ok:1},71400,0],['Quiet Pangolin 18',4,{tries:2,ok:1},83900,1],['Brave Otter 63',2,{tries:3,ok:0},null,1],['Lunar Gecko 77',3,{tries:0,ok:0},96200,4]].map(([nick,st,check,best,ago],i)=>({id:i+1,cls:1,nick,seen:now-ago*864e5,progress:{stage:0,got:[],stamps:Array(st).fill('x'),checks:{indicator:check,...(st>3?{hole:{tries:1,ok:1},belt:{tries:3,ok:1},alloy:{tries:2,ok:0}}:{})},best}}))};
const keep=()=>{try{localStorage.setItem(K,JSON.stringify(d));}catch(e){}},code=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const user=()=>{if(d.who==='teacher')return {kind:'teacher',username:'Preview teacher'};const s=d.students.find(s=>s.id===d.who);return s?{kind:'student',nick:s.nick,className:d.classes.find(c=>c.id===s.cls)?.name,progress:s.progress}:null;};
export async function demo(method,path,b={}){
  const s=d.students.find(s=>s.id===d.who),cls=d.classes.find(c=>c.code===code(b.code));let r={ok:true};
  switch(path){
    case 'me':r={user:user()};break;
    case 'join':if(!cls)return {error:'That class code was not found. In this preview, use DEMO24.'};if(!/^\d{4}$/.test(b.pin))return {error:'Choose a PIN of exactly four digits.'};d.students.push({id:++d.n,cls:cls.id,nick:b.nick,seen:Date.now(),progress:b.progress||{}});d.who=d.n;r={user:user()};break;
    case 'login':{const q=cls&&d.students.find(s=>s.cls===cls.id&&s.nick.toLowerCase()===String(b.nick).trim().toLowerCase());if(!q||!validNick(q.nick))return {error:'That class code, nickname and PIN do not match. Check all three.'};d.who=q.id;r={user:user()};break;}
    case 'teacher/login':case 'teacher/signup':d.who='teacher';r={user:user()};break;
    case 'logout':d.who=null;break;
    case 'save':if(s)s.progress={...b,best:s.progress.best??b.best};break;
    case 'run':r={run:1};break;
    case 'score':if(s)s.progress.best=Math.min(s.progress.best??1e9,b.ms);break;
    case 'scores':r={scores:d.students.filter(q=>q.cls===s?.cls&&q.progress.best!=null).sort((a,b)=>a.progress.best-b.progress.best).slice(0,10).map(q=>({nick:q.nick,ms:q.progress.best,you:q===s}))};break;
    case 'classes':r={classes:d.classes.map(c=>({...c,students:d.students.filter(q=>q.cls===c.id).map(q=>({id:q.id,nick:q.nick,stamps:q.progress.stamps?.length||0,checks:q.progress.checks||{},best:q.progress.best,seen:q.seen}))}))};break;
    case 'class':d.classes.push({id:++d.n,name:b.name,code:Math.random().toString(36).slice(2,8).toUpperCase(),open:true});break;
    case 'class/open':d.classes.find(c=>c.id===b.id).open=b.open;break;
    case 'class/delete':d.classes=d.classes.filter(c=>c.id!==b.id);d.students=d.students.filter(q=>q.cls!==b.id);break;
    case 'student/pin':r={nick:d.students.find(q=>q.id===b.id).nick,pin:String(1000+Math.floor(Math.random()*9000))};break;
    case 'student/delete':d.students=d.students.filter(q=>q.id!==b.id);break;
  }
  keep();return r;
}
