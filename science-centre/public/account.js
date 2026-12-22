// Sign-in, class joining, the teacher's class page, and saving. Talks to server.mjs.
// If there is no server (the private preview page), demo.js stands in and the page says so.
import {nickname} from './names.js';
import {CHECK_NAMES,CHECK_IDS} from './stations.js';
import {GAMES,GAME_IDS,showScore} from './rewards.js';
const $=s=>document.querySelector(s);
const h=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(props))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids.filter(k=>k!=null));return e;};
const real=async(method,path,body)=>{
  try{const r=await fetch('api/'+path,{method,headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined,credentials:'same-origin',keepalive:path==='save'});
    const j=await r.json().catch(()=>null);return j??{error:'The server gave an unexpected answer. Try again.'};}
  catch(e){return {error:'No connection to the museum server. Check the internet connection and try again.',offline:true};}
};
export async function startAccount(game){
  let call=real,demo=false,timer,queued=null;
  const me=await fetch('api/me',{credentials:'same-origin'}).then(r=>/json/.test(r.headers.get('content-type')||'')?r.json():null).catch(()=>null);
  if(!me||!('user' in me)){demo=true;call=(await import('./demo.js')).demo;}
  const acct={user:null,demo,
    save(p){queued=p;clearTimeout(timer);timer=setTimeout(flush,900);},
    async startRun(game){return acct.user?.kind==='student'?(await call('POST','run',{game})).run??null:null;},
    async score(id,score){const run=await id;return run?call('POST','score',{run,score}):null;},
    async scores(){if(acct.user?.kind!=='student')return null;const r=await call('GET','scores');return r.boards||null;}};
  async function flush(){if(!queued||acct.user?.kind!=='student')return;const p=queued;queued=null;const r=await call('PUT','save',p);if(r.offline){queued??=p;timer=setTimeout(flush,8000);}else if(r.signedOut){setUser(null);game.home();}}
  addEventListener('pagehide',flush);addEventListener('visibilitychange',()=>{if(document.hidden)flush();});

  function setUser(u,fresh){acct.user=u;if(u?.kind==='student')game.load(u.progress);else if(!u)game.load(game.guest());front();if(u?.kind==='student'&&fresh)game.begin();}
  function front(){ // the buttons on the title screen
    const w=$('#who');w.innerHTML='';const u=acct.user,b=(t,f,c='pill')=>h('button',{className:c,onclick:f},t);
    if(u?.kind==='student')w.append(b(`Continue as ${u.nick}`,game.begin,'solid'),b('Change character',game.dress),b('Sign out',signOut));
    else if(u?.kind==='teacher')w.append(b('Open my classes',()=>view('classes'),'solid'),b('Walk around',game.begin),b('Sign out',signOut));
    else w.append(b('Join your class',()=>view('join'),'solid'),b('Sign in',()=>view('login')),b('Play as a guest',game.begin),b('Teachers',()=>view('teacher')));
    $('#whonote').textContent=u?.kind==='student'?`Class: ${u.className}`:u?`Signed in as ${u.username}.`:demo?'This preview has no server yet, so sign-in is only simulated and stays in this browser. Do not type a real password.':'Joining a class needs no name or email. Guests keep their progress on this device only.';
  }
  async function signOut(){await flush();await call('POST','logout',{});clearTimeout(timer);queued=null;setUser(null);game.close(true);game.home();}

  const box=$('#acctbody');
  function form(title,intro,fields,submit,go,...extra){
    const err=h('p',{className:'err',role:'alert'}),btn=h('button',{className:'solid',type:'submit'},submit);
    const f=h('form',{noValidate:true,onsubmit:async e=>{e.preventDefault();err.textContent='';btn.disabled=true;const v=Object.fromEntries(new FormData(f));const r=await go(v);btn.disabled=false;if(r?.error)err.textContent=r.error;}},...fields,err,btn);
    box.replaceChildren(h('h2',{},title),h('p',{},intro),f,...extra);f.querySelector('input:not([type=hidden])')?.focus();return f;
  }
  const field=(label,name,p={},hint)=>h('label',{},h('span',{},label),h('input',{name,id:'f-'+name,required:true,...p}),hint?h('small',{},hint):null);
  const pin=(label,name='pin',hint)=>field(label,name,{type:'password',inputMode:'numeric',maxLength:4,autocomplete:'off',pattern:'[0-9]{4}'},hint);
  const keep=()=>h('label',{className:'tick'},h('input',{type:'checkbox',name:'keep',id:'f-keep'}),h('span',{},'Keep me signed in. Only tick this on your own device.'));
  const link=(t,v)=>h('button',{className:'link',type:'button',onclick:()=>view(v)},t);
  const student=async(path,body)=>{const r=await call('POST',path,body);if(r.user){game.close(true);if(path==='join')game.clearGuest();setUser(r.user,true);}return r;};
  const views={
    join(){
      let nick=nickname();const name=h('output',{className:'nick'},nick);
      form('Join your class','Your teacher will give you a class code. You get a nickname, so nobody has to type a real name.',[
        field('Class code','code',{maxLength:7,autocomplete:'off',autocapitalize:'characters',spellcheck:false}),
        h('div',{className:'nickrow'},h('span',{},'Your nickname'),name,h('button',{type:'button',className:'opt',onclick:()=>{name.textContent=nick=nickname();}},'Try another')),
        pin('Choose a 4-digit PIN','pin','Remember your nickname and PIN. You need both to sign in again.'),keep()],'Join',
        v=>student('join',{code:v.code,nick,pin:v.pin,keep:!!v.keep,progress:game.guest()}),h('p',{},'Already joined? ',link('Sign in','login')));
    },
    login(){form('Sign in','Use the nickname and PIN from when you joined.',[
        field('Class code','code',{maxLength:7,autocomplete:'off',autocapitalize:'characters',spellcheck:false}),field('Nickname','nick',{placeholder:'Curious Otter 27',autocomplete:'off',spellcheck:false}),pin('PIN'),keep()],'Sign in',
        v=>student('login',{...v,keep:!!v.keep}),h('p',{},'Forgotten your PIN? Your teacher can give you a new one.'),h('p',{},'New here? ',link('Join your class','join')));},
    teacher(){form('Teacher sign-in','See your classes, share class codes and follow progress.',[field('Username','username',{autocomplete:'username',spellcheck:false}),field('Password','password',{type:'password',autocomplete:'current-password'})],'Sign in',teach('teacher/login'),h('p',{},'First time? ',link('Create a teacher account','signup')));},
    signup(){form('Create a teacher account','You need the invitation code set by whoever runs this site.',[field('Invitation code','invite',{type:'password',autocomplete:'off'}),field('Username','username',{autocomplete:'username',spellcheck:false},'3 to 30 letters, numbers, dots or dashes'),field('Password','password',{type:'password',autocomplete:'new-password'},'At least 10 characters')],'Create account',teach('teacher/signup'),h('p',{},link('Back to sign-in','teacher')));},
    classes
  };
  const teach=path=>async v=>{const r=await call('POST',path,v);if(r.user){setUser(r.user);view('classes');}return r;};
  const bests=g=>{const l=GAME_IDS.filter(i=>g[i]!=null);return l.length?h('details',{},h('summary',{},`${l.length} of ${GAME_IDS.length}`),h('ul',{},...l.map(i=>h('li',{},`${GAMES[i].name}: ${showScore(i,g[i])}`)))):`0 of ${GAME_IDS.length}`;};
  const ago=t=>{const d=Math.floor((Date.now()-t)/864e5);return d<=0?'Today':d===1?'Yesterday':`${d} days ago`;};
  // how many stations are passed, opening to show each one and the number of tries it took
  const results=ch=>{const n=CHECK_IDS.filter(i=>ch[i]?.ok).length,tried=CHECK_IDS.filter(i=>ch[i]);if(!tried.length)return `0 of ${CHECK_IDS.length}`;
    return h('details',{},h('summary',{},`${n} of ${CHECK_IDS.length}`),h('ul',{},...tried.map(i=>h('li',{},`${CHECK_NAMES[i]}: ${ch[i].ok?'passed':'not passed yet'}, ${ch[i].tries} ${ch[i].tries===1?'try':'tries'}`))));};
  async function classes(msg){
    const r=await call('GET','classes');if(r.error){box.replaceChildren(h('h2',{},'Your classes'),h('p',{className:'err'},r.error));return;}
    const act=async(path,body,m)=>{const q=await call('POST',path,body);classes(q.error||m||(q.pin?`New PIN for ${q.nick}: ${q.pin}. Write it down now, it is not shown again.`:''));};
    const sure=(btn,text,fn)=>{if(btn.dataset.sure)fn();else{btn.dataset.sure=1;btn.textContent=text;setTimeout(()=>{if(btn.isConnected){delete btn.dataset.sure;btn.textContent=btn.dataset.label;}},4000);}};
    const danger=(label,text,fn)=>{const b=h('button',{className:'opt'},label);b.dataset.label=label;b.onclick=()=>sure(b,text,fn);return b;};
    const add=h('form',{className:'addclass',onsubmit:e=>{e.preventDefault();const n=add.querySelector('input').value.trim();if(n)act('class',{name:n},`${n} is ready. Share its code.`);}},h('label',{},h('span',{},'New class'),h('input',{id:'f-class',placeholder:'3 Integrity Science',maxLength:40})),h('button',{className:'solid'},'Add class'));
    box.replaceChildren(h('h2',{},'Your classes'),h('p',{className:'notice',role:'status',hidden:!msg},msg||''),add,...r.classes.map(c=>h('section',{className:'class'},
      h('div',{className:'classhead'},h('h3',{},c.name),h('span',{className:'code'},c.code),h('span',{className:'note'},c.open?'Students can join with this code.':'Joining is closed. Students who joined can still sign in.')),
      h('div',{className:'row'},h('button',{className:'opt',onclick:()=>act('class/open',{id:c.id,open:!c.open})},c.open?'Close joining':'Open joining'),danger('Delete class','Press again to delete all its data',()=>act('class/delete',{id:c.id},`${c.name} and its student data were deleted.`))),
      c.students.length?h('div',{className:'scroll'},h('table',{},h('thead',{},h('tr',{},...['Nickname','XP','Level','Stations passed','Mini-games','Last seen',''].map(t=>h('th',{},t)))),h('tbody',{},...c.students.map(s=>h('tr',{},h('td',{},s.nick),h('td',{},String(s.xp)),h('td',{},s.title),h('td',{},results(s.checks)),h('td',{},bests(s.games)),h('td',{},ago(s.seen)),h('td',{className:'acts'},danger('New PIN','Press again',()=>act('student/pin',{id:s.id})),danger('Remove','Press again',()=>act('student/delete',{id:s.id},`${s.nick} was removed.`)))))))):h('p',{},'No students have joined yet.'))),
      r.classes.length?h('p',{className:'note'},'Only nicknames are stored. Keep your own list of who is who, away from this site.'):h('p',{},'Add a class to get a code your students can join with.'));
  }
  function view(v){game.open('acct');$('#acct').classList.toggle('wide',v==='classes');box.replaceChildren();views[v]();}
  setUser(demo?(await call('GET','me')).user:me.user);
  return acct;
}
