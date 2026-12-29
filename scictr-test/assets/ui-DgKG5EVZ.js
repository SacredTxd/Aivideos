import{Al as e,Bl as t,Bs as n,Cl as r,Ct as i,Du as a,Fs as o,Gc as s,Hl as c,Ic as l,Il as u,Is as d,J as f,Jc as p,Ll as m,Ls as h,Nl as g,Ol as _,Rl as v,Rs as y,Sl as b,Vl as x,_a as S,_t as C,al as w,ba as T,bl as E,bt as D,cl as O,dl as k,fl as A,ft as j,ga as M,gd as N,ha as P,ll as F,lt as ee,mc as I,mt as te,ol as L,pt as R,qo as ne,sl as re,ul as ie,vl as ae,vt as oe,wl as se,yd as z,yl as B,yt as ce,zl as le,zs as V}from"./index-BFP93HH_.js";import{A as ue,B as de,C as fe,Dt as pe,E as me,Et as he,F as ge,G as _e,I as et,K as tt,M as nt,N as rt,O as it,Ot as at,P as ot,R as st,S as ct,T as lt,U as ut,V as dt,W as ft,Z as pt,_ as mt,a as ht,b as gt,c as _t,ct as en,d as tn,f as nn,fn as rn,g as an,h as on,i as sn,it as cn,j as ln,k as un,l as dn,ln as fn,lt as pn,m as mn,mn as hn,n as gn,nt as _n,o as er,ot as tr,p as nr,pn as rr,q as ir,r as ar,rt as or,s as sr,st as cr,t as lr,tt as ur,u as dr,un as fr,v as pr,w as mr,x as hr,y as gr,z as _r}from"./zodiacs.model-CKbF5DIp.js";var ei=z({mount:()=>ni}),ti=55;function ni(e,{game:t}){let n=h(`strong`,{class:`dlg-name vsc-display`}),r=h(`span`,{class:`dlg-role`}),i=h(`p`,{class:`dlg-text`,attrs:{"data-test":`dialogue-text`}}),a=h(`p`,{class:`dlg-spoken`,attrs:{"aria-live":`polite`}}),s=h(`span`,{class:`dlg-dots`,attrs:{"aria-hidden":`true`}}),c=h(`span`),l=h(`button`,{class:`vsc-btn is-primary dlg-next`,attrs:{type:`button`,"data-test":`dialogue-next`},on:{click:e=>{e.stopPropagation(),x()}}},c,V(o.next,18)),u=h(`section`,{class:`dlg`,attrs:{hidden:!0,tabindex:-1,role:`group`,"aria-label":`Conversation`,"data-test":`dialogue`},on:{click:()=>x()}},h(`header`,{class:`dlg-plate`},n,r),h(`div`,{class:`dlg-body`},i,a),h(`footer`,{class:`dlg-foot`},s,h(`span`,{class:`dlg-keys`},h(`span`,{class:`vsc-kbd`,text:`Enter`})),l));e.stage.append(u);let f=null,p=``,m=0,g=0,_=0,v=()=>m<p.length;function y(){window.clearInterval(g),g=0,m=p.length,i.textContent=p,u.classList.remove(`is-typing`)}function b(n){window.clearInterval(g),p=n.lines[n.index],a.textContent=p;let r=n.index+1>=n.lines.length;if(c.textContent=r?`Close`:`Next`,l.dataset.last=String(r),d(s,...n.lines.map((e,t)=>h(`i`,{class:t===n.index?`is-on`:t<n.index?`is-done`:``}))),s.hidden=n.lines.length<2,t.reducedMotion){y();return}m=0,i.textContent=``,u.classList.add(`is-typing`);let o=performance.now();g=window.setInterval(()=>{let e=performance.now();m=Math.min(p.length,m+Math.max(1,Math.round((e-o)/1e3*ti))),o=e,i.textContent=p.slice(0,m),v()||y()},30),e.sound(`talk`)}function x(){f&&(v()?y():t.advanceDialogue())}function S(e){!f||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.code!==`Enter`&&e.code!==`Space`&&e.code!==`KeyE`&&e.code!==`NumpadEnter`||performance.now()-_<180||e.code!==`KeyE`&&document.activeElement instanceof HTMLButtonElement||(e.preventDefault(),x())}t.events.on(`dialogue`,e=>{let t=f;f=e,e?(t||(_=performance.now(),n.textContent=e.name,r.textContent=e.role,u.hidden=!1,u.focus({preventScroll:!0}),addEventListener(`keydown`,S)),b(e)):(window.clearInterval(g),g=0,u.hidden=!0,removeEventListener(`keydown`,S))})}var ri=z({mount:()=>pi}),ii=`M8 5v14M16 5v14`,ai=`M7 5l12 7-12 7z`,oi=`M11 7L6 12l5 5M18 7l-5 5 5 5`,si=`M13 7l5 5-5 5M6 7l5 5-5 5`,ci=`M3 18a9 9 0 0 1 18 0zM12 9v9M7.5 11.5L9 18M16.5 11.5L15 18`,li=`M3 6h18v11H3zM9 20h6`,ui=`M4 5h16v13H4zM7.5 14.5h5M15 14.5h1.5M7.5 11h2M12 11h4.5`,di=3.4,fi=`Press Play to start the film`;function pi(e,{game:t}){let r=!0,i=null,a=0,s=``,c=h(`p`,{class:`vf-words`,attrs:{"data-test":`film-words`}}),l=(e,t,n,r,i)=>{let a=h(`span`,{text:t}),o=h(`i`,{},V(n,22)),s=h(`button`,{class:`vf-btn`,attrs:{type:`button`,"data-test":e,"aria-label":t,title:`${t} (${r})`},on:{click:()=>(S(),i())}},o,a);return{el:s,set(e,t){a.textContent=e,s.setAttribute(`aria-label`,e),s.title=`${e} (${r})`,d(o,V(t,22))}}},u=l(`film-pause`,`Pause`,ii,`Space`,()=>i&&t.pauseFilm(i.playing)),f=l(`film-back`,`Back 10 s`,oi,`J`,()=>t.windFilm(-10)),p=l(`film-on`,`On 10 s`,si,`L`,()=>t.windFilm(10)),m=l(`film-view`,`Flat view`,li,`V`,()=>i&&t.setFilmView(i.view===`dome`?`flat`:`dome`)),g=l(`film-subtitles`,`Subtitles off`,ui,`C`,()=>{r=!r,g.set(r?`Subtitles off`:`Subtitles on`,ui),i&&C(i)}),_=l(`film-leave`,`Leave`,o.leave,`Esc`,()=>t.leaveFilm()),v=h(`div`,{class:`vf-line`,attrs:{"aria-hidden":`true`}}),y=h(`div`,{class:`vf-bar`,attrs:{role:`toolbar`,"aria-label":`Film controls`}},u.el,f.el,p.el,m.el,g.el,_.el,v),b=h(`p`,{class:`vf-hint`}),x=h(`div`,{class:`vf`,attrs:{hidden:!0,"data-test":`film`}},b,c,y);e.stage.append(x);function S(){a=performance.now(),x.classList.add(`is-awake`)}function C(e){let t=r?e.caption:``;c.textContent!==t&&(c.textContent=t),c.hidden=!t,v.style.setProperty(`--at`,String(Math.min(1,e.time/e.seconds))),e.playing&&performance.now()-a>di*1e3&&x.classList.remove(`is-awake`),e.playing||x.classList.add(`is-awake`),b.textContent!==(e.waits?fi:s)&&(b.textContent=e.waits?fi:s),b.classList.toggle(`is-on`,e.waits||e.view===`dome`&&e.time>.6&&e.time<7)}let w=null,T=``;t.events.on(`film`,e=>{e?(i||(x.hidden=!1,x.setAttribute(`aria-label`,rr(e.id).title),s=n()?`Drag to look around the dome`:`Drag to look around the dome. Scroll to zoom.`,w=null,T=``,S(),document.getElementById(`view`)?.focus({preventScroll:!0})),i=e,w!==e.playing&&((w=e.playing)?u.set(`Pause`,ii):u.set(`Play`,ai)),T!==e.view&&(T=e.view,e.view===`dome`?m.set(`Flat view`,li):m.set(`Dome view`,ci),x.dataset.view=e.view),C(e)):(i=null,x.hidden=!0)});for(let e of[`pointermove`,`pointerdown`])addEventListener(e,()=>i&&S(),{passive:!0});addEventListener(`keydown`,e=>{if(!i||e.ctrlKey||e.metaKey||e.altKey)return;S();let t=document.activeElement?.closest(`.vf-bar`),n={Space:()=>u.el.click(),KeyK:()=>u.el.click(),KeyJ:()=>f.el.click(),KeyL:()=>p.el.click(),KeyV:()=>m.el.click(),KeyC:()=>g.el.click()};!n[e.code]||e.code===`Space`&&t||(e.preventDefault(),e.stopPropagation(),e.repeat||n[e.code]())},!0)}var mi=[`campus`,...p.halls.map(e=>e.id)].map(s),hi=(e,t,n)=>t>=e.minX&&t<=e.maxX&&n>=e.minZ&&n<=e.maxZ,gi=e=>mi.find(t=>t.id===e)??mi[0];function _i(e,t){for(let n of mi)if(n.id!==`campus`&&hi(n.area,e,t))return n;return hi(p.court,e,t)?gi(`main`):mi[0]}function ea(e,t){return e.style.setProperty(`--part`,t.colour.main),e.style.setProperty(`--part-dark`,t.colour.dark),e.style.setProperty(`--part-light`,t.colour.light),e}var ta=4,na=1.8,ra=`http://www.w3.org/2000/svg`;function ia(e,t){let n=document.createElementNS(ra,e);for(let[e,r]of Object.entries(t))n.setAttribute(e,String(r));return n}function aa(e=!1){let t=ia(`svg`,{viewBox:e?`22 22 76 76`:`0 0 120 120`,class:`arr-medal`,"aria-hidden":`true`});for(let n=0;n<12&&!e;n++){let e=n/12*Math.PI*2,[r,i]=[Math.cos(e),Math.sin(e)];t.append(ia(`line`,{class:`arr-ray`,x1:60+r*41,y1:60+i*41,x2:60+r*(n%2?50:57),y2:60+i*(n%2?50:57),pathLength:1}))}return t.append(ia(`circle`,{class:`arr-disc`,cx:60,cy:60,r:34}),ia(`circle`,{class:`arr-rim`,cx:60,cy:60,r:28}),ia(`path`,{class:`arr-tick`,d:`M45 61.5l10.5 10.5L76 49`,pathLength:1})),t}function oa(e){let t=0,n=e.split(` `).map(e=>{let n=h(`span`,{class:`arr-word`});for(let r of e){let e=h(`span`,{class:`arr-letter`,text:r});e.style.setProperty(`--i`,String(t++)),n.append(e)}return n});return h(`strong`,{class:`arr-name vsc-display`},h(`span`,{class:`arr-said`,text:e}),h(`span`,{class:`arr-shown`,attrs:{"aria-hidden":`true`}},...n.flatMap((e,t)=>t?[` `,e]:[e])))}function sa(){let e=h(`div`,{class:`hud-arrive`,attrs:{hidden:!0,role:`status`,"data-test":`hud-arrive`}}),t=0;return{el:e,show(n,r){if(ea(e,gi(n.id)),e.className=`hud-arrive ${n.first?`is-first`:`is-again`}`,n.first){let t=n.places.filter(e=>n.seen.includes(e)).length,r=h(`span`,{class:`arr-pips`,attrs:{"aria-hidden":`true`}},...n.places.map(e=>ea(h(`i`,{class:n.seen.includes(e)?e===n.id?`is-seen is-here`:`is-seen`:``}),gi(e)))),i=n.stations?`${n.stations} ${n.stations===1?`experiment`:`experiments`} to try. Look for the glowing rings.`:``;d(e,h(`span`,{class:`arr-band`,attrs:{"aria-hidden":`true`}}),aa(),h(`span`,{class:`arr-eyebrow`,text:`Welcome to the`}),oa(n.name),i?h(`span`,{class:`arr-text`,text:i}):null,h(`span`,{class:`arr-count`},r,h(`span`,{class:`vsc-num`,text:`${t} of ${n.places.length} places found`})))}else d(e,aa(!0),h(`strong`,{class:`arr-name vsc-display`},h(`span`,{class:`arr-said`,text:`Back at the `}),n.name));e.hidden=!1;let i=n.first?ta:na;return window.clearTimeout(t),t=window.setTimeout(()=>e.classList.add(`is-leaving`),(i-(r?.05:.5))*1e3),i},hide(){window.clearTimeout(t),e.hidden=!0},reach(){return Math.max(0,...[...e.children].map(e=>e instanceof HTMLElement&&!e.classList.contains(`arr-band`)?e.offsetWidth:0))},right(t){return e.classList.contains(`is-again`)?e.getBoundingClientRect().right:t.left+t.width/2+this.reach()/2}}}function ca(){let e=window.visualViewport;if(!e||!n())return;let t=document.documentElement,r=()=>{Math.abs(e.scale-1)>.01||(t.style.setProperty(`--app-h`,`${Math.round(e.height)}px`),t.style.setProperty(`--app-top`,`${Math.round(e.offsetTop)}px`))};r(),t.classList.add(`vsc-fit`),e.addEventListener(`resize`,r),e.addEventListener(`scroll`,r),addEventListener(`resize`,r),addEventListener(`orientationchange`,r)}function la(e,t,n){let r=document.getElementById(`view`);if(!r)return;let i=null,a=!1,o=()=>location.reload(),s=()=>{i?.remove(),i=null,a&&t.pause(!1),a=!1,r.focus({preventScroll:!0})},c=(e,t,n,r)=>h(`button`,{class:`vsc-btn${r?` is-primary`:``}`,text:e,attrs:{type:`button`,"data-test":t},on:{click:n}});function l(r){i||(i=h(`div`,{class:`vsc-lost`,attrs:{role:`alertdialog`,"aria-modal":`true`,"aria-label":`The 3D picture has stopped`,"data-test":`picture-lost`}}),e.append(i),t.mode===`explore`&&(t.pause(!0),a=!0));let l=n.persistent,u=r?[c(`Carry on`,`picture-carry-on`,s,!0),c(`Reload the page`,`picture-reload`,o,!1)]:[c(`Reload the page`,`picture-reload`,o,l)];d(i,h(`div`,{class:`vsc-card vsc-lost-card`},h(`h2`,{text:r?`The picture is back`:`The 3D picture has stopped`}),h(`p`,{text:r?`Carry on where you were. If the colours look flat, reload the page to put them right.`:`A phone or tablet can do this when the page has been in the background for a while.`}),r?null:h(`p`,{class:`vsc-muted`,text:l?`Your progress is saved, so it is safe to reload.`:`This window cannot save progress: wait a moment to see whether the picture comes back before you reload.`}),h(`div`,{class:`vsc-lost-actions`},...u))),i.querySelector(`button`)?.focus({preventScroll:!0})}r.addEventListener(`webglcontextlost`,()=>l(!1)),r.addEventListener(`webglcontextrestored`,()=>l(!0))}var ua=z({mount:()=>pa}),da=3,fa={talk:o.talk,station:o.station,find:o.find,visit:o.map,use:o.find,game:o.station};function pa(e,{game:t,store:r,input:i,account:a}){let s=e.hud,c=n();s.classList.toggle(`is-touch`,c),ca(),la(s.parentElement??document.body,t,r);let l=h(`span`,{class:`hud-quests-name`}),u=h(`span`,{class:`hud-said`,text:`changed`}),f=()=>{r.data.settings.foldQuests=!r.data.settings.foldQuests,r.save()},p=h(`b`,{class:`hud-quests-count vsc-num`}),m=h(`button`,{class:`hud-quests-head`,attrs:{type:`button`,"data-test":`quests-fold`,"aria-controls":`hud-quest-list`,"aria-keyshortcuts":`L`},on:{click:f}},l,p,u,V(o.up,16));i.on(`quests`,()=>t.mode===`explore`&&f());let g=h(`div`,{class:`hud-quest-list`,attrs:{id:`hud-quest-list`}}),_=h(`section`,{class:`hud-quests vsc-glass`,attrs:{"aria-label":`Quests`,"data-test":`hud-quests`}},m,g),v=``;function y(e){let t=L(e),n=e.settings.foldQuests,r=!t.length&&x.some(t=>O(e,t)===`available`),i=t.map(t=>({q:t,step:re(e,t)}));l.textContent=r?`Explore`:`Quests`,p.hidden=!t.length,p.textContent=String(t.length),t.length?d(g,...i.slice(0,da).map(({q:e,step:t})=>h(`div`,{class:`hud-quest`,attrs:{"data-quest":e.id}},h(`strong`,{class:`hud-quest-title`,text:e.title}),h(`span`,{class:`hud-quest-step`},h(`i`,{class:`hud-box`}),h(`span`,{text:t.text}),t.need>1?h(`b`,{class:`vsc-num`,text:`${t.got} of ${t.need}`}):null))),t.length>da?h(`span`,{class:`hud-quest-more vsc-num`,text:`${t.length-da} more in your passport`}):null):r?d(g,h(`div`,{class:`hud-quest`},h(`span`,{class:`hud-quest-step`},h(`i`,{class:`hud-bang`,text:`!`}),h(`span`,{text:`Find someone with a ! above their head.`})))):d(g,h(`div`,{class:`hud-quest`},h(`span`,{class:`hud-quest-step`},h(`span`,{text:`All quests done. Every station is still open to try again.`}))));let a=i.map(({q:e,step:t})=>`${e.id} ${t.index} ${t.got}`).join(` | `);n&&v||(v=a||`none`),_.classList.toggle(`is-folded`,n);let o=n&&v!==(a||`none`);_.classList.toggle(`is-fresh`,o),u.hidden=!o,g.hidden=n,m.setAttribute(`aria-expanded`,String(!n)),m.title=`${n?`Open the quest list`:`Fold the quest list away`}${c?``:` (L)`}`}let b=h(`span`,{class:`hud-gauge-label`}),S=h(`strong`,{class:`hud-gauge-value vsc-num`}),C=h(`div`,{class:`hud-gauge vsc-glass`,attrs:{hidden:!0,role:`status`,"data-test":`hud-gauge`}},b,S),T=h(`div`,{class:`hud-banner`,attrs:{hidden:!0,role:`status`,"data-test":`hud-banner`}});function E(){let e=s.getBoundingClientRect(),t=_.getBoundingClientRect(),n=parseFloat(getComputedStyle(document.documentElement).fontSize)||16,r=e.right-Math.min(20*n,e.width*.8)-.9*n,i=(s.dataset.mode===`explore`||s.dataset.mode===`menu`)&&t.width>0,a=_e?.b.arrival&&!_e.b.arrival.first&&!et.el.hidden?et.el.offsetHeight+.4*n:0;i?s.style.setProperty(`--arrive-top`,`${_.offsetTop}px`):s.style.removeProperty(`--arrive-top`),s.style.setProperty(`--arrive-push`,`${Math.round(a)}px`),s.classList.toggle(`has-card`,a>0);let o=i&&t.right>r?_.offsetTop+_.offsetHeight+a+.5*n:0;i&&!C.hidden&&(o=Math.max(o,C.getBoundingClientRect().bottom-e.top+.5*n)),!T.hidden&&e.width/2+T.offsetWidth/2>r-e.left&&(o=Math.max(o,T.offsetTop+T.offsetHeight+.5*n)),_e?.b.arrival&&et.right(e)>r&&(o=Math.max(o,et.el.offsetTop+et.el.offsetHeight+.5*n)),document.documentElement.style.setProperty(`--toast-top`,`${Math.round(o)}px`)}let D=h(`strong`),k=h(`span`,{class:`vsc-num`}),A=h(`div`,{class:`vsc-bar`}),j=h(`span`,{class:`hud-player-name`}),M=h(`span`,{class:`hud-sync`,attrs:{hidden:!0,title:`Not saved to your class yet`,"data-test":`hud-sync`}},h(`span`,{class:`hud-sync-text`,text:`Not saved to your class yet`})),N=h(`span`,{class:`hud-player`,attrs:{hidden:!0,"data-test":`hud-player`}},j,M),P=h(`button`,{class:`hud-level vsc-glass`,attrs:{type:`button`,title:`Passport (Tab)`,"data-test":`hud-level`},on:{click:()=>e.toggle(`passport`)}},N,h(`span`,{class:`hud-level-row`},D,k),A),F=(e,t,n,r,i)=>h(`button`,{class:`hud-btn vsc-glass`,attrs:{type:`button`,"aria-label":t,title:`${t} (${n})`,"data-test":`hud-${e}`},on:{click:i}},V(r,22),h(`span`,{text:t})),ee=h(`div`,{class:`hud-top`},P,F(`passport`,`Passport`,`Tab`,o.passport,()=>e.toggle(`passport`)),F(`map`,`Map`,`M`,o.map,()=>e.toggle(`map`)),F(`menu`,`Menu`,`Esc`,o.menu,()=>e.toggle(`menu`)));ee.append(C),t.events.on(`gauge`,e=>{let t=C.hidden;C.hidden=!e,e&&(b.textContent=e.label,S.textContent=e.value),t!==C.hidden&&(s.classList.toggle(`has-gauge`,!!e),E())});function I(e){let t=w(e.xp);D.textContent=t.title,k.textContent=`${e.xp} XP`,A.style.setProperty(`--value`,String(t.progress));let n=a.state.player,r=!!n&&a.state.sync===`waiting`;N.hidden=!n,j.textContent=n?.nickname??``,M.hidden=!r,P.classList.toggle(`is-signed`,!!n),P.setAttribute(`aria-label`,`${n?`Signed in as ${n.nickname}${r?`, not saved to your class yet`:``}. `:``}Level ${t.level}, ${t.title}. ${e.xp} XP${t.next===null?``:`, ${t.next-e.xp} to the next level`}. Open your passport.`)}let te=h(`span`,{class:`hud-prompt-icon`}),R=h(`span`,{class:`hud-prompt-text`}),ne=h(`button`,{class:`hud-prompt`,attrs:{type:`button`,hidden:!0,"data-test":`prompt`},on:{click:()=>t.interact()}},c?te:h(`span`,{class:`vsc-kbd`,text:`E`}),R),ie=h(`span`,{class:`hud-station-line`}),ae=h(`strong`,{class:`hud-station-name`}),oe=h(`div`,{class:`hud-station`,attrs:{hidden:!0,id:`hud-station`,"data-test":`hud-station`}},ie,ae),se=h(`div`,{class:`hud-action`},oe,ne),z=c?h(`button`,{class:`hud-jump vsc-glass`,attrs:{type:`button`,"aria-label":`Jump`,"data-test":`hud-jump`}},V(o.jump,26)):null;if(z){let e=!1;z.addEventListener(`pointerdown`,()=>{e=!0,i.emit(`jump`)}),z.addEventListener(`pointercancel`,()=>e=!1),z.addEventListener(`click`,()=>{e||i.emit(`jump`),e=!1}),z.addEventListener(`contextmenu`,e=>e.preventDefault())}let B=(e,t,n)=>{let r=h(`button`,{class:`hud-swim vsc-glass ${e>0?`hud-swim-up`:`hud-swim-down`}`,attrs:{type:`button`,"aria-label":t,"data-test":e>0?`hud-rise`:`hud-sink`}},V(n,26)),a=t=>i.setRise(t?e:0);r.addEventListener(`pointerdown`,e=>{e.preventDefault();try{r.setPointerCapture(e.pointerId)}catch{}a(!0)});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])r.addEventListener(e,()=>a(!1));return r.addEventListener(`contextmenu`,e=>e.preventDefault()),r},ce=c?[B(1,`Rise`,o.jump),B(-1,`Sink`,`M12 5v13M6 13l6 6 6-6`)]:[];t.events.on(`swim`,e=>{s.classList.toggle(`is-swimming`,e),e||i.setRise(0)});let le=e=>h(`span`,{class:`vsc-kbd`,text:e}),ue=h(`div`,{class:`hud-hint vsc-glass`,attrs:{"data-test":`hud-hint`}},...c?[h(`span`,{text:`Left thumb to run`}),h(`span`,{text:`Drag to look around`}),h(`span`,{text:`Tap the ground to go there`})]:[h(`span`,{},le(`W`),le(`A`),le(`S`),le(`D`),` walk`),h(`span`,{},le(`Shift`),` run`),h(`span`,{},le(`Space`),` jump`),h(`span`,{},`Drag, or `,le(`Q`),le(`R`),` to look around`),h(`span`,{},le(`E`),` interact`)]),de=r.data.xp===0&&!Object.keys(r.data.quests).length;ue.hidden=!de;let fe=t.player.position.clone(),pe=!de,me=!1,he=0,ge=[],_e=null,et=sa(),tt=()=>!!e.current||t.mode!==`explore`&&t.mode!==`dialogue`;function nt(){let n=tt()?void 0:ge.shift();if(_e=n?{b:n,since:performance.now()}:null,et.hide(),(!n||n.arrival)&&(T.hidden=!0,E()),!n)he=0,e.hud.classList.remove(`has-banner`);else if(e.hud.classList.toggle(`has-banner`,!n.arrival||n.arrival.first),n.arrival){let r=et.show(n.arrival,t.reducedMotion);E(),e.sound(n.arrival.first?`arrive`:`find`),he=window.setTimeout(nt,r*1e3)}else T.className=`hud-banner is-${n.tone}`,d(T,h(`span`,{class:`hud-banner-eyebrow`,text:n.eyebrow}),h(`strong`,{class:`vsc-display`,text:n.title}),n.text?h(`span`,{class:`hud-banner-text`,text:n.text}):null),T.hidden=!1,T.style.animation=`none`,T.offsetWidth,T.style.animation=``,E(),he=window.setTimeout(nt,3200)}function rt(e){ge.push(e),he||nt()}function it(){(tt()?!_e:he||!ge.length)||(_e&&performance.now()-_e.since<1500&&ge.unshift(_e.b),window.clearTimeout(he),nt())}let at=[`find`,`xp`,`quest`,`badge`];s.append(et.el,_,ee,ue,T,se),z&&s.append(z),s.append(...ce);let ot=e=>{s.dataset.mode=e,it(),E()};if(ot(t.mode),y(r.data),I(r.data),typeof ResizeObserver==`function`){let e=new ResizeObserver(E);e.observe(_),e.observe(s)}else addEventListener(`resize`,E);t.events.on(`mode`,ot),t.events.on(`prompt`,function(e){ne.hidden=!e;let t=e?.station;oe.hidden=!t,t?(d(ie,t.done?V(o.tick,15):t.closed?V(o.moon,15):null,`Station ${t.number}${t.done?` complete`:``}`),ae.textContent=t.title,oe.classList.toggle(`is-done`,t.done),ne.setAttribute(`aria-describedby`,`hud-station`)):ne.removeAttribute(`aria-describedby`),e&&(R.textContent=e.text,ne.dataset.kind=e.kind,ne.classList.toggle(`is-closed`,!!t?.closed),c&&d(te,V(fa[e.kind],24)))}),a.subscribe(()=>I(r.data)),r.subscribe(e=>{y(e),I(e)}),t.events.on(`rewards`,function(t){let n=null,r=e=>{(!n||at.indexOf(e)>at.indexOf(n))&&(n=e)};for(let n=0;n<t.length;n++){let i=t[n];if(i.kind===`quest-started`)rt({eyebrow:`New quest`,title:i.quest.title,tone:`quest`,text:i.quest.steps[0].text}),r(`quest`);else if(i.kind===`quest-done`){let e=t[n+1],a=e?.kind===`xp`&&e.reason===i.quest.title?e.amount:0;a&&n++,rt({eyebrow:`Quest complete`,title:i.quest.title,tone:`done`,text:a?`+${a} XP`:void 0}),r(`quest`)}else i.kind===`quest-step`?(e.toast({tone:`quest`,title:i.quest.title,text:i.text}),r(`quest`)):i.kind===`quest-progress`?(e.toast({tone:`quest`,title:i.quest.title,text:`${i.got} of ${i.need} found`,seconds:2.5}),r(`find`)):i.kind===`xp`?(e.toast({tone:`xp`,title:`+${i.amount} XP`,text:i.reason,seconds:3}),r(`xp`)):i.kind===`level`?(rt({eyebrow:`New level`,title:i.title,tone:`level`}),r(`badge`)):i.kind===`badge`?(e.toast({tone:`badge`,title:`Badge: ${i.badge.title}`,text:i.badge.text,seconds:5}),r(`badge`)):i.kind===`stamp`&&(e.toast({tone:`stamp`,title:`Passport stamp added`}),r(`xp`))}n&&e.sound(n)}),t.events.on(`arrive`,e=>rt({eyebrow:``,title:e.name,tone:`arrive`,arrival:e}));let st=t=>{e.toast({tone:`note`,title:t.title,text:t.text,seconds:t.seconds??3}),e.sound(`find`)},ct=[];t.events.on(`note`,e=>queueMicrotask(()=>t.mini?.phase===`result`?void ct.push(e):st(e))),t.events.on(`minigame`,e=>{e?e.phase===`play`&&(ct.length=0):ct.splice(0).forEach(st)}),t.events.on(`frame`,()=>{if(pe)return;let e=t.player.position.distanceTo(fe);me?e>2.5&&(pe=!0,ue.classList.add(`is-gone`),window.setTimeout(()=>ue.hidden=!0,700)):t.mode===`explore`&&e<.05&&(me=!0)})}var ma=.12,ha=.03;function ga(e,t){let n=Math.min(e.x+e.w/2,t.x+t.w/2)-Math.max(e.x-e.w/2,t.x-t.w/2),r=Math.min(e.y,t.y)-Math.max(e.y-e.h,t.y-t.h);return n<=0||r<=0?0:n*r/Math.max(1,Math.min(e.w*e.h,t.w*t.h))}var _a=4;function eo(e,t){let n=e=>{let n=e.w/2+_a;e.w+8<=t&&(e.x=Math.min(t-n,Math.max(n,e.x)))};e.forEach(n);for(let t=0;t<6;t++){let t=!1;for(let r=0;r<e.length;r++)for(let i=r+1;i<e.length;i++){let a=e[r],o=e[i],s=(a.w+o.w)/2+_a-Math.abs(a.x-o.x),c=Math.min(a.y,o.y)-Math.max(a.y-a.h,o.y-o.h)+_a;if(!(s<=.01||c<=.01||c<=_a*.5||s<=_a*.5)){if(t=!0,s<c){let e=a.x<=o.x?-1:1;a.x+=e*s/2,o.x-=e*s/2,n(a),n(o)}else(a.y<=o.y?a:o).y-=c}}if(!t)return}}var to=z({mount:()=>ro}),no=new Map(p.halls.filter(e=>mi.some(t=>t.id===e.from)).map(e=>[e.id,e.from]));function ro(e,{game:t}){let n=h(`div`,{class:`vsc-tags`,attrs:{"aria-hidden":`true`}});e.hud.prepend(n);let r=t.anchors.map(e=>{let t=h(`strong`,{text:e.title}),r=h(`span`,{text:e.sub??``}),i=h(`div`,{class:`vsc-tag is-${e.kind}`,attrs:{"data-tag":e.id}},t,r);return r.hidden=!e.sub,i.hidden=!0,e.kind===`hall`&&ea(i,gi(e.id)),n.append(i),{anchor:e,el:i,name:t,sub:r,text:e.sub??``,through:e.id,x:0,y:0,w:0,h:0,far:0,hidden:!1,clear:1,seen:!0,fresh:!0}}),i={x:0,y:0},a=[],o=0,s=``;t.events.on(`prompt`,e=>s=e?.kind===`station`?e.id:``),t.events.on(`frame`,()=>{let e=t.mode===`explore`,n=t.player.position;a.length=0,o++;for(let[c,l]of r.entries()){let r=l.anchor,u=Math.hypot(r.position.x-n.x,r.position.z-n.z),d=r.kind===`station`&&r.id===s,f=e&&u<r.range&&!d&&r.visible()&&t.toScreen(r.position,i);if(l.el.hidden===f&&(l.el.hidden=!f,f&&(l.w=0,l.clear=0,l.hidden=!1,l.fresh=!0)),!f)continue;if(r.kind===`hall`){let e=_i(n.x,n.z).id===r.id?no.get(r.id)??mi[0].id:r.id;e!==l.through&&(l.through=e,l.name.textContent=e===r.id?r.title:gi(e).name,ea(l.el,gi(e)),l.w=0)}let p=r.kind===`hall`&&l.through!==r.id?``:r.sub??``;p!==l.text&&(l.text=p,l.sub.textContent=l.text,l.sub.hidden=!l.text,l.w=0),l.w||(l.w=l.el.offsetWidth,l.h=l.el.offsetHeight,r.kind===`npc`&&(t.tagClearance=l.h+4)),(l.fresh||(o+c)%5==0)&&(l.seen=t.inSight(r.position,l.w,l.h)),l.fresh=!1,l.x=i.x,l.y=i.y,l.far=u,a.push(l)}{let e=a.filter(e=>e.seen);e.sort((e,t)=>e.far-t.far),e.forEach((t,n)=>{let r=t.hidden?ha:ma;t.hidden=e.some((e,i)=>i<n&&!e.hidden&&ga(e,t)>r)})}for(let e of a){e.clear+=((e.hidden||!e.seen?0:1)-e.clear)*.2;let{range:t}=e.anchor,n=Math.min(1,(t-e.far)/(t*.25))*(e.clear<.02?0:e.clear);e.el.style.opacity=n.toFixed(3),e.el.style.visibility=n?``:`hidden`,e.el.style.transform=`translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px) translate(-50%, -100%)`}})}var io=z({mount:()=>ho}),ao=`M12 8a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M12 11v3.5l2.2 1.4M10 3h4M12 3v5M18.5 7.5l1.5-1.5`,oo=[`bronze`,`silver`,`gold`],so={bronze:`Bronze`,silver:`Silver`,gold:`Gold`},co=10,lo=e=>e.replace(/(\d) (?=\p{L})/gu,`$1\xA0`),uo=e=>`${e} ${e===1?`point`:`points`}`,fo=e=>{let t=Math.max(0,Math.ceil(e-1e-6));return`${Math.floor(t/60)}:${String(t%60).padStart(2,`0`)}`},po=(e,t)=>oo.filter(n=>t>=e.medals[n]);function mo(e,t=!0){return h(`i`,{class:`mg-medal is-${e}${t?``:` is-open`}`,attrs:{"aria-hidden":`true`},text:so[e][0]})}function ho(e,{game:t}){let r=h(`div`,{class:`mg-tags`,attrs:{"aria-hidden":`true`}}),a=h(`strong`,{class:`mg-time vsc-num`,attrs:{"data-test":`mini-time`}}),s=h(`span`,{class:`mg-last`,text:`Last seconds`}),c=h(`div`,{class:`mg-clock`,attrs:{role:`timer`,"aria-label":`Time left`}},V(ao,22),a,s),l=h(`strong`,{class:`vsc-num`,attrs:{"data-test":`mini-score`}}),u=h(`strong`,{class:`vsc-num`,attrs:{"data-test":`mini-round`}}),f=h(`span`,{text:`Round`}),p=h(`i`,{class:`mg-left`,attrs:{"aria-hidden":`true`}}),m=h(`header`,{class:`mg-bar vsc-glass`},c,h(`div`,{class:`mg-stat`},h(`span`,{text:`Score`}),l),h(`div`,{class:`mg-stat`},f,u),p),g=h(`p`,{class:`mg-task vsc-glass`,attrs:{"data-test":`mini-task`}}),_=h(`button`,{class:`mg-quit vsc-glass`,attrs:{type:`button`,"data-test":`mini-quit`,title:`Leave the game (Esc)`},on:{click:()=>t.leaveMini()}},V(o.leave,20),h(`span`,{text:`Leave`})),v=h(`div`,{class:`mg-flash`,attrs:{role:`status`,"aria-live":`polite`,"data-test":`mini-flash`,hidden:!0}}),b=h(`div`,{class:`mg-tiles`,attrs:{"data-test":`mini-readout`}}),x=h(`div`,{class:`mg-ctls`}),S=h(`p`,{class:`mg-hint`}),w=h(`div`,{class:`mg-own`}),T=h(`div`,{class:`mg-dock vsc-card`,attrs:{tabindex:-1}},b,x,S),E=h(`div`,{class:`mg-cover`}),D=h(`div`,{class:`mg-top`},m,g,_),O=h(`section`,{class:`mg`,attrs:{hidden:!0,"aria-label":`Mini-game`,"data-test":`minigame`}},r,w,D,v,T,E);e.stage.append(O);let k=``,A=null,j=[],M=new Map,N=``,P=null,F=new Map,ee=null,I={time:``,score:``,round:``,task:``},te=!1,L={x:0,y:0},R=(e,t,n,r=`vsc-btn`,i,a=!1)=>h(`button`,{class:r,attrs:{type:`button`,"data-test":t},on:{click:n}},a&&i?V(i,18):null,h(`span`,{text:e}),!a&&i?V(i,18):null),ne=e=>{k===`play`&&t.mini?.sim.hud().controls.find(t=>t.id===e&&!t.disabled)?.run()},re=e=>{e.detail>0&&T.focus({preventScroll:!0})},ie=``;function ae(){if(k!==`play`||A?.foot){let e=k===`play`?A?.foot?.middle?.():null;ie=e?`${Math.round(e.x)} ${Math.round(e.y)} ${e.zoom}`:``,e?t.setViewShift(O.clientWidth/2-e.x,O.clientHeight/2-e.y,e.zoom):t.setViewShift(0,0);return}let e=O.clientHeight,n=O.getBoundingClientRect(),r=D.getBoundingClientRect().bottom-n.top,i=T.getBoundingClientRect(),a=i.right-n.left<n.width/2,o=a?e:i.top-n.top;O.style.setProperty(`--mg-head`,`${Math.round(r)}px`);let s=r+(o-r)*.58;t.setViewShift(a?-(i.right-n.left)/2:0,Math.max(-e*.3,Math.min(e*.3,e/2-s)))}function oe(e,t){let n=po(e,t);return h(`ul`,{class:`mg-medals`,attrs:{"aria-label":`Medals`}},...oo.map(t=>h(`li`,{class:n.includes(t)?`is-got`:``},mo(t,n.includes(t)),h(`span`,{},h(`b`,{text:so[t]}),h(`small`,{class:`vsc-num`,text:uo(e.medals[t])}),h(`small`,{class:`vsc-num`,text:n.includes(t)?`Earned`:`+${le[t]} XP`})))))}function se(n){let r=n.game,a=r.camera??r.mic,s=r.camera?C():!!r.mic&&i(),c=r.mic?`Play without it`:`Join by hand`,l=a?R(s?r.mic?`Use my microphone`:`Use my camera`:r.mic?`Play`:c,`mini-start`,()=>t.miniStart(s?r.mic?`mic`:`camera`:`hand`),`vsc-btn is-primary mg-go`,s?r.mic?o.mic:o.camera:o.next,s):R(`Start`,`mini-start`,()=>t.miniStart(),`vsc-btn is-primary mg-go`,o.next),u=s?R(c,`mini-start-hand`,()=>t.miniStart(`hand`)):null;d(E,h(`div`,{class:`mg-card vsc-card`,attrs:{role:`group`,"aria-label":r.title,"data-test":`mini-intro`}},h(`div`,{class:`mg-card-body`},h(`div`,{class:`mg-main`},h(`span`,{class:`vsc-eyebrow mg-kicker`},V(ao,16),`Mini-game · ${r.length}`),h(`h2`,{class:`vsc-display mg-title`,text:r.title}),h(`p`,{class:`mg-blurb`,text:r.blurb}),h(`ol`,{class:`mg-rules`},...r.rules.map(e=>h(`li`,{text:lo(e)})))),h(`div`,{class:`mg-aside`},a?h(`p`,{class:`mg-promise`,attrs:{"data-test":`mini-promise`}},s?V(o.lock,18):null,h(`span`,{text:s?`${a.promise} ${a.byHand}`:a.byHand})):null,oe(r,n.before),h(`p`,{class:`mg-best vsc-muted vsc-num`,attrs:{"data-test":`mini-best`},text:n.before>0?`Your best: ${uo(n.before)}`:`No score yet. Your best score is kept.`}))),h(`footer`,{class:`mg-card-foot`},R(`Not now`,`mini-leave`,()=>t.leaveMini(),`vsc-btn is-quiet`),u,l))),e.sound(`open`),l.focus({preventScroll:!0})}function z(e){N=e.map(e=>e.id).join(),M=new Map;for(let t of e){let e=t.icon?V(o[t.icon],18):null,n=h(`button`,{class:`vsc-btn mg-ctl${t.main?` is-primary mg-release`:``}${t.picture?` has-picture`:``}`,attrs:{type:`button`,"data-test":`mini-${t.id}`}},t.picture?h(`img`,{attrs:{src:t.picture,alt:``,draggable:`false`}}):null,t.icon===`right`?null:e,h(`span`,{text:t.label}),t.icon===`right`?e:null);t.repeat?(y(n,()=>ne(t.id)),n.addEventListener(`click`,re)):(t.atPress&&n.addEventListener(`pointerdown`,()=>ne(t.id)),n.addEventListener(`click`,e=>{t.atPress&&e.detail!==0||ne(t.id),re(e)})),M.set(t.id,n)}x.classList.toggle(`is-one`,M.size===1),x.classList.toggle(`is-four`,M.size===4),x.hidden=!M.size,d(x,...M.values())}function B(e){P=e,d(w,e),O.classList.toggle(`has-own`,!!e),ae()}function ce(t){d(E);let r=t.sim.hud();j=r.readout.map(()=>{let e=h(`span`,{class:`mg-tile-label`}),t=h(`strong`,{class:`mg-tile-value vsc-num`});return{box:h(`div`,{class:`mg-tile`},e,t),label:e,value:t,l:``,v:``}}),d(b,...j.map(e=>e.box)),z(r.controls),B(t.sim.panel??null),S.textContent=n()?t.game.how.touch:t.game.how.keys,O.dataset.game=t.game.id,O.dataset.how=t.how??``,f.textContent=t.game.round,c.hidden=r.timeLeft===null,p.hidden=r.timeLeft===null&&r.progress===void 0,ee=null,v.hidden=!0,te=!1,c.classList.remove(`is-last`),I.time=I.score=I.round=I.task=``,ue(t);let i=!!t.sim.foot;e.hud.classList.toggle(`is-on-foot`,i&&!t.sim.foot?.carried),T.hidden=i&&!r.controls.length&&!r.readout.length,i?document.getElementById(`view`)?.focus({preventScroll:!0}):T.focus({preventScroll:!0})}function ue(t){let n=t.sim.hud();if(c.hidden!==(n.timeLeft===null)&&(c.hidden=n.timeLeft===null,p.hidden=n.timeLeft===null&&n.progress===void 0,ae()),n.timeLeft!==null){let e=fo(n.timeLeft);e!==I.time&&(a.textContent=I.time=e),p.style.transform=`scaleX(${Math.max(0,Math.min(1,n.timeLeft/(t.game.seconds??1))).toFixed(3)})`;let r=n.timeLeft<=co;r!==te&&(te=r,c.classList.toggle(`is-last`,r))}n.progress!==void 0&&(p.style.transform=`scaleX(${n.progress.toFixed(3)})`),n.controls.map(e=>e.id).join()!==N&&(z(n.controls),ae()),(t.sim.panel??null)!==P&&B(t.sim.panel??null);let r=String(n.score);r!==I.score&&(l.textContent=I.score=r);let i=t.game.rounds?`${n.round} of ${t.game.rounds}`:String(n.round);if(i!==I.round&&(u.textContent=I.round=i),n.task!==I.task){I.task=n.task;let e=g.offsetHeight;g.textContent=lo(n.task),g.offsetHeight!==e&&ae()}if(t.sim.foot?.middle){let e=t.sim.foot.middle();(e?`${Math.round(e.x)} ${Math.round(e.y)} ${e.zoom}`:``)!==ie&&ae()}n.readout.forEach((e,t)=>{let n=j[t];n&&(n.l!==e.label&&(n.l=e.label,n.label.textContent=e.label,n.box.classList.toggle(`is-mine`,e.label.startsWith(`Your`))),n.v!==e.value&&(n.v=e.value,n.value.textContent=lo(e.value)))});for(let e of n.controls){let t=M.get(e.id);t&&t.disabled!==!!e.disabled&&(t.disabled=!!e.disabled),t&&e.on!==void 0&&t.getAttribute(`aria-pressed`)!==String(e.on)&&t.setAttribute(`aria-pressed`,String(e.on))}if(n.flash!==ee&&(ee=n.flash,v.hidden=!n.flash,n.flash)){let t=n.flash.tone===`right`;v.className=`mg-flash is-${n.flash.tone}`,d(v,V(t?o.tick:o.cross,20),h(`span`,{text:lo(n.flash.text)})),v.style.animation=`none`,v.offsetWidth,v.style.animation=``,e.sound(t?`right`:`wrong`)}de(n.labels)}function de(e){let n=new Set;for(let i of e){n.add(i.id);let e=F.get(i.id);if(!e){let t=h(`strong`),n=h(`span`),a=h(`div`,{class:`mg-tag is-${i.id}`},t,n);r.append(a),F.set(i.id,e={el:a,text:t,sub:n,x:0,y:0,w:0,h:0,on:!1,stale:!0})}e.text.textContent!==i.text&&(e.text.textContent=i.text,e.stale=!0),e.sub.textContent!==(i.sub??``)&&(e.sub.textContent=i.sub??``,e.stale=!0),e.on=t.toScreen(i.position,L),e.el.hidden=!e.on,e.x=L.x,e.y=L.y-10,e.on&&e.stale&&(e.w=e.el.offsetWidth,e.h=e.el.offsetHeight,e.stale=!1)}for(let[e,t]of F)n.has(e)||(t.el.remove(),F.delete(e));F.size&&eo([...F.values()].filter(e=>e.on),O.clientWidth),F.size&&me([...F.values()].filter(e=>e.on));for(let e of F.values())e.on&&(e.el.style.transform=`translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px) translate(-50%, -100%)`)}let fe=[],pe=-1;function me(e){let t=O.querySelector(`.mg-own`);if(!t?.firstElementChild)return;performance.now()-pe>300&&(pe=performance.now(),fe=[...t.firstElementChild.children,...O.querySelectorAll(`.mg-task, .mg-bar, .mg-quit, .mg-flash`)].map(e=>e.getBoundingClientRect()).filter(e=>e.width>0&&e.height>0));let n=e=>fe.find(t=>e.x+e.w/2>t.left-3&&e.x-e.w/2<t.right+3&&e.y>t.top-3&&e.y-e.h<t.bottom+3);for(let t of e){let e=n(t);if(!e)continue;let r=[[e.left-4-(t.x+t.w/2),0],[e.right+4-(t.x-t.w/2),0],[0,e.top-4-t.y],[0,e.bottom+4-(t.y-t.h)]].filter(([e,r])=>Math.abs(e+r)<56&&t.x+e-t.w/2>0&&t.x+e+t.w/2<innerWidth&&!n({...t,x:t.x+e,y:t.y+r})).sort((e,t)=>Math.abs(e[0]+e[1])-Math.abs(t[0]+t[1]))[0];r?[t.x,t.y]=[t.x+r[0],t.y+r[1]]:t.el.hidden=!0}}function he(e){let t=[];for(let n of e)n.kind===`medal`?t.push(h(`li`,{class:`is-medal`},mo(n.medal),h(`b`,{text:`${so[n.medal]} medal`}),h(`span`,{class:`vsc-num`,text:`+${le[n.medal]} XP`}))):n.kind===`level`?t.push(h(`li`,{class:`is-level`},h(`b`,{text:`New level`}),h(`span`,{text:n.title}))):n.kind===`badge`&&t.push(h(`li`,{class:`is-badge`},h(`b`,{text:`Badge`}),h(`span`,{text:`${n.badge.title}: ${n.badge.text}`})));return t}function ge(n){let r=n.game,i=n.rewards.some(e=>e.kind===`best`),a=Math.max(n.before,n.score),s=oo.find(e=>a<r.medals[e]),c=he(n.rewards),l=R(`Play again`,`mini-again`,()=>t.miniAgain(),`vsc-btn is-primary mg-go`,o.next),u=R(`Leaderboard`,`mini-boards`,()=>{t.leaveMini(),e.open(`boards`)});d(E,h(`div`,{class:`mg-card vsc-card`,attrs:{role:`group`,"aria-label":`Your score`,"data-test":`mini-result`}},h(`div`,{class:`mg-card-body is-result`},h(`div`,{class:`mg-main`},h(`span`,{class:`vsc-eyebrow mg-kicker`},V(ao,16),`${r.title} · ${r.ending}`),h(`h2`,{class:`vsc-display mg-points vsc-num`,attrs:{"data-test":`mini-result-score`},text:uo(n.score)}),i?h(`p`,{class:`mg-newbest`,attrs:{"data-test":`mini-newbest`}},V(o.star,18),`New personal best`):h(`p`,{class:`mg-best vsc-muted vsc-num`,attrs:{"data-test":`mini-best`},text:a>0?`Your best: ${uo(a)}`:r.noScore})),h(`div`,{class:`mg-aside`},n.points?.length?h(`ul`,{class:`mg-parts`,attrs:{"aria-label":`Your points`,"data-test":`mini-points`}},...n.points.map(e=>h(`li`,{},h(`span`,{text:e.label}),h(`b`,{class:`vsc-num`,text:String(e.points)})))):null,c.length?h(`ul`,{class:`mg-gains`,attrs:{"data-test":`mini-gains`}},...c):null,h(`p`,{class:`mg-next vsc-num`,text:s?`${so[s]} medal at ${uo(r.medals[s])}.`:`You have all three medals.`}))),h(`footer`,{class:`mg-card-foot`},R(`Keep exploring`,`mini-leave`,()=>t.leaveMini(),`vsc-btn is-quiet`),u,l))),e.sound(n.rewards.some(e=>e.kind===`medal`)?`badge`:i?`xp`:`close`),l.focus({preventScroll:!0})}function _e(){O.hidden=!0,k=``,A=null,d(E),d(b),d(x),d(w),P=null,O.classList.remove(`has-own`),d(r),F=new Map,j=[],M=new Map,ee=null,v.hidden=!0,e.hud.classList.remove(`is-on-foot`),e.hush(`none`),t.setViewShift(0,0)}t.events.on(`minigame`,t=>{t?(O.hidden=!1,(t.phase!==k||t.sim!==A)&&(k=t.phase,A=t.sim,O.dataset.phase=t.phase,e.hush(t.phase===`play`?`old`:`all`),t.phase!==`play`&&(e.hud.classList.remove(`is-on-foot`),B(null),de([]),v.hidden=!0,ee=null),t.phase===`intro`?se(t):t.phase===`play`?ce(t):ge(t),ae()),t.phase===`play`&&ue(t)):O.hidden||_e()}),t.events.on(`frame`,()=>{let e=t.mini;!O.hidden&&e?.phase===`play`&&de(e.sim.hud().labels)}),addEventListener(`resize`,()=>{for(let e of F.values())e.stale=!0;O.hidden||ae()}),addEventListener(`keydown`,e=>{if(O.hidden||k!==`play`||e.metaKey||e.ctrlKey||e.altKey)return;let n=t.mini?.sim.hud().controls??[],r=n.find(t=>t.keys?.includes(e.code));if(r)e.repeat&&r.atPress||ne(r.id);else if(e.code===`Space`||e.code===`Enter`||e.code===`NumpadEnter`){if(e.target?.closest?.(`button`))return;let t=n.find(e=>e.main);t&&(!e.repeat||t.repeat)&&ne(t.id)}else return;e.preventDefault()})}var go=z({mount:()=>_o});function _o(e,{game:t}){let n=t.clock,r=h(`span`,{class:`hud-clock-face`}),i=h(`span`,{class:`vsc-num`}),a=h(`button`,{class:`hud-clock vsc-glass`,attrs:{type:`button`,title:`The time in the centre`,"data-test":`hud-clock`},on:{click:()=>e.toggle(`clock`)}},r,i);e.hud.querySelector(`.hud-top`)?.prepend(a);let s=null,c=()=>{let e=k(Math.floor(n.minutes/5)*5);i.textContent!==e&&(i.textContent=e,a.setAttribute(`aria-label`,`The time is ${e}. Open the clock.`)),n.night!==s&&(s=n.night,d(r,V(n.night?o.moon:o.sun,18)),a.classList.toggle(`is-night`,n.night))};c(),t.events.on(`clock`,c),e.register(`clock`,{title:`The time in the centre`,render(r){let i=(e,t,n)=>h(`li`,{class:n?`is-now`:``},h(`b`,{class:`vsc-num`,text:e}),h(`span`,{text:t})),a=n.minutes;r.append(h(`div`,{class:`vsc-clock`},h(`p`,{class:`vsc-clock-now`,attrs:{"data-test":`clock-now`}},V(n.night?o.moon:o.sun,30),h(`strong`,{class:`vsc-display vsc-num`,text:k(a)}),h(`span`,{class:`vsc-muted`,text:`Day ${n.day}`})),h(`ul`,{class:`vsc-clock-day`},i(`Day`,`Every hall is open, all day and all night.`,a<ie),i(`7 pm`,`It gets dark. The night stations at the camp and the campfire on the beach open.`,a>=1140&&a<1200),i(`8 pm`,`The beds at the hotel are ready.`,a>=F),i(`12 am`,`Be in bed by now, or you will fall asleep where you stand.`,!1)),h(`p`,{class:`vsc-muted`,text:`The clock runs only while you walk about. It waits while you are at a station or in a game.`}),!n.night&&h(`button`,{class:`vsc-btn is-primary`,text:`Let the afternoon pass`,attrs:{type:`button`,"data-test":`clock-evening`},on:{click:()=>{t.waitForEvening(),e.close()}}})))}});let l=h(`strong`,{class:`vsc-display`}),u=h(`span`),f=h(`div`,{class:`vsc-dark`,attrs:{"aria-hidden":`true`,role:`status`,"data-test":`dark`}},l,u);e.hud.parentElement?.append(f),t.events.on(`dark`,t=>{t&&(e.current&&e.close(),l.textContent=t.title,u.textContent=t.text),f.classList.toggle(`is-on`,!!t),f.setAttribute(`aria-hidden`,String(!t))})}var es=z({page:()=>os}),ts={reef:`In the reef tank`,seahorses:`In the small tank beside the reef`,ocean:`In the ocean tank`,whales:`Outside the whale hall`,night:`In the dark corner`,danger:`Behind yellow lights in the dark corner`},ns=[[`LC`,pe.LC],[`NT`,`Near threatened`],[`VU`,pe.VU],[`EN`,pe.EN],[`CR`,pe.CR]],rs=1.7,is=.15,as=.5,os={title:`Look closer`,wide:!0,render(e,t){cr.seen.add(cr.animal);let n=()=>{},r=i=>{n(),cr.animal=i,n=ss(e,t,i,r)};return r(cr.animal),()=>n()}};function ss(e,t,n,r){let i=at(n),a=tc(n,t.reducedMotion),o=h(`canvas`,{attrs:{role:`img`,"aria-label":ps(i)}}),s=he.filter(e=>cr.seen.has(e.id));d(e,h(`div`,{class:`aa`},h(`div`,{class:`aa-left`},a.element,h(`figure`,{class:`aa-size`},o,h(`figcaption`,{text:pt(ps(i))}))),h(`div`,{class:`aa-right`},h(`div`,{},h(`h3`,{text:i.name,attrs:{tabindex:-1}}),h(`p`,{class:`aa-latin`,text:i.latin})),h(`p`,{class:`aa-look`},h(`b`,{text:`Look for this`}),i.look),h(`dl`,{class:`aa-facts`},...cs([[`Size`,i.size],[`Food`,i.food],[`How it breathes`,i.breathes]])),us(i),ds(i)),h(`div`,{class:`aa-list`},h(`h4`,{text:`Animals you have looked at: ${s.length} of ${he.length}`}),h(`div`,{class:`aa-chips`},...s.map(t=>h(`button`,{class:`vsc-chip`,text:t.name,attrs:{type:`button`,"aria-current":t.id===n?`true`:void 0},on:{click:()=>{t.id!==n&&(r(t.id),e.querySelector(`.aa h3`)?.focus())}}})),...ls().map(([e,t])=>h(`span`,{class:`vsc-chip`,text:`${e}: ${t} more`}))))));let c=()=>hs(o,i);c();let l=new ResizeObserver(c);return l.observe(o),()=>{l.disconnect(),a.stop()}}var cs=e=>e.flatMap(([e,t])=>[h(`dt`,{text:e}),h(`dd`,{text:pt(t)})]);function ls(){let e=new Map;for(let t of he)cr.seen.has(t.id)||e.set(ts[t.place],(e.get(ts[t.place])??0)+1);return[...e]}function us(e){return e.danger?h(`div`,{class:`aa-danger`},h(`b`,{text:`Look, do not touch`}),h(`dl`,{class:`aa-facts`},...cs([[`Danger`,e.danger],[`Stay safe`,e.safe],[`In Singapore`,e.here]]))):null}function ds(e){return e.status===`NE`?h(`div`,{class:`aa-status`},h(`b`,{text:`How is it doing in the wild?`}),h(`small`,{text:`The IUCN Red List has not assessed this animal.`})):h(`div`,{class:`aa-status`},h(`b`,{text:`How is it doing in the wild? ${pe[e.status]}`}),h(`ol`,{class:`aa-scale`,attrs:{"aria-label":`From least concern to critically endangered`}},...ns.map(([t,n])=>h(`li`,{class:`is-${t}`,text:t,attrs:{title:n,"aria-label":n,"aria-current":t===e.status?`true`:void 0}}))),h(`small`,{text:`From LC, least concern, to CR, critically endangered. IUCN Red List, ${e.year}.`}))}var fs=e=>e<1?`${Math.round(e*100)} cm`:`${+e.toFixed(1)} m`,ps=e=>e.metres<as?`Drawn ${fs(e.metres)} ${ms(e)}, beside a 15 cm ruler.`:`Drawn ${fs(e.metres)} ${ms(e)}, beside a student 1.7 m tall.`;function ms(e){return e.id===`manta`?`from wing tip to wing tip`:e.id===`turtle`?`along the shell`:e.id===`seahorse`?`tall`:e.id===`box-jelly`?`tall, without the tentacles`:e.id===`moon-jelly`||e.id===`crystal-jelly`?`across`:`long`}function hs(e,t){let n=Math.min(2,window.devicePixelRatio||1),[r,i]=[e.clientWidth,e.clientHeight];if(!r||!i)return;e.width=Math.round(r*n),e.height=Math.round(i*n);let a=e.getContext(`2d`);a.scale(n,n);let o=en(t.id),[s,c]=[(o.maxX-o.minX)*t.metres,(o.maxY-o.minY)*t.metres],l=t.metres<as,[u,d]=l?[is,is*.16]:[rs*.3,rs],f=(s+u)*.07,p=Math.min((r-12)/(s+u+f),(i-10)/Math.max(c,d)),m=(r-(s+u+f)*p)/2,h=i-5;if(a.fillStyle=l?`#f5b800`:`#e4572e`,l){a.fillRect(m,h-d*p,u*p,d*p),a.fillStyle=`#5c4300`;for(let e=0;e<=15;e++)a.fillRect(m+e/15*u*p-+(e===15),h-d*p,1,d*p*(e%5?.35:.7))}else gs(a,m+u*p/2,h,d*p);let g=l||c>d?0:Math.min((d-c)/2,d*.3)*p;a.save(),a.translate(m+(u+f)*p,h-g),a.scale(p*t.metres,p*t.metres),a.translate(-o.minX,-o.maxY),a.fillStyle=`#0b6f8f`,a.fill(o.path),a.restore()}function gs(e,t,n,r){let i=r/17;e.beginPath(),e.arc(t,n-15.8*i,1.2*i,0,7),e.fill(),e.beginPath(),e.roundRect(t-1.7*i,n-14.2*i,3.4*i,6.4*i,1.1*i),e.roundRect(t-1.5*i,n-8.4*i,1.35*i,8.4*i,.6*i),e.roundRect(t+.15*i,n-8.4*i,1.35*i,8.4*i,.6*i),e.roundRect(t-2.6*i,n-13.9*i,.95*i,6*i,.45*i),e.roundRect(t+1.65*i,n-13.9*i,.95*i,6*i,.45*i),e.fill()}var[_s,ec]=[560,330];function tc(e,t){let n=h(`canvas`,{attrs:{width:_s,height:ec}}),[r,i]=[e===`manta`?.7:-Math.PI/2+.35,e===`manta`?.7:.14],a=e=>{r+=e,c=!0},o=(e,t,n)=>h(`button`,{attrs:{type:`button`,"aria-label":e},on:{click:()=>a(n)}},V(t,22)),s=h(`div`,{class:`aa-view`,attrs:{tabindex:0,role:`group`,"aria-label":`${at(e).name}. Turn it with the arrow keys, by dragging, or with the two buttons.`}},n,h(`div`,{class:`aa-turn`},o(`Turn left`,`M15 5l-7 7 7 7`,-.5),h(`span`,{text:`Drag to turn`}),o(`Turn right`,`M9 5l7 7-7 7`,.5))),c=!0,l=null;s.addEventListener(`pointerdown`,e=>{e.target.closest(`button`)||(l={x:e.clientX,y:e.clientY,yaw:r,tilt:i},s.setPointerCapture(e.pointerId))}),s.addEventListener(`pointermove`,e=>{l&&(r=l.yaw-(e.clientX-l.x)*.011,i=E(l.tilt+(e.clientY-l.y)*.007,-1.2,1.35),c=!0)});let u=()=>void(l=null);s.addEventListener(`pointerup`,u),s.addEventListener(`pointercancel`,u),s.addEventListener(`keydown`,e=>{let t={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,.2],ArrowDown:[0,-.2]}[e.key];t&&(e.preventDefault(),e.stopPropagation(),i=E(i+t[1],-1.2,1.35),a(t[0]))});let d=pn(e,_s,ec);d||nc(n,e);let f=0,p=-1e9,m=45,g=performance.now(),_=e=>{if(f=requestAnimationFrame(_),!d||!c&&(t||e-p<m))return;let a=performance.now();d.draw(n,r,i,t?.6:(e-g)/1e3);let o=performance.now()-a;c||(m=Math.max(45,o*6)),c=!1,p=e};return f=requestAnimationFrame(_),{element:s,stop(){cancelAnimationFrame(f),d?.dispose()}}}function nc(e,t){let n=e.getContext(`2d`),r=en(t),i=Math.min(_s*.8/(r.maxX-r.minX),ec*.7/(r.maxY-r.minY));n.fillStyle=`#0d5874`,n.fillRect(0,0,_s,ec),n.translate(_s/2,ec/2),n.scale(i,i),n.translate(-(r.minX+r.maxX)/2,-(r.minY+r.maxY)/2),n.fillStyle=`#bfe9f4`,n.fill(r.path)}var rc=z({page:()=>sc}),ic={fin:`Shark fin soup`,web:`Who eats whom`,threats:`The sea in trouble`,class:`What a class can do`},ac={fin:1.5,web:.95,threats:2.4,class:2},oc={fin:`A whole shark swims above a bowl of soup.`,web:`A food web. Its arrows are listed in words under the picture.`,threats:`Three pictures: a net full of fish, a white coral, and plastic in the water.`,class:`A row of students on a beach.`},sc={title:`Posters`,wide:!0,render(e,t){let n=null,r=i=>{n?.disconnect(),cr.poster=i,t.did(`aqua-poster-${i}`);let a=tr(i),o=h(`canvas`,{attrs:{role:`img`,"aria-label":oc[i]}}),s=h(`article`,{class:`ap-sheet is-${i}`},h(`header`,{},h(`h3`,{text:a.title}),h(`p`,{text:a.lead})),h(`figure`,{class:`ap-art`},o),h(`div`,{class:`ap-text`},...a.blocks.map((e,t)=>h(`section`,{},h(`h4`,{text:i===`class`?`${t+1}. ${e.head}`:e.head}),h(`p`,{text:pt(e.text)}),e.help?h(`p`,{class:`ap-help`,text:pt(`What helps: ${e.help}`)}):null)),i===`web`?h(`section`,{},h(`h4`,{text:`The arrows in words`}),h(`ul`,{class:`ap-list`},...cc().map(([e,t])=>h(`li`,{text:`${e} → ${t}`})))):null),h(`ul`,{class:`ap-src`},...a.sources.map(e=>h(`li`,{text:e}))));s.style.background=a.paper,s.style.color=a.ink;for(let e of s.querySelectorAll(`h4`))e.style.color=a.accent;for(let e of s.querySelectorAll(`.ap-help`))e.style.color=`#a8f0c0`;d(e,h(`div`,{class:`ap`},h(`div`,{class:`vsc-seg ap-tabs`,attrs:{role:`group`,"aria-label":`Posters`}},...ur.map(e=>h(`button`,{text:ic[e.id],attrs:{type:`button`,"aria-pressed":String(e.id===i)},on:{click:()=>e.id!==i&&r(e.id)}}))),s));let c=()=>{let e=Math.min(2,window.devicePixelRatio||1),t=o.clientWidth;if(!t)return;let[n,r]=[Math.round(t*e),Math.round(t*e/ac[i])];if(o.width===n&&o.height===r)return;o.width=n,o.height=r;let a=o.getContext(`2d`);a.scale(e,e),cn(i,a,t,t/ac[i])};o.style.aspectRatio=String(ac[i]),c(),n=new ResizeObserver(c),n.observe(o)};return r(cr.poster),()=>n?.disconnect()}};function cc(){let e=e=>or.find(t=>t.id===e).label;return or.filter(e=>_n.some(([t])=>t===e.id)).sort((e,t)=>e.level-t.level).map(t=>[t.label,_n.filter(([e])=>e===t.id).map(([,t])=>e(t).toLowerCase()).join(`, `)])}var lc=z({page:()=>pc}),uc={lavoisier:`Lavoisier`,mendeleev:`Mendeleev`,curie:`Curie`,ball:`Ball`,hou:`Hou`,hodgkin:`Hodgkin`,franklin:`Franklin`,zewail:`Zewail`},dc=e=>e.replace(/X-ray/g,`X⁠-⁠ray`);function fc(e,t){let n=Math.round(e.clientWidth*Math.min(2,window.devicePixelRatio||1));n&&e.width!==n&&(e.width=n,e.height=Math.round(n/ft),tt(e.getContext(`2d`),t,e.width,e.height))}var pc={title:`Eight portraits`,wide:!0,render(e,t){let n=h(`article`,{class:`cp-sheet`,attrs:{"aria-live":`polite`}}),r=ut.map(e=>{let t=h(`canvas`,{attrs:{"aria-hidden":`true`}});t.style.aspectRatio=String(ft);let n=h(`button`,{attrs:{type:`button`,"aria-label":e.name},on:{click:()=>o(e.id,!0)}},t,h(`span`,{text:uc[e.id]}));return{id:e.id,art:t,button:n}}),i=h(`canvas`,{attrs:{role:`img`}});i.style.aspectRatio=String(ft);let a=_e.person,o=(e,o=!1)=>{if(o&&e===a)return;o&&t.sound(`click`),a=_e.person=e;let s=ir(e);for(let t of r)t.button.setAttribute(`aria-pressed`,String(t.id===e));i.setAttribute(`aria-label`,s.alt),i.width=1;let c=h(`h3`,{text:s.name});s.written&&c.append(h(`span`,{text:s.written,attrs:{lang:`zh-Hans`}})),d(n,h(`figure`,{class:`cp-art`},i),h(`div`,{class:`cp-text`},h(`header`,{},c,h(`p`,{class:`cp-years`,text:s.years})),h(`p`,{class:`cp-saying`,text:s.saying.from?`“${s.saying.text}”`:s.saying.text},s.saying.from?h(`small`,{text:`(${s.saying.from})`}):null),...s.story.map(e=>h(`p`,{text:dc(e)})),h(`section`,{},h(`h4`,{text:`Why it matters`}),h(`p`,{text:s.matters})),h(`ul`,{class:`cp-src`},h(`li`,{},h(`b`,{text:`Sources`})),...s.sources.map(e=>h(`li`,{text:e}))))),fc(i,e)};d(e,h(`div`,{class:`cp`},h(`div`,{class:`cp-row`,attrs:{role:`group`,"aria-label":`Chemists`}},...r.map(e=>e.button)),n)),o(a);let s=new ResizeObserver(()=>{fc(i,a);for(let e of r)fc(e.art,e.id)});return s.observe(e),s.observe(i),()=>s.disconnect()}},mc=(e,t,n)=>e+(t-e)*n;function hc(e,t){for(let n=1;n<e.length;n++){if(t>e[n][0])continue;let[r,i]=e[n-1],[a,o]=e[n],s=(t-r)/(a-r);return mc(i,o,s*s*(3-2*s)*.5+s*.5)}return e[e.length-1][1]}function H(e,t,n,r,i,a){let o=e.createLinearGradient(t,n,r,i);for(let[e,t]of a)o.addColorStop(e,t);return o}function gc(e,t,n,r,i,a){let o=e.createRadialGradient(t,n,r,t,n,i);for(let[e,t]of a)o.addColorStop(e,t);return o}function _c(e,t,n=!0){e.beginPath(),t.forEach(([t,n],r)=>r?e.lineTo(t,n):e.moveTo(t,n)),n&&e.closePath()}function U(e,t,n=!1){if(e.beginPath(),n){let n=t.length,r=e=>[(t[e%n][0]+t[(e+1)%n][0])/2,(t[e%n][1]+t[(e+1)%n][1])/2];e.moveTo(...r(0));for(let i=1;i<=n;i++)e.quadraticCurveTo(t[i%n][0],t[i%n][1],...r(i));e.closePath();return}e.moveTo(t[0][0],t[0][1]);for(let n=1;n<t.length-1;n++)e.quadraticCurveTo(t[n][0],t[n][1],(t[n][0]+t[n+1][0])/2,(t[n][1]+t[n+1][1])/2);let r=t[t.length-1];e.lineTo(r[0],r[1])}function el(e,t,n,r){e.beginPath(),e.arc(t,n,r,0,B),e.fill()}function tl(e,t,n,r,i,a=1){a<=.01||(e.fillStyle=gc(e,t,n,0,r,[[0,`rgba(255,255,255,${a})`],[.12,`rgba(${i},${a})`],[.4,`rgba(${i},${a*.3})`],[1,`rgba(${i},0)`]]),el(e,t,n,r))}function nl(e,t,n,r,i,a=.55){e.fillStyle=`rgba(8,12,18,.75)`,el(e,t,n,r*1.12),e.fillStyle=gc(e,t,n,r*.2,r,[[0,`#1a1208`],[.55,i],[.85,i],[1,`rgba(20,20,24,1)`]]),el(e,t,n,r),e.fillStyle=`#05070b`,el(e,t,n,r*a),e.fillStyle=`rgba(255,255,255,.9)`,el(e,t+r*.28,n-r*.32,r*.2)}function W(e,t,n,r,i){let a=t.length,o=[],s=[];for(let e=0;e<a;e++){let i=t[Math.max(0,e-1)],c=t[Math.min(a-1,e+1)],l=Math.hypot(c[0]-i[0],c[1]-i[1])||1,u=mc(n,r,e/(a-1))/2,d=-(c[1]-i[1])/l*u,f=(c[0]-i[0])/l*u;o.push([t[e][0]+d,t[e][1]+f]),s.push([t[e][0]-d,t[e][1]-f])}_c(e,[...o,...s.reverse()]),e.fillStyle=i,e.fill()}var rl=(e,t)=>n=>[e.len*(.5-n),e.sway*e.len*n**1.7*Math.sin(e.beat*t-(e.k??3.2)*n)];function il(e,t,n){let r=rl(t,n);e.beginPath();for(let n=0;n<=30;n++){let[i,a]=r(n/30),o=hc(t.top,n/30);n?e.lineTo(i,a-o):e.moveTo(i,a-o)}for(let n=30;n>=0;n--){let[i,a]=r(n/30);e.lineTo(i,a+hc(t.bot,n/30))}e.closePath()}function al(e,t,n,r){let i=rl(t,n),a=Math.max(...t.top.map(e=>e[1])),o=Math.max(...t.bot.map(e=>e[1]));return il(e,t,n),e.fillStyle=H(e,0,-a,0,o,[[0,t.back],[.36,t.side],[.62,t.side],[1,t.belly]]),e.fill(),e.save(),e.clip(),e.fillStyle=H(e,0,-a,0,o,[[0,`rgba(255,255,255,.05)`],[.24,`rgba(255,255,255,.26)`],[.42,`rgba(255,255,255,0)`],[.8,`rgba(0,10,25,.1)`],[1,`rgba(0,10,25,.4)`]]),e.fillRect(-t.len,-a-60,t.len*2,a+o+120),e.fillStyle=H(e,t.len*.5,0,-t.len*.5,0,[[0,`rgba(0,8,20,.22)`],[.12,`rgba(0,8,20,0)`],[.7,`rgba(0,8,20,0)`],[1,`rgba(0,8,20,.34)`]]),e.fillRect(-t.len,-a-60,t.len*2,a+o+120),r?.(i),e.restore(),il(e,t,n),e.lineWidth=1,e.strokeStyle=`rgba(4,12,24,.4)`,e.stroke(),i}function G(e,t,n,r=6,i=1){e.save(),e.globalAlpha*=i,U(e,[t[0],...t.slice(1),t[0]]),e.closePath(),e.fillStyle=n,e.fill(),e.clip(),e.strokeStyle=`rgba(0,8,18,.34)`,e.lineWidth=.8,e.beginPath();let a=t[0],o=t[t.length-1],s=t.slice(1,-1);for(let t=0;t<=r;t++){let n=t/r,i=n*(s.length-1),c=s[Math.floor(i)],l=s[Math.min(s.length-1,Math.floor(i)+1)];e.moveTo(mc(a[0],o[0],n),mc(a[1],o[1],n)),e.lineTo(mc(c[0],l[0],i%1)*1.02,mc(c[1],l[1],i%1)*1.02)}e.stroke(),e.restore()}function ol(e,t,n,r,i=8,a=1){let[o,s]=t(1),[c,l]=t(.9);e.save(),e.translate(o,s),e.rotate(Math.atan2(l-s,c-o)*1.4),G(e,n,r,i,a),e.restore()}var sl=(()=>{let e=r(11);return Array.from({length:240},()=>[e(),e(),e()])})();function cl(e,t,n,r,i,a,o,s){e.fillStyle=s;for(let s=0;s<a;s++){let[a,c,l]=sl[s%sl.length];el(e,t+a*r,n+c*i,o*(.4+l*.8))}}var ll={len:172,sway:.055,beat:3.4,top:[[0,2],[.06,9],[.2,16],[.36,20],[.55,15],[.8,6],[.94,3.4],[1,3]],bot:[[0,3],[.05,7],[.14,11],[.36,16],[.6,11],[.82,5],[.94,3.4],[1,3]],back:`#6d6a5b`,side:`#a59f8c`,belly:`#f4f2ea`},ul=(e,t)=>{let n=rl(ll,t),r=ll,[i,a]=n(.33);G(e,[[i+14,a+10],[i-6,a+40],[i-26,a+50],[i-12,a+11]],`#6f6b5e`,4),ol(e,n,[[4,-3],[-10,-22],[-34,-44],[-40,-46],[-24,-14],[-17,-2],[-26,14],[-30,21],[-12,12],[4,3]],`#8d8874`,7);let o=t=>{_c(e,t),e.fillStyle=`#17181a`,e.fill()},[s,c]=n(.42);G(e,[[s+22,c-17],[s-2,c-42],[s-17,c-52],[s-14,c-32],[s-18,c-15]],`#847f6d`,5),o([[s-5,c-45],[s-17,c-53],[s-15,c-36]]);let[l,u]=n(.76);G(e,[[l+8,u-6],[l-5,u-16],[l-10,u-5]],`#847f6d`,3),G(e,[[l+6,u+5],[l-6,u+15],[l-9,u+5]],`#847f6d`,3),e.save(),e.translate(...n(1)),e.rotate(Math.atan2(n(.9)[1]-n(1)[1],n(.9)[0]-n(1)[0])*1.4),o([[-31,-40],[-41,-47],[-33,-30]]),o([[-24,13],[-31,22],[-18,14]]),e.restore(),al(e,r,t,t=>{e.strokeStyle=`rgba(20,20,20,.5)`,e.lineWidth=1.4;for(let n=0;n<5;n++){let[r,i]=t(.2+n*.017);e.beginPath(),e.moveTo(r,i-6),e.quadraticCurveTo(r-3,i,r,i+7),e.stroke()}W(e,Array.from({length:10},(e,n)=>[t(.4+n*.05)[0],t(.4+n*.05)[1]+2.5-n*.2]),.6,3.4,`rgba(250,248,238,.42)`)});let[d,f]=n(.28);G(e,[[d+8,f+9],[d-16,f+40],[d-36,f+54],[d-30,f+34],[d-16,f+11]],`#928d7a`,6),o([[d-24,f+45],[d-37,f+55],[d-32,f+40]]);let[p,m]=n(.075);e.strokeStyle=`rgba(30,24,20,.7)`,e.lineWidth=1.3,e.beginPath(),e.moveTo(p+4,m+6),e.quadraticCurveTo(p-5,m+9,p-11,m+5),e.stroke(),nl(e,p-3,m-2,2.9,`#c9c08e`,.5)},dl={len:46,sway:.05,beat:7,top:[[0,1],[.08,6],[.28,11],[.5,10.5],[.8,4],[.95,1.3],[1,1.2]],bot:[[0,1.5],[.1,6],[.32,9.5],[.55,9],[.8,4],[.95,1.3],[1,1.2]],back:`#38586c`,side:`#c3d2d9`,belly:`#f6fafb`},fl=(e,t)=>{let n=rl(dl,t);ol(e,n,[[1,-1],[-9,-11],[-15,-14],[-9,-1],[-9,1],[-15,14],[-9,11],[1,1]],`#7d8a72`,6),G(e,[[n(.46)[0],-9],[n(.52)[0]-2,-17],[n(.6)[0],-11],[n(.8)[0],-5],[n(.82)[0],-3]],`#54707e`,5),G(e,[[n(.52)[0],8],[n(.56)[0]-2,15],[n(.64)[0],9],[n(.8)[0],5],[n(.82)[0],3]],`#9fb2b6`,5),al(e,dl,t),e.fillStyle=`rgba(18,24,32,.85)`,el(e,n(.27)[0],-5.5,1.3),G(e,[[n(.3)[0],0],[n(.42)[0],4],[n(.56)[0],9],[n(.32)[0],3]],`#8fa4ad`,3,.9),nl(e,n(.12)[0],-2,3.1,`#e6d59a`,.6)},pl=[[62,-8,1.05,0],[20,-34,.96,1.2],[14,6,1.1,2.1],[30,34,.94,3.3],[-28,-20,1,4],[-34,20,1.05,5.1],[-70,-40,.86,.7],[-76,2,.95,2.7],[-68,42,.88,4.5],[70,30,.86,3.9],[66,-44,.84,5.7]],ml=(e,t)=>(n,r)=>{for(let[i,a,o,s]of e)n.save(),n.translate(i+5*Math.sin(r*.7+s),a+4*Math.sin(r*.9+s*2)),n.scale(o,o),t(n,r+s),n.restore()},hl=(e,t)=>{let n=Math.sin(t*1.7),r=t=>{e.save(),e.translate(-30,t*44),e.transform(1,0,n*.28,1,0,0),G(e,[[18,0],[10,t*34],[-4,t*66],[-16,t*70],[-15,t*34],[-18,0]],H(e,0,0,0,t*70,[[0,`#7f8d97`],[1,`#48555f`]]),8),e.restore()};r(-1),r(1);let i=[[62,2],[54,-14],[30,-40],[-8,-50],[-44,-42],[-52,-18],[-53,0],[-52,18],[-44,42],[-8,50],[30,38],[54,16]];U(e,[[-42,-42],[-58,-32],[-64+n*2,-20],[-61,-8],[-66+n*3,2],[-61,12],[-64+n*2,24],[-56,34],[-42,42]]),e.fillStyle=`#5c6a74`,e.fill(),U(e,i,!0),e.fillStyle=H(e,0,-50,0,50,[[0,`#6b7d89`],[.4,`#b9c4c8`],[.75,`#e4e6e0`],[1,`#a9b0ae`]]),e.fill(),e.save(),e.clip(),cl(e,-60,-52,118,60,60,3.4,`rgba(70,88,98,.28)`),cl(e,-60,-30,118,80,50,2.4,`rgba(255,255,255,.35)`),e.fillStyle=gc(e,14,-22,4,90,[[0,`rgba(255,255,255,.3)`],[.5,`rgba(255,255,255,0)`],[1,`rgba(0,14,30,.4)`]]),e.fillRect(-80,-70,160,140),e.strokeStyle=`rgba(40,54,64,.3)`,e.lineWidth=1.2;for(let t of[14,22,32])e.beginPath(),e.arc(56,2,t,Math.PI*.75,Math.PI*1.25),e.stroke();e.restore(),U(e,i,!0),e.strokeStyle=`rgba(10,24,34,.4)`,e.lineWidth=1.2,e.stroke(),G(e,[[8,2],[-6,-10+n*2],[-18,-4],[-16,8],[8,8]],`#74838d`,6),e.fillStyle=`#3a4750`,e.beginPath(),e.ellipse(20,3,3,5.5,.2,0,B),e.fill(),e.fillStyle=`#4a3b3c`,e.beginPath(),e.ellipse(61,2,3,4+Math.sin(t*1.1),0,0,B),e.fill(),nl(e,40,-8,5.4,`#9fa88f`,.6)},gl={len:176,sway:.045,beat:5,top:[[0,3],[.05,8],[.16,17],[.34,20],[.6,13],[.86,4],[1,3]],bot:[[0,3],[.06,8],[.18,14],[.4,17],[.66,10],[.88,4],[1,3]],back:`#28344a`,side:`#6e7f93`,belly:`#dfe5e8`},_l=(e,t)=>{e.save(),e.translate(-26,0);let n=rl(gl,t);ol(e,n,[[2,-3],[-16,-26],[-40,-50],[-26,-20],[-20,0],[-26,20],[-38,46],[-15,24],[2,3]],`#2f3c52`,8);let[r,i]=n(.22);G(e,[[r+12,i-16],[r+2,i-40],[r-14,i-58],[r-16,i-36],[r-24,i-17]],`#263248`,6);let[a,o]=n(.86);G(e,[[a+4,o-4],[a-8,o-13],[a-7,o-3]],`#263248`,2),G(e,[[n(.62)[0]+8,n(.62)[1]+10],[n(.7)[0],n(.7)[1]+26],[n(.76)[0]-6,n(.76)[1]+28],[n(.74)[0]+2,n(.74)[1]+9]],`#54647a`,4);let[s,c]=n(.02);e.fillStyle=H(e,0,c-5,0,c+3,[[0,`#39465a`],[1,`#7c8a99`]]),_c(e,[[s-4,c-6],[s+76,c-1.4],[s+77,c-.4],[s-4,c+3]]),e.fill(),al(e,gl,t,t=>{e.strokeStyle=`rgba(12,20,34,.4)`,e.lineWidth=1.6,e.beginPath(),e.arc(t(.17)[0]+12,t(.17)[1],16,Math.PI*.62,Math.PI*1.4),e.stroke()});let[l,u]=n(.24);G(e,[[l+4,u+11],[l-16,u+34],[l-34,u+44],[l-24,u+24],[l-14,u+12]],`#3f4d62`,5),e.strokeStyle=`rgba(14,20,32,.65)`,e.lineWidth=1.4,e.beginPath(),e.moveTo(s,c+4),e.lineTo(n(.11)[0],n(.11)[1]+6),e.stroke(),nl(e,n(.085)[0],n(.085)[1]-2,5.6,`#6f93b8`,.62),e.restore()},eu=(e,t)=>{let n=Math.sin(t*6)*2;G(e,[[-19,-3],[-33,-13+n],[-28,n],[-33,11+n],[-19,3]],`#93a3b4`,6,.75),G(e,[[0,-17],[-7,-28],[-14,-26],[-13,-11]],`#93a3b4`,4,.75);let r=[[24,-4],[18,-16],[4,-19],[-10,-12],[-21,-4],[-21,4],[-11,7],[-2,18],[9,23],[18,17],[22,6]];U(e,r,!0),e.fillStyle=H(e,0,-19,0,23,[[0,`#2d3b4d`],[.22,`#8ea2b4`],[.5,`#e6eff4`],[.8,`#aabac6`],[1,`#6f8291`]]),e.fill(),e.save(),e.clip(),e.strokeStyle=`rgba(40,60,80,.28)`,e.lineWidth=1;for(let t=-18;t<14;t+=4)e.beginPath(),e.moveTo(t+3,-20),e.quadraticCurveTo(t-3,2,t+4,24),e.stroke();e.fillStyle=H(e,24,0,-24,0,[[0,`rgba(255,255,255,.35)`],[.4,`rgba(255,255,255,0)`],[1,`rgba(0,10,25,.4)`]]),e.fillRect(-30,-30,60,60),e.restore(),U(e,r,!0),e.strokeStyle=`rgba(8,18,30,.45)`,e.stroke(),nl(e,13,-9,5.4,`#9fc7dc`,.62),e.strokeStyle=`rgba(20,28,40,.7)`,e.lineWidth=1.3,e.beginPath(),e.moveTo(24,-5),e.quadraticCurveTo(21,2,17,4),e.stroke(),e.fillStyle=`#6fb7d8`;for(let t=0;t<8;t++)el(e,14-t*3.4,18-Math.abs(t-2.2)*2.2,1.3)},tu=[[44,-18,1.05,0],[-6,6,1.18,1.7],[38,30,.86,3],[-52,-24,.88,4.2],[-58,26,.96,5.4]],nu={len:36,sway:.06,beat:9,top:[[0,2],[.1,6],[.3,7],[.6,5],[.9,2],[1,1.6]],bot:[[0,2],[.12,5],[.34,6.4],[.6,4.4],[.9,2],[1,1.6]],back:`#273244`,side:`#7f8fa0`,belly:`#c4ccd2`},ru=(e,t)=>{let n=rl(nu,t);ol(e,n,[[1,-1],[-8,-8],[-11,-8],[-6,0],[-11,8],[-8,8],[1,1]],`#66758a`,4,.85),G(e,[[2,-6],[-4,-13],[-8,-12],[-8,-5]],`#66758a`,3,.85),G(e,[[-2,5],[-8,11],[-11,9],[-9,4]],`#66758a`,3,.85),al(e,nu,t),nl(e,n(.13)[0],-1,3.6,`#a8cfe0`,.6)},iu=[[88,4,1,0],[56,-26,1.08,1],[44,22,.94,2],[12,-8,1.1,3],[6,40,.9,4],[-24,-38,1,5],[-30,14,1.05,.5],[-66,-14,.96,1.6],[-72,32,1,2.6],[-102,6,.9,3.6],[96,38,.86,4.6],[20,-48,.86,5.6]];function au(e,t,n,r,i,a=0){let o=[],[s,c]=e,l=t;for(let e=0;e<=14;e++)o.push([s,c]),l+=a/14+r/14*Math.cos(i-e*.55),s+=n/14*Math.cos(l),c+=n/14*Math.sin(l);return o}var ou=(e,t)=>{let n=1+.06*Math.sin(t*2.1);for(let n of[-1,1]){let r=au([54,n*5],n*.1,168,1.1,t*1.3+n,n*.35);W(e,r,5,2.6,`#a35a4a`);let i=r[r.length-1],a=r[r.length-3];W(e,[a,[(a[0]+i[0])/2,(a[1]+i[1])/2],i,[i[0]+(i[0]-a[0])*.8,i[1]+(i[1]-a[1])*.8]],8,3,`#c98a72`)}for(let n=0;n<8;n++){let r=(n-3.5)/3.5;W(e,au([50,r*14],r*.5,92-Math.abs(r)*14,.9,t*1.6+n*1.3,-r*.5),10,1.6,n%2?`#8e4438`:`#b0604c`)}let r=Math.sin(t*2.4)*5;for(let t of[-1,1])G(e,[[-116,t*6],[-136,t*(26+r)],[-158,t*(22+r*.6)],[-172,t*2]],`#9d5142`,7);U(e,[[22,24*n],[-20,29*n],[-70,25*n],[-122,13],[-172,1],[-172,-1],[-122,-13],[-70,-25*n],[-20,-29*n],[22,-24*n]],!0),e.fillStyle=H(e,0,-30,0,30,[[0,`#7a3329`],[.3,`#c4705a`],[.55,`#d98f78`],[1,`#7d372d`]]),e.fill(),e.save(),e.clip(),cl(e,-176,-30,200,60,150,2,`rgba(96,30,24,.32)`),cl(e,-170,-24,190,34,60,1.6,`rgba(255,220,200,.35)`),e.restore(),U(e,[[28,-19],[50,-17],[62,-8],[62,8],[50,17],[28,19],[14,12],[14,-12]],!0),e.fillStyle=H(e,0,-20,0,20,[[0,`#843c30`],[.45,`#cf8068`],[1,`#7d372d`]]),e.fill(),e.strokeStyle=`rgba(60,16,12,.4)`,e.lineWidth=2,e.beginPath(),e.moveTo(20,-23*n),e.quadraticCurveTo(27,0,20,23*n),e.stroke(),nl(e,40,1,11,`#d7cfa8`,.62)},su=(e,t)=>{let n=t*4;e.lineCap=`round`,e.strokeStyle=`#9d8f9a`;for(let[n,r]of[[-.35,34],[-.1,40],[.25,26]])W(e,au([44,-12],n+.12*Math.sin(t*1.4+r),r,.5,t),2.6,.8,`#b3a4ad`);for(let t=0;t<7;t++){let r=30-t*10.5,i=Math.sin(n+t*1.5);e.lineWidth=3,e.strokeStyle=t%2?`#a897a2`:`#8f7f8b`,e.beginPath(),e.moveTo(r,-9),e.lineTo(r+6+i*3,-6),e.lineTo(r+3+i*6,0),e.stroke()}G(e,[[-42,-16],[-60,-14],[-66,-7],[-60,-2],[-44,-4]],`#b7a6b0`,5);for(let t=11;t>=0;t--){let n=t/11,r=40-n*84,i=24*Math.sin(Math.PI*(.2+n*.72))+5;e.beginPath(),e.moveTo(r-8,-4),e.quadraticCurveTo(r-10,-i-5,r+1,-i-7),e.quadraticCurveTo(r+11,-i-3,r+8,-4),e.closePath(),e.fillStyle=H(e,0,-i-7,0,-3,[[0,`#d9cbd2`],[.3,`#f1e6ea`],[.7,`#b9a8b3`],[1,`#7c6c79`]]),e.fill(),e.strokeStyle=`rgba(60,44,58,.42)`,e.lineWidth=1,e.stroke()}e.beginPath(),e.ellipse(45,-13,10,9,.1,0,B),e.fillStyle=H(e,0,-23,0,-4,[[0,`#e6d9de`],[1,`#8b7b87`]]),e.fill(),e.fillStyle=`#23262f`,_c(e,[[42,-20],[52,-16],[51,-12],[43,-14]]),e.fill(),e.fillStyle=`rgba(190,220,235,.8)`,_c(e,[[44,-18.6],[49,-16.6],[48,-15.6],[44,-17]]),e.fill()},cu=(e,t)=>[290-e*580,26*Math.sin(e*7-t*.7)*(.3+e)+14*Math.sin(e*15+t*.5)*e],lu=(e,t)=>{e.lineCap=`round`,e.strokeStyle=`rgba(190,215,235,.65)`,e.lineWidth=3,e.beginPath();for(let n=0;n<=60;n++)e.lineTo(...cu(n/60,t));e.stroke();for(let n=3;n<46;n++){let r=n/46,[i,a]=cu(r,t),o=1-r*.45,s=Math.sin(t*.8+n)*5-5;e.strokeStyle=`rgba(200,210,235,.32)`,e.lineWidth=1,e.beginPath(),e.moveTo(i,a),e.bezierCurveTo(i+s,a+22*o,i+s*2.2,a+40*o,i+s*1.4,a+(58+14*Math.sin(n*2.4))*o),e.stroke(),e.fillStyle=`rgba(214,230,246,.42)`,e.beginPath(),e.ellipse(i+2,a-4*o,7*o,4.4*o,.5,0,B),e.fill(),e.fillStyle=n%3?`rgba(236,160,120,.75)`:`rgba(240,120,120,.8)`,e.beginPath(),e.ellipse(i,a+6*o,2.4*o,5*o,.2,0,B),e.fill()}for(let[n,r]of[[14,1],[-16,.86]]){let[i,a]=cu(0,t),o=1+.08*Math.sin(t*3+n);e.save(),e.translate(i+n,a-6),e.scale(r*o,r/o),U(e,[[24,0],[14,-15],[-8,-17],[-20,-9],[-20,9],[-8,17],[14,15]],!0),e.fillStyle=gc(e,4,-4,2,26,[[0,`rgba(240,248,255,.25)`],[.7,`rgba(180,210,240,.35)`],[1,`rgba(220,238,255,.75)`]]),e.fill(),e.strokeStyle=`rgba(230,244,255,.8)`,e.lineWidth=1.2,e.stroke(),e.beginPath(),e.ellipse(-3,0,11,8,0,0,B),e.strokeStyle=`rgba(200,225,250,.5)`,e.stroke(),e.restore()}},uu=(e,t)=>{let n=Math.sin(t*1.5),r=Math.sin(t*2.6);e.save(),e.rotate(-.16),W(e,au([14,18],.5,118,1.4,t*.8,-.7),1.8,.8,`#c98072`);let i=[];for(let e=0;e<8;e++){let r=(e-3.5)/3.5;i.push([r*(46+6*n),68-Math.abs(r)*14+4*Math.sin(t*1.3+e)])}e.beginPath(),e.moveTo(-24,0),e.quadraticCurveTo(-40,26,i[0][0],i[0][1]);for(let t=1;t<8;t++)e.quadraticCurveTo((i[t-1][0]+i[t][0])/2,(i[t-1][1]+i[t][1])/2-16,i[t][0],i[t][1]);e.quadraticCurveTo(40,26,24,0),e.closePath(),e.fillStyle=H(e,0,0,0,70,[[0,`#8f2f26`],[.5,`#6b1f1d`],[1,`#3d1114`]]),e.fill(),i.forEach(([t,n],r)=>{let i=(r-3.5)/3.5;W(e,[[i*16,4],[i*32,24],[i*44,46],[t,n]],8,2,r%2?`#a83c30`:`#8c2c26`),e.strokeStyle=`rgba(235,150,130,.55)`,e.lineWidth=1.2;for(let r=0;r<4;r++){let a=.35+r*.17,o=mc(i*16,t,a),s=mc(4,n,a);e.beginPath(),e.moveTo(o,s),e.lineTo(o+5,s+5),e.stroke()}});for(let t of[-1,1])e.save(),e.translate(t*20,-40),e.rotate(t*(.35+r*.42)),G(e,[[0,8],[t*20,6],[t*28,-4],[t*18,-12],[0,-7]],`#a8443a`,5),e.restore();U(e,[[-26,4],[-30,-24],[-20,-50],[0,-60],[20,-50],[30,-24],[26,4],[0,12]],!0),e.fillStyle=gc(e,8,-34,4,62,[[0,`#d4685a`],[.45,`#a23a30`],[1,`#571a1a`]]),e.fill(),nl(e,15,-12,9.5,`#8fc9ee`,.5),e.restore()},du={len:150,sway:.09,beat:4,k:4.4,top:[[0,5],[.05,10],[.13,11],[.3,11],[.6,8],[.9,3],[1,2]],bot:[[0,2],[.05,4],[.12,9],[.3,11],[.6,8],[.9,3],[1,2]],back:`#141f30`,side:`#3c5870`,belly:`#1d2c3e`},fu=(e,t)=>{let n=rl(du,t);ol(e,n,[[1,-1.5],[-12,-13],[-17,-12],[-9,0],[-17,13],[-12,14],[1,1.5]],`#33485e`,5,.9),G(e,[[n(.8)[0],n(.8)[1]+4],[n(.86)[0],n(.86)[1]+15],[n(.92)[0],n(.92)[1]+3]],`#33485e`,3,.9);let[r,i]=n(.17);e.strokeStyle=`#5b7890`,e.lineWidth=1.8,e.beginPath(),e.moveTo(r,i-9),e.bezierCurveTo(r-4,i-46,r+34,i-58+4*Math.sin(t*1.7),r+50,i-34+5*Math.sin(t*1.7)),e.stroke(),G(e,[[r+2,i-9],[r-6,i-26],[r-14,i-24],[r-16,i-9]],`#33485e`,4,.9);let a=.34+.2*Math.max(0,Math.sin(t*.8)),[o,s]=n(.1);e.save(),e.translate(o,s+3),e.rotate(a),e.fillStyle=H(e,0,0,0,9,[[0,`#6c2f35`],[.4,`#26384c`],[1,`#121c2b`]]),_c(e,[[-4,-2],[27,-1],[30,3],[20,7],[-4,9]]),e.fill(),e.fillStyle=`#eaf3f8`;for(let[t,n]of[[27,21],[21,13],[15,15],[8,8]])_c(e,[[t-1.6,0],[t+.6,-n],[t+1.8,0]]),e.fill();e.restore(),al(e,du,t,t=>{e.strokeStyle=`rgba(150,200,225,.3)`,e.lineWidth=.9;for(let n=0;n<26;n++)for(let r of[-6,0,6]){let[i,a]=t(.16+n*.031+(r?.015:0));e.beginPath();for(let t=0;t<=6;t++)e.lineTo(i+3*Math.cos(t*B/6),a+r*(1-n*.022)+3*Math.sin(t*B/6));e.stroke()}}),e.fillStyle=`#eaf3f8`;for(let[t,r]of[[.012,17],[.04,12],[.066,9]]){let[i,a]=n(t);_c(e,[[i-2,a+1],[i-.4,a+r],[i+1.6,a+1]]),e.fill()}nl(e,n(.05)[0],n(.05)[1]-4,4.8,`#9fd0dc`,.55),e.fillStyle=`#8fd3e8`;for(let t=0;t<20;t++){let[r,i]=n(.14+t*.04);el(e,r,i+hc(du.bot,.14+t*.04)-1.6,1.2)}},pu=(e,t)=>{let n=Math.sin(t*1.1);e.save(),e.rotate(.2);let r=[[250,-44],[236,-62],[170,-68],[80,-66],[0,-60],[-70,-50],[-120,-34],[-170,-20+n*3],[-216,-9+n*8]],i=[[-216,7+n*8],[-160,20+n*3],[-90,42],[-10,56],[70,56],[140,44],[196,22],[246,20],[258,-8]];e.save(),e.translate(-212,-1+n*8),e.rotate(-n*.3);for(let t of[-1,1])U(e,[[4,-5],[-26,-7+t*9],[-62,-4+t*(18+n*7)],[-52,t*8],[-34,3+t*3],[4,6]]),e.closePath(),e.fillStyle=t<0?`#3a4149`:`#4d565f`,e.fill();e.restore(),e.save(),e.translate(118,40),e.rotate(.1+.05*Math.sin(t*.7)),U(e,[[-14,-8],[40,-9],[96,-11],[112,-8],[96,-1],[36,7],[-14,8]],!0),e.fillStyle=H(e,0,-11,0,8,[[0,`#d9cfc8`],[.4,`#7b7f84`],[1,`#474e56`]]),e.fill(),e.fillStyle=`#efe9db`;for(let t=14;t<104;t+=8)_c(e,[[t-2,-9],[t,-15],[t+2,-9]]),e.fill();e.restore(),U(e,[...r,...i],!0),e.fillStyle=H(e,0,-68,0,58,[[0,`#4b545d`],[.28,`#7a848c`],[.6,`#5b646c`],[1,`#2d343b`]]),e.fill(),e.save(),e.clip(),e.lineWidth=2;for(let t=0;t<30;t++){let[n,r,i]=sl[t],a=60-n*250,o=-46+r*88;e.strokeStyle=t%2?`rgba(20,26,32,.28)`:`rgba(200,212,220,.14)`,e.beginPath(),e.moveTo(a,o),e.quadraticCurveTo(a-18-i*16,o+5-i*8,a-38-i*30,o+2),e.stroke()}e.strokeStyle=`rgba(222,230,234,.4)`;for(let[t,n,r]of[[206,-30,7],[186,-14,5],[222,-8,6],[160,-40,5],[176,-46,4]])e.beginPath(),e.arc(t,n,r,0,B),e.stroke();e.beginPath(),e.moveTo(150,-56),e.quadraticCurveTo(200,-34,236,-40),e.stroke(),e.fillStyle=H(e,0,14,0,30,[[0,`rgba(230,222,214,0)`],[1,`rgba(230,222,214,.7)`]]),e.fillRect(120,12,140,30),e.fillStyle=H(e,260,0,-220,0,[[0,`rgba(255,255,255,.1)`],[.3,`rgba(255,255,255,0)`],[1,`rgba(0,8,18,.35)`]]),e.fillRect(-240,-90,520,180),e.restore(),U(e,[[-84,-47],[-104,-56],[-122,-44],[-140,-34],[-128,-28],[-90,-38]],!0),e.fillStyle=`#5a636b`,e.fill(),e.save(),e.translate(66,36),e.rotate(.5+n*.12),U(e,[[12,-8],[4,22],[-18,42],[-30,38],[-24,14],[-12,-8]],!0),e.fillStyle=H(e,0,-8,0,42,[[0,`#59626a`],[1,`#31383f`]]),e.fill(),e.restore(),nl(e,116,14,4.6,`#6a5a48`,.6),e.strokeStyle=`rgba(18,24,30,.5)`,e.lineWidth=1.6,e.beginPath(),e.arc(116,14,8,Math.PI*1.05,Math.PI*1.9),e.stroke(),e.restore()},mu=[66,-44],hu=(e,t)=>{let n=Math.sin(t*3.2)*3,r=.5+.5*Math.sin(t*.6);G(e,[[-48,-7],[-70,-20+n],[-76,-2+n],[-70,18+n],[-48,8]],`#2a2430`,7,.95),G(e,[[-20,-32],[-34,-46],[-46,-40],[-44,-18]],`#2a2430`,5,.95),e.strokeStyle=`#4a3f4c`,e.lineWidth=3,e.lineCap=`round`,e.beginPath(),e.moveTo(18,-36),e.quadraticCurveTo(34,-66+n*.4,mu[0],mu[1]+n*.6),e.stroke(),e.fillStyle=`#cfe8ee`,el(e,mu[0],mu[1]+n*.6,5),U(e,[[40,-30],[14,-42],[-20,-36],[-48,-12],[-50,10],[-28,34],[6,46],[34,40+r*5],[52,24+r*8],[38,4],[50,-10]],!0),e.fillStyle=gc(e,6,-16,6,70,[[0,`#6e5a63`],[.45,`#3f323c`],[1,`#17121a`]]),e.fill(),e.save(),e.clip(),cl(e,-50,-42,100,86,90,2.2,`rgba(150,120,130,.22)`),e.restore(),e.beginPath(),e.moveTo(54,-15),e.quadraticCurveTo(26,2,22,12+r*4),e.quadraticCurveTo(34,26+r*6,56,24+r*9),e.quadraticCurveTo(50,6,54,-15),e.closePath(),e.fillStyle=H(e,22,0,56,0,[[0,`#0a0508`],[1,`#4c2028`]]),e.fill(),e.fillStyle=`#e8eef0`;for(let t=0;t<7;t++){let n=t/6,i=mc(52,28,n),a=13-t*1.2+t%2*4,o=-13+18*n+6*n*(1-n);_c(e,[[i+2,o-1],[i-1,o+a],[i-3,o]]),e.fill();let s=24+r*9-12*n*n-r*3*n;_c(e,[[i+2,s],[i+.5,s-a*1.15],[i-3,s]]),e.fill()}G(e,[[-14,6],[-32,0+n],[-36,12+n],[-28,20],[-12,16]],`#564752`,6),nl(e,28,-21,4,`#9ab6bd`,.5)},gu=(e,t)=>{let n=(.5+.5*Math.sin(t*.9))**2,r=[];for(let e=0;e<=40;e++){let n=e/40;r.push([60-n*236,22*n*Math.sin(t*1.8-n*8)+4*n])}W(e,r,22,1.6,H(e,0,-14,0,14,[[0,`#20242c`],[.4,`#4a5360`],[1,`#12151b`]])),e.strokeStyle=`rgba(120,136,150,.4)`,e.lineWidth=1,e.beginPath();for(let t=4;t<38;t++)e.lineTo(r[t][0],r[t][1]-11*(1-t/40)-3);e.stroke();let i=16+n*62;e.beginPath(),e.moveTo(150,-12-n*14),e.quadraticCurveTo(100,-22-n*10,52,-10),e.quadraticCurveTo(44,8,58,14),e.quadraticCurveTo(84,i+12,146,i*.72),e.quadraticCurveTo(110,i*.3,150,-12-n*14),e.closePath(),e.fillStyle=H(e,0,-30,0,i+10,[[0,`#2a2f38`],[.35,`#5b6370`],[.7,`#39404b`],[1,`#171b22`]]),e.fill(),e.strokeStyle=`rgba(140,150,164,.35)`;for(let t=0;t<6;t++)e.beginPath(),e.moveTo(70+t*12,-8-n*6),e.quadraticCurveTo(70+t*11,i*.4,76+t*10,i*.86-t),e.stroke();e.beginPath(),e.moveTo(150,-12-n*14),e.quadraticCurveTo(104,4,98,i*.36),e.quadraticCurveTo(112,i*.62,146,i*.72),e.quadraticCurveTo(128,i*.3,150,-12-n*14),e.fillStyle=`#0b0709`,e.fill(),nl(e,137,-11.4-n*11.4,2.5,`#a8c4d0`,.5)},_u=(e,t)=>{e.save(),e.translate(0,4),e.fillStyle=`rgba(12,16,18,.5)`,e.beginPath(),e.ellipse(0,0,230,12,0,0,B),e.fill();let n=t=>e.fillStyle=t,r=H(e,0,-80,0,0,[[0,`#f0e8d2`],[.6,`#c4b797`],[1,`#6f6751`]]);for(let t=0;t<20;t++){let i=78-t*15,a=-26+14*(t/20)**1.6,o=9-t*.28;n(r),e.beginPath(),e.ellipse(i,a,o*.8,o,0,0,B),e.fill(),e.strokeStyle=`rgba(70,60,40,.5)`,e.lineWidth=1,e.stroke(),W(e,[[i,a-o+2],[i-4,a-o-10+t*.35]],4,2,r)}for(let t=0;t<9;t++){let n=64-t*16,i=62*Math.sin(Math.PI*(.24+t*.075));W(e,[[n,-24],[n+12,-i*.7-20],[n+4,-i-24],[n-16,-i-12],[n-24,-i*.4]],6.5,2.4,t%2?r:H(e,0,-90,0,0,[[0,`#d9cfb4`],[1,`#6a614c`]]))}U(e,[[92,-16],[98,-48],[122,-54],[150,-36],[196,-16],[214,-8],[196,-3],[110,-2]],!0),n(r),e.fill(),e.strokeStyle=`rgba(70,60,40,.55)`,e.stroke(),e.fillStyle=`#3b3427`,e.beginPath(),e.ellipse(118,-28,9,7,.3,0,B),e.fill(),W(e,[[104,-6],[150,-2],[206,1]],7,3,r),U(e,[[-60,-14],[-20,-34],[30,-32],[64,-12],[30,-3],[-40,-2]],!0),e.fillStyle=H(e,0,-34,0,0,[[0,`rgba(126,92,86,.95)`],[1,`rgba(66,46,46,.95)`]]),e.fill(),cl(e,-210,-8,420,10,90,3.2,`rgba(240,244,238,.6)`);for(let[n,r,i,a]of[[-70,-16,.2,0],[-14,-30,-.6,1.4],[36,-24,.4,2.6],[70,-6,-.2,3.8],[-116,-5,.1,5]]){let o=[];for(let e=0;e<=22;e++){let s=e/22;o.push([n-Math.cos(i)*s*74+6*s*Math.sin(t*2+a),Math.min(-3,r+Math.sin(i)*s*50+13*s*Math.sin(t*2.4+a-s*6))])}W(e,o,9,4,H(e,0,r-12,0,r+16,[[0,`#c79a9a`],[.5,`#8f6a70`],[1,`#4d383f`]])),e.strokeStyle=`rgba(240,214,210,.5)`,e.lineWidth=1,e.beginPath(),o.forEach(([t,n],r)=>r?e.lineTo(t,n-2):e.moveTo(t,n-2)),e.stroke();for(let t of[-.5,0,.5])e.beginPath(),e.moveTo(o[0][0],o[0][1]),e.lineTo(o[0][0]+7*Math.cos(t),o[0][1]+7*Math.sin(t)),e.stroke()}e.restore()},ed=(e,t)=>{let n=Math.sin(t*2.2);e.save(),e.rotate(.1);let r=[];for(let e=0;e<7;e++){let n=(e-3)/3;r.push([n*44+3*Math.sin(t*1.2+e),56-Math.abs(n)*16+5*Math.sin(t*1.5+e*1.3)])}e.beginPath(),e.moveTo(-24,6),e.quadraticCurveTo(-40,20,...r[0]);for(let t=1;t<7;t++)e.quadraticCurveTo((r[t-1][0]+r[t][0])/2,(r[t-1][1]+r[t][1])/2-14,...r[t]);e.quadraticCurveTo(40,20,24,6),e.closePath(),e.fillStyle=H(e,0,0,0,58,[[0,`#e8a58c`],[.5,`#c97a68`],[1,`#7d413f`]]),e.fill(),r.forEach(([t,n],r)=>W(e,[[(r-3)/3*15,6],[(r-3)/3*34,24],[t,n]],9,3,r%2?`#f0b49c`:`#dc927c`));for(let t of[-1,1])e.save(),e.translate(t*22,-26),e.rotate(t*(-.35+n*.55)),G(e,[[0,8],[t*18,12],[t*36,4],[t*34,-8],[t*14,-10],[0,-7]],H(e,0,-12,0,12,[[0,`#f6c4ad`],[1,`#c47b69`]]),7),e.restore();U(e,[[-27,8],[-31,-14],[-22,-38],[0,-48],[22,-38],[31,-14],[27,8],[0,16]],!0),e.fillStyle=gc(e,8,-24,4,56,[[0,`#ffdcc8`],[.4,`#eea98f`],[1,`#a45c50`]]),e.fill(),nl(e,17,-6,7,`#5b4a44`,.72),e.restore()},td=(e,t)=>{e.lineCap=`round`;for(let n=0;n<6;n++){let r=-20+n*8.6,i=Math.sin(t*2.4+n*1.1);W(e,[[r,-8],[r+1+i,-3],[r+1+i*2,.5]],7,5,n%2?`#d9a6a0`:`#c18e8a`)}for(let[n,r,i]of[[-12,24,-2],[-2,28,-1.8],[10,22,-1.2],[17,20,-.9]])W(e,au([n,-18],i,r,.6,t*1.1+n),4.6,1.8,`#e6bdb5`);U(e,[[30,-8],[27,-18],[10,-23],[-14,-21],[-29,-14],[-28,-6],[-8,-4],[16,-4]],!0),e.fillStyle=gc(e,4,-16,2,34,[[0,`rgba(255,232,224,.96)`],[.5,`rgba(232,184,176,.95)`],[1,`rgba(158,108,108,.95)`]]),e.fill(),e.strokeStyle=`rgba(120,70,74,.35)`,e.lineWidth=1.4,e.beginPath(),e.moveTo(22,-11),e.bezierCurveTo(8,-18,-4,-8,-22,-13),e.stroke();for(let n=0;n<5;n++)W(e,au([28,-7],.3+n*.22,9+2*Math.sin(t*3+n),.5,t),3.2,2.2,`#f0cbc2`)},nd=(e,t)=>{for(let[n,r,i]of[[-78,.86,1],[4,1.1,0],[82,.92,2.4]])e.save(),e.translate(n,3),e.scale(r,r),td(e,t+i),e.restore()},rd={len:104,sway:.02,beat:1.4,top:[[0,2],[.07,5],[.2,7.5],[.45,7.5],[.8,4],[1,2.4]],bot:[[0,2.4],[.07,4.6],[.2,6.5],[.45,6],[.8,3.4],[1,2.4]],back:`#5c564c`,side:`#a89f8e`,belly:`#d8d2c4`};function id(e,t,n=1,r=!1){let i=n-1,a={len:206,sway:r?.004:.07,beat:r?.6:3,k:5,top:[[0,7],[.04,15],[.12,21],[.24,21+i*12],[.42,12+i*7],[.7,5],[1,.8]],bot:[[0,5],[.04,11],[.12,16+i*6],[.25,17+i*26],[.42,10+i*10],[.7,4],[1,.8]],back:`#4a4450`,side:`#8d8791`,belly:`#6d6673`},o=rl(a,t),s=(e,t,n)=>{let r=[];for(let i=0;i<=12;i++){let s=e+(1-e)*i/12,[c,l]=o(s);r.push([c,l+t*(hc(t>0?a.bot:a.top,s)+n*Math.sin(Math.PI*Math.min(1,.16+i/13)))])}return r},c=(t,n,r)=>{_c(e,[...s(t,n,r),...Array.from({length:13},(e,n)=>o(1-(1-t)*n/12))]),e.fillStyle=`rgba(92,84,98,.85)`,e.fill()};c(.36,1,9),c(.44,-1,4);let[l,u]=o(.23);G(e,[[l+8,u-19-i*11],[l-1,u-46-i*10],[l-10,u-50-i*10],[l-14,u-18-i*10]],`#5a5262`,5),al(e,a,t,t=>{e.strokeStyle=`rgba(24,18,30,.3)`,e.lineWidth=1;for(let n=0;n<26;n++){let[r,o]=t(.17+n*.03),s=hc(a.top,.17+n*.03)+2;e.beginPath(),e.moveTo(r+6,o-s),e.lineTo(r-6,o+s+i*22),e.stroke()}e.strokeStyle=`rgba(30,22,36,.5)`,e.lineWidth=1.8,e.beginPath(),e.arc(t(.13)[0]+15,t(.13)[1]+1,20,Math.PI*.68,Math.PI*1.36),e.stroke()});let[d,f]=o(.2);G(e,[[d,f+1],[d-20,f+4+(r?6:3*Math.sin(t*2))],[d-33,f+12],[d-16,f+12],[d,f+8]],`#766d7e`,5),G(e,[[o(.16)[0],o(.16)[1]+15+i*9],[o(.2)[0],o(.2)[1]+32+i*16],[o(.24)[0],o(.24)[1]+34+i*20],[o(.2)[0]+2,o(.2)[1]+16+i*18]],`#5a5262`,3);let[p,m]=o(.03);e.strokeStyle=`rgba(26,18,30,.75)`,e.lineWidth=1.6,e.beginPath(),e.moveTo(p+1,m+9),e.quadraticCurveTo(p-9,m+(r?13:10),p-15,m+7),e.stroke(),W(e,[[p-8,m+13],[p-9,m+19],[p-7,m+24]],2.2,.9,`#a89fab`),nl(e,o(.075)[0],o(.075)[1]-5,9+i*.8,`#8fb9cf`,.62)}var ad={shark:ul,trevally:ml(pl,fl),sunfish:hl,swordfish:_l,hatchetfish:ml(tu,eu),lanternfish:ml(iu,ru),squid:ou,isopod:su,siphonophore:lu,vampire:uu,viperfish:fu,whale:pu,anglerfish:hu,gulper:gu,hagfish:_u,dumbo:ed,seapig:nd,tripod:(e,t)=>{let n=Math.sin(t*.5)*2;e.save(),e.translate(0,-74),e.lineCap=`round`;let r=rl(rd,t),i=(t,n)=>{e.beginPath(),e.moveTo(...t),e.quadraticCurveTo((t[0]+n[0])/2+5,(t[1]+n[1])/2-6,...n),e.stroke()};e.strokeStyle=`#8f877a`,e.lineWidth=2.6,i([18,5],[30+n*.2,75]),ol(e,r,[[1,-2],[-12,-12],[-18,-11],[-12,0],[-16,9],[1,2]],`#7b7366`,5),G(e,[[8,-7],[0,-24],[-10,-26],[-14,-7]],`#7b7366`,5),al(e,rd,t),e.strokeStyle=`#cfc6b6`,i([14,5],[2+n*.2,77]),i([r(1)[0]-3,r(1)[1]+3],[-88+n*.2,75]),e.strokeStyle=`rgba(214,206,190,.85)`,e.lineWidth=1.1;for(let n=0;n<9;n++){let r=-1.9+n*.16+.05*Math.sin(t*1.1+n);e.beginPath(),e.moveTo(24,-4),e.quadraticCurveTo(24+Math.cos(r)*24,-8+Math.sin(r)*26,24+Math.cos(r+.3)*50,-6+Math.sin(r+.2)*44),e.stroke()}e.strokeStyle=`rgba(40,34,28,.6)`,e.beginPath(),e.moveTo(r(0)[0],1),e.lineTo(r(.1)[0],2.4),e.stroke(),nl(e,r(.08)[0],-2,1.9,`#8a8372`,.5),e.restore()},rattail:(e,t)=>id(e,t)},od=`96,190,255`,sd=(e,t)=>.55+.45*Math.sin(e*1.6+t*2.4),cd={hatchetfish:ml(tu,(e,t)=>{for(let n=0;n<8;n++)tl(e,14-n*3.4,19-Math.abs(n-2.2)*2.2,6,od,.5*sd(t*.5,n*.1))}),lanternfish:ml(iu,(e,t)=>{let n=rl(nu,t);for(let r=0;r<5;r++)tl(e,n(.2+r*.16)[0],n(.2+r*.16)[1]+5-r*.8,6,`120,215,255`,.75*sd(t,r*.4));tl(e,n(.06)[0],1,7,`150,230,255`,.7)}),siphonophore(e,t){for(let n=0;n<46;n++){let[r,i]=cu(n/46,t),a=(.5+.5*Math.sin(t*1.4-n*.28))**3;tl(e,r,i+3,9,`90,165,255`,.12+.6*a)}},vampire(e,t){e.save(),e.rotate(-.16);for(let n=0;n<8;n++){let r=(n-3.5)/3.5;tl(e,r*(46+6*Math.sin(t*1.5)),68-Math.abs(r)*14+4*Math.sin(t*1.3+n),10,od,.8*sd(t*1.2,n))}e.restore()},viperfish(e,t){let n=rl(du,t);for(let r=0;r<20;r+=1){let i=.14+r*.04;tl(e,n(i)[0],n(i)[1]+hc(du.bot,i)-1.6,5,od,.6*sd(t*.7,r*.5))}let[r,i]=n(.17);tl(e,r+50,i-34+5*Math.sin(t*1.7),17,`130,220,255`,.7+.3*Math.sin(t*2.3))},anglerfish(e,t){let n=mu[1]+Math.sin(t*3.2)*1.8,r=.78+.22*Math.sin(t*1.9);tl(e,mu[0],n,64,`110,225,235`,.34*r),tl(e,mu[0],n,20,`170,250,250`,r)},gulper(e,t){tl(e,-176,22*Math.sin(t*1.8-8)+4,26,`255,120,170`,.55+.35*Math.sin(t*2.6))}},ld={shark:{x:-12,y:0,w:116,h:62},trevally:{x:0,y:0,w:112,h:66},sunfish:{x:0,y:0,w:122,h:122},swordfish:{x:-12,y:-4,w:156,h:64},hatchetfish:{x:-4,y:4,w:92,h:58},lanternfish:{x:-4,y:0,w:134,h:68},squid:{x:38,y:0,w:224,h:70},isopod:{x:6,y:-16,w:80,h:32},siphonophore:{x:8,y:16,w:330,h:90},vampire:{x:6,y:6,w:80,h:78},viperfish:{x:8,y:-14,w:104,h:60},whale:{x:0,y:0,w:290,h:128},anglerfish:{x:-2,y:-4,w:82,h:62},gulper:{x:-10,y:16,w:184,h:66},hagfish:{x:0,y:-42,w:226,h:60},dumbo:{x:0,y:4,w:66,h:60},seapig:{x:0,y:-18,w:122,h:38},tripod:{x:-8,y:-56,w:94,h:66},rattail:{x:-4,y:-4,w:116,h:52}};function ud(e,t,n,r,i=.6){let a=ld[t],o=E(Math.min(n/(a.w*2),r/(a.h*2)),.05,4);e.save(),e.translate(n/2-a.x*o,r/2-a.y*o),e.scale(o,o),ad[t](e,i),e.restore()}var dd={density:1025,g:10,air:1e5},fd=e=>e*dd.density*dd.g,pd=e=>dd.air+fd(e),md=e=>`${(Math.round(e/1e4)/100).toFixed(2)} MPa`,hd=(e,t)=>pd(e)/pd(t),gd=[[0,29],[50,28],[100,23],[200,15],[500,9],[1e3,4.4],[2e3,2.4],[6e3,2.2]],_d=e=>af(gd,e),ef=[{id:`sunlit`,name:`Sunlit zone`,from:0,to:200},{id:`twilight`,name:`Twilight zone`,from:200,to:1e3},{id:`midnight`,name:`Midnight zone`,from:1e3,to:4e3},{id:`abyss`,name:`The abyss`,from:4e3,to:6e3}],tf=e=>ef.find(t=>e<t.to)??ef[ef.length-1],nf=[[0,1],[60,.92],[130,.62],[200,.3],[320,.11],[500,.035],[800,.008],[1e3,0]],rf=e=>af(nf,e);function af(e,t){if(t<=e[0][0])return e[0][1];for(let n=1;n<e.length;n++){let[r,i]=e[n];if(t>r)continue;let[a,o]=e[n-1];return b(o,i,(t-a)/(r-a))}return e[e.length-1][1]}var of=[[0,0],[50,420],[200,1e3],[1e3,2550],[2e3,4050],[2600,4950],[4200,6700]],sf=of.map(([e,t])=>[t,e]),cf=e=>af(of,e),lf=e=>af(sf,e),uf={width:5200,minX:640,maxX:5080,startX:860,pierX:560},df=[[0,5],[250,6],[430,9],[520,20],[590,75],[680,190],[830,380],[1020,610],[1180,715],[1500,745],[1640,900],[1820,1230],[2020,1560],[2160,1655],[2700,1690],[2850,1780],[3e3,1850],[3560,1940],[3660,1990],[3700,2300],[3730,2900],[3790,3700],[3900,4200],[5200,4200]].map(([e,t])=>[e,cf(t)]),ff=e=>af(df,e)+5*Math.sin(e*.031)+3*Math.sin(e*.083+1),pf=4200,K={design:2e3,near:1850,fish:2150,burst:7,buckle:2300,crush:2600,gauge:3e3},mf=e=>e<K.design?`green`:e<K.buckle?`amber`:`red`,hf=e=>E((e-K.design)/(K.crush-K.design),0,1),gf=e=>pd(e)-dd.air,_f=[{id:`shark`,name:`Blacktip reef shark`,size:`about 1.5 m long`,line:`It hunts small fish over shallow reefs. Every fin has a black tip.`,x:1e3,depth:12,roam:[210,10,.32],half:[90,26]},{id:`trevally`,name:`Bigeye trevally`,size:`about 60 cm long`,line:`By day it swims in a large school. At night it leaves the school to hunt.`,x:1180,depth:38,roam:[150,18,.26],half:[120,60]},{id:`sunfish`,name:`Ocean sunfish`,size:`up to 3 m long`,line:`It swims by sweeping its two tall fins from side to side, and dives to 200 m and deeper to feed.`,x:1980,depth:110,roam:[120,26,.17],half:[70,90]},{id:`swordfish`,name:`Swordfish`,size:`about 3 m long`,line:`It hunts in the cold twilight zone by day. A special organ keeps its brain warm there.`,x:3050,depth:520,roam:[380,30,.24],half:[130,36]},{id:`hatchetfish`,name:`Hatchetfish`,size:`under 10 cm long`,line:`Lights on its belly match the dim light from above, so hunters below cannot see its outline.`,x:1560,depth:440,roam:[60,14,.3],half:[80,48]},{id:`lanternfish`,name:`Lanternfish`,size:`most under 15 cm long`,line:`Every night huge numbers of them swim up towards the surface to feed, and go down again before day.`,x:2350,depth:580,roam:[130,26,.22],half:[120,56]},{id:`squid`,name:`Giant squid`,size:`up to 12 m long`,line:`Its eyes can be 27 cm across. They are among the largest eyes of any animal.`,x:4080,depth:720,roam:[90,24,.2],half:[170,46]},{id:`isopod`,name:`Giant isopod`,size:`about 30 cm long`,line:`This relative of the woodlouse feeds mostly on dead animals that sink to the seabed.`,x:1340,depth:730,onBed:!0,roam:[46,0,.12],half:[56,26]},{id:`siphonophore`,name:`Giant siphonophore`,size:`about 40 m long`,line:`It looks like one animal but is a colony of many small ones joined in a chain, longer than a blue whale.`,x:2760,depth:800,roam:[50,20,.12],half:[300,60]},{id:`vampire`,name:`Vampire squid`,size:`about 30 cm long`,line:`It lives where the water has little oxygen, and catches sinking scraps of food on two long threads.`,x:2080,depth:860,roam:[40,26,.2],half:[64,70]},{id:`whale`,name:`Sperm whale`,size:`up to 16 m long`,line:`It breathes air, yet it dives this deep to hunt squid. It finds them in the dark by the echoes of its clicks.`,x:4500,depth:980,roam:[170,40,.11],half:[260,80]},{id:`viperfish`,name:`Viperfish`,size:`about 30 cm long`,line:`Its front teeth are so long that they do not fit inside its mouth.`,x:3420,depth:1130,roam:[90,20,.3],half:[82,34]},{id:`anglerfish`,name:`Black seadevil`,size:`up to 15 cm long`,line:`This anglerfish waits for prey to come to its lure. Bacteria living in the lure make the light. Only females have one.`,x:2380,depth:1330,roam:[46,20,.22],half:[70,58]},{id:`gulper`,name:`Gulper eel`,size:`about 75 cm long`,line:`Its huge mouth opens far wider than its body. The tip of its long tail glows.`,x:3150,depth:1480,roam:[110,22,.2],half:[170,44]},{id:`hagfish`,name:`Hagfish at a whale fall`,size:`about 50 cm long`,line:`Hagfish feed on a dead whale that sank to the seabed. One whale can feed the animals here for years.`,x:2430,depth:1675,onBed:!0,roam:[0,0,.1],half:[180,60]},{id:`dumbo`,name:`Dumbo octopus`,size:`about 25 cm long`,line:`It swims just above the seabed by flapping two fins that look like ears.`,x:3e3,depth:1725,roam:[90,12,.18],half:[58,60]},{id:`seapig`,name:`Sea pigs`,size:`about 10 cm long`,line:`These sea cucumbers walk over the mud on tube feet and eat the scraps of food in it.`,x:3230,depth:1885,onBed:!0,roam:[26,0,.08],half:[110,26]},{id:`tripod`,name:`Tripod fish`,size:`about 30 cm long`,line:`It stands on three long fin rays, faces the current and waits for small prey to drift to it.`,x:3500,depth:1930,onBed:!0,roam:[0,0,.1],half:[66,62]},{id:`rattail`,name:`Rattail`,size:`up to 1 m long`,line:`It has a swim bladder filled with gas, which keeps it from sinking, even at this depth.`,x:3640,depth:1800,roam:[170,18,.2],half:[106,34]}];function ep(e,t,n={x:0,y:0,face:1}){let[r,i,a]=e.roam;return n.x=e.x+r*Math.sin(a*t+e.x),n.y=e.onBed?ff(n.x):cf(e.depth)+i*Math.sin(a*1.7*t+e.depth),n.face=r>30?E(Math.cos(a*t+e.x)*5,-1,1):1,n}var tp={half:.42,reach:470,hold:1};function np(e,t,n,r,i){let a=e-n,o=t-r,s=Math.hypot(a,o);if(s>tp.reach)return 0;if(s<1)return 1;let c=Math.abs(Math.atan2(Math.sin(Math.atan2(o,a)-i),Math.cos(Math.atan2(o,a)-i)));return(1-se(tp.half*.62,tp.half*1.02,c))*(1-se(tp.reach*.62,tp.reach,s))}var rp=50,ip={across:250,down:190,gain:3.2},ap=1.5,op=class{x=uf.startX;y=0;vx=0;vy=0;t=0;face=1;heading=1;aim=.35;phase=`dive`;crushed=0;deepest=0;dent=0;rivets=0;fish=`none`;fishClock=0;caughtAt=0;found;watching=null;watched=0;last=null;events=[];zone=0;creakIn=.4;warned=`green`;afloat=!0;spot={x:0,y:0,face:1};constructor(e=[]){this.found=new Set(e)}get depth(){return lf(Math.max(0,this.y))}get atSurface(){return this.phase===`dive`&&this.y<=1}get full(){return this.found.size===_f.length}get lampX(){return this.x+this.face*52}get lampY(){return this.y+24}get gas(){return this.fish===`caught`||this.fish===`burst`?hd(this.caughtAt,this.depth):1}update(e,t){this.events=[];for(let n=Math.min(e,.5);n>1e-6;n-=1/60)this.tick(Math.min(n,1/60),t)}say(e){this.events.push(e)}tick(e,t){if(this.t+=e,this.phase===`crush`){this.crushed+=e,this.y+=26*e*se(.4,1.4,this.crushed),this.crushed>=3.6&&(this.phase=`over`,this.say(`over`));return}if(this.phase===`over`)return;this.move(e,t);let n=this.depth;if(this.deepest=Math.max(this.deepest,n),this.strain(e,n),n>=K.crush){this.phase=`crush`,this.watching=null,this.say(`crush`);return}this.snag(e,n),this.look(e);let r=ef.indexOf(tf(n));r!==this.zone&&(this.zone=r,this.say(`zone`)),this.atSurface!==this.afloat&&(this.afloat=this.atSurface,this.say(this.afloat?`surface`:`left`))}move(e,t){let n=Math.max(1,Math.hypot(t.x,t.y)),r=1-Math.exp(-ip.gain*e);this.vx+=(t.x/n*ip.across-this.vx)*r,this.vy+=(t.y/n*ip.down-this.vy)*r;let i=E(this.x+this.vx*e,uf.minX,uf.maxX),a=this.y-this.lowest(i);a>0&&a>Math.abs(i-this.x)*2.4+.5?this.vx=0:this.x=i,(this.x<=uf.minX||this.x>=uf.maxX)&&(this.vx=0);let o=this.lowest(this.x);this.y+=this.vy*e,this.y>o&&(this.y=o,this.vy=Math.min(0,this.vy)),this.y<0&&(this.y=0,this.vy=Math.max(0,this.vy));let s=this.aim,c=Math.hypot(this.vx,this.vy);t.aim===null?c>40&&(s=Math.atan2(this.vy,Math.abs(this.vx)<24?this.heading*60:this.vx)):s=t.aim;let l=Math.atan2(Math.sin(s-this.aim),Math.cos(s-this.aim));this.aim+=l*(1-Math.exp(-(t.aim===null?4.5:11)*e));let u=Math.cos(this.aim);Math.abs(u)>.18&&(this.heading=u>0?1:-1),this.face+=(this.heading-this.face)*(1-Math.exp(-7*e))}lowest(e){return Math.min(ff(e-46),ff(e),ff(e+46))-rp}strain(e,t){let n=hf(t);this.dent=Math.max(n,this.dent-.25*e,.62*hf(this.deepest));let r=t>=K.buckle?`red`:t>=K.design?`amber`:t>=K.near?`near`:`green`;if(r!==this.warned){let e=[`green`,`near`,`amber`,`red`],t=e.indexOf(r)>e.indexOf(this.warned);this.say(t?r===`red`?`buckle`:r===`amber`?`limit`:`near`:`eased`),this.warned=r}if(n<=0)return;this.creakIn-=e*(.45+1.9*n),this.creakIn<=0&&(this.creakIn=.7+.5*Math.abs(Math.sin(this.t*7.3)),this.say(`creak`));let i=Math.floor(n*9);i>this.rivets&&(this.rivets=i,this.say(`rivet`))}snag(e,t){this.fish===`none`&&t>=K.fish?(this.fish=`coming`,this.fishClock=0,this.say(`fish`)):this.fish===`coming`?(this.fishClock+=e,this.fishClock>=1.5&&(this.fish=`caught`,this.caughtAt=t,this.say(`caught`))):this.fish===`caught`&&this.y<=cf(K.burst)?(this.fish=`burst`,this.fishClock=0,this.say(`burst`)):this.fish===`burst`&&(this.fishClock+=e)}look(e){let t=null,n=.3;for(let e of _f){if(this.found.has(e.id)||Math.abs(e.x-this.x)>1100)continue;let r=ep(e,this.t,this.spot),i=e.onBed?e.half[1]:0;for(let a of[0,-.6,.6]){let o=np(r.x+a*e.half[0],r.y-i,this.lampX,this.lampY,this.aim);o>n&&([n,t]=[o,e])}}t?.id!==this.watching&&(this.watching=t?.id??null,this.watched=0),t&&(this.watched+=e,this.watched<tp.hold||(this.found.add(t.id),this.last=t,this.watching=null,this.watched=0,this.say(`found`),this.full&&this.say(`full`)))}},sp=()=>`At ${K.crush} m the water outside pressed on the hull with ${md(gf(K.crush))} more than the air inside pressed back. That difference was larger than the hull could bear.`,cp={npc:`ocean-scientist`,path:[[-52.6,2.6],[-57.4,1.2],[-61.5,.6]],lines:[`I ran as soon as I saw the fish in your rail. Its swim bladder has burst. Let me explain what happened.`,`Deep down, the water presses hard on the fish. The gas in its swim bladder is squeezed into a small space.`,`On the way up the pressure falls, so the gas expands. At constant temperature, pressure × volume stays the same for the same amount of gas.`,`This fish cannot let the gas out quickly. It came up too fast, the gas took more and more space, and the wall of the swim bladder gave way.`,`That is why deep-sea fish are brought up slowly, or in tanks that keep the pressure high. If an animal gets caught on your submarine, take it back down.`,`Come and try it with a model. Move the fish up and down yourself.`]},lp={from:1e3,bursts:3,scale:[[0,0],[10,.13],[50,.27],[100,.4],[200,.55],[500,.77],[1e3,1]],step:.05},up=class{at=1;burst=!1;burstAt=0;get depth(){return af(lp.scale.map(([e,t])=>[t,e]),this.at)}get pressure(){return pd(this.depth)}get volume(){return hd(lp.from,this.depth)}moveTo(e){return this.at=E(e,0,1),this.burst||this.volume<lp.bursts?!1:(this.burst=!0,this.burstAt=(pd(lp.from)/lp.bursts-dd.air)/(dd.density*dd.g),!0)}again(){this.at=1,this.burst=!1,this.burstAt=0}},dp=z({page:()=>pp}),fp=e=>e<10?e.toFixed(2):e.toFixed(1),pp={title:`The fish and its swim bladder`,full:!0,render(e,t){let n=new up,i=h(`canvas`,{class:`dive-view why-view`,attrs:{role:`img`,"aria-label":`A deep-sea fish in the water, with its swim bladder showing. Move it up and down.`}}),a=h(`div`,{class:`why-water`},i),o=h(`strong`,{}),s=h(`strong`,{}),c=h(`strong`,{}),u=h(`p`,{class:`why-sum`}),f=h(`p`,{class:`why-says`,attrs:{role:`status`,"aria-live":`polite`}}),p=0,m=(e,t,r,i)=>{let a=h(`button`,{class:`vsc-btn`,attrs:{type:`button`,"data-test":i}},V(r,20),e),o=!1;a.addEventListener(`pointerdown`,e=>{a.setPointerCapture(e.pointerId),o=!0,p=t});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])a.addEventListener(e,()=>p=0);return a.addEventListener(`click`,()=>{o||N(n.at+t*lp.step),o=!1}),a.addEventListener(`contextmenu`,e=>e.preventDefault()),a},g=h(`button`,{class:`vsc-btn`,text:`Start again`,attrs:{type:`button`,"data-test":`why-again`},on:{click:()=>{n.again(),ne.length=0,R()}}}),_=h(`div`,{class:`why-side`},h(`dl`,{},h(`div`,{},h(`dt`,{text:`Depth`}),h(`dd`,{},o)),h(`div`,{},h(`dt`,{text:`Pressure of water and air`}),h(`dd`,{},s)),h(`div`,{},h(`dt`,{text:`Space the gas takes`}),h(`dd`,{},c))),u,f,h(`div`,{class:`why-buttons`},m(`Up`,-1,`M12 19V5M5 12l7-7 7 7`,`why-up`),m(`Down`,1,`M12 5v14M5 12l7 7 7-7`,`why-down`),g),h(`p`,{class:`why-note`,text:`In this model the temperature and the amount of gas stay the same, and the wall holds until the gas takes three times its space. In cod the wall gave way when the pressure fell quickly by 60 to 70 per cent, which is about the same. In the dive you saw the fish burst near the top. A real one can burst much deeper.`}),h(`button`,{class:`vsc-btn is-primary`,text:`Back to the pier`,attrs:{type:`button`,"data-test":`why-close`},on:{click:()=>t.close()}})),v=h(`div`,{class:`dive why`},a,_);Object.assign(v,{why:n}),d(e,v);let y=i.getContext(`2d`),[x,S,C]=[1,1,1],w=()=>{[x,S]=[Math.max(1,a.clientWidth),Math.max(1,a.clientHeight)],C=Math.min(2,Math.max(1,devicePixelRatio||1)),i.width=Math.round(x*C),i.height=Math.round(S*C)},T=new ResizeObserver(w);T.observe(a),w();let D=()=>E(Math.min(x/400,S/400),.6,1.5),O=()=>62*D(),k=()=>S-56*D(),A=()=>b(O(),k(),n.at),j=()=>Math.max(x*.54,74+112*D()),M=null;function N(e){if(n.moveTo(e)){t.sound(`pop`),re=0;let[e,n]=[j(),A()],i=r(7);for(let t=0;t<46;t++)ne.push({x:e+22*D()+(i()-.5)*50,y:n+(i()-.5)*22,r:1.5+i()*5,vx:(i()-.5)*70,left:1.4+i()*2.2})}R()}let P=e=>{let t=i.getBoundingClientRect();return[e.clientX-t.left,e.clientY-t.top]};i.addEventListener(`pointerdown`,e=>{let[t,n]=P(e);Math.abs(t-j())>135*D()||Math.abs(n-A())>70*D()||(M={id:e.pointerId,off:n-A()},i.setPointerCapture(e.pointerId),i.classList.add(`is-held`),e.preventDefault())}),i.addEventListener(`pointermove`,e=>{let[t,n]=P(e);M?.id===e.pointerId?N((n-M.off-O())/(k()-O())):i.style.cursor=Math.abs(t-j())<135*D()&&Math.abs(n-A())<70*D()?`grab`:`default`});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])i.addEventListener(e,()=>{M=null,i.classList.remove(`is-held`)});let F=e=>{let t=e.code===`ArrowUp`||e.code===`KeyW`?-1:+(e.code===`ArrowDown`||e.code===`KeyS`);!t||e.ctrlKey||e.metaKey||e.altKey||(p=e.type===`keydown`?t:0,e.preventDefault(),e.stopPropagation())},ee=()=>p=0;addEventListener(`keydown`,F,!0),addEventListener(`keyup`,F,!0),addEventListener(`blur`,ee);let I=pd(lp.from),te=e=>`${(e/1e6).toPrecision(4)} MPa`,L=``;function R(){let e=n.depth;o.textContent=`${e<.05?0:e<10?e.toFixed(1):Math.round(e)} m`,s.textContent=te(n.pressure),c.textContent=n.at===1?`1 (at 1000 m)`:`${fp(n.volume)} times`,d(u,h(`b`,{},`p`,h(`sub`,{text:`1`}),`V`,h(`sub`,{text:`1`}),` = p`,h(`sub`,{text:`2`}),`V`,h(`sub`,{text:`2`})),h(`span`,{text:`${te(I)} × 1 = ${te(n.pressure)} × ${fp(n.volume)}`}));let t=n.burst?n.at<.02?`At the surface the gas would take ${fp(hd(lp.from,0))} times the space it had at 1000 m. The dashed line shows how large that is.`:`The wall of the swim bladder gave way at about ${Math.round(n.burstAt)} m, when the gas took ${lp.bursts} times its space. Go on to the surface to see how much space the gas would take there.`:n.at>.97?`At 1000 m the water presses hard on the fish, and the gas is squeezed into a small space. Take hold of the fish and move it up.`:`Less water presses on the fish here, so the gas expands. The fish cannot let it out quickly.`;t!==L&&(f.textContent=L=t)}let ne=[],re=9,ie=0,ae=(()=>{let e=r(21);return Array.from({length:22},()=>{let t=e()*B,n=Math.sqrt(e())*.84;return[Math.cos(t)*n,Math.sin(t)*n]})})(),oe=(()=>{let e=r(4);return Array.from({length:60},()=>[e(),e(),e()])})();function se(e){let t=Math.cbrt(Math.min(n.volume,lp.bursts)),r=n.burst?1.12:1+(t-1)*1.5;id(e,n.burst?ie*.35:ie,r,n.burst),e.save(),e.translate(36,3);let[i,a]=[50+(r-1)*16,15+(r-1)*22];if(e.beginPath(),e.ellipse(0,0,i,a,0,0,B),e.fillStyle=gc(e,0,0,4,i,[[0,`#f0b8a8`],[.7,`#c97f74`],[1,`#7c4448`]]),e.fill(),e.strokeStyle=`rgba(40,16,24,.55)`,e.lineWidth=1.4,e.stroke(),n.burst)U(e,[[-30,1],[-20,-5],[-6,-2],[3,-7],[8,1],[15,-5],[28,-2],[30,3],[12,5],[0,3],[-16,6]],!0),e.fillStyle=`#b9cdd8`,e.fill(),e.strokeStyle=`#d8452e`,e.lineWidth=1.5,e.stroke();else{let[n,r]=[29*t,9.4*t];e.beginPath(),e.ellipse(0,0,n,r,0,0,B),e.fillStyle=gc(e,-n*.3,-r*.5,1,n,[[0,`#ffffff`],[.5,`#dfeef6`],[1,`#93b4c8`]]),e.fill(),e.strokeStyle=t>1.3?`#d8452e`:`#4f7288`,e.lineWidth=b(3,1.2,E((t-1)/.44,0,1)),e.stroke(),e.fillStyle=`#1d6fa5`,ae.forEach(([t,i],a)=>el(e,t*n*.94+.8*Math.sin(ie*3+a),i*r*.9+.6*Math.cos(ie*3.4+a*2),1.25))}e.restore()}function z(e){ie+=e,re+=e;let r=D(),[i,a]=[j(),A()];y.setTransform(C,0,0,C,0,0);let[o,s]=[O(),k()],c=o-34*r;y.fillStyle=H(y,0,c,0,S,[[0,`#3aaccc`],[.12,`#1c86ba`],[.36,`#0c4f88`],[.66,`#07274e`],[1,`#030d20`]]),y.fillRect(0,0,x,S),y.fillStyle=H(y,0,0,0,c,[[0,`#8fcbea`],[1,`#e6f5f6`]]),y.beginPath(),y.moveTo(0,0);for(let e=0;e<=x+10;e+=10)y.lineTo(e,c+2.4*Math.sin(e*.03+ie*1.2));y.lineTo(x,0),y.fill(),y.fillStyle=`rgba(220,236,246,.35)`;for(let[e,t,n]of oe)el(y,e*x,c+8+(t*S+ie*(3+n*5))%(S-c),.6+n);y.font=`600 ${Math.max(14,14*r)}px ${l}`,y.textAlign=`left`,y.textBaseline=`middle`;for(let[e,t]of lp.scale){let n=b(o,s,t);y.strokeStyle=`rgba(255,255,255,.3)`,y.lineWidth=1,y.setLineDash([3,6]),y.beginPath(),y.moveTo(72,n),y.lineTo(x,n),y.stroke(),y.setLineDash([]),y.fillStyle=`rgba(0,14,30,.45)`,y.fillText(`${e} m`,13,n+1),y.fillStyle=`#f2f9fd`,y.fillText(`${e} m`,12,n)}if(n.burst){let e=Math.cbrt(n.volume),[t,o]=[29*e*r,9.4*e*r];y.setLineDash([7,5]),y.strokeStyle=`rgba(255,240,190,.95)`,y.lineWidth=2,y.beginPath(),y.ellipse(i+36*r,a+3*r,t,o,0,0,B),y.stroke(),y.setLineDash([])}y.save(),y.translate(i,a),y.scale(r,r),n.burst&&y.rotate(.1),se(y),y.restore(),re<.45&&!t.reducedMotion&&tl(y,i+36*r,a,90*r*(.4+re),`255,250,230`,.7*(1-re/.45));for(let t=ne.length-1;t>=0;t--){let n=ne[t];(n.left-=e)<=0||n.y<c+4?ne.splice(t,1):(n.vx*=Math.exp(-2*e),n.x+=n.vx*e,n.y-=(34+n.r*9)*e,y.strokeStyle=`rgba(232,246,255,${Math.min(1,n.left)*.85})`,y.lineWidth=1.1,y.beginPath(),y.arc(n.x,n.y,n.r,0,B),y.stroke())}if(n.at>.985&&!M){let e=t.reducedMotion?0:5*Math.sin(ie*3);y.strokeStyle=`#ffd166`,y.lineWidth=5*r,y.lineCap=`round`,y.lineJoin=`round`,y.beginPath(),y.moveTo(i,a-62*r+e),y.lineTo(i,a-102*r+e),y.moveTo(i-13*r,a-89*r+e),y.lineTo(i,a-103*r+e),y.lineTo(i+13*r,a-89*r+e),y.stroke()}}let ce=0,le=performance.now(),ue=e=>{ce=requestAnimationFrame(ue);let t=E((e-le)/1e3,0,.1);le=e,p&&N(n.at+p*t*.32),z(t)};return R(),ce=requestAnimationFrame(ue),()=>{cancelAnimationFrame(ce),T.disconnect(),removeEventListener(`keydown`,F,!0),removeEventListener(`keyup`,F,!0),removeEventListener(`blur`,ee)}}},mp=[[-60,3],[-54,-8],[-38,-18],[-14,-25],[8,-28],[28,-26],[42,-17],[49,0],[42,17],[28,25],[8,27],[-14,24],[-38,17],[-54,10]],hp=[[.17,.06,13],[.33,.045,10],[.68,.06,14],[.83,.05,12],[.05,.04,7],[.55,.05,8],[.26,.03,7],[.76,.03,7]];function gp(e){let t=mp.length,n=[];for(let r=0;r<84;r++){let i=r/84,a=i*t,o=Math.floor(a),s=a-o,c=[-1,0,1,2].map(e=>mp[(o+e+t)%t]),l=e=>.5*(2*c[1][e]+(c[2][e]-c[0][e])*s+(2*c[0][e]-5*c[1][e]+4*c[2][e]-c[3][e])*s*s+(3*c[1][e]-c[0][e]-3*c[2][e]+c[3][e])*s*s*s),u=l(0),d=l(1);if(e>0){let t=0;for(let[e,n,r]of hp){let a=Math.abs((i-e+1.5)%1-.5);t+=r*Math.max(0,1-a/n)**.8}let n=Math.hypot(u,d)||1,r=t*e*(1.9-.6*e);u-=u/n*r,d-=d/n*r}n.push([u,d])}return n}function _p(e,t){e.beginPath(),t.forEach(([t,n],r)=>r?e.lineTo(t,n):e.moveTo(t,n)),e.closePath()}var em=(e,t,n,r,i,a)=>H(e,0,t,0,n,[[0,r],[.32,i],[.68,i],[1,a]]);function tm(e,t){e.save();let n=Math.abs(t.face)<.18?.18*Math.sign(t.face||1):t.face;if(t.crushed>0)return am(e,t,n);e.rotate(t.tilt),e.scale(n,1),nm(e,t),e.restore(),im(e,t,n)}function nm(e,t){let n=t.dent;e.lineCap=`round`,e.lineJoin=`round`,e.strokeStyle=`#2c3a4a`,e.lineWidth=3;for(let t of[-26,18])e.beginPath(),e.moveTo(t,20),e.lineTo(t-3,41),e.stroke();W(e,[[-44,40],[-38,43],[26,43],[36,38]],5,5,em(e,38,46,`#8fa1b2`,`#4c5d6f`,`#1e2935`));for(let t of[-1,1])U(e,[[-40,t*8],[-58,t*26],[-70,t*27],[-66,t*9],[-52,t*3]],!0),e.fillStyle=t<0?`#e0893a`:`#a8581f`,e.fill(),e.strokeStyle=`rgba(40,18,6,.5)`,e.lineWidth=1,e.stroke();e.fillStyle=`rgba(190,214,232,.28)`,e.beginPath(),e.ellipse(-73,1,3.4,15,0,0,B),e.fill();for(let n=0;n<3;n++){let r=Math.sin(t.prop+n*B/3);W(e,[[-73,1],[-73+1.5*r,1+7*r],[-73,1+14*r]],3,6,n?`#b48a3e`:`#dcb565`)}e.strokeStyle=em(e,-18,20,`#dfe9f1`,`#7f91a2`,`#2c3947`),e.lineWidth=3.4,e.beginPath(),e.ellipse(-73,1,5,17,0,0,B),e.stroke(),e.fillStyle=`#39485a`,e.fillRect(-72,-2,14,6);let r=13*n,i=[[-40,-36+r*.3],[-26,-41+r*.9],[-10,-43+r*1.25],[6,-43+r*.7],[18,-41-n*6]];e.strokeStyle=`#55677a`,e.lineWidth=2.6;for(let[t,r]of[[-38,0],[-18,1.5],[2,3]]){let a=i[Math.round(r)]??i[4];e.beginPath(),e.moveTo(t,-17-(t+38)*.2),e.quadraticCurveTo(t+n*6,-32,a[0],a[1]),e.stroke()}e.strokeStyle=H(e,0,-46,0,-34,[[0,`#f2f7fb`],[1,`#7a8c9d`]]),e.lineWidth=3.4,U(e,i),e.stroke(),U(e,[[-8,-24],[-7,-34],[2,-37],[14,-34],[16,-25]],!0),e.fillStyle=em(e,-38,-24,`#f6c277`,`#cf7a2c`,`#7c3f12`),e.fill(),e.fillStyle=`rgba(255,240,210,.5)`,e.fillRect(-3,-34,12,1.6);let a=gp(n);_p(e,a),e.fillStyle=em(e,-28,28,`#ffd089`,`#e98f35`,`#7d3d10`),e.fill(),e.save(),e.clip(),e.fillStyle=em(e,-28,28,`#ffffff`,`#dfe6ea`,`#76828c`),e.fillRect(-36,-40,10,80),e.strokeStyle=`rgba(70,30,6,.42)`,e.lineWidth=1.1;for(let t of[-46,-20,-4,10])e.beginPath(),e.moveTo(t,-34),e.quadraticCurveTo(t+5-n*7,0,t,34),e.stroke();if(e.fillStyle=H(e,0,-30,0,30,[[0,`rgba(255,255,255,.0)`],[.12,`rgba(255,255,255,.5)`],[.26,`rgba(255,255,255,0)`],[.7,`rgba(40,14,0,.0)`],[1,`rgba(30,10,0,.55)`]]),e.fillRect(-70,-34,130,68),n>.02)for(let[t,r,i,a]of[[-24,-14,.5,26],[4,-18,-.3,22],[-30,12,-.4,26],[2,16,.35,24],[-46,0,1.4,14],[-10,2,.1,30]])e.save(),e.translate(t,r),e.rotate(i),e.scale(1,.42),e.fillStyle=gc(e,0,0,0,a,[[0,`rgba(36,12,2,${.75*n})`],[.6,`rgba(50,20,4,${.4*n})`],[1,`rgba(50,20,4,0)`]]),el(e,0,0,a),e.restore(),e.strokeStyle=`rgba(255,232,196,${.75*n})`,e.lineWidth=1.5,e.beginPath(),e.moveTo(t-Math.cos(i)*a*.7,r-Math.sin(i)*a*.7+5*n),e.lineTo(t,r+7*n),e.lineTo(t+Math.cos(i)*a*.7,r+Math.sin(i)*a*.7+4*n),e.stroke();e.restore(),_p(e,a),e.strokeStyle=`rgba(48,20,4,.7)`,e.lineWidth=1.2,e.stroke();for(let r=0;r<18;r++){let i=r%2?-4:-20,a=-20+Math.floor(r/2)*5,o=r*7%18/2<t.rivets;e.fillStyle=o?`#1c0b02`:`#ffe2b4`,el(e,i+3-n*3*(1-Math.abs(a)/24),a,o?1.7:1.15)}if(U(e,[[-34,20],[-26,13],[10,13],[20,20],[10,27],[-26,27]],!0),e.fillStyle=em(e,12,28,`#a8c6dc`,`#4f7897`,`#1b3246`),e.fill(),e.strokeStyle=`rgba(10,26,40,.6)`,e.lineWidth=1,e.stroke(),rm(e,t),t.fish){e.save();let n=(t.fish-1)*11;e.translate(-14,-47+r*.9-n),e.rotate(t.limp?.16:-.1+.06*Math.sin(t.t*5)),e.scale(.46,.46),id(e,t.t*(t.limp?.3:1.4),t.fish,t.limp),e.restore(),e.strokeStyle=`#e4ecf2`,e.lineWidth=3,e.beginPath(),e.moveTo(-20,-42+r),e.quadraticCurveTo(-8,-59+r*.6-n*1.7,4,-41+r),e.stroke()}}function rm(e,t){let n=t.dent,[r,i,a]=[25,-1,25];e.save(),e.beginPath(),e.arc(r,i,a,0,B),e.fillStyle=`#0c1c2b`,e.fill(),e.clip(),e.fillStyle=gc(e,r-4,i-12,2,42,[[0,`rgba(255,226,170,${.95*t.cabin})`],[.5,`rgba(214,150,84,${.62*t.cabin})`],[1,`rgba(60,40,40,${.35*t.cabin})`]]),e.fillRect(0,-30,60,60),e.fillStyle=`rgba(20,28,40,0.9)`,U(e,[[2,26],[4,-8],[9,-12],[14,-6],[16,8],[30,11],[32,26]],!0),e.fill(),e.fillStyle=`#18222e`,U(e,[[34,26],[36,8],[44,2],[56,6],[56,26]],!0),e.fill();for(let[t,r,i]of[[41,9,`#7ff0a0`],[45,7,n>.5?`#ff5a4a`:`#ffd166`],[41,14,`#7fd4ff`],[46,12,n>0?`#ff5a4a`:`#7ff0a0`]])e.fillStyle=i,el(e,t,r,1.5);if(e.strokeStyle=`#0c131b`,e.lineWidth=2.4,e.beginPath(),e.moveTo(33,14),e.lineTo(31,3),e.stroke(),e.fillStyle=gc(e,r,i,a*.55,a,[[0,`rgba(170,220,255,0)`],[.75,`rgba(170,220,255,.14)`],[1,`rgba(200,236,255,.6)`]]),e.fillRect(-4,-30,60,60),e.strokeStyle=`rgba(255,255,255,.7)`,e.lineWidth=3,e.beginPath(),e.arc(r,i,a*.76,-2.3,-1.25),e.stroke(),e.lineWidth=1.4,e.beginPath(),e.arc(r,i,a*.78,.5,1.1),e.stroke(),n>.35){e.strokeStyle=`rgba(235,248,255,${E((n-.35)*2,0,.95)})`,e.lineWidth=.9;for(let t=0;t<7;t++){let r=t*.93+.4,i=(10+t%3*7)*E((n-.3)*1.7,0,1);e.beginPath(),e.moveTo(36,-9),e.lineTo(36+Math.cos(r)*i*.5+2,-9+Math.sin(r)*i*.5),e.lineTo(36+Math.cos(r+.3)*i,-9+Math.sin(r+.3)*i),e.stroke()}}e.restore(),e.strokeStyle=em(e,-28,28,`#fff2d8`,`#b9763a`,`#4e2a0e`),e.lineWidth=3.2,e.beginPath(),e.arc(r,i,a,0,B),e.stroke()}function im(e,t,n){e.save(),e.translate(n*52,24),e.strokeStyle=`#3c4c5d`,e.lineWidth=4,e.beginPath(),e.moveTo(-n*16,-5),e.lineTo(0,0),e.stroke(),e.rotate(t.aim),U(e,[[-9,-4],[-2,-7],[7,-8],[7,8],[-2,7],[-9,4]],!0),e.fillStyle=em(e,-8,8,`#e6eef4`,`#7d8fa0`,`#28333f`),e.fill(),e.fillStyle=`#fffbe8`,e.beginPath(),e.ellipse(7,0,2.6,7,0,0,B),e.fill(),tl(e,8,0,24,`255,240,200`,.8),e.restore()}function am(e,t,n){let r=se(0,.17,t.crushed);e.rotate(t.tilt+r*.5+Math.max(0,t.crushed-.2)*.12),e.scale(n*b(1,.4,r),b(1,.52,r)),e.globalAlpha*=1-.55*se(1.4,3.4,t.crushed),nm(e,{...t,dent:1+r*1.1,rivets:9,cabin:t.cabin*(1-r),fish:0}),e.restore()}var om=[[0,[58,172,204]],[12,[36,148,192]],[50,[18,110,166]],[110,[10,74,128]],[200,[7,46,90]],[400,[5,26,56]],[700,[3,14,34]],[1e3,[2,8,21]],[2e3,[2,5,13]],[4e3,[1,2,6]]];function sm(e,t=1){for(let n=1;n<om.length;n++){if(e>om[n][0])continue;let[r,i]=om[n-1],[a,o]=om[n],s=E((e-r)/(a-r),0,1);return[0,1,2].map(e=>b(i[e],o[e],s)*t)}return om[om.length-1][1].map(e=>e*t)}var cm=([e,t,n],r=1)=>`rgba(${Math.round(e)},${Math.round(t)},${Math.round(n)},${r})`,lm=(()=>{let e=r(29),t=[],n=(n,r,i)=>t.push({kind:n,x:r,size:i,seed:Math.floor(e()*1e6)}),i=[`staghorn`,`brain`,`table`,`fan`,`staghorn`,`tubes`,`brain`,`table`];for(let t=20,r=0;t<640;t+=18+e()*24,r++)n(i[Math.floor(e()*i.length)],t,.7+e()*.7);for(let t=660;t<uf.width;t+=16+e()*60){let r=lf(ff(t)),i=e();n(Math.abs(ff(t+12)-ff(t-12))>26||i<.68?`stone`:i<.8?`glass`:i<.92?`pen`:r>400?`star`:`sponge`,t,.5+e()*.9)}return t})(),um=class{canvas;model;still;zoom=1;camX=0;camY=0;c;paint=document.createElement(`canvas`);p;mask=document.createElement(`canvas`);m;boat=document.createElement(`canvas`);b;cone;warm;snow;bubbles=[];bits=[];words=[];dpr=1;w=1;h=1;prop=0;shake=0;started=!1;burst=!1;rings=[];spot={x:0,y:0,face:1};rand=r(5);constructor(e,t,n){this.canvas=e,this.model=t,this.still=n,this.c=e.getContext(`2d`),this.p=this.paint.getContext(`2d`),this.m=this.mask.getContext(`2d`),this.b=this.boat.getContext(`2d`),[this.cone,this.warm]=th();let i=r(3);this.snow=Array.from({length:150},()=>[i(),i(),i()])}resize(e,t){this.w=Math.max(1,e),this.h=Math.max(1,t),this.dpr=Math.min(2,Math.max(1,devicePixelRatio||1));let n=36e5;this.w*this.h*this.dpr*this.dpr>n&&(this.dpr=Math.sqrt(n/(this.w*this.h))),this.zoom=E(Math.min(this.h/600,this.w/560),.56,1.8);for(let e of[this.canvas,this.paint])e.width=Math.round(this.w*this.dpr),e.height=Math.round(this.h*this.dpr);this.mask.width=Math.ceil(this.canvas.width/3),this.mask.height=Math.ceil(this.canvas.height/3),this.boat.width=this.boat.height=Math.ceil(300*this.zoom*this.dpr)}toWorld(e,t){return[this.camX+(e-this.w/2)/this.zoom,this.camY+(t-this.h/2)/this.zoom]}puff(e,t,n,r,i=1){let a=this.rand;for(let o=0;o<(this.still?n*.6:n)&&this.bubbles.length<420;o++){let n=a()*B,o=Math.sqrt(a())*r;this.bubbles.push({x:e+Math.cos(n)*o,y:t+Math.sin(n)*o,r:1+a()*a()*6*i,vx:Math.cos(n)*26*i,vy:Math.sin(n)*20*i-20,left:2.4+a()*3})}}pop(e,t){this.rings.push({x:e,y:t,t:0}),this.puff(e,t,70,18,.9),this.word(`pop`)}rivet(e,t){let n=this.rand;this.bits.push({x:e,y:t,vx:(n()-.5)*170,vy:-60-n()*90,turn:n()*B,left:2.2}),this.puff(e,t,7,5,.6)}word(e){let t=this.rand,n=this.words.length&&this.words[this.words.length-1].x>this.model.x?-1:1;this.words.push({text:e,x:this.model.x+n*(70+t()*50),y:this.model.y-40-t()*50,left:1.5})}jolt(e){this.still||(this.shake=Math.max(this.shake,e))}draw(e){let{model:t,zoom:n}=this;this.look(e);let r=t.t,i=this.c,a=[this.w/2/n,this.h/2/n],[o,s,c,u]=[this.camX-a[0],this.camX+a[0],this.camY-a[1],this.camY+a[1]],d=this.shake*Math.sin(r*61)*3,f=this.shake*Math.sin(r*47+1)*3;this.shake=Math.max(0,this.shake-e*2.4);let p=this.dpr*n,m=(e,t=1)=>e.setTransform(p*t,0,0,p*t,(this.w/2-(this.camX+d)*n)*this.dpr*t,(this.h/2-(this.camY+f)*n)*this.dpr*t);i.setTransform(1,0,0,1,0,0),i.globalAlpha=1,i.globalCompositeOperation=`source-over`,m(i);let h=i.createLinearGradient(0,c,0,u);for(let e=0;e<=10;e++)h.addColorStop(e/10,cm(sm(lf(Math.max(0,b(c,u,e/10))))));i.fillStyle=h,i.fillRect(o-10,c-10,s-o+20,u-c+20),c<60&&this.sky(i,o,s,c,r),c<cf(260)&&this.rays(i,o,s,c,u,r),this.ridges(i,o,s,c,u);let g=this.ground(o,s);if(g.some(([,e])=>e<u+20)){pm(i,g,o,s,u);let e=i.createLinearGradient(0,c,0,u);for(let t=0;t<=6;t++)e.addColorStop(t/6,cm(sm(lf(Math.max(0,b(c,u,t/6))),.5)));i.fillStyle=e,i.fill()}let _=this.p;_.setTransform(1,0,0,1,0,0),_.globalCompositeOperation=`source-over`,_.globalAlpha=1,_.clearRect(0,0,this.paint.width,this.paint.height),m(_),o<uf.pierX+40&&c<cf(80)&&_m(_,r),this.animals(_,r,o,s,c,u,!1),this.bed(_,g,o,s,u,r),this.animals(_,r,o,s,c,u,!0),_.globalCompositeOperation=`source-atop`;let v=_.createLinearGradient(0,c,0,u);for(let e=0;e<=6;e++){let t=lf(Math.max(0,b(c,u,e/6)));v.addColorStop(e/6,cm(sm(t,1.15),.12+.6*se(0,160,t)*Math.min(1,rf(t)*1.5)))}_.fillStyle=v,_.fillRect(o-10,c-10,s-o+20,u-c+20);let y=this.m;y.setTransform(1,0,0,1,0,0),y.globalCompositeOperation=`source-over`,y.globalAlpha=1,y.clearRect(0,0,this.mask.width,this.mask.height),m(y,this.mask.width/this.canvas.width);let x=y.createLinearGradient(0,c,0,u);for(let e=0;e<=14;e++)x.addColorStop(e/14,`rgba(0,0,0,${rf(lf(Math.max(0,b(c,u,e/14))))})`);y.fillStyle=x,y.fillRect(o-10,c-10,s-o+20,u-c+20);let S=this.power();this.shine(y,this.cone,S),y.globalAlpha=1,y.fillStyle=gc(y,t.x,t.y,10,130,[[0,`rgba(0,0,0,${.4*S})`],[1,`rgba(0,0,0,0)`]]),y.fillRect(t.x-130,t.y-130,260,260),_.setTransform(1,0,0,1,0,0),_.globalCompositeOperation=`destination-in`,_.imageSmoothingEnabled=!0,_.drawImage(this.mask,0,0,this.paint.width,this.paint.height);let C=1-.85*rf(t.depth);i.globalCompositeOperation=`lighter`,this.shine(i,this.warm,.46*C*S),i.globalCompositeOperation=`source-over`,i.setTransform(1,0,0,1,0,0),i.globalAlpha=1,i.drawImage(this.paint,0,0),m(i),i.globalCompositeOperation=`lighter`,this.shine(i,this.warm,.1*C*S),i.globalAlpha=1;for(let e of _f){let t=cd[e.id],n=ep(e,r,this.spot);!t||n.x+e.half[0]<o-60||n.x-e.half[0]>s+60||n.y+e.half[1]<c-60||n.y-e.half[1]>u+60||(i.save(),i.translate(n.x,n.y),i.scale(dm(n.face),1),t(i,r),i.restore())}i.globalCompositeOperation=`source-over`,this.flakes(i,o,c,r,S),t.fish===`coming`&&this.comes(i,r),t.phase!==`dive`&&t.fish===`caught`&&this.leaves(i,r),this.submarine(i,e,r),this.specks(i,e,c,u),t.phase!==`dive`&&this.collapse(i),this.rings=this.rings.filter(t=>(t.t+=e)<.5);for(let e of this.rings)i.strokeStyle=`rgba(255,255,255,${.9*(1-e.t/.5)})`,i.lineWidth=5*(1-e.t/.5)+.5,i.beginPath(),i.arc(e.x,e.y,12+90*Math.sqrt(e.t),0,B),i.stroke();c<60&&mm(i,o,s,r),this.marks(i),this.words=this.words.filter(t=>(t.left-=e)>0),i.textAlign=`center`,i.font=`italic 700 ${19/n}px ${l}`;for(let e of this.words)i.fillStyle=`rgba(255,214,170,${Math.min(1,e.left*1.4)})`,i.fillText(e.text,e.x,e.y-(1.5-e.left)*16)}look(e){let{model:t,zoom:n}=this,r=this.w/2/n,i=this.h/2/n,a=Math.min(110,r*.24),o=E(t.x+Math.cos(t.aim)*a+t.vx*.16,r,uf.width-r),s=E(t.y+Math.sin(t.aim)*Math.min(56,i*.17)+t.vy*.12-i*.05,i-Math.min(265,i*.84),cf(pf)+90-i);if(!this.started){this.started=!0,[this.camX,this.camY]=[o,s];return}let c=1-Math.exp(-3.4*e);this.camX+=(o-this.camX)*c,this.camY+=(s-this.camY)*c}power(){let e=this.model;return e.phase===`dive`?1-hf(e.depth)*(this.still?.12:.34*Math.max(0,Math.sin(e.t*23)*Math.sin(e.t*7.1))):Math.max(0,1-e.crushed/.5)}shine(e,t,n){if(n<=.01)return;let r=this.model,i=2*tp.reach*Math.sin(tp.half*1.05);e.save(),e.globalAlpha=n,e.translate(r.lampX,r.lampY),e.rotate(r.aim),e.drawImage(t,0,-i/2,tp.reach,i),e.restore()}sky(e,t,n,r,i){let a=Math.min(r,-260);e.fillStyle=H(e,0,a,0,0,[[0,`#3f8fcf`],[.6,`#9fd3ee`],[1,`#eaf6f6`]]),e.beginPath(),e.moveTo(t-10,a);for(let r=t-10;r<=n+10;r+=14)e.lineTo(r,fm(r,i));e.lineTo(n+10,a),e.closePath(),e.fill(),tl(e,1290,-150,120,`255,236,190`,.9),e.fillStyle=`#fffbe9`,el(e,1290,-150,17),e.fillStyle=`rgba(96,150,176,.6)`,U(e,[[t-20,-3],[300,-16],[620,-30],[980,-12],[1400,-26],[1900,-9],[2500,-24],[3300,-8],[4200,-22],[5300,-6],[5300,2],[t-20,2]],!0),e.fill();for(let[t,n,r]of[[760,-170,1],[1080,-120,.7],[1620,-165,1.2],[2300,-140,.9],[3100,-170,1.1],[4100,-130,1]])for(let[i,a,o]of[[-34,6,20],[-10,-4,27],[20,0,23],[42,8,15]])e.fillStyle=gc(e,t+i*r,n+a*r-6,2,o*r,[[0,`rgba(255,255,255,.95)`],[.7,`rgba(255,255,255,.7)`],[1,`rgba(255,255,255,0)`]]),el(e,t+i*r,n+a*r,o*r);t<uf.pierX+60&&gm(e)}rays(e,t,n,r,i,a){let o=cf(230);e.save(),e.globalCompositeOperation=`lighter`;for(let r=Math.floor((t-400)/150);r*150<n+200;r++){let t=Math.sin(a*.22+r*1.9)*40,n=26+22*Math.sin(r*2.7)+8*Math.sin(a*.5+r),s=r*150+t,c=.034+.016*Math.sin(a*.7+r*3.1);e.fillStyle=H(e,0,0,0,o,[[0,`rgba(190,240,255,${c})`],[.35,`rgba(150,220,245,${c*.5})`],[1,`rgba(120,200,240,0)`]]);for(let t=0;t<4&&i>0;t++){let r=t*n*.13;e.beginPath(),e.moveTo(s+r,0),e.lineTo(s+n-r,0),e.lineTo(s+n*2.6+330-r*3,o),e.lineTo(s+230+r*3,o),e.closePath(),e.fill()}}e.restore()}ridges(e,t,n,r,i){if(!(r>cf(500)))for(let[r,a,o]of[[.45,300,.2],[.68,420,.3]]){let s=this.camX*(1-r);e.beginPath(),e.moveTo(t-10,i+10);for(let i=t-10;i<=n+20;i+=20){let t=i-s;e.lineTo(i,a*(.8+r*.4)+.42*t*r+60*Math.sin(t*.006+r*9)+24*Math.sin(t*.019)+9*Math.sin(t*.057))}e.lineTo(n+20,i+10),e.closePath(),e.fillStyle=H(e,0,100,0,cf(420),[[0,`rgba(4,46,88,${o})`],[.6,`rgba(3,28,60,${o})`],[1,`rgba(2,14,34,0)`]]),e.fill()}}ground(e,t){let n=[];for(let r=Math.floor((e-30)/10)*10;r<=t+40;r+=10)n.push([r,ff(r)]);return n}bed(e,t,n,i,a,o){if(t.some(([,e])=>e<a+60)){for(let t of lm){if(t.kind===`stone`||t.x<n-90||t.x>i+90)continue;let r=ff(t.x);r>a+120||(e.save(),e.translate(t.x,r+3),e.scale(t.size,t.size),eh(e,t,o),e.restore())}pm(e,t,n,i,a),e.fillStyle=`#2b2a2c`,e.fill(),e.save(),e.clip(),e.lineJoin=`round`;for(let[n,r]of[[190,.2],[130,.25],[84,.3],[46,.42],[20,.6],[7,.8]]){e.strokeStyle=`rgba(${n<30?`214,202,174`:`150,136,116`},${r})`,e.lineWidth=n,e.beginPath();for(let[n,r]of t)e.lineTo(n,r);e.stroke()}e.strokeStyle=`rgba(30,26,24,.3)`,e.lineWidth=1.4;for(let n=0;n<6;n++){e.beginPath();for(let[r,i]of t)e.lineTo(r,i+9+n*(11+n*3)+3.4*Math.sin(r*.11+n*2.1)+5*Math.sin(r*.023+n));e.stroke()}e.restore();for(let t of lm){if(t.kind!==`stone`||t.x<n-40||t.x>i+40)continue;let o=ff(t.x);if(o>a+40)continue;let s=r(t.seed),c=8+13*t.size*s();e.save(),e.translate(t.x,o+3),U(e,[[-c,3],[-c*.8,-c*.5],[-c*.1,-c*(.7+.3*s())],[c*.7,-c*.45],[c,3],[0,7]],!0),e.fillStyle=H(e,0,-c*.8,0,7,[[0,`#a39a8b`],[.4,`#6f675d`],[1,`#2f2b28`]]),e.fill(),e.restore()}}}animals(e,t,n,r,i,a,o){let s=this.model;for(let c of _f){if(!!c.onBed!==o)continue;let l=ep(c,t,this.spot);l.x+c.half[0]<n-70||l.x-c.half[0]>r+70||l.y+c.half[1]<i-110||l.y-c.half[1]>a+110||rf(c.depth)<.01&&Math.hypot(l.x-s.x,l.y-s.y)>tp.reach+c.half[0]+80||(e.save(),e.translate(l.x,l.y),e.scale(dm(l.face),1),ad[c.id](e,t),e.restore())}}comes(e,t){let n=this.model,r=se(0,1,n.fishClock/ap),i=-n.heading;e.save(),e.globalAlpha=se(0,.35,r),e.translate(b(n.x+i*330,n.x-n.face*14,r),b(n.y-150,n.y-44,r)+10*Math.sin(r*9)),e.scale(-i*.44,.44),id(e,t*2.4),e.restore()}leaves(e,t){let n=this.model,r=n.crushed/2.6;r>=1||(e.save(),e.globalAlpha=(1-r)*.8,e.translate(n.x-20-r*420,n.y-60-r*110),e.scale(-.44,.44),id(e,t*3),e.restore())}submarine(e,t,n){let r=this.model,i=this.b,a=Math.hypot(r.vx,r.vy);this.prop+=t*(2+a*.09)*(r.phase===`dive`);let o=this.boat.width,s=this.dpr*this.zoom;i.setTransform(1,0,0,1,0,0),i.globalCompositeOperation=`source-over`,i.clearRect(0,0,o,o),i.setTransform(s,0,0,s,o/2,o/2);let c=hf(r.depth),l=this.still?.3*c:c*(.25+.6*Math.max(0,Math.sin(n*31)*Math.sin(n*5.3))),u=r.fish===`caught`?1+1.35*se(0,5.2,Math.log(Math.max(1,r.gas))):r.fish===`burst`?b(2.35,1.15,se(0,.35,r.fishClock)):0,d=r.atSurface?2.2*Math.sin(n*1.5):0;tm(i,{face:r.face,aim:r.aim,dent:r.dent,rivets:r.rivets,cabin:E(1-l,0,1),prop:this.prop,tilt:E(r.vy/260*.24,-.2,.2)*Math.sign(r.face||1)+(r.atSurface?.02*Math.sin(n*1.1):0),crushed:r.phase===`dive`?0:Math.max(.001,r.crushed),fish:r.phase===`dive`?u:0,limp:r.fish===`burst`,t:n}),i.globalCompositeOperation=`source-atop`;let f=.62*(1-rf(r.depth));f>.02&&(i.fillStyle=gc(i,r.face*30,-2,14,120,[[0,`rgba(2,8,18,0)`],[.3,`rgba(2,8,18,${f*.42})`],[1,`rgba(2,8,18,${f*1.35})`]]),i.fillRect(-160,-160,320,320));let p=.3*se(4,120,r.depth)*rf(r.depth);p>.01&&(i.fillStyle=cm(sm(r.depth,1.2),p),i.fillRect(-160,-160,320,320));let m=o/s;e.drawImage(this.boat,r.x-m/2,r.y-m/2+d,m,m),r.phase===`dive`&&r.y>20&&a>60&&this.rand()<t*9&&this.puff(r.x-r.face*78,r.y+2,1,6,.4),r.phase===`dive`&&c>.05&&this.rand()<t*c*26&&this.puff(r.x+(this.rand()-.5)*80,r.y-12,1,6,.5)}collapse(e){let t=this.model,n=t.crushed;if(n>.15&&!this.burst&&(this.burst=!0,this.puff(t.x,t.y,190,30,2.2)),n<.2){e.lineCap=`round`;for(let r=0;r<40;r++){let i=r/40*B+r%3*.07,a=b(230+r%5*30,34,n/.2);e.strokeStyle=`rgba(190,226,250,${.5*(1-n/.24)})`,e.lineWidth=1+r%3,e.beginPath(),e.moveTo(t.x+Math.cos(i)*a,t.y+Math.sin(i)*a*.8),e.lineTo(t.x+Math.cos(i)*(a+60),t.y+Math.sin(i)*(a+60)*.8),e.stroke()}}else if(n<1.5){let r=(n-.2)/1.3;e.strokeStyle=`rgba(150,205,240,${.4*(1-r)*(1-r)})`,e.lineWidth=16*(1-r)+2,e.beginPath(),e.arc(t.x,t.y,40+620*Math.sqrt(r),0,B),e.stroke()}}flakes(e,t,n,r,i){let a=this.model,o=Math.max(900,this.w/this.zoom+60),s=Math.max(700,this.h/this.zoom+60);for(let[c,l,u]of this.snow){let d=t-30+((c*o*3+14*Math.sin(r*.3+l*20)-t)%o+o)%o,f=n-30+((l*s*3+r*(7+9*u)-n)%s+s)%s;if(f<12)continue;let p=i*np(d,f,a.lampX,a.lampY,a.aim)*.85+.13*rf(lf(f));p<.02||(e.fillStyle=`rgba(226,238,246,${p*(.35+.65*u)})`,el(e,d,f,.7+u*1.5))}}specks(e,t,n,r){this.bubbles=this.bubbles.filter(e=>(e.left-=t)>0&&e.y>2);for(let i of this.bubbles){let a=Math.exp(-1.6*t);if(i.vx*=a,i.vy=i.vy*a-(46+i.r*9)*(1-a),i.x+=(i.vx+9*Math.sin(i.left*7+i.r*5))*t,i.y+=i.vy*t*1.5,i.y<n-20||i.y>r+20)continue;let o=Math.min(1,i.left)*.75;e.strokeStyle=`rgba(206,236,252,${o})`,e.lineWidth=.9,e.fillStyle=`rgba(150,206,236,${o*.22})`,e.beginPath(),e.arc(i.x,i.y,i.r,0,B),e.fill(),e.stroke(),i.r>1.8&&(e.fillStyle=`rgba(255,255,255,${o})`,el(e,i.x-i.r*.35,i.y-i.r*.4,i.r*.22))}this.bits=this.bits.filter(e=>(e.left-=t)>0);for(let n of this.bits)n.vx*=Math.exp(-2*t),n.vy+=(46-n.vy)*(1-Math.exp(-2.4*t)),n.x+=n.vx*t,n.y+=n.vy*t,n.turn+=t*6,e.save(),e.translate(n.x,n.y),e.rotate(n.turn),e.globalAlpha=Math.min(1,n.left),e.fillStyle=`#ffd9a0`,el(e,0,-1.4,2.6),e.fillStyle=`#a9672a`,e.fillRect(-1,-1,2,6),e.restore()}marks(e){let t=this.model;if(t.phase===`dive`){e.textAlign=`center`,e.font=`600 ${15/this.zoom}px ${l}`;for(let n of _f){if(Math.abs(n.x-t.x)>1100)continue;let r=t.watching===n.id;if(!r&&!t.found.has(n.id))continue;let i=ep(n,t.t,this.spot),a=n.onBed?n.half[1]:0;if(r){let r=E(Math.max(n.half[0],n.half[1])*.8,46,120);e.lineWidth=4/this.zoom,e.strokeStyle=`rgba(255,255,255,.22)`,e.beginPath(),e.arc(i.x,i.y-a,r,0,B),e.stroke(),e.strokeStyle=`#ffd166`,e.beginPath(),e.arc(i.x,i.y-a,r,-Math.PI/2,-Math.PI/2+B*E(t.watched/tp.hold,0,1)),e.stroke()}else{let r=np(i.x,i.y-a,t.lampX,t.lampY,t.aim);if(r<.25)continue;let o=i.y-a+n.half[1]+22/this.zoom,s=this.w/2/this.zoom;if(Math.abs(i.x-this.camX)>s+n.half[0])continue;let c=Math.max(0,s-e.measureText(n.name).width/2-8/this.zoom),l=E(i.x,this.camX-c,this.camX+c);e.lineWidth=4/this.zoom,e.strokeStyle=`rgba(2,10,22,${.7*r})`,e.lineJoin=`round`,e.strokeText(n.name,l,o),e.fillStyle=`rgba(255,232,176,${r})`,e.fillText(n.name,l,o)}}}}},dm=e=>Math.abs(e)<.2?.2*Math.sign(e||1):e,fm=(e,t)=>3.4*Math.sin(e*.021+t*1.1)+1.8*Math.sin(e*.053-t*1.7);function pm(e,t,n,r,i){e.beginPath(),e.moveTo(t[0][0],i+60);for(let[n,r]of t)e.lineTo(n,Math.min(r,i+60));e.lineTo(Math.max(r+40,t[t.length-1][0]),i+60),e.lineTo(Math.min(n-30,t[0][0]),i+60),e.closePath()}function mm(e,t,n,r){e.beginPath();for(let i=t-10;i<=n+10;i+=12)e.lineTo(i,fm(i+30,r+.6)+1);e.lineTo(n+10,74),e.lineTo(t-10,74),e.closePath(),e.fillStyle=H(e,0,0,0,74,[[0,`rgba(58,164,200,.62)`],[.5,`rgba(44,150,192,.34)`],[1,`rgba(36,148,192,0)`]]),e.fill(),e.strokeStyle=`rgba(240,252,255,.85)`,e.lineWidth=2,e.beginPath();for(let i=t-10;i<=n+10;i+=12)e.lineTo(i,fm(i+30,r+.6)+1);e.stroke()}var hm=[90,300,510];function gm(e){for(let t of hm)e.fillStyle=H(e,t-9,0,t+9,0,[[0,`#8a6a4a`],[.4,`#c39a6d`],[1,`#5b4430`]]),e.fillRect(t-9,-60,18,62);e.fillStyle=H(e,0,-74,0,-54,[[0,`#d9b483`],[.4,`#a87c4f`],[1,`#5e432b`]]),e.fillRect(-20,-74,uf.pierX+20,18),e.strokeStyle=`rgba(60,38,20,.55)`,e.lineWidth=1.4;for(let t=0;t<uf.pierX;t+=26)e.beginPath(),e.moveTo(t,-74),e.lineTo(t,-57),e.stroke();e.strokeStyle=`#e8eef2`,e.lineWidth=3,e.beginPath(),e.moveTo(-20,-112),e.lineTo(uf.pierX-70,-112),e.moveTo(-20,-94),e.lineTo(uf.pierX-70,-94);for(let t=30;t<=uf.pierX-70;t+=92)e.moveTo(t,-114),e.lineTo(t,-74);e.stroke(),e.strokeStyle=`#f0b03c`,e.lineWidth=8,e.lineCap=`round`,e.beginPath(),e.moveTo(uf.pierX-26,-74),e.lineTo(uf.pierX-26,-150),e.quadraticCurveTo(uf.pierX-20,-186,uf.pierX+34,-184),e.stroke(),e.strokeStyle=`#4c5866`,e.lineWidth=2,e.beginPath(),e.moveTo(uf.pierX+34,-182),e.lineTo(uf.pierX+34,-124),e.stroke(),e.beginPath(),e.arc(uf.pierX+34,-117,7,-1.2,Math.PI),e.stroke()}function _m(e,t){for(let n of hm){let i=ff(n)+6;e.fillStyle=H(e,n-9,0,n+9,0,[[0,`#6f5a43`],[.4,`#a08765`],[1,`#43341f`]]),e.fillRect(n-9,0,18,i);let a=r(n);for(let t=0;t<26;t++)e.fillStyle=t%3?`rgba(210,206,186,.8)`:`rgba(96,132,84,.85)`,el(e,n-8+a()*16,6+a()*(i-10),1.4+a()*2.6);for(let r=0;r<4;r++)W(e,[[n-6+r*4,14+r*11],[n-12+r*6+3*Math.sin(t+r),26+r*11],[n-16+r*9+6*Math.sin(t+r),38+r*11]],4,1,`#5f7f43`)}}function eh(e,t,n){let i=r(t.seed),a=Math.sin(n*.9+t.x*.02);if(t.kind===`staghorn`){let[t,n]=i()<.5?[`#a5623d`,`#f0c088`]:[`#6f5aa0`,`#cdbcf0`];for(let r=0;r<9;r++){let a=-Math.PI/2+(r-4)*.2+(i()-.5)*.2,o=26+i()*20,s=[Math.cos(a)*o,Math.sin(a)*o],c=H(e,0,0,s[0],s[1],[[0,t],[.8,n],[1,`#fff4de`]]);W(e,[[(r-4)*2,2],[s[0]*.5,s[1]*.45],s],7,2.6,c);for(let t of[.45,.7]){let n=a+(i()<.5?-.7:.7);W(e,[[s[0]*t,s[1]*t],[s[0]*t+Math.cos(n)*12,s[1]*t+Math.sin(n)*13]],4.4,2,c)}}}else if(t.kind===`table`){e.fillStyle=`#5c4736`,e.fillRect(-5,-18,10,22),U(e,[[-46,-20],[-30,-27],[0,-30],[32,-27],[46,-20],[24,-15],[-22,-15]],!0),e.fillStyle=H(e,0,-30,0,-14,[[0,`#a9d19a`],[.4,`#5f9468`],[1,`#2c4a38`]]),e.fill(),e.fillStyle=`rgba(226,246,208,.7)`;for(let t=0;t<26;t++)el(e,-40+t*3.2,-24.5-4*Math.sin(t/26*Math.PI)+i()*2,1.4)}else if(t.kind===`brain`){e.beginPath(),e.ellipse(0,-8,25,20,0,0,B),e.fillStyle=gc(e,-7,-18,2,32,[[0,`#f0dc9a`],[.5,`#b89a50`],[1,`#574420`]]),e.fill(),e.save(),e.clip(),e.strokeStyle=`rgba(74,54,18,.6)`,e.lineWidth=1.7;for(let t=0;t<7;t++){e.beginPath();for(let n=-26;n<=26;n+=3)e.lineTo(n,-26+t*6+2.6*Math.sin(n*.55+t*2.2));e.stroke()}e.restore()}else if(t.kind===`fan`){e.save(),e.transform(1,0,a*.06,1,0,0),e.lineCap=`round`;let t=(n,r,a,o,s)=>{let[c,l]=[n+Math.cos(a)*o,r+Math.sin(a)*o];if(e.lineWidth=s,e.beginPath(),e.moveTo(n,r),e.lineTo(c,l),e.stroke(),!(o<6))for(let e of[-.42,.05,.46])t(c,l,a+e+(i()-.5)*.2,o*.7,Math.max(.8,s*.66))};e.strokeStyle=H(e,0,0,0,-56,[[0,`#7c2f58`],[1,`#ef86b0`]]),t(0,2,-Math.PI/2,16,4),e.restore()}else if(t.kind===`tubes`||t.kind===`sponge`){let n=t.kind===`tubes`?[`#f2c94c`,`#9c6a14`]:[`#d9b9a0`,`#6b4c3c`];for(let t=0;t<5;t++){let r=(t-2)*9,o=20+i()*26,s=(t-2)*3+a;W(e,[[r*.6,2],[r,-o*.5],[r+s,-o]],8,11,H(e,r-6,0,r+8,0,[[0,n[0]],[1,n[1]]])),e.fillStyle=`rgba(40,22,8,.85)`,e.beginPath(),e.ellipse(r+s,-o,4.4,1.9,0,0,B),e.fill()}}else if(t.kind===`glass`){W(e,[[0,2],[a,-20]],3,4,`#a9b4b8`),U(e,[[-6,-18],[-14,-36],[-12,-54],[12,-54],[14,-36],[6,-18]],!0),e.fillStyle=H(e,-14,0,14,0,[[0,`rgba(236,244,246,.9)`],[.6,`rgba(178,194,200,.8)`],[1,`rgba(110,126,134,.85)`]]),e.fill(),e.strokeStyle=`rgba(90,106,116,.5)`,e.lineWidth=.9;for(let t=-2;t<=2;t++)e.beginPath(),e.moveTo(t*2.2,-20),e.quadraticCurveTo(t*6,-36,t*5,-53),e.stroke();e.fillStyle=`rgba(50,62,72,.8)`,e.beginPath(),e.ellipse(0,-52.5,9.5,2.6,0,0,B),e.fill()}else if(t.kind===`pen`){let t=[a*7,-58];W(e,[[0,3],[a*2,-26],t],3.4,1.4,`#d07a5a`);for(let t=0;t<11;t++){let n=.36+t*.058,[r,i]=[a*7*n*n,-58*n],o=15*Math.sin(Math.PI*(.16+t*.075));for(let t of[-1,1])W(e,[[r,i],[r+t*o,i-7]],3,1,t<0?`#f0a27e`:`#b9603f`)}}else if(t.kind===`star`){for(let t=0;t<5;t++){let r=t*B/5+.3;W(e,[[0,-3],[Math.cos(r)*12,-3+Math.sin(r)*3+1.5*Math.sin(n+t)],[Math.cos(r+.2)*25,-2+Math.sin(r+.2)*5]],4,1,`#d98f6a`)}e.fillStyle=`#f0b48c`,e.beginPath(),e.ellipse(0,-4,6,3.6,0,0,B),e.fill()}}function th(){let e=2*tp.reach*Math.sin(tp.half*1.05),t=Math.round(240*e/tp.reach);return[[0,0,0],[255,236,188]].map((n,r)=>{let i=document.createElement(`canvas`);i.width=240,i.height=t;let a=i.getContext(`2d`),o=a.createImageData(240,t);for(let i=0;i<t;i++)for(let a=0;a<240;a++){let s=(a+.5)/240*tp.reach,c=np(s,((i+.5)/t-.5)*e,0,0,0),l=(i*240+a)*4;o.data.set(n,l),o.data[l+3]=255*(r?c*(.3+.7*Math.exp(-s/150)):Math.min(1,c*1.08))}return a.putImageData(o,0,0),i})}var nh=z({page:()=>ph}),rh=new Set,ih={up:`M12 19V5M5 12l7-7 7 7`,down:`M12 5v14M5 12l7 7 7-7`,left:`M19 12H5M12 5l-7 7 7 7`,right:`M5 12h14M12 5l7 7-7 7`},ah=Object.keys(ih),oh={ArrowUp:`up`,KeyW:`up`,ArrowDown:`down`,KeyS:`down`,ArrowLeft:`left`,KeyA:`left`,ArrowRight:`right`,KeyD:`right`},sh=`M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 0 2 0h13M9 7h6M9 11h6`,ch=[[0,0],[200,.17],[1e3,.44],[2e3,.72],[K.buckle,.82],[K.gauge,1]],lh=e=>`${(af(ch,e)*100).toFixed(2)}%`,uh=[`creak`,`groan`,`creeeak`,`crack`,`grrrind`],dh={sunlit:`Daylight reaches down here.`,twilight:`The daylight fades. Sweep your lamp to find what lives here.`,midnight:`No daylight reaches here. Only your lamp and some of the animals make light.`,abyss:``},fh=`The dive is speeded up, and the animals are not drawn to one scale. The depth gauge is right.`,ph={title:`The deep dive`,full:!0,render(e,t){let r=new op(rh),i=h(`canvas`,{class:`dive-view`,attrs:{role:`img`,"aria-label":`The sea from the side, with your small submarine in it`}}),a=n(),o=h(`strong`,{text:`0 m`}),s=h(`strong`,{text:md(0)}),c=h(`strong`,{text:``}),l=h(`div`,{class:`dive-dials`},h(`div`,{},h(`span`,{text:`Depth`}),o),h(`div`,{},h(`span`,{text:`Water pressure`}),s),h(`div`,{},h(`span`,{text:`Temperature`}),c)),u=h(`i`,{class:`dive-needle`}),f=(e,t,n=``)=>{let r=h(`span`,{class:`dive-tick ${n}`,text:t});return r.style.top=lh(e),r},p=(e,t,n)=>{let r=h(`b`,{class:n});return r.style.top=lh(e),r.style.height=`calc(${lh(t)} - ${lh(e)})`,r},m=h(`div`,{class:`dive-gauge`,attrs:{"aria-hidden":`true`}},h(`div`,{class:`dive-bar`},p(0,K.design,`is-green`),p(K.design,K.buckle,`is-amber`),p(K.buckle,K.gauge,`is-red`),u),f(0,`0 m`),f(85,`Sunlit zone`,`is-zone`),f(200,`200 m`),f(560,`Twilight zone`,`is-zone`),f(1e3,`1000 m`),f(1460,`Midnight zone`,`is-zone`),f(K.design,`${K.design} m, the hull’s limit`,`is-limit`),f(K.gauge,`The abyss begins at 4000\xA0m`,`is-zone is-last`)),g=h(`div`,{class:`dive-warn`,attrs:{role:`status`,"aria-live":`assertive`}}),_=h(`div`,{class:`dive-zone`,attrs:{role:`status`,"aria-live":`polite`}}),v=h(`div`,{class:`dive-help`},h(`p`,{text:a?`Drag anywhere to steer, or hold the arrows. The lamp points where you drag.`:`Steer with the arrow keys or W A S D, or hold the mouse button and drag. The lamp follows the mouse.`}),h(`p`,{text:`Keep an animal in the light for one second to write it in your logbook.`}),h(`p`,{class:`dive-small`,text:fh})),y=h(`span`,{}),b=h(`button`,{class:`vsc-btn dive-book-btn`,attrs:{type:`button`,"data-test":`dive-logbook`},on:{click:()=>pe(!0)}},V(sh,22),y),x=h(`div`,{class:`dive-card`,attrs:{role:`status`,"aria-live":`polite`,hidden:!0}}),S=h(`div`,{class:`dive-strip`},b,x),C=h(`div`,{class:`dive-book`,attrs:{hidden:!0,role:`dialog`,"aria-label":`Logbook`}}),w=h(`button`,{class:`vsc-btn is-primary dive-out`,text:`Climb out`,attrs:{type:`button`,"data-test":`dive-out`},on:{click:()=>me()}}),T=new Set,D=h(`div`,{class:`dive-pad`,attrs:{hidden:!a}});for(let e of ah){let t=h(`button`,{class:`dive-arrow is-${e}`,attrs:{type:`button`,"aria-label":`Go ${e}`,"data-test":`dive-${e}`}},V(ih[e],26)),n=n=>{n.preventDefault(),n.stopPropagation(),t.setPointerCapture(n.pointerId),T.add(`pad ${e}`)},r=()=>T.delete(`pad ${e}`);t.addEventListener(`pointerdown`,n);for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])t.addEventListener(e,r);t.addEventListener(`contextmenu`,e=>e.preventDefault()),D.append(t)}let O=h(`div`,{class:`dive`},i,m,h(`div`,{class:`dive-top`},l,g,_),v,w,D,S,C);Object.assign(O,{dive:r}),d(e,O);let k=new um(i,r,t.reducedMotion),A=()=>k.resize(O.clientWidth,O.clientHeight),j=new ResizeObserver(A);j.observe(O),A();let M={x:0,y:0,down:!1,id:-1,moved:-10,mouse:!1},N=0,P=e=>{let t=i.getBoundingClientRect();M.x=e.clientX-t.left,M.y=e.clientY-t.top,M.moved=N,M.mouse=e.pointerType===`mouse`};i.addEventListener(`pointerdown`,e=>{M.down||(P(e),M.down=!0,M.id=e.pointerId,i.setPointerCapture(e.pointerId),e.pointerType!==`mouse`&&(D.hidden=!1),e.preventDefault())}),i.addEventListener(`pointermove`,e=>{M.down&&e.pointerId!==M.id||P(e)});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])i.addEventListener(e,e=>{e.pointerId===M.id&&([M.down,M.id]=[!1,-1])});i.addEventListener(`contextmenu`,e=>e.preventDefault());let F=e=>{let t=oh[e.code];if(e.type===`keyup`)return void T.delete(e.code);e.ctrlKey||e.metaKey||e.altKey||(C.hidden?t?(T.add(e.code),e.preventDefault(),e.stopPropagation()):e.code===`KeyL`&&!e.repeat?pe(!0):e.code===`KeyE`&&!e.repeat&&!w.hidden&&me():e.code===`KeyL`&&pe(!1))},ee=()=>{T.clear(),M.down=!1};addEventListener(`keydown`,F,!0),addEventListener(`keyup`,F,!0),addEventListener(`blur`,ee);let I={x:0,y:0,aim:null},te=()=>{let e=e=>T.has(`pad ${e}`)||Object.keys(oh).some(t=>oh[t]===e&&T.has(t))?1:0;I.x=e(`right`)-e(`left`),I.y=e(`down`)-e(`up`),I.aim=null;let[t,n]=k.toWorld(M.x,M.y),i=t-r.x,a=n-r.y,o=Math.hypot(i,a);if(M.down&&!I.x&&!I.y&&o>12){let e=E((o-12)/110,0,1);I.x=i/o*e,I.y=a/o*e}let s=T.size>0;return o>34&&(M.down||M.mouse&&N-M.moved<(s?1.2:30))&&(I.aim=Math.atan2(n-r.lampY,t-r.x)),I},L=null,R=0,ne=e=>{if(r.phase!==`dive`||!C.hidden)return re();L??={hum:t.voice(`sine`,58),groan:t.voice(`sawtooth`,70),rush:t.voice(`noise`,260)},R=Math.max(0,R-e*1.7);let n=hf(r.depth),i=Math.hypot(r.vx,r.vy)/260;L.hum.set(.05+.09*i,54+26*i),L.groan.set(R*(.05+.24*n)*(.6+.4*Math.sin(N*47)),58+46*n+30*R*Math.sin(N*9)),L.rush.set(.03*i+.16*n,220+500*n)},re=()=>{L&&=(L.hum.stop(),L.groan.stop(),L.rush.stop(),null)},ie=0,ae=0,oe=0,se=0,z=!1,B=(e,t,n=1/0)=>{g.textContent=e,g.dataset.tone=t,ie=n},ce={zone(){let e=tf(r.depth);d(_,h(`strong`,{text:`${e.name}, ${e.from} to ${e.to} m`}),h(`span`,{text:dh[e.id]})),ae=6,t.sound(`whoosh`)},near(){B(`This submarine is built for ${K.design} m. You are close to that.`,`amber`,6),t.sound(`ping`)},limit(){B(`Deeper than ${K.design} m. The water is bending the hull inwards. Go up.`,`amber`),t.sound(`wrong`),k.jolt(.6)},buckle(){B(`The hull is buckling. Go up now.`,`red`),t.sound(`wrong`),k.jolt(1)},eased(){r.depth>=K.design?B(`Still deeper than ${K.design} m. Go up.`,`amber`):ie===1/0&&B(`The hull holds again. The dents stay.`,`calm`,5)},creak(){R=1,k.word(uh[se++%uh.length]),k.jolt(.35+hf(r.depth)*.6)},rivet(){k.rivet(r.x+(se%2?-22:14),r.y-14),t.sound(`tick`),k.word(`ping`)},caught(){t.sound(`thud`),k.jolt(.8),B(`A fish is caught in the bent rail. The hull is bending. Go up.`,r.depth>=K.buckle?`red`:`amber`)},burst(){t.sound(`pop`),k.pop(r.x-14*r.face,r.y-40),B(`The fish’s swim bladder has burst.`,`calm`,30)},surface(){t.sound(`splash`),k.puff(r.x,14,20,50,.6)},found(){let e=r.last;rh.add(e.id),t.sound(`find`),de(e)},full(){t.did(`dive-logbook`)},crush(){re(),t.did(`dive-imploded`),t.sound(`thud`),k.jolt(1.6),g.textContent=``,v.hidden=!0,O.classList.add(`is-crushed`)},over(){{let e=h(`button`,{class:`vsc-btn is-primary`,text:`Start again at the gate`,attrs:{type:`button`,"data-test":`dive-again`},on:{click:he}});O.append(h(`div`,{class:`dive-over`,attrs:{role:`alertdialog`,"aria-label":`Game over`}},h(`h2`,{text:`Game over`}),h(`p`,{text:sp()}),e)),e.focus({preventScroll:!0})}}},le=(e,t,n)=>{let r=h(`canvas`,{attrs:{"aria-hidden":`true`}}),i=Math.min(2,devicePixelRatio||1);r.width=t*i,r.height=n*i,r.style.width=`${t}px`,r.style.height=`${n}px`;let a=r.getContext(`2d`);return a.scale(i,i),ud(a,e,t,n),r},ue=e=>`Found at about ${e.depth} m`,de=e=>{d(x,le(e.id,112,64),h(`div`,{},h(`strong`,{text:e.name}),h(`span`,{class:`dive-at`,text:ue(e)}),h(`p`,{text:e.line}))),x.hidden=!1,oe=11,fe()},fe=()=>{y.textContent=`Logbook ${r.found.size} of ${_f.length}`,b.setAttribute(`aria-label`,`Open the logbook. ${r.found.size} of ${_f.length} animals found.`)};function pe(e){if(r.phase!==`dive`)return;if(ee(),C.hidden=!e,!e){b.focus({preventScroll:!0});return}re(),t.sound(`open`);let n=h(`button`,{class:`vsc-btn is-primary`,text:`Back to the dive`,attrs:{type:`button`,"data-test":`dive-book-close`},on:{click:()=>pe(!1)}});d(C,h(`div`,{class:`dive-book-head`},h(`h3`,{text:`Logbook: ${r.found.size} of ${_f.length} animals`}),n),h(`ol`,{},..._f.map(e=>{if(r.found.has(e.id))return h(`li`,{},le(e.id,132,76),h(`div`,{},h(`strong`,{text:e.name}),h(`span`,{class:`dive-at`,text:`${ue(e)}, ${e.size}`}),h(`p`,{text:e.line})));let t=ef.find(t=>e.depth<t.to);return h(`li`,{class:`is-blank`},h(`div`,{class:`dive-blank`,text:`?`}),h(`div`,{},h(`strong`,{text:`Not found yet`}),h(`span`,{class:`dive-at`,text:e.onBed?`${t.name}, on the seabed`:t.name})))})),h(`p`,{class:`dive-scale`,text:fh})),n.focus({preventScroll:!0})}function me(){!z&&r.atSurface&&(z=!0,r.deepest>=200&&t.did(`dive-surfaced`),t.close())}function he(){z||(z=!0,t.respawn())}let ge=0,_e=performance.now(),et=``;fe();let tt=e=>{ge=requestAnimationFrame(tt);let t=Math.min(.1,Math.max(0,(e-_e)/1e3));if(_e=e,!C.hidden)return;N+=t,r.update(t,te());for(let e of r.events)ce[e]?.();ne(t),k.draw(t);let n=r.phase===`dive`?r.depth:K.crush,i=`${Math.round(n)}`;i!==et&&(et=i,o.textContent=`${i} m`,s.textContent=md(fd(Math.round(n))),c.textContent=`about ${Math.round(_d(n))} °C`,u.style.top=lh(Math.min(n,K.gauge)),O.dataset.strain=mf(n)),g.classList.toggle(`is-on`,!!g.textContent&&(ie-=t)>0),_.classList.toggle(`is-on`,(ae-=t)>0&&!g.classList.contains(`is-on`)),!x.hidden&&(oe-=t)<=0&&(x.hidden=!0),v.classList.toggle(`is-off`,r.deepest>25||!x.hidden);let a=r.atSurface&&(r.fish!==`burst`||r.fishClock>1.4);w.hidden===a&&(w.hidden=!a)};return w.hidden=!1,ge=requestAnimationFrame(tt),()=>{cancelAnimationFrame(ge),re(),j.disconnect(),removeEventListener(`keydown`,F,!0),removeEventListener(`keyup`,F,!0),removeEventListener(`blur`,ee),r.phase!==`dive`&&!z?setTimeout(()=>t.respawn(),0):r.phase===`dive`&&r.fish===`burst`&&(t.did(`dive-trapped-fish`),t.fetch({npc:cp.npc,path:cp.path,lines:cp.lines,done:()=>t.open(`deep-dive-why`)}))}}},mh=`Ask a registered TCM physician or a doctor before taking any herb.`,hh=[{id:`ginseng`,name:`Ginseng`,zh:`人参`,pinyin:`rén shēn`,latin:`Panax ginseng`,part:`dried root`,tradition:`Used to restore qi, the body's vital energy in this tradition, in people who are weak or worn out.`,science:`Trials have not shown that it improves performance in sport. Results on blood sugar disagree with each other.`,care:`Trouble sleeping is the most common side effect. Studies disagree on whether it changes how the blood thinner warfarin works. It may lower blood sugar too far in people who take medicine for diabetes. Some experts advise against it for children and for women who are pregnant or breastfeeding.`,source:`US National Center for Complementary and Integrative Health (NCCIH), Asian ginseng`},{id:`goji`,name:`Goji berry or wolfberry`,short:`Goji berry`,zh:`枸杞子`,pinyin:`gǒu qǐ zǐ`,latin:`Lycium barbarum`,part:`dried ripe fruit`,tradition:`Said to brighten the eyes. Also dropped into soups and teas.`,science:`The berries hold zeaxanthin, a yellow pigment that the retina also contains. In a trial of only 27 people, those who ate a handful five times a week for 90 days had more of these pigments in the eye. Whether that protects sight is not yet known.`,care:`There are reports of bleeding in people who took it together with the blood thinner warfarin.`,source:`Li and others, Nutrients 2021 · case reports of warfarin and goji`},{id:`astragalus`,name:`Astragalus`,zh:`黄芪`,pinyin:`huáng qí`,latin:`Astragalus mongholicus`,part:`dried root, sliced`,tradition:`Used to strengthen qi and to protect a tired person against illness.`,science:`There is not enough reliable evidence to say whether it helps with any illness.`,care:`It may work against medicines that hold back the immune system.`,source:`NCCIH, Astragalus`},{id:`danggui`,name:`Dang gui`,zh:`当归`,pinyin:`dāng guī`,latin:`Angelica sinensis`,part:`dried root, sliced`,tradition:`The best-known herb for "nourishing the blood", often used for period problems and cooked in soups.`,science:`In a trial with 71 women over 24 weeks, it did no better than a dummy capsule against the symptoms of menopause. Good trials of its other uses are few.`,care:`It raises the risk of bleeding with blood thinners such as warfarin. Women who are pregnant or breastfeeding should avoid it.`,source:`Hirata and others, Fertility and Sterility 1997 · Memorial Sloan Kettering Cancer Center (MSKCC), Dong quai`},{id:`chrysanthemum`,name:`Chrysanthemum`,short:`Chrysan­themum`,zh:`菊花`,pinyin:`jú huā`,latin:`Chrysanthemum morifolium`,part:`dried flower heads`,tradition:`Drunk as a tea to "clear heat", and for sore, tired eyes.`,science:`Very little of the research has been done with people, so nobody can say yet whether the tea treats anything. Unlike tea from the tea plant, it has no caffeine.`,care:`People who are allergic to ragweed or daisies can react to it.`,source:`MSKCC, Chrysanthemum`},{id:`liquorice`,name:`Liquorice root`,short:`Liquorice`,zh:`甘草`,pinyin:`gān cǎo`,latin:`Glycyrrhiza uralensis`,part:`dried root, sliced`,tradition:`Goes into almost half of all recipes, to bring the other herbs into harmony and soften their taste. Also used for coughs and sore throats.`,science:`Its sweetness comes from glycyrrhizin, which is many times sweeter than sugar. There is not enough evidence that it treats any illness.`,care:`Eating a lot for weeks can raise blood pressure and lower the potassium in the blood, which can upset the heartbeat. People with high blood pressure, heart or kidney problems, and pregnant women, should avoid it.`,source:`NCCIH, Licorice root · Wang and others, Journal of Ethnopharmacology 2013`},{id:`chenpi`,name:`Dried tangerine peel`,short:`Tangerine peel`,zh:`陈皮`,pinyin:`chén pí`,latin:`Citrus reticulata`,part:`dried peel of the ripe fruit`,tradition:`Used for a bloated stomach and for coughs with phlegm. The older the peel, the more it is prized.`,science:`The peel holds fragrant oils and compounds called flavonoids. Most of the studies so far are on cells and animals, not on people.`,source:`Reviews of Citri Reticulatae Pericarpium, 2024`},{id:`dates`,name:`Red date or jujube`,short:`Red date`,zh:`红枣`,pinyin:`hóng zǎo`,latin:`Ziziphus jujuba`,part:`dried ripe fruit`,tradition:`Used to nourish the blood and to strengthen the stomach, and to sweeten soups and teas.`,science:`A fresh jujube is rich in vitamin C, but drying in the sun destroys most of it. Few studies have tested red dates as a medicine in people.`,source:`Reviews of Ziziphus jujuba, 2017 and 2020 · HortScience studies of vitamin C in jujube`},{id:`reishi`,name:`Reishi`,zh:`灵芝`,pinyin:`líng zhī`,latin:`Ganoderma lucidum`,part:`cap and stalk of a fungus`,tradition:`A sign of good fortune and long life in old Chinese stories. Used to calm the mind.`,science:`Not a plant but a fungus that grows on wood. One review of trials found no good evidence that it lowers blood sugar, blood pressure or cholesterol in people with type 2 diabetes. Another found too little evidence to use it as a main treatment for cancer.`,care:`It can raise the risk of bleeding with blood thinners, and there are reports of liver damage from the powder.`,source:`Cochrane reviews of 2015 and 2016, Ganoderma lucidum · MSKCC, Reishi mushroom`},{id:`honeysuckle`,name:`Honeysuckle`,zh:`金银花`,pinyin:`jīn yín huā`,latin:`Lonicera japonica`,part:`dried flower buds`,tradition:`Used to "clear heat" in fevers and sore throats.`,science:`Its Chinese name means gold and silver flower, because the flowers open white and turn yellow. The trials with people have been small, so its effects are still uncertain.`,source:`National Parks Board (NParks) Flora and Fauna Web · Frontiers in Pharmacology 2021`},{id:`qinghao`,name:`Sweet wormwood`,zh:`青蒿`,pinyin:`qīng hāo`,latin:`Artemisia annua`,part:`dried stems and leaves`,tradition:`In the 4th century Ge Hong wrote down a recipe for fevers: soak a handful in water, wring it out and drink the juice.`,science:`That line gave Tu Youyou the idea of extracting it without high heat. Her team found artemisinin, now a key part of the medicines against malaria. She shared the Nobel Prize in 2015.`,care:`The tea is not a cure for malaria. The World Health Organization advises against it, because its dose is often too low to kill all the parasites, and that can also help them to become resistant.`,source:`Nobel Prize 2015 · World Health Organization 2019, Non-pharmaceutical forms of Artemisia`},{id:`cordyceps`,name:`Cordyceps`,zh:`冬虫夏草`,pinyin:`dōng chóng xià cǎo`,latin:`Ophiocordyceps sinensis`,part:`the fungus and the caterpillar it grew in`,tradition:`The Chinese name means winter worm, summer grass. Used to strengthen the lungs and kidneys.`,science:`A fungus that grows out of a moth caterpillar in the soil of the high Himalaya and Tibet. There is not enough evidence that it treats any illness. So many are dug up that the species is listed as vulnerable.`,care:`It may add to the effect of blood thinners and of medicines for diabetes.`,source:`IUCN Red List 2020 · MSKCC, Cordyceps`},{id:`poria`,name:`Poria`,zh:`茯苓`,pinyin:`fú líng`,latin:`Wolfiporia cocos`,part:`the dried lump of the fungus, cut into cubes`,tradition:`Used to "drain dampness", for the digestion and to calm the mind.`,science:`A fungus that grows underground on the roots of pine trees. There are many studies in the laboratory, but not enough good trials with people.`,source:`Ríos, Planta Medica 2011 · review of Poria cocos, 2020`},{id:`shanyao`,name:`Chinese yam`,zh:`山药`,pinyin:`shān yào`,latin:`Dioscorea polystachya`,part:`dried tuber, sliced`,tradition:`Used as a gentle tonic for people who are weak, and cooked as a vegetable.`,science:`A starchy food, and one of the few yams that can be eaten raw. Tiny needle-shaped crystals under its skin can make your hands itch while you peel it.`,source:`Review of Chinese yam, 2020 · Journal of Home Economics of Japan, on its crystals`},{id:`huanglian`,name:`Huang lian`,zh:`黄连`,pinyin:`huáng lián`,latin:`Coptis chinensis`,part:`dried rhizome`,tradition:`Famous for its bitterness. Used to "clear heat", above all for upset stomachs and diarrhoea.`,science:`Its yellow colour and much of its bitter taste come from berberine, a compound that scientists are still testing.`,care:`Singapore banned it in 1978 because of jaundice in newborn babies, and has allowed it again since 2016 with warnings. It is not for babies, for women who are pregnant or breastfeeding, or for people with G6PD deficiency.`,source:`Health Sciences Authority (HSA), Singapore, 2016`},{id:`mahuang`,name:`Ma huang`,zh:`麻黄`,pinyin:`má huáng`,latin:`Ephedra sinica`,part:`dried green stems`,tradition:`Used for colds, coughs and wheezing.`,science:`It contains ephedrine, which opens the airways, and pseudoephedrine, which is used in some medicines for a blocked nose.`,care:`It also makes the heart work harder. In 2004 the USA banned it from food supplements after heart attacks and strokes.`,source:`NCCIH, Ephedra · review of Ephedrae Herba, Molecules 2023`}],gh=[{id:`basil`,name:`Basil`,latin:`Ocimum basilicum`,part:`leaves`,kitchen:`Pesto, pizza and tomato salads.`,science:`The smell is kept in tiny oil glands on the leaf. Rub a leaf and the glands break open.`,source:`Gang and others, Plant Physiology 2001, on the oil glands of basil`},{id:`thai-basil`,name:`Thai basil`,latin:`Ocimum basilicum var. thyrsiflora`,part:`leaves`,kitchen:`Green curry and three-cup chicken.`,science:`The same species as sweet basil. Its aniseed smell comes mostly from a compound called estragole.`,source:`Molecules 2018, on the oils of basil varieties`},{id:`mint`,name:`Mint`,latin:`Mentha species`,part:`leaves`,kitchen:`Teas, salads and chutney.`,science:`Menthol, found in peppermint, switches on the same nerve sensor as cold does. Your mouth feels cool, but its temperature has not dropped.`,source:`Nobel Prize 2021, on the receptor TRPM8`},{id:`coriander`,name:`Coriander`,latin:`Coriandrum sativum`,part:`leaves, stems, roots and seeds`,kitchen:`Scattered over porridge, soups and satay beef.`,science:`To some people it tastes of soap. A small part of the reason is in their genes, near a gene for a smell receptor.`,source:`Eriksson and others, Flavour 2012, with 14 604 people`},{id:`lemongrass`,name:`Lemongrass`,latin:`Cymbopogon citratus`,part:`the pale lower stem`,kitchen:`Tom yam soup, rendang and laksa paste.`,science:`A true grass. It smells of lemon because both hold the same fragrant compound, citral.`,source:`Studies of the oil of Cymbopogon citratus`},{id:`ginger`,name:`Ginger`,latin:`Zingiber officinale`,part:`rhizome, a stem that grows underground`,kitchen:`Steamed fish, chicken rice and ginger tea.`,science:`Drying or heating changes its hot-tasting gingerol into shogaol. That is one reason why dried ginger tastes different from fresh ginger.`,source:`Review of gingerols and shogaols, 2018`},{id:`turmeric`,name:`Turmeric`,latin:`Curcuma longa`,part:`rhizome, a stem that grows underground`,kitchen:`Curry powder and yellow rice.`,science:`Its yellow dye, curcumin, turns red-brown in an alkali. A turmeric stain that meets soap can do the same.`,source:`Royal Society of Chemistry, Analyst 2025, on curcumin and pH`},{id:`curry-leaf`,name:`Curry leaf`,latin:`Murraya koenigii`,part:`leaves`,kitchen:`Fried in hot oil at the start of dhal and fish head curry.`,science:`It belongs to the same family as oranges and limes. Curry powder is a mixture of other spices and is not made from this tree.`,source:`NParks Flora and Fauna Web`},{id:`laksa-leaf`,name:`Laksa leaf`,latin:`Persicaria odorata`,part:`leaves`,kitchen:`Shredded over a bowl of laksa.`,science:`Some call it Vietnamese mint, but it is not a mint. It belongs to the family of buckwheat.`,source:`NParks Flora and Fauna Web`},{id:`spring-onion`,name:`Spring onion`,latin:`Allium fistulosum`,part:`leaves and white stem`,kitchen:`Chopped over almost anything.`,science:`The onion smell is not there until you cut. Broken cells let an enzyme meet sulfur compounds, and the smell is made on the spot.`,source:`Review of Allium sulfur compounds, 2015`},{id:`chilli`,name:`Chilli`,latin:`Capsicum annuum`,part:`fruit`,kitchen:`Sambal, curries and chilli crab.`,science:`Capsaicin switches on the nerve sensor for heat, so your mouth feels burnt when nothing is hot. Birds do not feel it, and they spread the seeds.`,source:`Nobel Prize 2021, on the receptor TRPV1 · Tewksbury and Nabhan, Nature 2001`},{id:`rosemary`,name:`Rosemary`,latin:`Salvia rosmarinus`,part:`leaves`,kitchen:`Roast chicken, lamb and potatoes.`,science:`It comes from the dry coasts of the Mediterranean. Its narrow leaves, rolled under at the edges, lose little water.`,source:`Royal Horticultural Society`},{id:`pandan`,name:`Pandan`,latin:`Pandanus amaryllifolius`,part:`leaves`,kitchen:`Kaya, chiffon cake and coconut rice.`,science:`Its main scent is the same compound that gives jasmine rice and basmati rice their smell.`,source:`Studies of 2-acetyl-1-pyrroline in pandan and rice`},{id:`butterfly-pea`,name:`Butterfly pea`,latin:`Clitoria ternatea`,part:`flowers`,kitchen:`Blue rice for nasi kerabu, and blue kueh.`,science:`Its blue pigments, called anthocyanins, turn purple and then pink in an acid. Try it at the indicator bench in the herb garden.`,source:`University of Florida, Butterfly pea`}],_h=5,eg=new Set;function tg(e,t){return{title:e,wide:!0,render:(e,n)=>rg(e,n,t)}}var ng=(e,t,n=``)=>h(`div`,{class:`th-fact ${n}`},h(`h4`,{text:e}),h(`p`,{text:t}));function rg(e,t,n){let r=n,i=[`cabinet`,`kitchen`].map(e=>h(`button`,{text:e===`cabinet`?`Wall of drawers`:`Kitchen herbs`,attrs:{type:`button`,"data-test":`herbs-${e}`},on:{click:()=>b(e)}})),a=h(`p`,{class:`th-count vsc-muted`,attrs:{"aria-live":`polite`}}),o=h(`div`,{class:`th-shelf`,attrs:{role:`group`}}),s=h(`article`,{class:`th-card`,attrs:{"aria-live":`polite`,tabindex:0}}),c=h(`div`,{class:`th`},h(`div`,{class:`th-top`},h(`div`,{class:`vsc-seg`,attrs:{role:`group`,"aria-label":`Which herbs`}},...i),a),h(`div`,{class:`th-main`},o,s));e.append(c);let l=new Map;function u(e){let t=dt(e,380,190);return t.className=`th-pic`,t.setAttribute(`role`,`img`),t}function f(e){for(let[t,n]of l){let r=t===e&&n.getAttribute(`aria-pressed`)!==`true`;n.setAttribute(`aria-pressed`,String(r)),n.style.removeProperty(`--pull`)}let n=l.get(e),i=n?.getAttribute(`aria-pressed`)===`true`;if(t.sound(i?`open`:`close`),!i)return r===`cabinet`?_():v();if(r===`cabinet`){let r=eg.size;eg.add(e),n?.classList.add(`was-open`),n&&function(e){let t=e.offsetTop+e.offsetHeight*1.65-(o.scrollTop+o.clientHeight),n=e.offsetTop-8-o.scrollTop;n<0?o.scrollTop+=n:t>0&&(o.scrollTop+=Math.min(t,n))}(n),r<_h&&eg.size>=_h&&t.did(`tcm-saw-drawers`),p(),m(hh.find(t=>t.id===e))}else g(gh.find(t=>t.id===e));s.scrollTop=0}function p(){a.textContent=r===`cabinet`?`${eg.size} of ${hh.length} drawers opened`:`${gh.length} herbs from the kitchen`}function m(e){d(s,h(`div`,{class:`th-pic-box is-drawer`},u(e.id)),h(`h3`,{class:`th-name vsc-display`},h(`span`,{text:e.name}),h(`span`,{class:`th-zh`,text:e.zh,attrs:{lang:`zh`}})),h(`p`,{class:`th-latin`},h(`span`,{text:e.pinyin}),` · `,h(`i`,{text:e.latin,attrs:{lang:`la`}}),` · ${e.part}`),ng(`In Chinese medicine`,e.tradition,`is-tradition`),ng(`What science has found`,e.science,`is-science`),e.care?ng(`Take care`,e.care,`is-care`):null,h(`p`,{class:`th-advice`,text:mh}),h(`p`,{class:`th-source`,text:`Source: ${e.source}.`}))}function g(e){d(s,h(`div`,{class:`th-pic-box`},u(e.id)),h(`h3`,{class:`th-name vsc-display`},h(`span`,{text:e.name})),h(`p`,{class:`th-latin`},h(`i`,{text:e.latin,attrs:{lang:`la`}})),ng(`The part we eat`,`${e.part[0].toUpperCase()}${e.part.slice(1)}.`),ng(`In the kitchen`,e.kitchen,`is-tradition`),ng(`Science`,e.science,`is-science`),h(`p`,{class:`th-source`,text:`Source: ${e.source}.`}))}function _(){d(s,h(`h3`,{class:`th-name vsc-display`,text:`Slide a drawer open`}),h(`p`,{text:`A medicine shop keeps hundreds of dried herbs in a wall of small drawers, and the people who work there know each one by heart. Here are sixteen well-known ones.`}),h(`p`,{text:`Every card keeps two things apart: what the tradition says, and what tests have shown.`}),h(`p`,{class:`th-advice`,text:mh}))}function v(){d(s,h(`h3`,{class:`th-name vsc-display`,text:`Pick a herb`}),h(`p`,{text:`These grow in pots and beds in the herb garden outside. Each one ends up in somebody's dinner, and each one has a piece of science in it.`}))}function y(e,t){let n=0,r=!1,i=!1;e.addEventListener(`pointerdown`,t=>{t.pointerType!==`touch`&&t.button===0&&(i=!0,r=!1,n=t.clientY,e.setPointerCapture(t.pointerId))}),e.addEventListener(`pointermove`,t=>{if(!i)return;let a=t.clientY-n;if(Math.abs(a)>5&&(r=!0),!r)return;let o=+(e.getAttribute(`aria-pressed`)===`true`);e.classList.add(`is-held`),e.style.setProperty(`--pull`,String(Math.max(0,Math.min(1,o+a/(e.offsetHeight*.55)))))});let a=()=>{if(!i||(i=!1,e.classList.remove(`is-held`),!r))return;let n=Number(e.style.getPropertyValue(`--pull`)||0),a=e.getAttribute(`aria-pressed`)===`true`;n>.4!==a&&f(t),e.style.removeProperty(`--pull`)};e.addEventListener(`pointerup`,a),e.addEventListener(`pointercancel`,a),e.addEventListener(`click`,()=>{r?r=!1:f(t)})}function b(e){r=e,i.forEach((e,t)=>e.setAttribute(`aria-pressed`,String(t===0==(r===`cabinet`)))),o.className=`th-shelf is-${r}`,o.setAttribute(`aria-label`,r===`cabinet`?`The wall of drawers`:`Kitchen herbs`),l.clear(),r===`cabinet`?(d(o,...hh.map(e=>{let t=h(`button`,{class:`th-drawer${eg.has(e.id)?` was-open`:``}`,attrs:{type:`button`,"aria-pressed":`false`,"data-test":`drawer-${e.id}`,"aria-label":`${e.name}, ${e.zh}`}},h(`span`,{class:`th-well`},dt(e.id,170,74)),h(`span`,{class:`th-front`},h(`span`,{class:`th-label`},h(`b`,{text:e.zh,attrs:{lang:`zh`}}),h(`span`,{text:e.short??e.name})),h(`i`,{class:`th-pull`})));return y(t,e.id),l.set(e.id,t),t})),_()):(d(o,...gh.map(e=>{let t=h(`button`,{class:`th-pot`,attrs:{type:`button`,"aria-pressed":`false`,"data-test":`kitchen-${e.id}`},on:{click:()=>f(e.id)}},dt(e.id,150,104),h(`span`,{text:e.name}));return l.set(e.id,t),t})),v()),o.scrollTop=0,p()}b(r)}var ig=z({page:()=>ag}),ag=tg(`Herbs`,`kitchen`),og=Math.PI/180,sg=(e,t)=>e<t?`${e}-${t}`:`${t}-${e}`;function cg(e,t){let n=0,r=1/0;for(let i=0;i<M.length;i+=4){let a=((M[i]/100-e+540)%360+360)%360-180,o=Math.hypot(a*Math.cos(t*og),M[i+1]/100-t);o<r&&([r,n]=[o,i/4])}return n}var lg=new Map;function ug(e){let t=lg.get(e);if(!t){let n=new Set;t=[];for(let r of P[e])for(let e=2;e<r.length;e+=2){let[i,a]=[cg(r[e-2]/10,r[e-1]/10),cg(r[e]/10,r[e+1]/10)];i===a||n.has(sg(i,a))||(n.add(sg(i,a)),t.push([i,a]))}lg.set(e,t)}return t}var dg=(e,t)=>[Math.cos(t*og)*Math.cos(e*og),Math.cos(t*og)*Math.sin(e*og),Math.sin(t*og)],fg=e=>[M[e*4]/100,M[e*4+1]/100];function pg(e,t,n,r=0){let i=[],a=2*Math.tan(n*og/2),[o,s]=[Math.sin(r*og),Math.cos(r*og)],[c,l]=[Math.sin(t*og),Math.cos(t*og)];for(let t=0;t<M.length/4;t++){let[n,r]=fg(t),[u,d,f,p]=[Math.sin(r*og),Math.cos(r*og),Math.sin((n-e)*og),Math.cos((n-e)*og)],m=c*u+l*d*p;if(m<.1)continue;let h=2/(1+m)/a,g=-d*f*h,_=-(l*u-c*d*p)*h;Math.abs(g)>2.4||Math.abs(_)>2.4||i.push({x:g*s-_*o,y:g*o+_*s,mag:M[t*4+2]/100,tint:M[t*4+3]/100,id:t})}return i}function mg(e,t=0){let n=ug(e),r=[...new Set(n.flat())].map(e=>dg(...fg(e))),i=[0,0],a=2;for(let e=0;e<r.length;e++)for(let t=0;t<e;t++){let n=r[e][0]*r[t][0]+r[e][1]*r[t][1]+r[e][2]*r[t][2];n<a&&([a,i]=[n,[e,t]])}let o=[0,1,2].map(e=>r[i[0]][e]+r[i[1]][e]),s=Math.hypot(...o),c=(Math.atan2(o[1],o[0])/og+360)%360,l=Math.asin(o[2]/s)/og,u=Math.max(...r.map(e=>Math.acos(Math.min(1,(e[0]*o[0]+e[1]*o[1]+e[2]*o[2])/s))))/og;return{stars:pg(c,l,Math.max(u/.72,14),t),lines:n}}var hg={Ori:[`Orion`,`the Hunter`],Cru:[`Crux`,`the Southern Cross`],Sco:[`Scorpius`,`the Scorpion`],Leo:[`Leo`,`the Lion`],UMa:[`Ursa Major`,`the Great Bear`],Tau:[`Taurus`,`the Bull`],Cyg:[`Cygnus`,`the Swan`],Gem:[`Gemini`,`the Twins`],CMa:[`Canis Major`,`the Greater Dog`],Sgr:[`Sagittarius`,`the Archer`],Cen:[`Centaurus`,`the Centaur`],Peg:[`Pegasus`,`the Winged Horse`],Cas:[`Cassiopeia`,`the Queen`],Aql:[`Aquila`,`the Eagle`],Crv:[`Corvus`,`the Crow`],Lib:[`Libra`,`the Scales`],Del:[`Delphinus`,`the Dolphin`],TrA:[`Triangulum Australe`,`the Southern Triangle`],Ara:[`Ara`,`the Altar`],Vir:[`Virgo`,`the Maiden`],Per:[`Perseus`,`the Hero`],Boo:[`Boötes`,`the Herdsman`],Aur:[`Auriga`,`the Charioteer`],Cap:[`Capricornus`,`the Sea Goat`],Oph:[`Ophiuchus`,`the Serpent Bearer`],Lyr:[`Lyra`,`the Lyre`],Phe:[`Phoenix`,`the Phoenix`],Ari:[`Aries`,`the Ram`]},gg={Peg:`Enif`,Ara:null,Cas:null};function _g(e){if(e in gg)return gg[e];let t=new Set(ug(e).flat()),n=-1;for(let e of t)(n<0||M[e*4+2]<M[n*4+2])&&(n=e);let[r,i]=fg(n);return S.find(e=>Math.abs(e[2]-r)<.02&&Math.abs(e[3]-i)<.02)?.[0]??null}function e_(e,t){let n=[...e];for(let e=n.length-1;e>0;e--){let r=Math.floor(t()*(e+1));[n[e],n[r]]=[n[r],n[e]]}return n}var t_=[{kind:`name`,from:[`Ori`,`Sco`,`UMa`],turn:0},{kind:`join`,from:[`Cru`],turn:0},{kind:`name`,from:[`Leo`,`Tau`,`Ori`,`Sco`],turn:0},{kind:`join`,from:[`Cyg`,`Cas`,`Leo`],turn:25},{kind:`name`,from:[`Gem`,`CMa`,`Sgr`,`Cen`,`Peg`],turn:45},{kind:`join`,from:[`Crv`,`Lib`,`Del`,`TrA`],turn:70},{kind:`name`,from:[`Vir`,`Per`,`Boo`,`Aur`,`Cap`,`Oph`,`Aql`],turn:120},{kind:`join`,from:[`Lyr`,`Ari`,`Phe`,`Ara`],turn:150}],n_={name:20,helped:10,join:20,miss:5,least:5},r_=t_.length*20;function i_(e){let t=r(e),n=new Set;return t_.map(e=>{let r=e_(e.from.filter(e=>!n.has(e)),t)[0];n.add(r);let i=e_(Object.keys(hg).filter(e=>e!==r),t).slice(0,3);return{kind:e.kind,abbr:r,turn:e.turn?(t()*2-1)*e.turn:0,choices:e.kind===`name`?e_([r,...i],t):[]}})}var a_=class{rounds;at=0;score=0;clean=0;over=!1;joined=new Set;misses=0;helped=!1;done=!1;constructor(e){this.rounds=i_(e)}get round(){return this.rounds[this.at]}get lines(){return ug(this.round.abbr)}finish(e,t){return this.done=!0,this.score+=e,t&&this.clean++,e}join(e,t){if(this.done||this.round.kind!==`join`||e===t)return{result:`again`};let n=sg(e,t);return this.joined.has(n)?{result:`again`}:this.lines.some(e=>sg(e[0],e[1])===n)?(this.joined.add(n),this.joined.size<this.lines.length?{result:`right`}:{result:`right`,points:this.finish(Math.max(n_.least,n_.join-n_.miss*this.misses),this.misses===0)}):(this.misses++,{result:`wrong`})}help(){!this.done&&this.round.kind===`name`&&(this.helped=!0)}name(e){return this.done||this.round.kind!==`name`?null:e===this.round.abbr?this.finish(this.helped?n_.helped:n_.name,!this.helped):this.finish(0,!1)}next(){this.done&&(this.at===this.rounds.length-1?this.over=!0:(this.at++,this.joined=new Set,this.misses=0,this.helped=this.done=!1))}},o_=[`Great`,`Little`,`Sleepy`,`Golden`,`Flying`,`Hungry`,`Dancing`,`Silent`,`Brave`,`Lost`],s_=[`Hornbill`,`Otter`,`Kite`,`Durian`,`Umbrella`,`Satay Stick`,`Kopi Cup`,`Robot`,`Bicycle`,`Dragon Boat`,`Gecko`,`Lantern`],c_=[[84,5],[186,-58],[255,-32],[310,35],[150,15],[125,-45],[350,20],[40,25],[215,25],[285,5]],l_=e=>e<0?`#bcd2ff`:e<.4?`#eef3ff`:e<.8?`#fff6e0`:e<1.3?`#ffdfae`:`#ffbd85`;function u_(e,t,n){let r=h(`canvas`,{class:`sn-sketch`,attrs:{width:320,height:320,role:`img`,"aria-label":n}}),i=r.getContext(`2d`),a=new Map(e.map(e=>[e.id,e])),o=t.flat().map(e=>a.get(e)),[s,c,l,u]=[Math.min(...o.map(e=>e.x)),Math.max(...o.map(e=>e.x)),Math.min(...o.map(e=>e.y)),Math.max(...o.map(e=>e.y))],d=244/Math.max(c-s,u-l),f=e=>[160+(a.get(e).x-(s+c)/2)*d,160+(a.get(e).y-(l+u)/2)*d];i.fillStyle=`#fbf4e2`,i.fillRect(0,0,320,320),i.strokeStyle=`#33467f`,i.lineWidth=5,i.lineCap=`round`;for(let[e,n]of t)i.beginPath(),i.moveTo(...f(e)),i.lineTo(...f(n)),i.stroke();i.fillStyle=`#14213a`;for(let e of new Set(t.flat()))i.beginPath(),i.arc(...f(e),Math.max(6,14-a.get(e).mag*2.2),0,Math.PI*2),i.fill();return r}function d_(e){let t=h(`canvas`,{class:`sn-chart`,attrs:{role:e.pick?`application`:`img`,"aria-label":e.label,tabindex:e.pick?0:void 0}}),n=t.getContext(`2d`),r=new Map(e.stars.map(e=>[e.id,e])),i=e.pick?e.stars.filter(e.pick):[],a=0,o=0,s=1,c=null,l=null,u=null,d=!1,f=!1,p=!1,m=null,g,_=e=>a/2+e.x*s,v=e=>o/2+e.y*s,y={canvas:t,lines:[],title:``,ink:`#8fc7ff`,draw:x,dispose(){S.disconnect(),clearTimeout(g)}};function b(e,t,i,a){let[o,s]=[r.get(e),r.get(t)];if(!o||!s)return;let[c,l,u,d]=[_(o),v(o),_(s),v(s)],f=Math.hypot(u-c,d-l)||1,p=Math.min(7,f/4);n.strokeStyle=i,n.lineWidth=a,n.beginPath(),n.moveTo(c+(u-c)*p/f,l+(d-l)*p/f),n.lineTo(u-(u-c)*p/f,d-(d-l)*p/f),n.stroke()}function x(){if(!a)return;let t=Math.min(2,devicePixelRatio||1);n.setTransform(t,0,0,t,0,0);let i=n.createLinearGradient(0,0,0,o);i.addColorStop(0,`#060d1d`),i.addColorStop(1,`#11204a`),n.fillStyle=i,n.fillRect(0,0,a,o),n.lineCap=`round`;for(let[e,t]of y.lines)b(e,t,y.ink,2.5);if(m&&b(...m.line,`#ff6a55`,3),c!==null&&u&&r.has(c)){let e=r.get(c);n.strokeStyle=`#ffd24a`,n.lineWidth=2.5,n.beginPath(),n.moveTo(_(e),v(e)),n.lineTo(u.x,u.y),n.stroke()}for(let t of e.stars){let e=Math.max(1.2,4.6-t.mag*.8)*Math.min(1.25,s/230),[r,i]=[_(t),v(t)];if(t.mag<2.6){let a=n.createRadialGradient(r,i,0,r,i,e*4);a.addColorStop(0,`${l_(t.tint)}88`),a.addColorStop(1,`${l_(t.tint)}00`),n.fillStyle=a,n.beginPath(),n.arc(r,i,e*4,0,Math.PI*2),n.fill()}n.globalAlpha=Math.min(1,1.35-t.mag*.13),n.fillStyle=l_(t.tint),n.beginPath(),n.arc(r,i,e,0,Math.PI*2),n.fill(),n.globalAlpha=1}for(let[e,t]of[[l,`#ffffff`],[c,`#ffd24a`]]){let i=e===null?void 0:r.get(e);i&&(n.strokeStyle=t,n.lineWidth=2,n.beginPath(),n.arc(_(i),v(i),12,0,Math.PI*2),n.stroke())}y.title&&(n.font=`800 24px "Bricolage Grotesque", "Arial Black", system-ui, sans-serif`,n.textAlign=`center`,n.textBaseline=`alphabetic`,n.lineWidth=6,n.strokeStyle=`#0b1530`,n.strokeText(y.title,a/2,o-18,a-20),n.fillStyle=`#ffd98a`,n.fillText(y.title,a/2,o-18,a-20))}let S=new ResizeObserver(()=>{let e=t.getBoundingClientRect();if(!e.width||!e.height)return;[a,o]=[e.width,e.height],s=Math.min(a,o)/2;let n=Math.min(2,devicePixelRatio||1);t.width=Math.round(a*n),t.height=Math.round(o*n),x()});if(S.observe(t),!e.pick)return y;let C=(e,t,n=26)=>{let r=null,a=n;for(let n of i){let i=Math.hypot(_(n)-e,v(n)-t)+n.mag*1.1;i<a&&([a,r]=[i,n.id])}return r},w=e=>{let n=t.getBoundingClientRect();return{x:e.clientX-n.left,y:e.clientY-n.top}},T=t=>{let n=c,r=e.onJoin(n,t);return r&&!y.lines.some(e=>sg(e[0],e[1])===sg(n,t))&&(y.lines=[...y.lines,[n,t]]),r||(m={line:[n,t],until:0},clearTimeout(g),g=setTimeout(()=>{m=null,x()},700)),r};t.addEventListener(`pointerdown`,e=>{if(e.button)return;p=!1,u=w(e);let n=C(u.x,u.y);f=!1,d=n!==null,n===null?c=null:(t.setPointerCapture(e.pointerId),c!==null&&c!==n?(T(n),c=null,d=!1):c===n?(c=null,d=!1):c=n),l=n,x()}),t.addEventListener(`pointermove`,t=>{u=w(t),l=C(u.x,u.y);let n=d&&c!==null?C(u.x,u.y,15):null;n!==null&&n!==c&&e.onPass?.(c,n)?(f=!0,T(n),c=n):d&&c!==null&&Math.hypot(u.x-_(r.get(c)),u.y-v(r.get(c)))>30&&(f=!0),x()});let E=()=>{d&&f&&(c!==null&&l!==null&&l!==c&&T(l),c=null),d=!1,c===null&&(u=null),x()};return t.addEventListener(`pointerup`,E),t.addEventListener(`pointercancel`,()=>{c=l=null,E()}),t.addEventListener(`pointerleave`,()=>{d||(l=u=null,x())}),t.addEventListener(`keydown`,e=>{let t={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!t&&e.key!==` `&&e.key!==`Enter`&&e.key!==`Escape`||e.key===`Escape`&&c===null)return;e.preventDefault(),e.stopPropagation(),p&&l!==null||(p=!0,l??=[...i].sort((e,t)=>Math.hypot(e.x,e.y)-Math.hypot(t.x,t.y))[0]?.id??null);let n=l===null?null:r.get(l);if(n){if(e.key===`Escape`)c=null;else if(t){let e=null,r=1/0;for(let s of i){let[i,c]=[s.x-n.x,s.y-n.y],l=i*t[0]+c*t[1],u=Math.abs(i*t[1]+c*t[0]);if(l<=1e-6||u>l*1.2||Math.abs(_(s)-a/2)>a/2-8||Math.abs(v(s)-o/2)>o/2-8)continue;let d=l+u*1.4;d<r&&([r,e]=[d,s.id])}e!==null&&(l=e)}else c=c===null?l:c===l?null:T(l)?l:null;u=c===null||l===null?null:{x:_(r.get(l)),y:v(r.get(l))},x()}}),y}var f_=z({page:()=>m_}),p_=`star-names`,m_={title:`Name that constellation`,wide:!0,render(e,t){let n=h(`div`,{class:`sn`});d(e,n);let r=null,i=e=>(r?.dispose(),r=e,e?.canvas??null);return g_(n,t,i),()=>void i(null)}},h_=(e,t,n)=>h(`button`,{class:`vsc-btn${t?` is-primary`:``}`,text:e,attrs:{type:`button`},on:{click:n}});function g_(e,n,r){let i=t.find(e=>e.id===p_),a=n.best(p_),o=mg(`Ori`),s=d_({stars:o.stars,label:`The stars of Orion, joined by lines`});s.lines=o.lines,d(e,h(`div`,{class:`sn-start`},r(s),h(`div`,{class:`sn-side`},h(`ul`,{},...i.rules.map(e=>h(`li`,{text:e}))),h(`p`,{class:`vsc-num vsc-muted`,text:`Bronze at ${i.medals.bronze} points, silver at ${i.medals.silver}, gold at ${i.medals.gold}.${a?` Your best is ${a}.`:``}`}),h(`div`,{class:`sn-row`},h_(`Start`,!0,()=>__(e,n,r)),h_(`Make your own`,!1,()=>e1(e,n,r))))))}function __(e,n,r){let i=new a_(Math.floor(Math.random()*2**31)),a=()=>{let t=i.round,{stars:s,lines:c}=mg(t.abbr,t.turn),[l,u]=hg[t.abbr],f=h(`p`,{class:`sn-say`,attrs:{role:`status`,"aria-live":`polite`}}),p=h(`b`,{class:`vsc-num`,text:String(i.score)}),m=h_(i.at===i.rounds.length-1?`See your score`:`Next round`,!0,()=>{n.sound(`click`),i.next(),i.over?o():a()});m.hidden=!0;let g=_g(t.abbr),_=`${l}, ${u}.${g?` Its brightest star is ${g}.`:``}`,v=e=>{p.textContent=String(i.score),f.append(h(`b`,{class:`vsc-num`,text:` ${e?`+${e}`:`No points`}`})),b.title=l,b.ink=e?`#8ff0b4`:`#8fc7ff`,b.draw(),m.hidden=!1,m.focus({preventScroll:!0})},y=(e,t)=>{f.className=`sn-say ${e}`,f.textContent=t},b,x,S;if(t.kind===`join`){let e=Math.max(...s.filter(e=>c.some(t=>t.includes(e.id))).map(e=>e.mag));b=d_({stars:s,label:`A piece of the sky. Join the stars of ${l}. Arrow keys move from star to star, Space starts a line and joins the next star.`,pick:t=>t.mag<=e+.15,onPass:(e,t)=>!i.joined.has(sg(e,t))&&c.some(n=>sg(n[0],n[1])===sg(e,t)),onJoin(e,t){let r=i.join(e,t);return r.result===`wrong`?(n.sound(`wrong`),y(`is-wrong`,`That line is not part of the figure. Compare with the drawing.`),!1):r.result===`again`?i.joined.has(sg(e,t)):(n.sound(r.points===void 0?`find`:`right`),y(r.points===void 0?``:`is-right`,r.points===void 0?`${i.joined.size} of ${c.length} lines`:_),r.points!==void 0&&queueMicrotask(()=>v(r.points)),!0)}}),S=`Find ${l} among the stars and join them: ${c.length} lines.${Math.abs(t.turn)>12?` On this chart it is turned.`:``}`,x=h(`div`,{class:`sn-tools is-join`},u_(mg(t.abbr).stars,c,`Drawing of ${l}`),h(`p`,{class:`vsc-muted`,text:`Drag from star to star, or tap one star and then the next.`}))}else{b=d_({stars:s,label:`A piece of the sky with one constellation in the middle`});let e=h_(`Show the lines (half points)`,!1,()=>{i.help(),b.lines=c,b.draw(),e.disabled=!0,n.sound(`click`)}),r=t.choices.map(a=>{let o=h(`button`,{class:`sn-name`,attrs:{type:`button`},on:{click:()=>{let s=i.name(a);s!==null&&(r.forEach((e,n)=>{e.disabled=!0,e.classList.toggle(`is-right`,t.choices[n]===t.abbr)}),o.classList.toggle(`is-wrong`,!s),e.disabled=!0,n.sound(s?`right`:`wrong`),y(s?`is-right`:`is-wrong`,s?_:`This is ${_}`),b.lines=c,v(s))}}},h(`b`,{text:hg[a][0]}),h(`span`,{text:hg[a][1]}));return o});S=`Which constellation stands in the middle?`,x=h(`div`,{class:`sn-tools is-name`},...r,e)}d(e,h(`div`,{class:`sn-bar`},h(`span`,{class:`vsc-num vsc-muted`,text:`Round ${i.at+1} of ${t_.length}`}),h(`span`,{class:`sn-score`},`Score `,p)),h(`div`,{class:`sn-play`},r(b),h(`div`,{class:`sn-side`},h(`p`,{class:`sn-ask`,text:S}),x,h(`div`,{class:`sn-foot`},f,m)))),(t.kind===`join`?b.canvas:e.querySelector(`.sn-name`))?.focus({preventScroll:!0})},o=()=>{r(null);let a=t.find(e=>e.id===p_),o=n.best(p_),s=n.score(p_,i.score),c=[`gold`,`silver`,`bronze`].find(e=>i.score>=a.medals[e]);n.sound(c?`bell`:`close`),d(e,h(`div`,{class:`sn-end`},h(`p`,{class:`sn-total vsc-num`},h(`b`,{text:String(i.score)}),` of ${r_} points`),h(`p`,{text:c?`That is a ${c} medal.`:`A bronze medal starts at ${a.medals.bronze} points.`}),h(`p`,{class:`vsc-num`,text:`${i.clean} of ${t_.length} rounds without a mistake or help. ${i.score>o?`This is your best score so far.`:`Your best is ${s}.`}`}),h(`p`,{class:`sn-note`,text:`All of these can be seen from Singapore in the course of a year. The sky has 88 constellations with official names. Astronomers agreed on the list in 1922, but people have drawn pictures in the stars for thousands of years. Now draw your own.`}),h(`div`,{class:`sn-row`},h_(`Make your own`,!0,()=>e1(e,n,r)),h_(`Play again`,!1,()=>__(e,n,r))))),e.querySelector(`.is-primary`)?.focus({preventScroll:!0})};a()}function e1(e,t,n){let r=Math.floor(Math.random()*c_.length),i=(e,t,n)=>{let r=h(`select`,{attrs:{id:`sn-${e}`,"aria-label":t},on:{change:()=>u()}},...n.map(e=>h(`option`,{text:e,attrs:{value:e}})));return r.selectedIndex=Math.floor(Math.random()*n.length),r},[a,o]=[i(`first`,`First word of the name`,o_),i(`second`,`Second word of the name`,s_)],s,c=h(`div`,{class:`sn-holder`}),l=h_(`Undo`,!1,()=>{s.lines=s.lines.slice(0,-1),u(),t.sound(`click`)}),u=()=>{l.disabled=s.lines.length===0,s.title=s.lines.length>1?`The ${a.value} ${o.value}`:``,s.draw()},f=()=>{s=d_({stars:pg(...c_[r],24),label:`A piece of the sky for your own constellation. Arrow keys move from star to star, Space starts a line and joins the next star.`,pick:()=>!0,onJoin(){return t.sound(`find`),queueMicrotask(u),!0}}),s.ink=`#ffd98a`;let e=n(s);d(c,e),u()};d(e,h(`div`,{class:`sn-bar`},h(`span`,{class:`vsc-muted`,text:`These are real stars. What do you see in them?`})),h(`div`,{class:`sn-play`},c,h(`div`,{class:`sn-side`},h(`p`,{text:`Join the stars any way you like, by dragging or by tapping. Then choose a name.`}),h(`div`,{class:`sn-words`},h(`span`,{text:`The`}),a,o),h(`div`,{class:`sn-row`},l,h_(`Another piece of sky`,!1,()=>{r=(r+1)%c_.length,t.sound(`whoosh`),f()})),h(`p`,{class:`vsc-muted`,text:`Your constellation is not saved. Take a screenshot if you want to keep it.`}),h(`div`,{class:`sn-row`},h_(`Play the game`,!0,()=>__(e,t,n)))))),f()}var[t1,n1,r1,i1,a1]=[`#f2c14e`,`#fff3d6`,`#3fa7b5`,`#e8674a`,`#1c2550`],o1=(e,t,n,r=t1,i=5)=>`<polygon points="${Array.from({length:i*2},(r,a)=>{let o=a*Math.PI/i-Math.PI/2,s=a%2?n*.42:n;return`${(e+Math.cos(o)*s).toFixed(1)},${(t+Math.sin(o)*s).toFixed(1)}`}).join(` `)}" fill="${r}"/>`,q=(e,t=t1,n=3)=>`<path d="${e}" fill="none" stroke="${t}" stroke-width="${n}" stroke-linecap="round" stroke-linejoin="round"/>`,J=(e,t=t1)=>`<path d="${e}" fill="${t}"/>`,s1=(e,t,n,r=t1)=>`<circle cx="${e}" cy="${t}" r="${n}" fill="${r}"/>`,c1=(e,t,n,r,i,a=3)=>q(Array.from({length:i},(a,o)=>{let s=o/i*Math.PI*2;return`M${(e+Math.cos(s)*n).toFixed(1)} ${(t+Math.sin(s)*n).toFixed(1)}L${(e+Math.cos(s)*r).toFixed(1)} ${(t+Math.sin(s)*r).toFixed(1)}`}).join(``),t1,a),l1=(e,t=3,n=r1)=>Array.from({length:t},(t,r)=>q(`M12 ${e+r*9}q9.5-7 19 0t19 0t19 0t19 0`,n,3.4)).join(``),u1=(e,t,n,r=n1)=>J(`M${e} ${t-n}a${n} ${n} 0 1 0 ${n} ${n*1.25}a${n*.85} ${n*.85} 0 1 1 ${-n}-${n*1.25}z`,r),d1=(e,t,n)=>`<g transform="translate(${e} ${t}) rotate(${n})"><ellipse rx="4" ry="8" fill="${n1}"/>${[-3.6,-1.2,1.2,3.6].map((e,t)=>s1(e,-10+Math.abs(t-1)*.8,1.5,n1)).join(``)}</g>`,f1={fool:`${J(`M10 100q30-14 80 2v28H10z`,`#c9a26a`)}${d1(28,114,20)}${d1(44,104,24)}${d1(58,112,20)}${o1(74,40,13)}${o1(30,34,5,n1)}${o1(48,56,4,n1)}`,magician:`${q(`M50 34c-8-12-24-10-24 0s16 12 24 0s24-10 24 0s-16 12-24 0`,t1,4)}${q(`M50 58v50`,n1,6)}${o1(50,56,9)}${c1(50,56,13,19,10,2)}${s1(26,104,7,i1)}${s1(74,104,7,r1)}`,priestess:`<rect x="20" y="34" width="12" height="78" rx="3" fill="${n1}"/><rect x="68" y="34" width="12" height="78" rx="3" fill="#5566a8"/>${u1(48,66,15)}${l1(100,2)}`,empress:`${[30,50,70].map(e=>`${q(`M${e} 112V66`,`#7fae5a`,3)}${[0,1,2,3].map(t=>J(`M${e} ${74-t*9}q9-2 9-10q-9 0-9 10q-9-2-9-10q9 0 9 10z`)).join(``)}`).join(``)}${J(`M50 122c-16-11-9-22 0-14c9-8 16 3 0 14z`,i1)}`,emperor:`${J(`M14 112L40 64l12 20l10-14l26 42z`,`#5566a8`)}${J(`M40 64l-7 13l7-3l6 4z`,n1)}${J(`M30 50V30l10 10l10-15l10 15l10-10v20z`)}${s1(50,21,3.4,i1)}`,teacher:`${J(`M50 60q-16-10-34-4v44q18-6 34 4q16-10 34-4V56q-18-6-34 4z`,n1)}${q(`M50 60v44`,a1,2)}${q(`M24 68q10-2 18 3M24 80q10-2 18 3M58 71q8-5 18-3M58 83q8-5 18-3`,`#8a90b0`,2)}${o1(50,34,11)}`,crossroads:`${q(`M50 122V90L22 56M50 90l28-34`,`#c9a26a`,9)}${J(`M50 46c-18-12-10-26 0-16c10-10 18 4 0 16z`,i1)}${o1(20,44,6)}${o1(80,44,6)}`,boat:`${J(`M18 92h64q-6 18-20 18H38q-14 0-20-18z`,i1)}${q(`M50 92V32`,n1,3.5)}${J(`M53 34q26 22 24 50H53z`,n1)}${J(`M47 42q-20 18-20 42h20z`)}${l1(116,1)}`,strength:`${o1(50,68,40,`#d98f35`,14)}${s1(50,68,21)}${s1(42,64,3,a1)}${s1(58,64,3,a1)}${J(`M45 72h10l-5 6z`,i1)}${q(`M50 78v4M50 82q-6 5-10 1M50 82q6 5 10 1`,a1,2.2)}`,hermit:`${J(`M30 94a24 24 0 1 1 48-4q0 10-8 12H34q-4-2-4-8z`,`#d98f35`)}${q(`M54 90a8 8 0 1 1 8-8a14 14 0 1 1-14-14`,n1,3)}${q(`M34 100l-10 10M44 102l-4 12M32 92l-12-6`,i1,4)}${s1(30,84,2.6,n1)}${q(`M18 86V60`,`#c9a26a`,2.5)}<rect x="12" y="44" width="12" height="16" rx="3" fill="${t1}"/>${c1(18,52,10,14,8,1.6)}`,wheel:`<circle cx="50" cy="70" r="33" fill="none" stroke="${t1}" stroke-width="5"/><circle cx="50" cy="70" r="7" fill="${i1}"/>${q(Array.from({length:8},(e,t)=>{let n=t*Math.PI/4;return`M${(50+Math.cos(n)*9).toFixed(1)} ${(70+Math.sin(n)*9).toFixed(1)}L${(50+Math.cos(n)*31).toFixed(1)} ${(70+Math.sin(n)*31).toFixed(1)}`}).join(``),n1,3)}${o1(50,24,6)}`,justice:`${q(`M50 32v78M34 112h32M22 46h56`,t1,4)}${q(`M22 46l-9 28M22 46l9 28M78 46l-9 28M78 46l9 28`,n1,1.8)}${J(`M9 74h26q-3 12-13 12T9 74z`,r1)}${J(`M65 74h26q-3 12-13 12T65 74z`,r1)}${s1(50,30,5,i1)}`,bat:`${q(`M10 36q40 8 80 0`,`#8a6a44`,6)}${J(`M50 46q-8 6-7 20q-14-10-27 4q10 0 10 12q9-8 16 0q2 16 8 20q6-4 8-20q7-8 16 0q0-12 10-12q-13-14-27-4q1-14-7-20z`,`#7a6bb0`)}${q(`M46 40v8M54 40v8`,`#7a6bb0`,3)}${J(`M43 96l-3 11l8-5zM57 96l3 11l-8-5z`,`#7a6bb0`)}${s1(47,95,2,t1)}${s1(53,95,2,t1)}`,tide:`${s1(50,46,17,n1)}${s1(44,42,3,`#d8caa4`)}${s1(56,51,4,`#d8caa4`)}${l1(84,5)}${J(`M10 128q40-10 80 0v4H10z`,`#c9a26a`)}`,temperance:`${J(`M18 40h28l-4 26H22z`)}${J(`M54 88h28l-4 26H58z`,i1)}${q(`M42 58q26 2 26 30`,r1,5)}${o1(76,44,8,n1)}`,net:`${q(`M18 40q32 14 64 0M18 40q4 40 32 74q28-34 32-74M34 45q2 30 16 69M66 45q-2 30-16 69M20 60q30 14 60 0M27 80q23 12 46 0M37 98q13 7 26 0`,n1,2.2)}${J(`M36 72q12-12 24 0l8-7v14l-8-7q-12 12-24 0z`,i1)}${s1(43,71,1.7,a1)}`,sandcastle:`${J(`M22 112V72h8v6h7v-6h8v14h12V62l9 6l8-8l6 9v43z`,`#d9b070`)}${J(`M42 112V98a8 8 0 0 1 16 0v14z`,a1)}${J(`M66 40l8-10l3 12z`,`#d9b070`)}${s1(86,58,4,`#d9b070`)}${s1(60,48,3,`#d9b070`)}${l1(120,1)}${q(`M33 72V52l12 5l-12 5`,i1,3)}`,star:`${o1(50,56,27,t1,8)}${o1(22,32,6,n1)}${o1(80,30,5,n1)}${o1(20,84,5,n1)}${o1(82,82,6,n1)}${l1(108,2)}`,moon:`${u1(46,52,25)}${o1(72,40,6)}${o1(78,66,4)}${J(`M14 116l14-22l10 12l12-18l16 20l10-8l12 16z`,`#5566a8`)}`,sun:`${s1(50,62,22)}${c1(50,62,27,37,14,4)}${s1(43,58,2.4,a1)}${s1(57,58,2.4,a1)}${q(`M42 67q8 8 16 0`,a1,2.6)}${J(`M10 116q40-12 80 0v14H10z`,`#c9a26a`)}`,conch:`${J(`M22 84q2-30 36-34q22-2 24 16q0 16-22 20q-14 4-20 16q-16-2-18-18z`,`#f0b48c`)}${q(`M34 78q6-16 26-18M42 86q4-10 22-12`,i1,3)}${J(`M58 50l6-12l6 13zM70 52l12-6l-2 14z`,`#f0b48c`)}${q(`M16 72q-6 8 0 18M9 66q-9 14 0 30`,t1,3)}`,world:`${s1(50,68,31,r1)}${J(`M36 46q12-8 22-3q-2 10-12 11q-3 9-12 8q-6-9 2-16zM58 66q12-4 18 6q-3 16-14 18q-10-10-4-24zM30 74q8 0 10 9q-2 7-6 9q-7-7-4-18z`,`#7fae5a`)}<ellipse cx="50" cy="68" rx="42" ry="12" fill="none" stroke="${t1}" stroke-width="3" transform="rotate(-18 50 68)"/>${o1(86,34,6)}`},p1=`<rect width="100" height="140" rx="8" fill="#1c2550"/><rect x="4" y="4" width="92" height="132" rx="5" fill="none" stroke="#f2c14e" stroke-width="1.6"/>`,m1=e=>p1+f1[e],h1=`<rect width="100" height="140" rx="8" fill="#a83e2c"/><rect x="5" y="5" width="90" height="130" rx="5" fill="none" stroke="${n1}" stroke-width="1.6"/>${Array.from({length:7},(e,t)=>q(`M12 ${24+t*16}q9.5-9 19 0t19 0t19 0t19 0`,`#d9705c`,2.4)).join(``)}${s1(50,70,21,`#a83e2c`)}${o1(50,70,17,t1,8)}`,g1=[`Behind you`,`Right now`,`Ahead of you`],_1=(e,t,n,r,i,a)=>({id:e,name:t,word:n,says:[r,i,a]}),e0=[_1(`fool`,`The Fool`,`A first step`,`Not long ago you began something without knowing how it would go.`,`Sometimes you would like to just start, without a plan.`,`Something new is waiting. You may feel a little silly at first.`),_1(`magician`,`The Magician`,`What you can do`,`You once surprised somebody with a thing you are good at.`,`You have more skills than you usually show.`,`Soon you may need a talent that you do not use much.`),_1(`priestess`,`The High Priestess`,`A quiet voice`,`At times you knew the answer and did not say it.`,`You notice more than other people think.`,`Before long, listening will help you more than talking.`),_1(`empress`,`The Empress`,`Care`,`Somebody has looked after you more than you told them.`,`There is somebody you care about more than you show.`,`Something you look after will grow, if you give it time.`),_1(`emperor`,`The Emperor`,`Order`,`You have had to follow a rule that you did not like.`,`Part of you likes order, even if your room does not show it.`,`Sometimes you will have to decide for others as well.`),_1(`teacher`,`The Teacher`,`Advice`,`Somebody once said a thing to you that you still remember.`,`You have a question that you have not asked yet.`,`Good advice may come from somebody you do not expect.`),_1(`crossroads`,`The Crossroads`,`A choice`,`You have sometimes wondered whether you chose rightly.`,`There is a decision that you keep putting off.`,`You will have to choose between two things that are both good.`),_1(`boat`,`The Boat`,`Getting on`,`You have finished something that you nearly gave up.`,`You are busier than you would like to be.`,`Things will move faster soon. Hold on to what matters to you.`),_1(`strength`,`Strength`,`Patience`,`You stayed calm once, although you did not feel calm.`,`You are stronger than you feel on some days.`,`Something will need patience more than force.`),_1(`hermit`,`The Hermit`,`Time alone`,`Now and then you have needed to be by yourself.`,`You like company, but not all the time.`,`A little time alone will do you good.`),_1(`wheel`,`The Wheel`,`Luck turns`,`Something once went better than you expected.`,`Some things are not going your way at the moment, and some are.`,`Your luck will turn, as it always does.`),_1(`justice`,`Justice`,`Fairness`,`You were once blamed for something that was not your fault.`,`It bothers you when something is not fair.`,`You may have to say sorry, or somebody may say it to you.`),_1(`bat`,`The Bat`,`Another way to see it`,`You have changed your mind about somebody.`,`Something looks different to you than it did a year ago.`,`Turn the problem upside down, and it may look easier.`),_1(`tide`,`The Tide`,`An ending`,`You have let go of something that you used to like.`,`Something in your life is changing, a little at a time.`,`One thing will end, and make room for another.`),_1(`temperance`,`Temperance`,`The right mix`,`You have done too much of something and paid for it later.`,`You are looking for a better balance.`,`A little less of one thing will help you.`),_1(`net`,`The Net`,`A habit`,`There was a habit that was hard to give up.`,`Something takes up more of your time than it should.`,`You can get free of it, one knot at a time.`),_1(`sandcastle`,`The Sandcastle`,`A surprise`,`A plan of yours once fell apart in a moment.`,`You worry about something that may never happen.`,`Something will not go to plan. Often that is how a better plan starts.`),_1(`star`,`The Star`,`Hope`,`Something you hoped for came true, though not quite as you thought.`,`You have a dream that you have told to few people.`,`There is good reason to hope.`),_1(`moon`,`The Moon`,`Doubt`,`You have sometimes been afraid of something that turned out to be small.`,`You look sure of yourself, but inside you often wonder.`,`What you cannot see clearly now will be clearer in the morning.`),_1(`sun`,`The Sun`,`Joy`,`There was a day that you would like to have again.`,`You laugh more easily with some people than with others.`,`A good day is coming. You will know it when it is there.`),_1(`conch`,`The Conch`,`A call`,`You once heard something that made you think again.`,`Somebody is waiting for an answer from you.`,`You will be asked to do something, and you will want to say yes.`),_1(`world`,`The World`,`The whole picture`,`You have come further than you sometimes think.`,`You are nearly done with something big.`,`One day you will look back at this and smile.`)],t0=[`not long ago`,`at times`,`now and then`,`sometimes`,`somebody`,`something`,`some things`,`some people`,`some days`,`soon`,`before long`,`once`,`may`,`more than`,`a little`,`one day`,`usually`,`often`,`one thing`,`nearly`,`not all the time`];function n0(e){let t=RegExp(`\\b(${[...t0].sort((e,t)=>t.length-e.length).join(`|`)})\\b`,`gi`),n=[],r=0;for(let i of e.matchAll(t))i.index>r&&n.push({text:e.slice(r,i.index),mark:!1}),n.push({text:i[0],mark:!0}),r=i.index+i[0].length;return r<e.length&&n.push({text:e.slice(r),mark:!1}),n}function r0(e){let t=r(e),n=[...e0];for(let e=n.length-1;e>0;e--){let r=Math.floor(t()*(e+1));[n[e],n[r]]=[n[r],n[e]]}return n}var i0=e0.length*(e0.length-1)*(e0.length-2),a0=class{cards;drawn=[];fits=null;constructor(e){this.cards=r0(e)}draw(e){return this.full||this.drawn.includes(e)||!this.cards[e]?!1:(this.drawn.push(e),!0)}get full(){return this.drawn.length===3}get lines(){return this.drawn.map((e,t)=>({card:this.cards[e],place:g1[t],text:this.cards[e].says[t]}))}},o0={title:`Why did that fit?`,chance:`You drew by chance. Three cards can come up in ${i0.toLocaleString(`en-GB`)} ways: 22 × 21 × 20.`,words:`The marked words are the trick. Almost everybody has a “something” or a “somebody”, and you find your own.`,study:`In 1948 the psychologist Bertram Forer gave 39 students a description of their character. They gave it about 4.3 points out of 5. All 39 had been given the same text, put together from an astrology book.`,test:`Test it: draw three more cards, and see whether they fit as well. Or read your three lines to a friend, and ask how well they fit your friend.`,past:`Tarot cards began as a card game in Italy in the 15th century. Telling fortunes with them became popular in the 1770s.`},s0=z({page:()=>c0}),c0={title:`The tarot table`,wide:!0,render(e,t){let n=h(`div`,{class:`ta`});d(e,n),d0(n,t)}},l0=(e,t,n,r)=>h(`button`,{class:`vsc-btn${t?` is-primary`:``}`,text:e,attrs:{type:`button`,"data-test":n},on:{click:r}});function u0(e,t){let n=h(`span`,{class:`ta-side ${t}`,attrs:{"aria-hidden":`true`}});return n.innerHTML=`<svg viewBox="0 0 100 140">${e}</svg>`,n}function d0(e,t){d(e,h(`div`,{class:`ta-start`},h(`div`,{class:`ta-stack`},...[0,1,2,3].map(()=>u0(h1,`is-back`))),h(`div`,{class:`ta-words`},h(`p`,{class:`ta-lead`,text:`${e0.length} cards lie on the cloth, each with its own picture. Three of them will tell you something about yourself.`}),h(`p`,{class:`vsc-muted`,text:`It is a game, and nobody can see the future. Still, wait and see how well it fits.`}),l0(`Shuffle the cards`,!0,`tarot-shuffle`,()=>f0(e,t)))))}function f0(e,t){t.sound(`whoosh`);let n=new a0(Math.floor(Math.random()*2**31)),r=h(`p`,{class:`ta-ask`,attrs:{role:`status`,"aria-live":`polite`}}),i=()=>void(r.textContent=n.full?`Three cards. Read them.`:`Choose ${[`a first`,`a second`,`a third`][n.drawn.length]} card: ${g1[n.drawn.length].toLowerCase()}.`),a=h(`div`,{class:`ta-spread${t.reducedMotion?``:` is-dealt`}`,attrs:{role:`group`,"aria-label":`${e0.length} cards, face down`}},...n.cards.map((e,r)=>{let s=h(`button`,{class:`ta-card`,attrs:{type:`button`,"aria-label":`Card ${r+1}, face down`,"data-test":`tarot-card-${r}`},on:{click:()=>{if(n.draw(r)&&(t.sound(`pop`),s.classList.add(`is-turned`),s.setAttribute(`aria-label`,`${e.name}, card for ${g1[n.drawn.length-1].toLowerCase()}`),s.append(h(`span`,{class:`ta-badge vsc-num`,text:String(n.drawn.length)})),i(),n.full)){for(let e of a.querySelectorAll(`button`))e.disabled=!0;o.hidden=!1,o.focus()}}}},u0(h1,`is-back`),u0(m1(e.id),`is-face`));return s.style.setProperty(`--i`,String(r)),s})),o=l0(`Read the three cards`,!0,`tarot-read`,()=>m0(e,t,n));o.hidden=!0,i(),d(e,h(`div`,{class:`ta-table`},r,a,h(`div`,{class:`ta-foot`},o)))}function p0(e,t){return h(`div`,{class:`ta-three`},...e.lines.map(({card:e,place:n,text:r})=>h(`article`,{class:`ta-read`},u0(m1(e.id),`is-face`),h(`div`,{},h(`small`,{text:n}),h(`h3`,{text:e.name}),h(`p`,{class:`ta-word`,text:e.word}),h(`p`,{class:`ta-line`},...t?n0(r).map(e=>e.mark?h(`mark`,{text:e.text}):e.text):[r])))))}function m0(e,t,n){t.sound(`open`),t.did(`beach-tarot`);let r=h(`div`,{class:`ta-foot`},l0(`Why did that fit?`,!0,`tarot-why`,()=>h0(e,t,n)),l0(`Draw again`,!1,`tarot-again`,()=>f0(e,t)));r.hidden=!0;let i=h(`div`,{class:`ta-marks`,attrs:{role:`group`,"aria-label":`How well does it fit, from 0 to 5`}},...[0,1,2,3,4,5].map(e=>h(`button`,{class:`vsc-num`,text:String(e),attrs:{type:`button`,"aria-pressed":`false`,"data-test":`tarot-fit-${e}`},on:{click:a=>{t.sound(`click`),n.fits=e;for(let e of i.querySelectorAll(`button`))e.setAttribute(`aria-pressed`,String(e===a.currentTarget));r.hidden=!1,r.scrollIntoView({block:`nearest`,behavior:t.reducedMotion?`auto`:`smooth`})}}})));d(e,h(`div`,{class:`ta-table`},p0(n,!1),h(`div`,{class:`ta-rate`},h(`p`,{class:`ta-ask`,text:`How well does that fit you?`}),i,h(`p`,{class:`ta-ends vsc-muted`},h(`span`,{text:`0: not at all`}),h(`span`,{text:`5: very well`}))),r)),e.querySelector(`.ta-read h3`)?.scrollIntoView({block:`nearest`})}function h0(e,t,n){t.sound(`find`),t.did(`beach-tarot-why`),d(e,h(`div`,{class:`ta-table`},h(`div`,{class:`ta-why`},h(`h3`,{text:o0.title}),h(`p`,{class:`ta-yours`,text:`You gave your cards ${n.fits} out of 5.`}),h(`p`,{text:o0.chance}),h(`p`,{text:o0.words}),h(`p`,{},h(`b`,{text:`You are not the only one. `}),o0.study),h(`p`,{class:`ta-test`,text:o0.test}),h(`p`,{class:`vsc-muted`,text:o0.past})),p0(n,!0),h(`div`,{class:`ta-foot`},l0(`Draw again`,!0,`tarot-again`,()=>f0(e,t)),l0(`Leave the table`,!1,`tarot-leave`,()=>t.close()))))}var g0=z({page:()=>tv}),_0=5,ev=new Set,tv={title:`Acupuncture chart`,wide:!0,render(e,t){let n=`whole`,r=null,i=[[`whole`,`Whole body`],..._r.map(e=>[e.id,e.short])],a=i.map(([e,t])=>h(`button`,{text:t,attrs:{type:`button`,"data-test":`chart-${e}`,"aria-label":e===`whole`?t:ot(e)},on:{click:()=>_(e)}})),s=h(`canvas`,{class:`tac-canvas`,attrs:{"aria-hidden":`true`}}),c=h(`div`,{class:`tac-over`}),l=h(`div`,{class:`tac-sheet`},s,c),u=h(`div`,{class:`tac-chart`},l),f=h(`input`,{class:`vsc-input tac-search`,attrs:{type:`search`,placeholder:`Find a point: PC6, Hegu, 合谷`,"aria-label":`Find a point by its code or name`,"data-test":`chart-search`,autocomplete:`off`,spellcheck:`false`},on:{input:()=>x()}}),p=h(`div`,{class:`tac-side-body`,attrs:{"aria-live":`polite`}}),m=h(`div`,{class:`tac`},h(`div`,{class:`tac-left`},h(`div`,{class:`vsc-seg tac-tabs`,attrs:{role:`group`,"aria-label":`Which part of the body`}},...a),u),h(`div`,{class:`tac-side`},f,p));e.append(m);function g(){let e=ue[n],t=getComputedStyle(u),i=Math.min((u.clientWidth-2*parseFloat(t.paddingLeft))/e.w,(u.clientHeight-2*parseFloat(t.paddingTop))/e.h);if(!(i>0))return;let a=e.w*i,o=e.h*i,f=Math.min(3,window.devicePixelRatio||1);l.style.width=`${a}px`,l.style.height=`${o}px`,s.width=Math.round(a*f),s.height=Math.round(o*f);let p=s.getContext(`2d`);p&&(p.scale(i*f,i*f),nt(p,n));let m=(t,n,r)=>{t.style.left=`${(n/e.w*100).toFixed(3)}%`,t.style.top=`${(r/e.h*100).toFixed(3)}%`},g=[];if(n===`whole`)for(let t of it){let n=rt(`whole`,{on:t.on,x:t.x,y:Math.max(t.y,-1.2)});if(!n)continue;let r=h(`button`,{class:`tac-door`,attrs:{type:`button`,"aria-label":`Look closer: ${ot(t.region)}`,title:ot(t.region),"data-test":`door-${t.region}-${t.on}`},on:{click:()=>_(t.region)}});m(r,n.x,n.y),r.style.width=`${t.w/e.w*100}%`,r.style.height=`${t.h/e.h*100}%`,g.push(r)}else{for(let t of e.shown){if(!t.caption)continue;let n=h(`span`,{class:`tac-caption`,text:t.caption});m(n,t.x+t.size[0]/2,e.h),g.push(n)}for(let e of st){if(e.region!==n)continue;let t=rt(n,e.at);if(!t)continue;let i=r?.code===e.code,a=h(`button`,{class:`tac-dot is-${e.label}${ev.has(e.code)?` was-seen`:``}`,attrs:{type:`button`,"aria-pressed":String(i),"aria-label":`${e.code} ${e.name}`,"data-test":`dot-${e.code}`},on:{click:()=>v(e)}},h(`i`),h(`b`,{text:e.code}));a.style.setProperty(`--line`,ge[e.channel].colour),m(a,t.x,t.y),g.push(a)}}d(c,...g)}function _(e){e!==n&&t.sound(`click`),n=e,r&&r.region!==e&&(r=null),a.forEach((t,n)=>t.setAttribute(`aria-pressed`,String(i[n][0]===e))),a[i.findIndex(t=>t[0]===e)].scrollIntoView({block:`nearest`,inline:`center`}),g(),r?b(r):x()}function v(e){let o=ev.size;ev.add(e.code),o<_0&&ev.size>=_0&&t.did(`tcm-saw-chart`),r=e,t.sound(`ping`),n=e.region,a.forEach((e,t)=>e.setAttribute(`aria-pressed`,String(i[t][0]===n))),a[i.findIndex(e=>e[0]===n)].scrollIntoView({block:`nearest`,inline:`center`}),g(),b(e)}let y=(e,t,n)=>h(`div`,{class:`tac-fact ${n}`},h(`h4`,{text:e}),h(`p`,{text:t}));function b(e){let t=h(`button`,{class:`vsc-btn is-small tac-back`,attrs:{type:`button`,"data-test":`chart-back`},on:{click:()=>{r=null,g(),x(),p.querySelector(`[data-code="${e.code}"]`)?.focus()}}},V(o.left,16),`Back to the list`);d(p,h(`article`,{class:`tac-card`},t,h(`h3`,{class:`vsc-display tac-name`},h(`span`,{class:`tac-code`,text:e.code}),h(`span`,{class:`tac-zh`,text:e.zh,attrs:{lang:`zh`}}),h(`span`,{text:e.pinyin})),h(`p`,{class:`tac-channel`},h(`i`,{attrs:{style:`background:${ge[e.channel].colour}`}}),`${ge[e.channel].name}${e.channel===`GV`||e.channel===`CV`?``:` channel`}`),y(`Where it is`,e.where,``),y(`Used in Chinese medicine for`,e.use,`is-tradition`),y(`What fair trials show`,e.trials??`Not certain. This use comes from tradition, and fair trials have not settled whether a needle here helps.`,`is-trials`),h(`p`,{class:`tac-hands`,text:et}),h(`p`,{class:`tac-source`,text:`Place: World Health Organization standard, 2008.${e.source?` ${e.source}.`:``}`}))),p.scrollTop=0}function x(){let e=de(f.value).filter(e=>n===`whole`||f.value||e.region===n),t=f.value?e.length?`${e.length} of ${st.length} points`:`No point on this chart has that name.`:n===`whole`?`Fine lines show the fourteen channels, or meridians, along which tradition says that qi flows. Scientists have not found such channels in the body, but the points are still named after them. Press a part of the figure to look closer.`:`Press a point on the picture: ${ot(n).toLowerCase()}.`;d(p,h(`p`,{class:`tac-intro`,text:t}),h(`div`,{class:`tac-list`},...e.map(e=>h(`button`,{class:`tac-item${ev.has(e.code)?` was-seen`:``}`,attrs:{type:`button`,"data-code":e.code,"data-test":`point-${e.code}`},on:{click:()=>v(e)}},h(`i`,{attrs:{style:`background:${ge[e.channel].colour}`}}),h(`b`,{text:e.code}),h(`span`,{text:e.name}),h(`span`,{class:`tac-zh`,text:e.zh,attrs:{lang:`zh`}})))),h(`p`,{class:`tac-source`,text:`${st.length} of the 361 points in the World Health Organization's standard of 2008. The figure and its lines are simplified.`})),p.scrollTop=0}f.addEventListener(`focus`,()=>{r&&f.select()});let S=new ResizeObserver(()=>g());return S.observe(u),_(`whole`),()=>S.disconnect()}},nv=Math.PI*2,rv={w:100,h:78};function iv(e,t,n){let r=t.length,i=e=>n?t[(e+r)%r]:t[Math.max(0,Math.min(r-1,e))];e.beginPath(),e.moveTo(t[0][0],t[0][1]);for(let t=0;t<(n?r:r-1);t++){let[n,r,a,o]=[i(t-1),i(t),i(t+1),i(t+2)];e.bezierCurveTo(r[0]+(a[0]-n[0])/6,r[1]+(a[1]-n[1])/6,a[0]-(o[0]-r[0])/6,a[1]-(o[1]-r[1])/6,a[0],a[1])}n&&e.closePath()}function av(e,t,n,r=.7,i=un){iv(e,t,!0),e.fillStyle=n,e.fill(),r&&(e.strokeStyle=i,e.lineWidth=r,e.stroke())}function ov(e,t,n,r){iv(e,t,!1),e.strokeStyle=r,e.lineWidth=n,e.lineCap=`round`,e.stroke()}function sv(e,t,n,r=`rgba(140,78,34,0.08)`){e.save(),iv(e,t,!0),e.clip();for(let i=0;i<7;i++)iv(e,t,!0),e.strokeStyle=r,e.lineWidth=n*2*(1-i/7.5),e.stroke();e.restore()}function cv(e,t){let n=r(t);for(let r=0;r<3;r++){let i=34+r*12;e.beginPath(),e.moveTo(-2,80);for(let a=-2;a<=102;a+=4)e.lineTo(a,i-9*Math.abs(Math.sin(a*.045+r*1.7+t))-n()*1.4);e.lineTo(102,80),e.closePath();let a=e.createLinearGradient(0,i-10,0,i+22);a.addColorStop(0,`rgba(96,112,104,${.16-r*.03})`),a.addColorStop(1,`rgba(96,112,104,0)`),e.fillStyle=a,e.fill()}}function lv(e,t,n){ov(e,[t,n],.5,`#8a5a2b`),e.fillStyle=`#c2321e`,e.beginPath(),e.arc(n[0],n[1],1.1,0,nv),e.fill()}var uv={look:{draw:function(e){cv(e,3),e.save(),e.translate(50,7),e.scale(6.5,6.5),e.beginPath(),e.rect(-8,-1,16,12),e.clip(),ln(e,`front`,0),e.fillStyle=`#5b1f1c`,e.beginPath(),e.ellipse(0,8.05,.95,.52,0,0,nv),e.fill(),e.strokeStyle=`#b5604c`,e.lineWidth=.2,e.stroke(),av(e,[[-.66,8],[-.72,8.7],[-.5,9.35],[0,9.6],[.5,9.35],[.72,8.7],[.66,8],[0,7.92]],`#dc7077`,.09,`#8f3438`);let t=e.createRadialGradient(0,8.5,0,0,8.6,.75);t.addColorStop(0,`rgba(255,244,228,0.85)`),t.addColorStop(1,`rgba(255,244,228,0)`),e.fillStyle=t,e.fillRect(-.7,7.9,1.4,1.6),ov(e,[[0,8.2],[.03,8.8],[0,9.2]],.07,`rgba(143,52,56,0.7)`),e.restore(),lv(e,[18,30],[35.4,41]),lv(e,[80,57],[62,51.5]),lv(e,[20,65],[47,65.5])},label:`A face with the tongue put out. Lines point to the eyes, the colour of the face and the tongue.`,notes:[{text:`Eyes`,x:11,y:30},{text:`Colour of the face`,x:85,y:59},{text:`Tongue`,x:10,y:65}]},listen:{draw:function(e){cv(e,8);let t=[[45,20],[40.5,27],[39.5,33],[41,37],[36.5,43],[32.5,48.5],[35,51.5],[39.5,52],[37.2,55.2],[39.4,57.4],[37.6,60],[40.4,62.6],[40,67.5],[45.5,71.5],[55,70.5],[57.5,74],[57,84],[82,84],[80,70],[84,52],[84,32],[75,17],[60,12]],n=e.createLinearGradient(34,0,86,0);n.addColorStop(0,`#f5d7ad`),n.addColorStop(1,`#dba877`),av(e,t,n,0),sv(e,t,6),iv(e,t,!0),e.strokeStyle=un,e.lineWidth=.7,e.stroke(),av(e,[[60,27],[69,28],[76,36],[79,50],[80,60],[85,50],[86.5,34],[78,22]],`#33261f`,.5);let r=[[42.5,23.5],[47,11],[58,4.5],[73,5.5],[84,14],[88,30],[82,30],[70,25],[55,23]];av(e,r,`#2f4b6b`,.6),sv(e,r,5,`rgba(12,24,44,0.09)`),ov(e,[[42.6,22.6],[55,21.6],[70,23.4],[87,29]],2.4,`#c9a24a`),ov(e,[[45,38.4],[48.5,40.4],[53,38.6]],.9,un),ov(e,[[43.4,32],[48,30],[54,31.6]],1.3,`#4a3426`),ov(e,[[37.4,50.8],[39.4,48.4],[40.6,50.4]],.6,`rgba(98,56,28,0.8)`),ov(e,[[37.8,57.4],[42,57.6],[45,56.4]],.7,`#8a4034`),av(e,[[62.5,41],[66,35.5],[72.5,35.5],[75.5,41.5],[73.5,48.5],[70,53],[68.5,58],[64.5,58.5],[63,53]],`#f0c594`,.7),ov(e,[[65,43],[67.5,39],[71.5,39.4],[72.8,43],[70.5,48],[68,51.4]],.7,`rgba(110,62,30,0.8)`),ov(e,[[65.4,48.6],[68.4,46.4],[68.6,43.4]],.7,`rgba(110,62,30,0.8)`),e.lineCap=`round`;for(let t=0;t<4;t++)e.strokeStyle=`rgba(22,118,140,${.95-t*.18})`,e.lineWidth=1.3,e.beginPath(),e.arc(76,46,5+t*4.6,-.62,.62),e.stroke();for(let t=0;t<3;t++)ov(e,[[6+t*2,57-t*4.4],[12+t,53-t*3.6],[18,56.5-t*3.2],[24,52.5-t*1.6],[30,52-t*.6]],1.3,`rgba(122,92,160,${.9-t*.2})`)},label:`A physician with closed eyes. Sound reaches the ear and a smell reaches the nose.`,notes:[{text:`Voice, breath and cough`,x:84.5,y:69},{text:`Smell`,x:13,y:67}]},feel:{draw:function(e){cv(e,14);let t=[[26,53],[28,48],[44,47],[64,47],[79,48],[81,54],[81,65],[78,71],[62,72],[44,72],[28,71],[26,65]],n=e.createLinearGradient(0,46,0,73);n.addColorStop(0,`#b8402f`),n.addColorStop(1,`#6f1d17`),av(e,t,n,.7),ov(e,[[28.4,66.6],[44,68.4],[62,68.4],[79,66.4]],.7,`#e2b659`);for(let t=0;t<7;t++)e.strokeStyle=`rgba(226,182,89,0.75)`,e.lineWidth=.45,e.beginPath(),e.arc(32+t*7.2,63.6,1.7,0,nv),e.stroke();let r=5.3,i=e=>-9+e*r;av(e,[[i(11.6),8],[i(12.3),24],[i(12),44],[i(13.2),46],[i(13.9),26],[i(13.7),10]],`#d29a68`,.7),e.save(),e.translate(-9,50),e.scale(r,r),e.rotate(-Math.PI/2),ln(e,`palm`,0),e.globalAlpha=.55,ov(e,[[.9,1],[1.05,5],[1.12,9],[1.2,12]],.2,`#c2321e`),e.restore();let a=e.createLinearGradient(0,8,0,46);a.addColorStop(0,`#c98f5e`),a.addColorStop(1,`#eabb88`);let o=[9.05,10.1,11.15];av(e,[[i(7.75),10],[i(7.25),22],[i(7.35),32],[i(7.9),35.5],[i(8.45),32],[i(8.6),22],[i(8.7),10]],`#d8a270`,.7);let s=[[i(7.6),-6],[i(7.35),8],[i(7.6),18],[i(8.6),23],[i(10.1),24],[i(11.6),23],[i(12.8),18],[i(13.8),10],[i(13.7),-6]];av(e,s,a,.7),sv(e,s,3),o.forEach((t,n)=>{let r=(1-n)*1.5,o=[[i(t)-2.7-r,17],[i(t)-2.75,29],[i(t)-2.6,41.905],[i(t),45.505],[i(t)+2.6,41.905],[i(t)+2.75,29],[i(t)+2.7-r,17],[i(t)-r,15]];av(e,o,a,.7),sv(e,o,1.8),e.fillStyle=`#fbe4d2`,e.strokeStyle=`rgba(98,56,28,0.6)`,e.lineWidth=.35,e.beginPath(),e.ellipse(i(t),41.305,1.45,2.1,0,0,nv),e.fill(),e.stroke(),ov(e,[[i(t)-1.7,32.4],[i(t),31.7],[i(t)+1.7,32.4]],.4,`rgba(98,56,28,0.6)`)}),av(e,[[i(6.3),-8],[i(6.7),5],[i(10),7.6],[i(13.6),6],[i(14.8),3.6],[i(15.2),-8]],`#2f4b6b`,.6),ov(e,[[i(6.75),4.6],[i(10),7],[i(13.6),5.4],[i(14.8),3]],1.5,`#c9a24a`),lv(e,[22,40],[i(o[0])-1.6,45.505]),lv(e,[i(o[1]),73.5],[i(o[1]),47.305]),lv(e,[84,24],[i(o[2])+1.8,45.305])},label:`A wrist on a red cushion with three fingers on the artery at the thumb side.`,notes:[{text:`chi`,zh:`尺`,x:14,y:38},{text:`guan`,zh:`关`,x:44.5,y:75.5},{text:`cun`,zh:`寸`,x:87,y:23}]}},dv={w:60,h:44},fv={sweet:e=>{let t=[[14,18],[16,28],[23,35],[37,35],[44,28],[46,18]],n=e.createLinearGradient(14,0,46,0);n.addColorStop(0,`#fdfdfb`),n.addColorStop(1,`#c9d3da`),av(e,t,n,.6),ov(e,[[17,25],[24,30],[36,30],[43,25]],1,`#3a66a0`),e.fillStyle=`#e8edf0`,e.strokeStyle=un,e.lineWidth=.6,e.beginPath(),e.ellipse(30,18,16,4.6,0,0,nv),e.fill(),e.stroke(),e.fillStyle=`#e9b23a`,e.beginPath(),e.ellipse(30,18.4,13.6,3.4,0,0,nv),e.fill();for(let[t,n,r,i]of[[52,36,4,.2],[57,38,3,.6],[49,39.5,2.6,.9],[30,7,3,.5],[36,3.6,2.2,.2],[25,3.4,2,.8]])e.save(),e.translate(t,n),e.rotate(i),e.fillStyle=`#ffffff`,e.strokeStyle=`#8fa3b0`,e.lineWidth=.4,e.fillRect(-r/2,-r/2,r,r),e.strokeRect(-r/2,-r/2,r,r),e.restore()},son:e=>{av(e,[[14,30],[17,42],[35,42],[38,30]],`#8f4a2c`,.6),e.fillStyle=`#f59a2d`,e.beginPath(),e.ellipse(26,37,4.6,3,0,0,nv),e.fill();let t=[[15,22],[17,29],[26,31],[35,29],[37,22],[33,17],[19,17]];av(e,t,`#5d4334`,.6),sv(e,t,3,`rgba(20,10,4,0.1)`),av(e,[[19,16.5],[26,13],[33,16.5],[26,18]],`#7a5a45`,.6),ov(e,[[37,21],[42,19],[45,20]],2,`#5d4334`);for(let t=0;t<3;t++)ov(e,[[22+t*4,11],[20.5+t*4,8],[23.5+t*4,5],[22+t*4,1.5]],.9,`rgba(120,140,140,0.6)`);e.save(),e.translate(51,38),e.rotate(.35),e.fillStyle=`#e9d7a4`,e.strokeStyle=un,e.lineWidth=.6,e.beginPath(),e.ellipse(0,-12,7,8,0,0,nv),e.fill(),e.stroke();for(let t=-2;t<=2;t++)ov(e,[[0,-4],[t*2.6,-18.6+Math.abs(t)]],.35,`rgba(98,56,28,0.6)`);ov(e,[[0,-4],[0,4]],1.3,`#8a5a2b`),e.restore()},king:e=>{av(e,[[19,20],[20,33],[40,33],[41,20]],`#8b1f1a`,.6),ov(e,[[19.6,31],[40.4,31]],2.4,`#d7a93c`),ov(e,[[8,24],[52,24]],1,`#d7a93c`),e.fillStyle=`#26211f`,e.strokeStyle=`#d7a93c`,e.lineWidth=.7,e.beginPath(),e.moveTo(9,15),e.lineTo(51,15),e.lineTo(47,20.5),e.lineTo(13,20.5),e.closePath(),e.fill(),e.stroke();let t=[`#c23030`,`#f5f0e0`,`#2f8a5a`,`#f5b800`];for(let n=0;n<9;n++)for(let r=0;r<6;r++)e.fillStyle=t[(n+r)%4],e.beginPath(),e.arc(14+n*4,23+r*2.7,.95,0,nv),e.fill()}},pv=[{id:`look`,zh:`望`,pinyin:`wàng`,name:`Look`,text:[`The physician starts before the patient says a word. How do you walk, sit and breathe? What colour is your face? Then comes the tongue: its colour, its shape and its coating.`,`The oldest book of tongue pictures that survives dates from 1341 and shows 36 tongues. Doctors everywhere look first too. Yellow eyes and skin, for example, are a sign of jaundice, when too much bilirubin builds up in the blood. In tests, though, experts who looked at the same tongue often disagreed about its finer signs.`],source:`Aoshi shanghan jinjing lu, 1341 (Wellcome Collection), and studies of tongue reading, 2008 and 2020`},{id:`listen`,zh:`闻`,pinyin:`wén`,name:`Listen and smell`,text:[`One character, two senses: 闻 means both to hear and to smell. The physician listens for a weak voice, a wheeze or a deep cough, and notices the smell of the breath.`,`The Huangdi Neijing, a classic about 2000 years old, pairs five sounds of the voice with five organs: shouting, laughing, singing, weeping and groaning. That is tradition, and tests have not shown it. In 1816 the French doctor René Laennec rolled up some paper to hear a patient's heart better. It was the first stethoscope.`],source:`Huangdi Neijing, and the United States National Library of Medicine on Laennec`},{id:`ask`,zh:`问`,pinyin:`wèn`,name:`Ask`,text:[`What hurts, and since when? Do you sleep well? Are you thirsty? A patient knows things that nobody can see, so the physician asks.`,`About 400 years ago the physician Zhang Jiebin put the most useful questions into a short song, so that students would not forget one. Later teachers changed its last two lines, and the ten shown here are from that version. Doctors everywhere do the same. They call it taking the history, and they learn a list of questions for it too.`],source:`The song of ten questions by Zhang Jiebin (1563 to 1640)`},{id:`feel`,zh:`切`,pinyin:`qiè`,name:`Feel the pulse`,text:[`Three fingers rest on the wrist, over the artery, at places called cun, guan and chi. The patient's wrist lies on a small cushion. Museums keep pottery ones more than a thousand years old.`,`In the third century Wang Shuhe wrote a whole book about the pulse, with 24 kinds, such as floating, slippery and tight. Anybody can learn to count a pulse and feel whether it is steady, and doctors do so every day. When practitioners were tested on the finer kinds, they agreed only some of the time.`],source:`Wang Shuhe, Mai Jing, third century, the Cernuschi Museum in Paris, and studies of pulse reading`}],mv=[{name:`Chills and fever`,icon:`M10 13.6V5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0M12 9v8M17 6h2.5M17 9.5h2.5`},{name:`Sweat`,icon:`M8 4c-2.6 3.6-4 5.6-4 7.5a4 4 0 0 0 8 0C12 9.6 10.6 7.6 8 4M17 11c-1.9 2.6-3 4.2-3 5.7a3 3 0 0 0 6 0c0-1.5-1.1-3.1-3-5.7`},{name:`Head and body`,icon:`M12 3a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 12 3M5.5 21v-3.5c0-3.5 2.6-5.5 6.5-5.5s6.5 2 6.5 5.5V21`},{name:`Toilet`,icon:`M6 3h5v9H6zM5 12h14c0 3.6-2.4 5.6-5 6.2V21H9v-3c-2.4-.8-4-2.8-4-6`},{name:`Food and drink`,icon:`M3 12h18c0 4.3-2.9 7-6 7.8V21H9v-1.2C5.9 19 3 16.3 3 12M8 9l7-6M11.5 9 18 4`},{name:`Chest`,icon:`M12 4v16M12 7C8.5 6 5.5 7.5 5 11M12 7c3.5-1 6.5.5 7 4M12 11.5c-3-1-5.5 0-6.2 3M12 11.5c3-1 5.5 0 6.2 3M12 16c-2-.7-4 0-4.7 2.2M12 16c2-.7 4 0 4.7 2.2`},{name:`Hearing`,icon:`M7 10a5.5 5.5 0 1 1 10.3 2.7c-1.3 2.1-2.9 2.6-2.9 4.8a3 3 0 0 1-5.5 1.7M10 10.5a2.5 2.5 0 1 1 4 2c-1 .8-1.5 1.2-1.5 2.3`},{name:`Thirst`,icon:`M6 4h12l-1.5 16h-9zM6.7 11c1.8-1.2 3.5-1.2 5.3 0s3.5 1.2 5.3 0`},{name:`Past illness`,icon:`M12 21a9 9 0 1 0-8.5-6M3 10v5h5M12 7v5.5l3.5 2`},{name:`What set it off`,icon:`M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13M15.5 15.5 21 21M8.7 8.8a2 2 0 1 1 2.6 2.2c-.6.3-.8.6-.8 1.3M10.5 14v.1`}],hv=[{id:`sweet`,title:`The sweet clue`,text:`Some patients were always thirsty and passed water all day. The illness was called xiaoke (消渴). A Chinese book of the year 752 by Wang Tao, quoting an older book, adds an odd detail: their urine was sweet. It does not say who tasted it! In England, Thomas Willis wrote the same in the 1670s, and in 1776 Matthew Dobson showed that the sweetness was sugar. It sounds very much like what we now call diabetes.`,source:`Wang Tao, Waitai Miyao, 752, and the Science History Institute`},{id:`son`,title:`A good son's worry`,text:`Yu Qianlou (庾黔娄) is one of the Twenty-four Filial Exemplars, old stories about people who cared for their parents. A doctor tells Yu that a bitter taste would be a good sign and a sweet taste a bad one, so Yu tastes his sick father's stool. It is sweet, and he is very worried. The story was told to praise a son's love. It is not a medical test.`,source:`The Twenty-four Filial Exemplars`},{id:`king`,title:`A king's trick`,text:`King Goujian of Yue lost a war and had to serve King Fuchai of Wu. When Fuchai fell ill, the story says, Goujian tasted his stool and cheerfully promised him that he would get well. Fuchai was so touched that he let Goujian go home. Years later Goujian came back with an army and beat him. The story was written down about 500 years after they lived, so nobody can be sure of it. It is a tale about power.`,source:`Wu Yue Chunqiu, about the first century`}],gv={title:`Today: dip, do not sip`,text:`Nobody needs to taste anything now. The pad on this strip holds an enzyme that reacts with glucose, and a dye that changes colour when it does.`,cups:[{name:`Cup 1`,glucose:0,says:`Cup 1: the pad keeps its colour, so there is no glucose to see.`},{name:`Cup 2`,glucose:2,says:`Cup 2: the pad turns brown. There is a lot of glucose, and nobody had to taste it.`}],key:[{name:`None`,colour:`#7cc7c4`},{name:`Some`,colour:`#86a34a`},{name:`A lot`,colour:`#7b4a1f`}],close:`Medicine keeps what passes its tests. The sweet clue passed, and it became this strip. The other two stayed stories.`,note:`The cups are made up, and real strips have their own colours. Only a doctor can say whether somebody has diabetes.`},_v=z({page:()=>ny}),ey=new Set;function ty(e,t,n){let r=1100/e,i=h(`canvas`,{attrs:{width:1100,height:Math.round(t*r)}}),a=i.getContext(`2d`);return a&&(a.scale(r,r),a.lineJoin=`round`,n(a)),i}var ny={title:`The four examinations`,wide:!0,render(e,t){let n=h(`div`,{class:`tw-main`,attrs:{"aria-live":`polite`}}),r=pv.map(e=>h(`button`,{class:`tw-key`,attrs:{type:`button`,"data-test":`way-${e.id}`,"aria-label":e.name},on:{click:()=>s(e)}},h(`b`,{text:e.zh,attrs:{lang:`zh`}}),h(`span`,{text:e.name}))),i=h(`button`,{class:`tw-key is-old`,attrs:{type:`button`,"data-test":`way-old`},on:{click:()=>c()}},h(`span`,{text:`Odd old ways`}));e.append(h(`div`,{class:`tw`},h(`div`,{class:`tw-scroll`},h(`div`,{class:`tw-silk`,attrs:{role:`group`,"aria-label":`The four ways`}},...r,i)),n));function a(e){for(let t of[...r,i])t.setAttribute(`aria-pressed`,String(t===e));n.scrollTop=0,e.scrollIntoView({block:`nearest`,inline:`nearest`})}let o=!0;function s(e){let l=pv.indexOf(e);a(r[l]),o||t.sound(`open`),o=!1;let u=pv.every(e=>ey.has(e.id));ey.add(e.id),r[l].classList.add(`was-read`),!u&&pv.every(e=>ey.has(e.id))&&t.did(`tcm-saw-scroll`);let f=pv[l+1];n.className=`tw-main is-${e.id}`,d(n,ry(e),h(`article`,{class:`tw-words`},h(`h3`,{class:`vsc-display tw-name`},h(`span`,{class:`tw-zh`,text:e.zh,attrs:{lang:`zh`}}),h(`span`,{text:e.name}),h(`span`,{class:`tw-pinyin`,text:e.pinyin})),...e.text.map(e=>h(`p`,{text:e})),h(`p`,{class:`tw-source`,text:`Source: ${e.source}.`}),h(`button`,{class:`vsc-btn is-small tw-next`,attrs:{type:`button`,"data-test":`way-next`},on:{click:()=>{f?s(f):c(),(f?r[l+1]:i).focus({preventScroll:!0})}}},f?`Next: ${f.name}`:`Next: odd old ways`,V(`M9 5l7 7-7 7`,16))))}function c(){a(i),t.sound(`open`),i.classList.add(`was-read`),n.className=`tw-main is-old`,d(n,h(`div`,{class:`tw-tales`},...hv.map(iy)),ay(t))}s(pv[0])}};function ry(e){if(e.id===`ask`)return h(`ol`,{class:`tw-pic tw-ten`,attrs:{"aria-label":`The ten questions`}},...mv.map((e,t)=>h(`li`,{},V(e.icon,34),h(`b`,{text:String(t+1)}),h(`span`,{text:e.name}))));let t=uv[e.id],n=ty(rv.w,rv.h,t.draw);return n.setAttribute(`role`,`img`),n.setAttribute(`aria-label`,t.label),h(`div`,{class:`tw-pic`,attrs:{"data-zh":e.zh}},h(`div`,{class:`tw-canvas`},n,...t.notes.map(e=>{let t=h(`span`,{class:`tw-note`},e.text,e.zh?h(`b`,{text:` ${e.zh}`,attrs:{lang:`zh`}}):null);return t.style.left=`${e.x}%`,t.style.top=`${e.y/rv.h*100}%`,t})))}function iy(e){let t=ty(dv.w,dv.h,fv[e.id]);return t.setAttribute(`aria-hidden`,`true`),h(`article`,{class:`tw-tale`},t,h(`div`,{},h(`h4`,{text:e.title}),h(`p`,{text:e.text}),h(`p`,{class:`tw-source`,text:`Source: ${e.source}.`})))}function ay(e){let t=h(`p`,{class:`tw-says`,text:`Drag the strip into a cup, or press a button.`,attrs:{"aria-live":`polite`}}),n=h(`i`),r=h(`div`,{class:`tw-strip`,attrs:{"data-test":`strip`,"aria-hidden":`true`}},n),i=gv.cups.map((e,t)=>h(`div`,{class:`tw-cup`,attrs:{"data-test":`cup-${t+1}`}},h(`i`),h(`span`,{text:e.name}))),a=h(`div`,{class:`tw-table`},r,...i),o=0,s=(e,t)=>{r.style.transform=`translate(${e}px, ${t}px)`},c=()=>{r.classList.remove(`is-held`),s(0,0)};function l(a){window.clearTimeout(o);let l=i[a],u=r.offsetLeft+r.offsetWidth/2,d=r.offsetTop+r.offsetHeight;n.style.background=gv.key[0].colour,r.classList.remove(`is-held`),s(l.offsetLeft+l.offsetWidth/2-u,l.offsetTop+l.offsetHeight*.5-d),e.sound(`splash`),t.textContent=`Wait for the colour.`;let f=e.reducedMotion?50:900;o=window.setTimeout(()=>{c();let r=gv.cups[a];n.style.background=gv.key[r.glucose].colour,o=window.setTimeout(()=>{t.textContent=r.says,e.sound(r.glucose?`right`:`pop`)},f)},f)}let u=null;r.addEventListener(`pointerdown`,e=>{window.clearTimeout(o),u={x:e.clientX,y:e.clientY,id:e.pointerId},r.setPointerCapture(e.pointerId),r.classList.add(`is-held`),n.style.background=gv.key[0].colour,e.preventDefault()}),r.addEventListener(`pointermove`,e=>{u?.id===e.pointerId&&s(e.clientX-u.x,e.clientY-u.y)});let d=e=>{if(u?.id!==e.pointerId)return;u=null;let t=r.getBoundingClientRect(),n=t.left+t.width/2,a=i.findIndex(e=>{let r=e.getBoundingClientRect();return n>r.left-14&&n<r.right+14&&t.bottom>r.top-14&&t.bottom<r.bottom+60});a>=0?l(a):c()};return r.addEventListener(`pointerup`,d),r.addEventListener(`pointercancel`,d),h(`section`,{class:`tw-dip`},h(`h4`,{text:gv.title}),h(`p`,{text:gv.text}),a,h(`div`,{class:`tw-keyrow`},...gv.key.map(e=>{let t=h(`i`);return t.style.background=e.colour,h(`span`,{},t,e.name)})),h(`div`,{class:`tw-dips`},...gv.cups.map((e,t)=>h(`button`,{class:`vsc-btn is-small`,text:`Dip in ${e.name.toLowerCase()}`,attrs:{type:`button`,"data-test":`dip-${t+1}`},on:{click:()=>l(t)}}))),t,h(`p`,{class:`tw-close`,text:gv.close}),h(`p`,{class:`tw-source`,text:gv.note}))}var oy=z({page:()=>sy}),sy=tg(`Herbs`,`cabinet`),cy=z({page:()=>uy}),ly=.45,uy={title:`Dome theatre tickets`,wide:!0,render(e,t){let n=h(`div`,{class:`dt`});d(e,n);let r=rn.ticket;r&&hn(r,rn.now())!==`over`?_y(n,t,r):py(n,t,!!r)}},dy=(e,t,n,r)=>h(`button`,{class:`vsc-btn${t?` is-primary`:``}`,text:e,attrs:{type:`button`,"data-test":n},on:{click:r}});function fy(e,t,n,r){let i=h(`canvas`,{attrs:{width:t,height:n,role:`img`,"aria-label":r}});return e(i.getContext(`2d`),t,n),i}function py(e,t,n){let r=rn.now(),i=fn.some(e=>e.times.some(e=>fr(e,r.minutes)));d(e,h(`p`,{class:`dt-now`},h(`span`,{text:`It is ${k(r.minutes)}. `}),h(`span`,{class:`vsc-muted`,text:i?n?`Your ticket is out of date. Choose another show, it costs nothing.`:`Touch the time of the show you want. Tickets are free.`:`Today’s last show has begun. The first film tomorrow is at 10:30 am.`})),h(`div`,{class:`dt-films`},...fn.map(n=>my(e,t,n,r.minutes))))}function my(e,t,n,r){let i=n.times.find(e=>fr(e,r));return h(`section`,{class:`dt-film`,attrs:{"aria-label":n.title}},fy((e,t,r)=>lt(n.id,e,t,r),420,630,`Poster of the film ${n.title}`),h(`div`,{class:`dt-times`},h(`h3`,{class:`vsc-display`,text:n.title}),h(`p`,{class:`vsc-muted`,text:n.line}),h(`div`,{class:`dt-grid`,attrs:{role:`group`,"aria-label":`Shows of ${n.title}`}},...n.times.map(a=>{let o=fr(a,r);return h(`button`,{class:`dt-time vsc-num${a===i?` is-next`:``}`,text:k(a),attrs:{type:`button`,disabled:!o,"data-test":`ticket-${n.id}-${a}`,"aria-label":`${k(a)}${o?``:`, over`}`},on:{click:()=>{t.sound(`click`),gy(e,t,{film:n.id,time:a,day:rn.now().day})}}})}))))}function hy(e){let t=rr(e.film);return h(`div`,{class:`dt-ticket`},h(`div`,{class:`dt-shot`},fy((t,n,r)=>me(e.film,t,n,r),520,200,``)),h(`div`,{class:`dt-print`},h(`small`,{text:`Dome theatre, admit one`}),h(`strong`,{class:`vsc-display`,text:t.title}),h(`span`,{class:`dt-when vsc-num`,text:k(e.time)}),h(`small`,{text:`Day ${e.day}, any seat`})))}function gy(e,t,n){let r=hy(n);r.classList.add(`is-new`,`is-printing`),r.addEventListener(`animationend`,()=>r.classList.remove(`is-printing`));let i=!1,a=()=>{i||(i=!0,rn.ticket=n,t.sound(`find`),r.style.transform=``,r.classList.remove(`is-new`,`is-held`,`is-printing`),r.classList.add(`is-taken`),setTimeout(()=>{e.isConnected&&(t.close(),t.note(`Your ticket is in your pocket`,`${rr(n.film).title}, ${k(n.time)}. Go in through the doors of the dome and take any seat.`))},t.reducedMotion?60:620))},o=null,s=e=>{let t=Math.max(0,e-o);r.style.transform=`translateY(${t}px)`,t>r.offsetHeight*ly&&a()};r.addEventListener(`pointerdown`,e=>{i||(o=e.clientY,r.setPointerCapture(e.pointerId),r.classList.remove(`is-printing`),r.classList.add(`is-held`),e.preventDefault())}),r.addEventListener(`pointermove`,e=>o!==null&&!i&&s(e.clientY));let c=()=>{o=null,i||(r.classList.remove(`is-held`),r.style.transform=``)};r.addEventListener(`pointerup`,e=>{o!==null&&!i&&s(e.clientY),c()}),r.addEventListener(`pointercancel`,c),t.sound(`whoosh`),d(e,h(`div`,{class:`dt-machine`},h(`p`,{class:`dt-ask`,attrs:{role:`status`},text:`Here is your ticket. Pull it out of the slot.`}),h(`div`,{class:`dt-slot`},h(`span`,{class:`dt-light`})),h(`div`,{class:`dt-mouth`},r),h(`div`,{class:`dt-row`},dy(`Take the ticket`,!0,`ticket-take`,a),dy(`Another show`,!1,`ticket-back`,()=>py(e,t,!1)))))}function _y(e,t,n){d(e,h(`div`,{class:`dt-machine`},h(`p`,{class:`dt-ask`,text:hn(n,rn.now())===`on`?`Your show is about to begin. Go in and take any seat.`:`You have a ticket for the ${k(n.time)} show. Take a seat in the dome, and the time until then will pass.`}),h(`div`,{class:`dt-mouth is-open`},hy(n)),h(`div`,{class:`dt-row`},dy(`Keep this ticket`,!0,`ticket-keep`,()=>t.close()),dy(`Change it`,!1,`ticket-change`,()=>py(e,t,!1)))))}var e2={first:10,second:5,third:2,quick:10,rounds:6},t2=e2.rounds*(4*e2.first+e2.quick),n2=[e2.first,e2.second,e2.third],r2=e=>Math.max(0,Math.min(e2.quick,e2.quick-Math.floor((e-e2.quick)/2))),i2=(e=`lightred`,t=`thin`,n=`plain`)=>({body:e,coat:t,shape:n}),a2=[[{look:i2(`red`,`yellow`),is:[`red`,`yellow`]},{look:i2(`red`,`thin`),is:[`red`,`thin`]},{look:i2(`pale`,`thick`),is:[`pale`,`thick`]},{look:i2(`pale`,`thin`),is:[`pale`,`thin`]}],[{look:i2(`red`,`peeled`),is:[`red`,`peeled`]},{look:i2(`lightred`,`peeled`),is:[`lightred`,`peeled`]},{look:i2(`purple`,`thin`),is:[`purple`,`thin`]},{look:i2(`purple`,`thick`),is:[`purple`,`thick`]}]],o2=[[{look:i2(`pale`,`thin`,`marks`),is:[`pale`,`marks`]},{look:i2(`pale`,`thin`,`swollen`),is:[`pale`,`swollen`]},{look:i2(`red`,`peeled`,`cracks`),is:[`red`,`cracks`]},{look:i2(`red`,`yellow`,`plain`),is:[`red`,`plain`]}],[{look:i2(`pale`,`thick`,`cracks`),is:[`pale`,`cracks`]},{look:i2(`lightred`,`yellow`,`cracks`),is:[`lightred`,`cracks`]},{look:i2(`purple`,`thin`,`marks`),is:[`purple`,`marks`]},{look:i2(`lightred`,`thick`,`marks`),is:[`lightred`,`marks`]}]];function s2(e){let t=r(e),n=e=>{let n=[...e];for(let e=n.length-1;e>0;e--){let r=Math.floor(t()*(e+1));[n[e],n[r]]=[n[r],n[e]]}return n},i=n([`warm`,`warm`,`cool`,`day`]);return[{title:`Colour`,ask:`Look at the edges and the tip, where the coat is thinnest.`,paper:!1,of:[`pale`,`lightred`,`red`,`purple`].map(e=>({look:i2(e),is:[e]}))},{title:`Coat`,ask:`Look at the layer in the middle and at the back.`,paper:!1,of:[`thin`,`thick`,`yellow`,`peeled`].map(e=>({look:i2(`lightred`,e),is:[e]}))},{title:`Shape`,ask:`Look along the edges and across the top.`,paper:!1,of:[`plain`,`marks`,`cracks`,`swollen`].map(e=>({look:i2(`lightred`,`thin`,e),is:[e]}))},{title:`Colour in different light`,ask:`Each lamp has its own colour. The card beside the tongue is really white, so judge the tongue against the card.`,paper:!0,of:[`pale`,`lightred`,`red`,`purple`].map((e,t)=>({look:i2(e),is:[e],light:i[t]}))},{title:`Colour and coat`,ask:`Two things at once: the colour at the edges, and the coat in the middle.`,paper:!1,of:a2[t()<.5?0:1]},{title:`Colour and shape`,ask:`The colour at the edges, and the shape. Do not let the coat mislead you.`,paper:!1,of:o2[t()<.5?0:1]}].map(({of:e,...r})=>{let i=e.map((e,n)=>({id:n,look:e.look,is:e.is,light:e.light??`day`,seed:Math.floor(t()*1e6)})),a=e=>e.is.length>1?gt(e.is[0],e.is[1]):pr[e.is[0]].name;return{...r,cards:n(i),trays:n(i).map(e=>({card:e.id,name:a(e)}))}})}var c2=class{rounds;at=0;score=0;done=new Set;bonus=0;clean=0;misses=new Map;began=0;constructor(e,t){this.rounds=s2(e),this.began=t}get round(){return this.rounds[Math.min(this.at,this.rounds.length-1)]}get roundOver(){return this.done.size===this.round.cards.length}get over(){return this.at>=this.rounds.length}place(e,t,n){if(this.over||this.done.has(e)||this.done.has(t))return null;let r=this.round.cards.find(t=>t.id===e),i=this.round.trays.find(e=>e.card===t);if(!r||!i)return null;let a=this.misses.get(e)??0;if(e!==t){this.misses.set(e,a+1);let n=this.round.cards.find(e=>e.id===t),i=n.is.find(e=>!r.is.includes(e))??n.is[0];return{right:!1,points:0,say:`Not this one. ${pr[i].name}: ${pr[i].see[0].toLowerCase()}${pr[i].see.slice(1)}`}}let o=n2[a]??0;return this.score+=o,this.done.add(e),a||this.clean++,this.roundOver&&(this.bonus=this.misses.size?0:r2(n-this.began),this.score+=this.bonus),{right:!0,points:o,say:r.is.length>1?`${i.name}. Tradition reads ${pr[r.is[0]].reads} from the colour, and ${pr[r.is[1]].reads} from the ${r.is[1]in l2?`shape`:`coat`}.`:hr(r.is[0])}}next(e){this.roundOver&&!this.over&&(this.at++,this.done.clear(),this.misses.clear(),this.bonus=0,this.began=e)}},l2={plain:1,marks:1,cracks:1,swollen:1},u2={unavailable:`This browser cannot open a camera here. The matching game needs none.`,blocked:`The camera was not allowed, and that is fine. The matching game needs none. If you have just allowed it, this page may load again and bring you back here. To use the mirror after all, allow the camera with the sign beside the address of this page. Inside an app there may be no such sign: open the page in your browser instead.`,none:`No camera was found on this device. The matching game needs none.`,busy:`The camera is in use by another program. Close that one and try again.`},d2=()=>typeof navigator<`u`&&!!navigator.mediaDevices?.getUserMedia,f2=class{video=document.createElement(`video`);stream=null;closed=!1;constructor(){this.video.muted=!0,this.video.playsInline=!0}async open(){if(!d2())return`unavailable`;try{let e=await navigator.mediaDevices.getUserMedia({audio:!1,video:{facingMode:`user`,width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}}});return this.closed?(e.getTracks().forEach(e=>e.stop()),`busy`):(this.stream=e,this.video.srcObject=e,await this.video.play(),null)}catch(e){this.close();let t=e?.name;return t===`NotFoundError`||t===`OverconstrainedError`?`none`:t===`NotReadableError`||t===`AbortError`?`busy`:`blocked`}}get ready(){return this.video.readyState>=2&&this.video.videoWidth>0}shown=-1;get fresh(){return!this.ready||this.video.currentTime===this.shown?!1:(this.shown=this.video.currentTime,!0)}drawTo(e){let[t,n]=[this.video.videoWidth,this.video.videoHeight],{width:r,height:i}=e.canvas,a=Math.min(t,n)/(Math.min(t,n)>=700?1.45:1.15);e.save(),e.setTransform(-1,0,0,1,r,0),e.drawImage(this.video,(t-a)/2,(n-a)/2,a,a,0,0,r,i),e.restore()}close(){this.closed=!0,this.stream?.getTracks().forEach(e=>e.stop()),this.stream=null,this.video.srcObject=null}},p2=Float32Array.from({length:256},(e,t)=>{let n=t/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4}),m2=e=>p2[Math.max(0,Math.min(255,Math.round(e)))],h2=e=>Math.max(0,Math.min(255,255*(e<=.0031308?12.92*e:1.055*e**(1/2.4)-.055))),g2=e=>e>216/24389?Math.cbrt(e):(24389/27*e+16)/116;function _2(e,t,n){let r=g2((.4124564*e+.3575761*t+.1804375*n)/.95047),i=g2(.2126729*e+.7151522*t+.072175*n),a=g2((.0193339*e+.119192*t+.9503041*n)/1.08883);return[116*i-16,500*(r-i),200*(i-a)]}var e4=(e,t,n)=>.2126729*e+.7151522*t+.072175*n,t4=e=>Math.atan2(e[2],e[1])*180/Math.PI,n4={top:.06,tip:.94,half:.33},r4={w:128,h:160};function i4(e){let{top:t,tip:n,half:r}=n4;if(e<t||e>n)return 0;let i=(e-t)/(n-t);return r*(i<.55?.9+.1*Math.sin(i/.55*Math.PI*.5):Math.sqrt(1-((i-.55)/.45)**2.2))}var a4=.82;function o4(e){let t=e.width*e.height,n=[0,0,0],r=0,i=[];for(let a=0;a<t;a++){let[t,o,s]=[0,1,2].map(t=>p2[e.data[a*4+t]]);n[0]+=t,n[1]+=o,n[2]+=s,i.push(e4(t,o,s)),Math.max(e.data[a*4],e.data[a*4+1],e.data[a*4+2])>=253&&r++}let a=n.map(e=>e/t),o=e4(...a),s=Math.sqrt(i.reduce((e,t)=>e+(t-o)**2,0)/t)/Math.max(o,1e-6),c=Math.max(...a)/Math.max(1e-4,Math.min(...a));return{fault:o<.1?`dark`:s>.22||c>3.4?`missing`:null,light:a,bleached:r/t>.3}}var s4={pale:[56.18,16.93,8.69],lightred:[53.31,20.63,7.6],red:[48.43,24.21,5.32],purple:[52.46,16.47,-1.39]};function c4(e,t=0){let n=3.2+t,r=Object.keys(s4).map(t=>{let r=s4[t],i=(.3*(e[0]-r[0]))**2+(e[1]-r[1])**2+(e[2]-r[2])**2;return{k:t,p:Math.exp(-i/(2*n*n)),d:Math.sqrt(i)}}),i=r.reduce((e,t)=>e+t.p,0);r.sort((e,t)=>e.d-t.d);let a=Math.min(1,12/Math.max(12,r[0].d));return{best:r[0].k,next:r[1].k,sure:i>1e-12?r[0].p/i*a:.25}}function l4(e,t,n){let r=(e,t,n)=>Math.min(1,.5+.5*Math.abs(e-t)/n);return t<.22?{best:`peeled`,next:`thin`,sure:r(t,.22,.2)}:n>7?{best:`yellow`,next:e>.6?`thick`:`thin`,sure:r(n,7,7)}:e>.6?{best:`thick`,next:`thin`,sure:r(e,.6,.2)}:{best:`thin`,next:e>.45?`thick`:`peeled`,sure:Math.min(r(e,.6,.2),r(t,.22,.3))}}function u4(e,t){if(t.fault)return{fault:t.fault};let{width:n,height:r,data:i}=e,a=t.light.map(e=>a4/Math.max(e,1e-4)),o=new Float32Array(n*r*3);for(let e=0;e<n*r;e++){let t=_2(Math.min(1.2,p2[i[e*4]]*a[0]),Math.min(1.2,p2[i[e*4+1]]*a[1]),Math.min(1.2,p2[i[e*4+2]]*a[2]));o.set(t,e*3)}let s=(e,t)=>{let r=(t*n+e)*3;return[o[r],o[r+1],o[r+2]]},c=(e,t,i,a)=>{let o=[];for(let c=Math.ceil(e*r);c<t*r;c++){let e=i4((c+.5)/r)*n;for(let t=0;t<n;t++){let r=Math.abs(t+.5-n/2)/Math.max(e,1e-6);e>0&&r>=i&&r<a&&o.push(s(t,c))}}return o},l=[...c(.35,.76,.7,.9),...c(.78,.9,0,.75)],u=d4(l),d=t4(u);if(u[0]>62&&u[1]>=8&&d<44&&d>-60)return{fault:`missing`};let f=l.filter(e=>e[1]>7&&t4(e)<48&&t4(e)>-50).length/l.length;if(u[1]<8||d>44||d<-45||f<.6||u[0]<12)return{fault:`tongue`};let p=c4(u,t.bleached?2.5:0),m=c(.18,.6,0,.55),h=m.filter(e=>1-e[1]/u[1]>.2&&e[0]>u[0]-8),g=h.length/m.length,_=h.length?d4(h):u;return{body:p,coat:l4(1-_[1]/u[1],g,_[2]-u[2]),marks:m4(p4(o,n,r),n,r),cracks:f4(o,n,r),colour:u,bleached:t.bleached}}function d4(e){return[0,1,2].map(t=>{let n=e.map(e=>e[t]).sort((e,t)=>e-t);return n[Math.floor(n.length/2)]??0})}function f4(e,t,n){let r=new Float64Array((t+1)*(n+1));for(let i=0;i<n;i++)for(let n=0,a=0;n<t;n++)r[(i+1)*(t+1)+n+1]=r[i*(t+1)+n+1]+(a+=e[(i*t+n)*3]);let i=Math.max(3,Math.round(t/26)),a=0,o=0;for(let s=Math.ceil(.2*n);s<.8*n;s++){let c=i4((s+.5)/n)*t;for(let l=i;l<t-i;l++){let u=Math.abs(l+.5-t/2);if(u>c*.72||u<t*.05)continue;let[d,f,p,m]=[l-i,l+i+1,Math.max(0,s-i),Math.min(n,s+i+1)],h=(r[m*(t+1)+f]-r[p*(t+1)+f]-r[m*(t+1)+d]+r[p*(t+1)+d])/((f-d)*(m-p));o++,e[(s*t+l)*3]<h-7&&a++}}let s=a/Math.max(1,o);return s>.3?`unclear`:s>.03?`yes`:s>.012?`unclear`:`no`}function p4(e,t,n){let r=e;for(let[i,a]of[[1,0],[0,1]]){let o=new Float32Array(e.length);for(let e=0;e<n;e++)for(let s=0;s<t;s++)for(let c=0;c<3;c++){let l=0;for(let o=-2;o<=2;o++)l+=r[(Math.min(n-1,Math.max(0,e+o*a))*t+Math.min(t-1,Math.max(0,s+o*i)))*3+c];o[(e*t+s)*3+c]=l/5}r=o}return r}function m4(e,t,n){let r=(n,r,i)=>{let[a,o]=[(n*t+r)*3,(n*t+i)*3];return Math.hypot(.6*(e[a]-e[o]),e[a+1]-e[o+1],e[a+2]-e[o+2])},i=Math.ceil(.26*n),a=Math.floor(.68*n),o=0,s=0;for(let e of[-1,1]){let c=[];for(let o=i;o<a;o++){let i=i4((o+.5)/n)*t,a=i,s=0;for(let n=i*.8;n<Math.min(i*1.36,t/2-4);n++){let i=Math.round(t/2+e*n),c=r(o,Math.min(t-1,Math.max(0,i-2*e)),Math.min(t-1,Math.max(0,i+2*e)));c>s&&([s,a]=[c,n])}c.push(a/t)}let l=c.map((e,t)=>[c[Math.max(0,t-2)],c[Math.max(0,t-1)],c[t],c[Math.min(c.length-1,t+1)],c[Math.min(c.length-1,t+2)]].sort((e,t)=>e-t)[2]),u=Math.round(n*.075),d=l.map((e,t)=>{let[n,r]=[Math.max(0,t-u),Math.min(l.length,t+u+1)],i=0;for(let e=n;e<r;e++)i+=l[e];return e-i/(r-n)});s=Math.max(s,Math.sqrt(d.reduce((e,t)=>e+t*t,0)/d.length));let f=!1;for(let e of d)e>.006?f=!0:e<-.006&&f&&(f=!1,o++)}return s>.04?`unclear`:o>=5?`yes`:o>=3?`unclear`:`no`}var h4=e=>e>=.66?`fairly sure`:e>=.42?`not very sure`:`cannot tell`,g4=class{taken=null;take(e){this.forget(),this.taken=e}forget(){this.taken?.zone.data.fill(0),this.taken=null}},_4=`Cannot tell`,e3=e=>`“${pr[e].name}”`;function t3(e){let t=new Set,n=e=>{let n=fe(e).filter(e=>!t.has(e));return n.forEach(e=>t.add(e)),{feature:e,tradition:ct(e),words:n.map(e=>gr[e])}},r=(...e)=>e.map(e=>on[e]).filter(e=>!!e),i=(e,t,i)=>{let a=h4(t.sure),o=a===`fairly sure`?[t.best]:[t.best,t.next],s={part:e,means:o.map(n),also:[...i,...r(...o)]};return a===`cannot tell`?{...s,name:_4,saw:[`Between the classes. ${e3(t.best)} and ${e3(t.next)} come nearest.`]}:{...s,name:pr[t.best].name,saw:[a===`fairly sure`?`Fairly sure.`:`Not very sure. ${e3(t.next)} is close too.`,pr[t.best].see]}},a=[i(`Colour`,e.body,e.body.best===`purple`?[`A dim or bluish light makes any tongue look purple, so this says little.`]:e.bleached?[`The paper was very bright, so the colour is rough.`]:[]),i(`Coat`,e.coat,[`What you last ate or drank changes the coat.`])],o=`Edges and top`;return e.marks!==`no`&&a.push({part:o,name:e.marks===`yes`?pr.marks.name:`Perhaps tooth marks`,saw:[e.marks===`yes`?`The edges look wavy, like tooth marks.`:`Not sure. The edges are hard to see.`],means:[n(`marks`)],also:r(`marks`)}),e.cracks!==`no`&&a.push({part:o,name:e.cracks===`yes`?pr.cracks.name:`Perhaps cracks`,saw:[`${e.cracks===`yes`?``:`Not sure. `}There are dark lines beside the middle groove. They may be cracks, or only shadows.`],means:[n(`cracks`)],also:r(`cracks`)}),a.length===2&&a.push({part:o,name:pr.plain.name,saw:[`No clear tooth marks or cracks.`],means:[n(`plain`)],also:[]}),a[a.length-1].also.push(`The mirror cannot tell whether a tongue is swollen.`),a}var n3=e=>t3(e).map(e=>e.name===_4?{name:`${e.part}: cannot tell`,reads:e.means.map(e=>pr[e.feature].name).join(` or `)}:{name:e.name,reads:e.means[0].tradition}),r3=480,i3={x:.2,y:.17,w:.5,h:.625},a3={x:.765,y:.5,w:.15,h:.15},o3={dark:{short:`Too dark`,help:`There is too little light. Face a window or a lamp.`},missing:{short:`No white paper yet`,help:`Hold a corner of plain white paper so that it fills the small box.`},tongue:{short:`No tongue yet`,help:`Come closer, put your tongue out and fill the outline with it.`}};function s3(e,t,n,r,i=!1){let a=null,o=0,s,c=!1,l=()=>{cancelAnimationFrame(o),clearTimeout(s),a?.close(),a=null,ae(!1)},u=(...t)=>{d(e,h(`div`,{class:`tc-mirror`},...t),h(`p`,{class:`tc-ask`,text:mn})),e.scrollTop=0},f=(e,t,n=!1)=>h(`button`,{class:`vsc-btn${n?` is-primary`:``}`,text:e,attrs:{type:`button`},on:{click:t}}),p=e=>{l(),n.taken?v(n.taken,e):m(e)},m=t=>{u(h(`div`,{class:`tc-notice`},h(`h3`,{text:`A mirror that measures colour`}),t?h(`p`,{class:`tc-note is-warn`,text:t,attrs:{role:`status`}}):null,h(`p`,{text:`This part is optional. It compares the colour of your own tongue with the drawings, and it shows how much a lamp can change a colour.`}),h(`ul`,{},h(`li`,{text:`The picture stays on this device. It is not saved and not sent anywhere.`}),h(`li`,{text:`It gives no points, and nobody else sees a result.`}),h(`li`,{text:`It is a game with colours, not a medical test.`})),h(`p`,{text:`You need daylight or a good lamp, and a corner of plain white paper.`}),h(`div`,{class:`tc-row`},f(`Turn the camera on`,()=>void g(),!0),f(`Back to the game`,r)))),d2()||(e.querySelector(`.is-primary`).disabled=!0)},g=async()=>{l();let e=new f2;a=e,D(`mirror`),ae(!0),u(h(`p`,{class:`tc-wait`,text:`Your browser now asks whether this page may use the camera.`,attrs:{role:`status`}}));let t=await e.open();if(c||a!==e)return e.close();if(t&&t!==`blocked`&&ce(),t)return p(u2[t]);_(e)},_=r=>{let i=h(`canvas`,{class:`tc-live`,attrs:{width:r3,height:r3,role:`img`,"aria-label":`The picture of your camera, as a mirror`}}),a=i.getContext(`2d`),c=h(`b`),d=h(`b`),m=h(`p`,{class:`tc-help`,attrs:{role:`status`,"aria-live":`polite`}}),g=h(`span`,{class:`tc-count`,attrs:{"aria-live":`assertive`}}),_=f(`Take the picture`,()=>w(),!0);_.disabled=!0;let y=p3();u(h(`div`,{class:`tc-look`},h(`div`,{class:`tc-frame`},i,y.svg,g),h(`div`,{class:`tc-side`},h(`p`,{class:`tc-check`},h(`span`,{text:`White paper`}),c),h(`p`,{class:`tc-check`},h(`span`,{text:`Tongue`}),d),m,h(`div`,{class:`tc-row`},_,f(`Turn the camera off`,()=>{ce(),p()})))));let b=0,x=!1,S=()=>{let e=o4(l3(i,a3,24,24)),t=l3(i,i3,r4.w,r4.h);return{paper:e,got:u4(t,e),zone:t}},C=e=>{if(o=requestAnimationFrame(C),!r.fresh||(r.drawTo(a),e<b||x))return;b=e+350;let{paper:t,got:n}=S(),i=`fault`in n?n.fault:null,s=!t.fault&&i!==`missing`;c3(c,s,t.fault||!s?o3[t.fault??`missing`].short:t.bleached?`Found, but very bright`:`Found`),c3(d,s&&!i,s?i?o3[i].short:`Found`:`Paper first`),y.set(s,s&&!i);let l=i?o3[i].help:t.bleached?`The paper is so bright that its colour is lost. Tilt it, or turn away from the lamp a little.`:`Hold still, and take the picture.`;m.textContent!==l&&(m.textContent=l),_.disabled=!!i};o=requestAnimationFrame(C);let w=()=>{if(x)return;x=!0,_.disabled=!0;let i=3,o=()=>{if(i===0){g.textContent=``,r.ready&&r.drawTo(a);let{paper:i,got:o,zone:s}=S();if(`fault`in o){x=!1,m.textContent=o3[o.fault].help,b=performance.now()+2500;return}t.sound(`pop`),l(),ce(),n.take({got:o,zone:s,paper:i}),v(n.taken),e.querySelector(`.tc-result`)?.focus({preventScroll:!0})}else g.textContent=String(i--),t.sound(`tick`),s=setTimeout(o,800)};o()}},v=({got:e,zone:t,paper:n},i)=>{let a=h(`canvas`,{attrs:{width:240,height:300,"aria-hidden":`true`}});mr(a,u3(e),{seed:4});let o=f(`Look again`,()=>void g(),!0);o.disabled=!d2(),u(i?h(`p`,{class:`tc-note is-warn`,text:i,attrs:{role:`status`}}):null,h(`div`,{class:`tc-result`,attrs:{tabindex:-1}},h(`div`,{class:`tc-pics`},h(`figure`,{},f3(t,null),h(`figcaption`,{text:`As the camera saw it`})),h(`figure`,{},f3(t,n),h(`figcaption`,{text:`With the lamp’s colour taken out`})),h(`figure`,{},a,h(`figcaption`,{text:`The nearest drawing`}))),h(`div`,{class:`tc-words`},h(`div`,{class:`tc-heads`,attrs:{"aria-hidden":`true`}},h(`span`,{text:`What the mirror saw`}),h(`span`,{text:`What it means`})),...t3(e).map(y)),h(`div`,{class:`tc-acts`},h(`p`,{class:`tc-off`,text:`The camera is off. These pictures stay while you look at the other tabs. They are gone when you close this page.`}),h(`div`,{class:`tc-row`},o,f(`Back to the game`,r))),h(`div`,{class:`tc-note`},h(`p`,{},h(`b`,{text:`The mirror does not diagnose you. `}),`It gives the nearest name in a picture book, not a finding about your health. Light, sweets and coffee change the colour, and physicians who look at the same tongue often disagree.`),h(`p`,{text:`Doctors look at tongues too. A very pale one can go with anaemia, which a blood test shows. A white patch that does not wipe off is something to show a dentist or a doctor.`}))))},y=e=>h(`section`,{class:`tc-says`},h(`div`,{},h(`h4`,{},h(`span`,{text:e.part}),e.name),...e.saw.map(e=>h(`p`,{text:e}))),h(`div`,{},...e.means.flatMap(t=>[h(`p`,{class:`tc-reads`,text:`${e.means.length>1?`${pr[t.feature].name}. `:``}${t.tradition}`}),t.words.length?h(`p`,{text:t.words.join(` `)}):null]),e.also.length?h(`p`,{text:e.also.join(` `)}):null)),b=()=>{document.visibilityState===`hidden`&&a&&p(`The camera went off because this page was hidden.`)};return document.addEventListener(`visibilitychange`,b),addEventListener(`pagehide`,l),p(i?`The page was loaded again to let the camera in. Turn the camera on now, and the mirror starts.`:void 0),()=>{c=!0,l(),document.removeEventListener(`visibilitychange`,b),removeEventListener(`pagehide`,l),e.replaceChildren()}}var c3=(e,t,n)=>{e.textContent!==n&&(e.textContent=n),e.className=t?`is-ok`:``};function l3(e,t,n,r){let i=document.createElement(`canvas`);i.width=n,i.height=r;let a=i.getContext(`2d`,{willReadFrequently:!0});return a.imageSmoothingQuality=`high`,a.drawImage(e,t.x*e.width,t.y*e.height,t.w*e.width,t.h*e.height,0,0,n,r),a.getImageData(0,0,n,r)}var u3=e=>({body:e.body.best,coat:e.coat.best,shape:e.cracks===`yes`?`cracks`:e.marks===`yes`?`marks`:`plain`});function d3({got:e,zone:t,paper:n},r){return h(`button`,{class:`tc-kept`,attrs:{type:`button`},on:{click:r}},f3(t,n),h(`span`,{class:`tc-kept-title`,text:`Your look in the mirror`}),...n3(e).map(e=>h(`span`,{class:`tc-kept-one`},h(`b`,{text:e.name}),h(`span`,{text:e.reads}))),V(`M9 5l7 7-7 7`,18))}function f3(e,t){let n=h(`canvas`,{attrs:{width:e.width,height:e.height,"aria-hidden":`true`}}),r=n.getContext(`2d`).createImageData(e.width,e.height),i=t?t.light.map(e=>a4/Math.max(e,1e-4)):[1,1,1];for(let n=0;n<e.data.length;n+=4){for(let a=0;a<3;a++)r.data[n+a]=t?h2(Math.min(1,m2(e.data[n+a])*i[a])):e.data[n+a];r.data[n+3]=255}return n.getContext(`2d`).putImageData(r,0,0),n}function p3(){let e=(e,t,n)=>{let r=document.createElementNS(`http://www.w3.org/2000/svg`,e);for(let[e,n]of Object.entries(t))r.setAttribute(e,n);return n&&(r.textContent=n),r},t=e(`svg`,{viewBox:`0 0 100 100`,class:`tc-overlay`,"aria-hidden":`true`}),n=[],r=(e,t)=>n.push(`${((i3.x+i3.w*(.5+t*i4(e)))*100).toFixed(2)} ${((i3.y+i3.h*e)*100).toFixed(2)}`),i=e=>n4.top+(n4.tip-n4.top)*(1-(1-e/40)**2);for(let e=0;e<=40;e++)r(i(e),-1);for(let e=40;e>=0;e--)r(i(e),1);let a=`M${n.join(`L`)}Z`,o={x:a3.x*100,y:a3.y*100,w:a3.w*100,h:a3.h*100},s=e(`path`,{d:`M0 0H100V100H0Z${a}M${o.x} ${o.y}h${o.w}v${o.h}h${-o.w}Z`,fill:`rgba(8,16,30,0.42)`,"fill-rule":`evenodd`}),c=e(`path`,{d:a,class:`tc-line`}),l=e(`rect`,{x:String(o.x),y:String(o.y),width:String(o.w),height:String(o.h),rx:`1.2`,class:`tc-line`});return t.append(s,c,l,e(`text`,{x:String((i3.x+i3.w/2)*100),y:String(i3.y*100-2.5),"text-anchor":`middle`},`tongue`),e(`text`,{x:String(o.x+o.w/2),y:String(o.y-2.5),"text-anchor":`middle`},`paper`)),{svg:t,set(e,t){l.classList.toggle(`is-ok`,e),c.classList.toggle(`is-ok`,t)}}}var m3=z({page:()=>n6}),h3=[[`learn`,`Learn`],[`match`,`Match`],[`mirror`,`Mirror`]],g3=`tongue-check`,_3=`M5 12.5l4.5 4.5L19 7.5`,e6=(e,t,n)=>{let r=h(`canvas`,{attrs:{width:400,height:488,role:`img`,"aria-label":n}});return mr(r,e,t),r},t6=e=>{let t=an.find(t=>t.list.includes(e));return{...mt,[t.id]:e}},n6={title:`Tongue diagnosis`,wide:!0,render(e,t){let n=h(`div`,{class:`tc-main`}),r=new g4,i=h(`div`,{class:`tc-line-up`}),a=`learn`,o=t.part===`mirror`,s=h3.map(([e,t])=>h(`button`,{text:t,attrs:{type:`button`,"aria-pressed":`false`},on:{click:()=>l(e)}})),c,l=e=>{c?.(),a=e,d(i,r.taken&&e!==`mirror`?d3(r.taken,()=>l(`mirror`)):null),u.classList.toggle(`has-look`,!!i.firstChild),s.forEach((t,n)=>t.setAttribute(`aria-pressed`,String(h3[n][0]===e))),n.className=`tc-main is-${e}`,n.replaceChildren(),n.scrollTop=0,c=e===`learn`?r6(n,()=>l(`match`)):e===`match`?i6(n,t,()=>l(`mirror`)):s3(n,t,r,()=>l(`match`),o)},u=h(`div`,{class:`tc`},h(`div`,{class:`vsc-seg tc-tabs`,attrs:{role:`group`,"aria-label":`Parts of tongue diagnosis`}},...s),i,n);d(e,u),l(o?`mirror`:`learn`),o=!1;let f=()=>{r.forget(),i.replaceChildren(),u.classList.remove(`has-look`),a===`mirror`&&l(`mirror`)};return addEventListener(`pagehide`,f),()=>{removeEventListener(`pagehide`,f),ce(),c?.(),r.forget(),i.replaceChildren()}}};function r6(e,t){let n=h(`div`,{class:`tc-cards`}),r=h(`p`,{class:`tc-note`}),i=an.map(e=>h(`button`,{class:`vsc-chip`,text:e.tab,attrs:{type:`button`,"aria-pressed":`false`},on:{click:()=>a(e.id)}})),a=e=>{let t=an.find(t=>t.id===e);i.forEach((t,n)=>t.setAttribute(`aria-pressed`,String(an[n].id===e))),d(n,...t.list.map((e,t)=>h(`figure`,{class:`tc-page`},e6(t6(e),{seed:20+t},`A drawn tongue: ${pr[e].name}`),h(`figcaption`,{},h(`b`,{text:pr[e].name}),h(`span`,{text:pr[e].see}),h(`span`,{class:`tc-reads`,text:ct(e)}))))),r.textContent=t.note};d(e,h(`p`,{class:`tc-lead`,text:`Looking is the first of the four ways of examining in Chinese medicine, and the tongue is a large part of it. Physicians look at three things.`}),h(`div`,{class:`tc-chips`},...i,h(`button`,{class:`vsc-btn is-primary is-small`,attrs:{type:`button`},on:{click:t}},h(`span`,{},`Play`,h(`span`,{class:`tc-long`,text:` the matching game`})))),n,r),a(`body`)}function i6(e,n,r){let i=t.find(e=>e.id===g3),a=()=>performance.now()/1e3,o=null,s=null,c=null,l,u=()=>{let t=n.best(g3);d(e,h(`div`,{class:`tc-start`},h(`div`,{class:`tc-pair`,attrs:{"aria-hidden":`true`}},...[`red`,`yellow`,`marks`].map((e,t)=>e6(t6(e),{seed:40+t},``))),h(`div`,{},h(`h3`,{text:`Match the tongues`}),h(`ul`,{},...i.rules.map(e=>h(`li`,{text:e}))),h(`p`,{class:`vsc-num vsc-muted`,text:`Bronze at ${i.medals.bronze} points, silver at ${i.medals.silver}, gold at ${i.medals.gold}.${t?` Your best is ${t}.`:``}`}),h(`div`,{class:`tc-row`},h(`button`,{class:`vsc-btn is-primary`,text:`Start`,attrs:{type:`button`},on:{click:f}})))))},f=()=>{o=new c2(Math.floor(Math.random()*2**31),a()),p()},p=()=>{let t=o,r=t.round;s=null;let i=h(`p`,{class:`tc-say`,attrs:{role:`status`,"aria-live":`polite`}}),u=h(`b`,{class:`vsc-num`,text:String(t.score)}),f=h(`button`,{class:`vsc-btn is-primary`,text:t.at===t.rounds.length-1?`See your score`:`Next round`,attrs:{type:`button`}});f.hidden=!0;let g=new Map,_=new Map,v=t=>{s=t;for(let[e,n]of g)n.setAttribute(`aria-pressed`,String(e===t));e.classList.toggle(`is-picking`,t!==null)},y=(e,o)=>{let s=t.place(e,o,a());if(v(null),!s)return;let c=g.get(e),d=_.get(o);i.className=`tc-say ${s.right?`is-right`:`is-wrong`}`,i.textContent=s.say,s.right?(n.sound(t.roundOver?`right`:`find`),c.classList.add(`is-done`),c.setAttribute(`disabled`,``),c.append(h(`span`,{class:`tc-tag`},V(_3,16),r.trays.find(e=>e.card===o).name)),d.classList.add(`is-done`),d.setAttribute(`disabled`,``),d.append(h(`small`,{class:`vsc-num`,text:`+${s.points}`})),u.textContent=String(t.score),t.roundOver&&(t.bonus&&i.append(h(`b`,{class:`vsc-num`,text:` No mistakes: ${t.bonus} more for speed.`})),f.hidden=!1,f.focus({preventScroll:!0}))):(n.sound(`wrong`),c.classList.add(`is-no`),clearTimeout(l),l=setTimeout(()=>c.classList.remove(`is-no`),420))},b=(e,n)=>{let r=null,i=26;for(let[a,o]of _){if(t.done.has(a))continue;let s=o.getBoundingClientRect(),c=Math.hypot(Math.max(s.left-e,0,e-s.right),Math.max(s.top-n,0,n-s.bottom));c<i&&([i,r]=[c,a])}return r},x=e=>{e.style.transform=``,e.classList.remove(`is-held`);for(let e of _.values())e.classList.remove(`is-over`);c=null},S=h(`div`,{class:`tc-cards is-game`},...r.cards.map((e,i)=>{let a=h(`button`,{class:`tc-card`,attrs:{type:`button`,"aria-pressed":`false`,"aria-label":`Tongue ${i+1}`},on:{pointerdown:n=>{n.button||t.done.has(e.id)||c||(c={card:e.id,el:a,x:n.clientX,y:n.clientY,moved:!1},a.setPointerCapture(n.pointerId))},pointermove:t=>{if(!c||c.card!==e.id)return;let[n,r]=[t.clientX-c.x,t.clientY-c.y];if(!c.moved&&Math.hypot(n,r)<7)return;c.moved||v(null),c.moved=!0,a.classList.add(`is-held`),a.style.transform=`translate(${n}px, ${r}px) scale(0.72)`;let i=b(t.clientX,t.clientY);for(let[e,t]of _)t.classList.toggle(`is-over`,e===i)},pointerup:t=>{if(!c||c.card!==e.id)return;let{moved:n}=c,r=n?b(t.clientX,t.clientY):null;x(a),r!==null&&y(e.id,r),n&&(a.dataset.dragged=`1`)},pointercancel:()=>x(a),click:()=>{if(a.dataset.dragged)return void delete a.dataset.dragged;t.done.has(e.id)||(v(s===e.id?null:e.id),s!==null&&n.sound(`click`))}}},e6(e.look,{light:e.light,paper:r.paper,seed:e.seed},``));return g.set(e.id,a),a})),C=h(`div`,{class:`tc-trays`},...r.trays.map(e=>{let t=h(`button`,{class:`tc-tray`,attrs:{type:`button`},on:{click:()=>s===null?(i.className=`tc-say`,i.textContent=`Choose a tongue first, then its name.`):y(s,e.card)}},h(`span`,{text:e.name}));return _.set(e.card,t),t}));f.addEventListener(`click`,()=>{n.sound(`click`),t.next(a()),t.over?m():p(),e.querySelector(`.tc-card, .tc-end .is-primary`)?.focus({preventScroll:!0})}),i.textContent=r.ask,d(e,h(`div`,{class:`tc-bar`},h(`h3`,{text:r.title}),h(`span`,{class:`vsc-num vsc-muted`,text:`Round ${t.at+1} of ${e2.rounds}`}),h(`span`,{class:`tc-score`},`Score `,u)),S,h(`p`,{class:`tc-do`,text:`Drag each tongue to its name. Or choose a tongue, then a name.`}),C,h(`div`,{class:`tc-foot`},i,f))},m=()=>{let t=o,a=n.best(g3),s=n.score(g3,t.score),c=[`gold`,`silver`,`bronze`].find(e=>t.score>=i.medals[e]);n.sound(c?`bell`:`close`),d(e,h(`div`,{class:`tc-end`},h(`p`,{class:`vsc-muted`,text:`All six rounds are done.`}),h(`p`,{class:`tc-total vsc-num`},h(`b`,{text:String(t.score)}),` of ${t2} points`),h(`p`,{text:c?`That is a ${c} medal.`:`A bronze medal starts at ${i.medals.bronze} points.`}),h(`p`,{class:`vsc-num`,text:`${t.clean} of 24 tongues were right at the first try. ${t.score>a?`This is your best score so far.`:`Your best is ${s}.`}`}),h(`p`,{class:`tc-note`,text:`Real tongues are harder. In a study from 2008, 30 practitioners answered the same questions about ten pictures of tongues. Only on about one question in five did at least 80% of them agree.`}),h(`div`,{class:`tc-row`},h(`button`,{class:`vsc-btn is-primary`,text:`Play again`,attrs:{type:`button`},on:{click:f}}),h(`button`,{class:`vsc-btn`,text:`Try the mirror`,attrs:{type:`button`},on:{click:r}})),h(`p`,{class:`tc-ask`,text:mn}))),o=null};return u(),()=>{clearTimeout(l),o=null,e.classList.remove(`is-picking`)}}var a6=z({}),o6=z({page:()=>l6}),s6={animals:`Twelve animals`,signs:`Twelve signs`},c6=`http://www.w3.org/2000/svg`,l6={title:`Stories of the year`,wide:!0,render(e,t){let n=r=>{t.did(r===`animals`?`beach-animals`:`beach-signs`),d(e,h(`div`,{class:`zo`},h(`div`,{class:`vsc-seg zo-tabs`,attrs:{role:`group`,"aria-label":`Which zodiac`}},...Object.keys(s6).map(e=>h(`button`,{text:s6[e],attrs:{type:`button`,"aria-pressed":String(e===r),"data-test":`zodiac-${e}`},on:{click:()=>e!==r&&n(e)}}))),r===`animals`?p6(t):m6(t)))};n(t.part===`signs`?`signs`:`animals`)}};function u6(e,t,n,r){let i=(e,t)=>{let n=document.createElementNS(c6,e);for(let[e,r]of Object.entries(t))n.setAttribute(e,String(r));return n},a=i(`svg`,{viewBox:`-102 -102 204 204`,class:`zo-wheel`,role:`group`,"aria-label":e});a.append(i(`circle`,{r:100,class:`zo-rim`}));let o=t.map((e,t)=>{let o=(e,n)=>{let r=(t+e)/12*Math.PI*2-Math.PI/2;return`${(Math.cos(r)*n).toFixed(2)} ${(Math.sin(r)*n).toFixed(2)}`},s=t/12*Math.PI*2-Math.PI/2,c=i(`g`,{class:`zo-field`,role:`button`,tabindex:0,"aria-label":e});return c.append(i(`path`,{d:`M${o(-.5,97)}A97 97 0 0 1 ${o(.5,97)}L${o(.5,46)}A46 46 0 0 0 ${o(-.5,46)}Z`}),n(t,Math.cos(s)*72,Math.sin(s)*72)),c.addEventListener(`click`,()=>r(t)),c.addEventListener(`keydown`,e=>{let n=e.key;(n===`Enter`||n===` `)&&(e.preventDefault(),e.stopPropagation(),r(t))}),a.append(c),c});return{element:a,set(e){o.forEach((t,n)=>{t.classList.toggle(`is-on`,n===e),t.setAttribute(`aria-pressed`,String(n===e))})}}}function d6(e,t,n,r){let i=document.createElementNS(c6,`text`);i.textContent=e;for(let[e,a]of Object.entries({x:t,y:n,"font-size":r,"text-anchor":`middle`,"dominant-baseline":`central`}))i.setAttribute(e,String(a));return i}function f6(e){let t=h(`output`,{class:`zo-value vsc-num`}),n=h(`input`,{attrs:{type:`range`,min:e.min,max:e.max,step:1,"aria-label":e.label,"data-test":`${e.test}-range`}}),r=r=>{n.value=String(r),n.setAttribute(`aria-valuetext`,e.text(r)),t.textContent=e.text(r)},i=t=>{let n=E(t,e.min,e.max);r(n),e.change(n)};n.addEventListener(`input`,()=>i(Number(n.value))),n.addEventListener(`keydown`,e=>e.stopPropagation());let a=(t,r,a)=>h(`button`,{class:`zo-step`,attrs:{type:`button`,"aria-label":r,"data-test":`${e.test}-${t<0?`less`:`more`}`},on:{click:()=>i(Number(n.value)+t)}},V(a,22));return r(e.value),{element:h(`div`,{class:`zo-set`},h(`span`,{class:`zo-label`,text:e.label}),t,h(`div`,{class:`zo-slide`},a(-1,`One back`,`M15 5l-7 7 7 7`),n,a(1,`One on`,`M9 5l7 7-7 7`))),set:r}}function p6(e){let t=2020,n=h(`div`,{class:`zo-card`,attrs:{"aria-live":`polite`}}),r=u6(`The twelve animals`,lr.map(e=>e.name),(e,t,n)=>d6(lr[e].zh,t,n,27),n=>{let r=t+(n-er(t)+18)%12-6;r<sn.from&&(r+=12),r>sn.to&&(r-=12),e.sound(`click`),o.set(r),a(r)}),i=d6(``,0,0,36);i.setAttribute(`class`,`zo-middle`),r.element.append(i);let a=e=>{t=e;let[a,[o,s]]=[lr[er(e)],_t(e)];r.set(er(e)),i.textContent=a.zh,d(n,h(`h3`,{text:`${e}: ${o} ${a.name}`}),h(`p`,{class:`zo-sub`,text:`${tn(e)}年, ${s}${a.zh}`}),h(`p`,{text:`This year ran from ${dr(e)} ${e} to ${dn(e)} ${e+1}. Somebody born in ${e} before ${dr(e)} belongs to the ${lr[er(e-1)].name}.`}),h(`p`,{class:`zo-tale`},h(`b`,{text:`In the story of the great race`}),a.race),h(`p`,{class:`zo-more`,text:`The ${a.name} comes back every 12 years, and the ${o} ${a.name} every 60.`}))},o=f6({label:`Choose a year`,min:sn.from,max:sn.to,value:t,test:`zodiac-year`,text:String,change:a});return a(t),h(`div`,{class:`zo-main`},h(`div`,{class:`zo-left`},r.element,o.element),h(`div`,{class:`zo-right`},n,h(`p`,{class:`zo-lead`,text:`The Jade Emperor called the animals to a race across a river. The first twelve each got a year. That is the story. This is what is known:`}),...gn.map(e=>h(`section`,{class:`zo-fact`},h(`h4`,{text:e.head}),h(`p`,{text:e.text})))))}function m6(e){let t=79,n=h(`div`,{class:`zo-card`,attrs:{"aria-live":`polite`}}),r=(e,t,n,r)=>{let i=document.createElementNS(c6,`path`);return i.setAttribute(`d`,ht[e].path),i.setAttribute(`class`,`zo-pen`),i.setAttribute(`transform`,`translate(${t-r/2} ${n-r/2}) scale(${r/24})`),i},i=ht.map((e,t)=>{let n=0;for(;nn(n)!==t||nn((n+365-1)%365)===t;)n++;return n}),a=u6(`The twelve signs`,ht.map(e=>e.name),(e,t,n)=>r(e,t,n,28),t=>{e.sound(`click`),c.set(i[t]),s(i[t])}),o=document.createElementNS(c6,`g`);o.setAttribute(`class`,`zo-middle`),a.element.append(o);let s=e=>{t=e;let i=nn(e),s=ht[i],c=nr(e);a.set(i),o.replaceChildren(r(i,0,0,44)),d(n,h(`h3`,{text:`${T(e).text}: ${s.name}`}),h(`p`,{class:`zo-sub`,text:`${s.meaning}, ${sr(i)}`}),h(`p`,{class:`zo-tale`},h(`b`,{text:`The story behind it`}),s.tale),h(`p`,{class:`zo-more`},h(`b`,{text:`Look at the real sky`}),`On ${T(e).text} the Sun stands in front of the stars of ${c}.`))},c=f6({label:`Choose a day`,min:0,max:364,value:t,test:`zodiac-day`,text:e=>T(e).text,change:s});s(t);let l=(e,t)=>h(`section`,{class:`zo-fact`},h(`h4`,{text:e}),h(`p`,{text:t}));return h(`div`,{class:`zo-main`},h(`div`,{class:`zo-left`},a.element,c.element),h(`div`,{class:`zo-right`},n,l(`Why sign and stars do not match`,`The signs were fixed to the seasons about 2,000 years ago. Since then the slow swing of the Earth’s axis has moved the stars on. Today the two agree on only ${ar} days of the year.`),l(`Does the sign shape you?`,`No. When scientists tested it, horoscopes did no better than guessing. The stories are still among the oldest that people tell.`),l(`Go and see`,`The zodiac station on the star hill at the camp turns the sky back to the time when the signs fitted.`)))}var h6=z({register:()=>eb}),g6=new Map(Object.entries(Object.assign({"../pages/aqua-animals.ts":es,"../pages/aqua-posters.ts":rc,"../pages/chem-people.ts":lc,"../pages/deep-dive-why.ts":dp,"../pages/deep-dive.ts":nh,"../pages/garden-herbs.ts":ig,"../pages/star-names.ts":f_,"../pages/tarot.ts":s0,"../pages/tcm-chart.ts":g0,"../pages/tcm-four-ways.ts":_v,"../pages/tcm-herbs.ts":oy,"../pages/tickets.ts":cy,"../pages/tongue-check.ts":m3,"../pages/types.ts":a6,"../pages/zodiacs.ts":o6})).flatMap(([e,t])=>t.page?[[e.replace(/^.*\/|\.ts$/g,``),t.page]]:[])),_6=[`boards`,`designer`,`map`,`clock`,`passport`];function eb(e,{game:t,store:n}){let r=null,i=null;e.register(`page`,{get title(){return r?.title??``},get wide(){return r?.wide},get full(){return r?.full},render:o=>r?.render(o,{close:()=>e.close(),open:a,part:i,sound:t=>e.sound(t),voice:te,note:(t,n)=>e.toast({tone:`note`,title:t,text:n,here:!0}),did:e=>t.didOnPage(e),stamped:e=>!!n.data.stamps[e],score:(e,n)=>t.scorePage(e,n).best,best:e=>n.data.scores[e]??0,respawn:()=>{e.close(),t.respawn()},fetch:e=>t.fetch(e),reducedMotion:t.reducedMotion})});function a(t){if(_6.includes(t))return e.open(t);let[n,a=null]=t.split(`#`),o=g6.get(n);if(!o)return console.warn(`There is no page called ${t}`);e.current===`page`&&e.close(),r=o,i=a,e.open(`page`)}t.events.on(`use`,a),t.events.on(`taken`,()=>e.current&&e.close())}var Y={play:`M8 5.5v13l11-6.5z`,passport:`M6.5 3h11A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3zM12 8a2.6 2.6 0 1 0 0 5.2A2.6 2.6 0 0 0 12 8zM9 17h6`,map:`M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5zM9 4v13.5M15 6.5V20`,person:`M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20.5a7.5 7.5 0 0 1 15 0`,sliders:`M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5`,help:`M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2.9-1.2 1.7v.3M12 17h.01`,tick:`M5 12.5l4.5 4.5L19 7.5`,lock:`M8 11V8a4 4 0 0 1 8 0v3M6.5 11h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z`,shuffle:`M3 7h3.5c5 0 5.5 10 10.5 10H20M3 17h3.5c1.6 0 2.7-1 3.6-2.4M13.4 9.4C14.3 8 15.4 7 17 7h3M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5`,star:`M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z`,leaf:`M5 19c0-8 5-13 14-14 0 9-5 14-13 14zM5 19c2-4 5-7 9-9`,arrow:`M5 12h14M13 6l6 6-6 6`,speech:`M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4.5 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z`};function X(e,t){let n=[`vsc-btn`,t.kind===`primary`&&`is-primary`,t.kind===`quiet`&&`is-quiet`,t.small&&`is-small`,t.class].filter(Boolean).join(` `);return h(`button`,{class:n,attrs:{type:`button`,"data-test":t.test,autofocus:t.autofocus},on:{click:()=>{j(`click`),t.on()}}},t.icon?V(t.icon):null,h(`span`,{text:e}),t.hint?h(`span`,{class:`vsc-kbd vsc-btn-hint`,text:t.hint}):null)}function tb(e,t,n,r){let i=h(`button`,{class:`vsc-switch`,attrs:{type:`button`,role:`switch`,"aria-checked":String(e),"aria-label":t,"data-test":r},on:{click:()=>{let e=i.getAttribute(`aria-checked`)!==`true`;i.setAttribute(`aria-checked`,String(e)),j(`click`),n(e)}}});return i}function nb(e,t,n,r,i){let a=h(`div`,{class:`vsc-seg`,attrs:{role:`group`,"aria-label":e,"data-test":i}});for(let e of t){let t=h(`button`,{text:e.label,attrs:{type:`button`,"aria-pressed":String(e.value===n)},on:{click:()=>{for(let e of a.children)e.setAttribute(`aria-pressed`,String(e===t));j(`click`),r(e.value)}}});a.append(t)}return a}function Z(e,t={},...n){let r=document.createElementNS(`http://www.w3.org/2000/svg`,e);for(let[e,n]of Object.entries(t))n!==void 0&&r.setAttribute(e,String(n));for(let e of n)e&&r.append(e);return r}var rb=e=>e.replace(/^(Mr|Ms|Mrs|Mdm|Dr|Captain|Capt|Prof)\.? /,``).charAt(0);function ib(e,t){return h(`div`,{class:`vsc-sec-head`},h(`h3`,{class:`vsc-display`,text:e}),t?h(`span`,{class:`vsc-chip vsc-num`,text:t}):null)}var ab=z({ACCT_ICON:()=>ob,countdown:()=>lb,errorLine:()=>db,pinField:()=>ub,register:()=>pb,say:()=>sb,waitText:()=>cb}),ob={signin:`M10 4h9v16h-9M4 12h10M10.5 8.5L14 12l-3.5 3.5`,signout:`M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9`,back:`M19 12H5M11 6l-6 6 6 6`,refresh:`M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6`,podium:`M4 20v-7h5v7M9.5 20V6h5v14M15 20v-9h5v9`,plus:`M12 5v14M5 12h14`,people:`M9 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM3.5 19a5.5 5.5 0 0 1 11 0M16 6.5a2.5 2.5 0 1 1 0 5M17 14.2a5 5 0 0 1 3.5 4.8`,cloudOff:`M7 18a4 4 0 0 1-.6-7.95A6 6 0 0 1 17.7 9.1 4.5 4.5 0 0 1 17.5 18zM4 4l16 16`};function sb(e){switch(e.error){case`offline`:return`The class service did not answer. Check the internet and try again.`;case`no-class`:return`No class has that code. Check it with your teacher.`;case`no-player`:return`That nickname is not in this class any more.`;case`bad-nickname`:return`Pick one of the nicknames shown.`;case`taken`:return`Someone has just taken that nickname. Pick another one.`;case`bad-pin`:return`A PIN is four digits.`;case`wrong-pin`:{let t=e.triesLeft??0;return`That PIN is not right. ${t===1?`You have 1 try left.`:`You have ${t} tries left.`}`}case`locked`:return cb(e.waitSeconds??60);case`class-full`:return`This class is full. Tell your teacher.`;case`signed-out`:return`You have been signed out. Sign in again.`;case`bad-passphrase`:return e.triesLeft===void 0?`That passphrase is not right.`:`That passphrase is not right. ${e.triesLeft===1?`1 try left.`:`${e.triesLeft} tries left.`}`;case`no-teacher`:return`No teacher passphrase has been set yet.`;case`too-many`:return`There are too many classes. Delete one you no longer use.`;default:return`That did not work. Try again.`}}var cb=e=>`Too many wrong tries. Wait ${e} ${e===1?`second`:`seconds`}, then try again.`;function lb(e,t,n,r){let i=Date.now()+n*1e3;t.disabled=!0;let a=()=>{let n=Math.ceil((i-Date.now())/1e3);n<=0?(s(),t.disabled=!1,e.hidden=!0,e.textContent=``,r?.()):(e.hidden=!1,e.textContent=cb(n))},o=window.setInterval(a,250),s=()=>window.clearInterval(o);return a(),s}function ub(e,t,n,r=!1){let i=h(`input`,{class:`vsc-input vsc-acct-pin`,attrs:{type:`text`,inputmode:`numeric`,pattern:`[0-9]*`,maxlength:4,autocomplete:`off`,autocorrect:`off`,spellcheck:`false`,"aria-label":t,"data-test":e,autofocus:r,"data-lpignore":`true`,"data-1p-ignore":`true`},on:{input:()=>{let e=i.value.replace(/\D/g,``).slice(0,4);e!==i.value&&(i.value=e)},keydown:e=>{e.key===`Enter`&&n()}}});return i}function db(e){let t=h(`p`,{class:`vsc-acct-error`,attrs:{role:`alert`,"data-test":e,hidden:!0}});return{el:t,set(e){t.textContent=e,t.hidden=!e}}}var fb=e=>e.xp>0||Object.keys(e.stamps).length>0||Object.keys(e.quests).length>0;function pb(t,{account:n,store:r}){t.register(`account`,{title:`Sign in`,render(i){let a=!0,o=!1,s=null,c=null,l=h(`div`,{class:`vsc-acct`});i.append(l);async function u(e){if(o)return null;o=!0,l.classList.add(`is-busy`);try{let t=await e;return a?t:null}finally{o=!1,l.classList.remove(`is-busy`)}}function f(e,...t){s?.(),s=null,c=null,d(l,e.step?h(`p`,{class:`vsc-eyebrow vsc-num`,text:e.step}):null,h(`h3`,{class:`vsc-display vsc-acct-q`,attrs:{"data-test":`acct-title`},text:e.title}),e.lead?h(`p`,{class:`vsc-acct-lead`,text:e.lead}):null,...t,e.back||e.foot?h(`div`,{class:`vsc-acct-foot`},e.back?X(`Back`,{kind:`quiet`,small:!0,icon:ob.back,test:`acct-back`,on:e.back}):null,...e.foot??[]):null),l.querySelector(`[autofocus]`)?.focus({preventScroll:!0})}function p(){let e=db(`acct-error`);f({title:`The class service cannot be reached`,lead:`You can keep playing as a guest and sign in later. What you do as a guest comes with you.`},e.el,h(`div`,{class:`vsc-acct-actions`},X(`Try again`,{kind:`primary`,icon:ob.refresh,test:`acct-retry`,autofocus:!0,on:async()=>{await u(n.retry()),a&&(n.state.mode===`off`?e.set(`Still no answer. Check the internet and try again.`):w())}}),X(`Play as a guest`,{test:`acct-guest`,on:()=>t.close()}))),c=()=>n.state.mode!==`off`&&w()}function m(e){f({title:`You are ${e.nickname}`},g(e),h(`div`,{class:`vsc-acct-actions`},X(`Carry on`,{kind:`primary`,icon:Y.play,test:`acct-done`,autofocus:!0,on:()=>t.close()}),X(`Sign out`,{icon:ob.signout,test:`acct-signout`,on:async()=>{await u(n.signOut()),a&&v()}})))}let g=e=>h(`div`,{class:`vsc-acct-you`,attrs:{"data-test":`acct-you`}},h(`span`,{class:`vsc-acct-you-token`},V(Y.person,30)),h(`div`,{},h(`strong`,{class:`vsc-display`,text:e.nickname}),h(`span`,{class:`vsc-muted vsc-num`,text:`Class ${e.classCode}`})));function v(e=``){let r=db(`acct-error`),i=n.state.mode===`device`,a=h(`input`,{class:`vsc-input vsc-acct-code`,attrs:{type:`text`,maxlength:8,autocomplete:`off`,autocapitalize:`characters`,autocorrect:`off`,spellcheck:`false`,"aria-label":`Class code`,"data-test":`acct-code`,autofocus:!0,value:n.state.remembered?.classCode??``},on:{input:()=>{let e=a.value.toUpperCase().replace(/[^A-Z0-9 -]/g,``);e!==a.value&&(a.value=e),r.set(``)},keydown:e=>{e.key===`Enter`&&o()}}}),o=async()=>{let e=_(a.value);if(!e){r.set(`A class code has six letters and numbers. Check it with your teacher.`),a.focus();return}let t=await u(n.checkClass(e));if(t){if(t.ok)t.value.players.length?y(t.value.classCode,t.value.players):b(t.value.classCode,[]);else{if(t.error===`offline`&&n.state.mode===`off`)return p();r.set(sb(t)),a.focus(),a.select()}}};f({step:`Step 1 of 3`,title:`What is your class code?`,lead:`Your teacher gives you the code. It has six letters and numbers.`,foot:[X(`I am a teacher`,{kind:`quiet`,small:!0,icon:ob.people,test:`acct-teacher`,on:()=>t.open(`teacher`)})]},h(`div`,{class:`vsc-acct-field`},a,X(`Next`,{kind:`primary`,icon:Y.arrow,test:`acct-code-go`,on:()=>void o()})),r.el,h(`p`,{class:`vsc-acct-note`,attrs:{"data-test":`acct-where`},text:i?n.state.keeps?`On this copy of the centre, classes are kept on this device only.`:`On this copy of the centre, classes last only until this page is closed.`:`Your progress follows your class code and nickname to any device.`})),r.set(e),a.value&&a.select()}function y(e,t){let r=n.state.remembered,i=r&&r.classCode===e&&t.includes(r.nickname)?r.nickname:null,a=[...t].sort((e,t)=>e.localeCompare(t));i&&a.unshift(...a.splice(a.indexOf(i),1)),f({step:`Step 2 of 3`,title:`Who are you?`,lead:`Class ${e}. Tap your nickname, or start as a new player.`,back:()=>v()},h(`div`,{class:`vsc-acct-actions`},X(`I am new here`,{icon:ob.plus,test:`acct-new`,on:()=>b(e,t)})),h(`ul`,{class:`vsc-acct-nicks`,attrs:{"aria-label":`Nicknames in this class`}},...a.map((n,r)=>h(`li`,{},h(`button`,{class:`vsc-acct-nick${n===i?` is-last`:``}`,attrs:{type:`button`,"data-test":`acct-nick`,"data-nick":n,autofocus:r===0},on:{click:()=>S(e,n,t)}},h(`span`,{text:n}),n===i?h(`small`,{text:`Last time on this device`}):null)))))}function b(e,t,r=``){let i=db(`acct-error`),a=h(`ul`,{class:`vsc-acct-nicks is-new`,attrs:{"aria-label":`Nicknames to choose from`,"aria-live":`polite`}}),o=async()=>{let r=await u(n.nicknames(e));r&&(r.ok?(i.set(``),d(a,...r.value.map(n=>h(`li`,{},h(`button`,{class:`vsc-acct-nick`,attrs:{type:`button`,"data-test":`acct-nick`,"data-nick":n},on:{click:()=>x(e,n,t)}},h(`span`,{text:n}))))),a.querySelector(`button`)?.focus({preventScroll:!0})):i.set(sb(r)))};f({step:`Step 2 of 3`,title:`Pick a nickname`,lead:`The centre makes up the nicknames, so nobody needs their real name.`,back:()=>t.length?y(e,t):v(),foot:[X(`Show three more`,{small:!0,icon:Y.shuffle,test:`acct-more`,on:()=>void o()})]},a,i.el),i.set(r),o()}function x(t,i,a){let o=db(`acct-error`),s=async()=>{if(!e(c.value)){o.set(`Choose four digits for your PIN.`),c.focus();return}if(l.value!==c.value){o.set(`The two PINs are not the same. Type them again.`),l.value=``,l.focus();return}let r=await u(n.register(t,i,c.value));if(r){if(r.ok)return C(r.value,!0);if(r.error===`taken`||r.error===`bad-nickname`)return b(t,a,sb(r));o.set(sb(r))}},c=ub(`acct-pin`,`Choose a PIN of four digits`,()=>l.focus(),!0),l=ub(`acct-pin2`,`Type the same PIN again`,()=>void s());f({step:`Step 3 of 3`,title:`Choose a PIN, ${i}`,lead:`A PIN is four digits that only you know. Do not use your birthday.`,back:()=>b(t,a)},h(`div`,{class:`vsc-acct-pins`},h(`label`,{class:`vsc-acct-pinrow`},h(`span`,{text:`Your PIN`}),c),h(`label`,{class:`vsc-acct-pinrow`},h(`span`,{text:`Same PIN again`}),l),X(`Make my player`,{kind:`primary`,icon:Y.tick,test:`acct-pin-go`,on:()=>void s()})),o.el,h(`p`,{class:`vsc-acct-note`,text:`Remember your nickname and your PIN. You need both to sign in next time.${r.slot===`vsctest.save`&&fb(r.data)?` What you have done as a guest comes with you.`:``}`}))}function S(t,r,i){let a=db(`acct-error`),o=h(`p`,{class:`vsc-acct-error vsc-num`,attrs:{role:`status`,"data-test":`acct-wait`,hidden:!0}}),c=e=>{a.set(``),d.value=``,s?.(),s=lb(o,p,e,()=>d.focus())},l=async()=>{if(p.disabled)return;if(!e(d.value)){a.set(`Your PIN has four digits.`),d.focus();return}let i=await u(n.signIn(t,r,d.value));if(i){if(i.ok)return C(i.value,!1);if(i.error===`locked`)return c(i.waitSeconds??60);if(i.error===`no-player`)return v(sb(i));a.set(sb(i)),d.value=``,d.focus()}},d=ub(`acct-pin`,`Your PIN`,()=>void l(),!0),p=X(`Sign in`,{kind:`primary`,icon:ob.signin,test:`acct-pin-go`,on:()=>void l()});f({step:`Step 3 of 3`,title:`Hello again, ${r}`,lead:`Type your PIN.`,back:()=>y(t,i)},h(`div`,{class:`vsc-acct-field`},d,p),a.el,o,h(`p`,{class:`vsc-acct-note`,text:`Forgot your PIN? Ask your teacher to reset it.`}))}function C(e,r){let i=n.state.mode===`device`;f({title:`You are ${e.nickname}`},g(e),h(`p`,{class:`vsc-acct-lead`,attrs:{"data-test":`acct-done-text`},text:r?`Remember your nickname and keep your PIN secret. ${i?`Your class is kept on this device, so use this device next time.`:`Next time, sign in on any device with your class code, nickname and PIN.`}`:`Your stamps, quests and scores are back.`}),h(`div`,{class:`vsc-acct-actions`},X(r?`Start exploring`:`Carry on exploring`,{kind:`primary`,icon:Y.play,test:`acct-done`,autofocus:!0,on:()=>t.close()})))}function w(){let e=n.state;e.ready?e.player?m(e.player):e.mode===`off`?p():v():(f({title:`Looking for the class service…`},h(`p`,{class:`vsc-muted`,text:`This takes a moment.`})),c=w)}w();let T=n.subscribe(()=>c?.());return()=>{a=!1,s?.(),T()}}})}var mb=z({medalLine:()=>t8,medalTokens:()=>e8,register:()=>r8}),hb=[`bronze`,`silver`,`gold`],gb={bronze:`Bronze`,silver:`Silver`,gold:`Gold`},_b=10;function e8(e,t){let n=g(e,t),r=n.length?`${n.map(e=>gb[e]).join(`, `)} ${n.length===1?`medal`:`medals`} earned`:`No medal yet`;return h(`span`,{class:`vsc-medals`,attrs:{role:`img`,"aria-label":r,title:r,"data-test":`medals`,"data-medals":n.join(` `)}},...hb.map(t=>h(`i`,{class:`vsc-medal is-${t}${n.includes(t)?` is-got`:``}`,attrs:{title:`${gb[t]}: ${e.medals[t]} points`}})))}var t8=e=>hb.map(t=>`${gb[t]} ${e.medals[t]}`).join(` · `),n8=e=>`${e} ${e===1?`point`:`points`}`;function r8(e,{account:n,store:r}){let i=`xp`;e.register(`boards`,{title:`Leaderboards`,render(a){let o=!0,s=0,c=h(`div`,{class:`vsc-boards`});a.append(c);function l(){let i=r.data,a=n.state.mode===`off`||!n.state.ready,o=X(`Sign in to see your class`,{kind:`primary`,icon:ob.signin,test:`boards-signin`,autofocus:!0,on:()=>e.open(`account`)});o.disabled=a,d(c,h(`p`,{class:`vsc-acct-lead`,attrs:{"data-test":`boards-guest`},text:`You are playing as a guest, so these are your own best scores. Class leaderboards need a class code.`}),ib(`Your personal bests`),h(`ul`,{class:`vsc-board-list is-bests`},h(`li`,{class:`vsc-board-row`,attrs:{"data-test":`boards-xp`}},h(`span`,{class:`vsc-board-rank`},V(Y.star,18)),h(`span`,{class:`vsc-board-name`},h(`strong`,{text:`Total XP`}),h(`small`,{text:w(i.xp).title})),h(`b`,{class:`vsc-num`,text:`${i.xp} XP`})),...t.map(e=>{let t=i.scores[e.id]??0;return h(`li`,{class:`vsc-board-row`,attrs:{"data-test":`boards-best`,"data-board":e.id,"data-score":t}},h(`span`,{class:`vsc-board-rank`},V(ob.podium,18)),h(`span`,{class:`vsc-board-name`},h(`strong`,{text:e.title}),h(`small`,{text:t?t8(e):e.blurb})),t?e8(e,t):null,h(`b`,{class:`vsc-num`,text:t?n8(t):`Not played yet`}))})),h(`div`,{class:`vsc-acct-actions`},o),a?h(`p`,{class:`vsc-acct-note`,text:`The class service cannot be reached just now.`}):null)}function u(){let e=n.state.player,a=[{id:`xp`,label:`Total XP`},...t.map(e=>({id:e.id,label:e.title}))];a.some(e=>e.id===i)||(i=`xp`);let l=h(`div`,{class:`vsc-seg vsc-boards-tabs`,attrs:{role:`group`,"aria-label":`Which leaderboard`}}),u=h(`div`,{class:`vsc-board-about`}),f=h(`div`,{class:`vsc-board-body`,attrs:{"aria-live":`polite`,"data-test":`boards-body`}}),m=X(`Refresh`,{small:!0,icon:ob.refresh,test:`boards-refresh`,on:()=>void _()}),g=n=>{let r=t.find(e=>e.id===n.board);if(!n.rows.length){d(f,h(`p`,{class:`vsc-board-empty`,attrs:{"data-test":`boards-empty`},text:`No scores yet. Be the first.`}));return}let i=n.rows.findIndex(t=>t.nickname===e.nickname),a=e=>{let t=n.rows[e],a=n.rows.findIndex(e=>e.score===t.score)+1,o=e===i;return h(`li`,{class:`vsc-board-row${o?` is-me`:``}${a<=3?` is-top${a}`:``}`,attrs:{"data-test":`boards-row`,"data-nick":t.nickname,"data-me":o?`1`:void 0,"data-rank":a}},h(`span`,{class:`vsc-board-rank vsc-num`,text:String(a)}),h(`span`,{class:`vsc-board-name`},h(`strong`,{text:t.nickname}),o?h(`span`,{class:`vsc-chip is-gold`,text:`you`}):null),r?e8(r,t.score):null,h(`b`,{class:`vsc-num`,text:r?n8(t.score):`${t.score} XP`}))},o=n.rows.slice(0,_b).map((e,t)=>a(t));d(f,h(`ol`,{class:`vsc-board-list`},...o,i>=_b?h(`li`,{class:`vsc-board-gap`,attrs:{"aria-hidden":`true`},text:`···`}):null,i>=_b?a(i):null),i<0?h(`p`,{class:`vsc-acct-note`,attrs:{"data-test":`boards-unranked`},text:r?`You are not on this board yet. Play the game to get a score.`:`You are not on this board yet. Earn some XP to join it.`}):null)};async function _(){let e=i,a=++s,c=t.find(t=>t.id===e),l=c?r.data.scores[c.id]??0:0;d(u,c?h(`p`,{},h(`strong`,{text:`${c.blurb} `}),h(`span`,{class:`vsc-muted vsc-num`,text:`${t8(c)}. ${l?`Your best: ${n8(l)}.`:`Stamp the station first, then find the challenge post beside it.`}`})):h(`p`,{},h(`strong`,{text:`XP from stations, quests and mini-games. `}),h(`span`,{class:`vsc-muted vsc-num`,text:`You have ${r.data.xp} XP.`}))),d(f,h(`p`,{class:`vsc-board-empty`,attrs:{"data-test":`boards-loading`},text:`Loading the board…`})),m.disabled=!0;let v=await n.board(e);if(o&&a===s){if(m.disabled=!1,v.ok)return g(v.value);if(v.error===`signed-out`&&!n.state.player)return p();d(f,h(`p`,{class:`vsc-acct-error`,attrs:{role:`alert`,"data-test":`boards-error`},text:`Could not load the board. ${sb(v)}`}),h(`div`,{class:`vsc-acct-actions`},X(`Try again`,{small:!0,icon:ob.refresh,test:`boards-retry`,on:()=>void _()})))}}for(let e of a){let t=h(`button`,{text:e.label,attrs:{type:`button`,"aria-pressed":String(e.id===i),"data-test":`boards-tab`,"data-board":e.id},on:{click:()=>{if(i!==e.id){i=e.id;for(let e of l.children)e.setAttribute(`aria-pressed`,String(e===t));j(`click`),_()}}}});l.append(t)}d(c,h(`div`,{class:`vsc-board-head`},h(`p`,{attrs:{"data-test":`boards-class`}},h(`strong`,{class:`vsc-num`,text:`Class ${e.classCode}`}),h(`span`,{class:`vsc-muted`,text:` · your class only, nicknames only`})),m),l,u,f),_()}let f;function p(){let e=n.state.player;f=e?`${e.classCode}|${e.nickname}`:null,e?u():l()}p();let m=n.subscribe(e=>{(e.player?`${e.player.classCode}|${e.player.nickname}`:null)===f&&e.player||p()});return()=>{o=!1,m()}}})}var i8=z({register:()=>c8}),a8=[[`skin`,`Skin`],[`hair`,`Hair`],[`hairColour`,`Hair colour`],[`headwear`,`Headwear`],[`glasses`,`Glasses`],[`outfit`,`Outfit`],[`topColour`,`Top colour`],[`bottomColour`,`Bottom colour`]],o8=2.5,s8=1.5;function c8(e,{game:t,store:n,avatars:r}){let i=r.LOOK_OPTIONS,o=e=>{let t={...e};for(let[e]of a8)t[e]=Math.min(Math.max(0,t[e]|0),Math.max(0,i[e].length-1));return t};e.register(`designer`,{title:`Design your character`,seeThrough:!0,get locked(){return!n.data.look},render(r){let s=!n.data.look,c=o(n.data.look??ee),l=t.player,u=h(`div`,{class:`vsc-look-groups`}),f=e=>{c=e,t.setLook(c),m()};function p(e,t,n){let r=c[e]===n,i=h(`button`,{class:t.swatch?`vsc-swatch`:`vsc-look-option`,text:t.swatch?void 0:t.name,attrs:{type:`button`,"aria-pressed":String(r),"aria-label":t.swatch?t.name:void 0,title:t.swatch?t.name:void 0,"data-test":`look-${e}-${n}`},on:{click:()=>{j(`click`),f({...c,[e]:n}),u.querySelector(`[data-test="look-${e}-${n}"]`)?.focus()}}});return t.swatch&&i.style.setProperty(`--swatch`,t.swatch),i}function m(){d(u,...a8.filter(([e])=>i[e].length>1).map(([e,t])=>h(`fieldset`,{class:`vsc-look-group`},h(`legend`,{class:`vsc-eyebrow`},t,h(`span`,{class:`vsc-look-current`,text:i[e][c[e]]?.name??``})),h(`div`,{class:`vsc-look-choices`},...i[e].map((t,n)=>p(e,t,n))))))}m(),r.append(h(`div`,{class:`vsc-look`},s?h(`div`,{class:`vsc-look-first`,attrs:{"data-test":`look-first`}},h(`span`,{class:`vsc-eyebrow`,text:`Before you go in`}),h(`h2`,{class:`vsc-display`,text:`Make your character`}),h(`p`,{class:`vsc-muted`,text:`This is you in the science centre. You can change it later at the mirror in the main building.`})):null,h(`p`,{class:`vsc-muted vsc-look-hint`,text:`Drag the view to turn your character round.`}),u,h(`div`,{class:`vsc-panel-foot vsc-look-foot`},X(`Surprise me`,{icon:Y.shuffle,test:`look-surprise`,on:()=>{let e={...c};for(let[t]of a8)e[t]=Math.floor(Math.random()*i[t].length);f(e)}}),X(s?`Go in`:`Done`,{kind:`primary`,icon:Y.tick,test:`look-done`,autofocus:!0,on:()=>{t.setLook(c),e.close()}}))));let g=r.closest(`.vsc-panel`),_=l.facing,v=l.camYaw,y=new N(l.position.x,l.position.y+1.45,l.position.z),b=t.camera.position.distanceTo(y);b>1.2&&b<9.5||(b=4),l.facing=v+.3;let x={position:new N,target:new N,fov:35},S=new N(0,1,0),C=new N,w=new N,T=new N,E=new N,D=()=>{let e=Math.max(1,innerWidth),t=Math.max(1,innerHeight),n=g?.getBoundingClientRect(),r={x:0,y:0,w:e,h:t};n&&n.width>0&&(r=n.width>e*.7?{x:0,y:0,w:e,h:Math.max(80,n.top)}:{x:0,y:0,w:Math.max(80,n.left),h:t});let i=(r.x+r.w/2)/e*2-1,o=1-(r.y+r.h/2)/t*2,s=e/t,c=Math.max(o8/2*(t/r.h),s8/2*(e/r.w)/s),u=35,d=c/Math.tan(a.degToRad(u/2));d>b&&(d=Math.max(2.2,b),u=Math.min(75,a.radToDeg(2*Math.atan(c/d))));let f=l.position;E.set(f.x,f.y+.9,f.z),x.position.set(f.x+Math.sin(v)*d,f.y+1.25,f.z+Math.cos(v)*d),C.copy(E).sub(x.position);let p=C.length();C.normalize(),w.crossVectors(C,S).normalize(),T.crossVectors(w,C);let m=Math.tan(a.degToRad(u/2));C.addScaledVector(w,-i*m*s).addScaledVector(T,-o*m).normalize(),x.target.copy(x.position).addScaledVector(C,p),x.fov=u};D(),l.setShot(x),addEventListener(`resize`,D);let O=typeof ResizeObserver==`function`&&g?new ResizeObserver(D):null;O&&g&&O.observe(g);let k=document.getElementById(`view`),A=null,M=0,P=e=>{A=e.pointerId,M=e.clientX},F=e=>{A===e.pointerId&&(l.facing+=(e.clientX-M)*.012,M=e.clientX)},I=e=>{A===e.pointerId&&(A=null)};return k?.addEventListener(`pointerdown`,P),addEventListener(`pointermove`,F),addEventListener(`pointerup`,I),addEventListener(`pointercancel`,I),k?.classList.add(`vsc-turnable`),()=>{removeEventListener(`resize`,D),O?.disconnect(),k?.removeEventListener(`pointerdown`,P),removeEventListener(`pointermove`,F),removeEventListener(`pointerup`,I),removeEventListener(`pointercancel`,I),k?.classList.remove(`vsc-turnable`),l.setShot(null),l.facing=_}}})}var l8=z({placeName:()=>ox,register:()=>px}),Q=p,u8=Q.building,d8=Q.quayX,f8={minX:u8.x-u8.width/2,maxX:u8.x+u8.width/2,minZ:u8.front-u8.depth,maxZ:u8.front},p8={minX:Q.garden.maxX,maxX:Q.playground.minX,minZ:Q.linkZ-1.2,maxZ:Q.linkZ+1.2},m8=e=>e.area.minZ+(e.area.maxZ-e.area.minZ)*(e.id===`beach`?.5:.86),h8=(e,t)=>({minX:e.minX-t,maxX:e.maxX+t,minZ:e.minZ-t,maxZ:e.maxZ+t}),g8=e=>({minX:Math.min(...e.map(e=>e.minX)),maxX:Math.max(...e.map(e=>e.maxX)),minZ:Math.min(...e.map(e=>e.minZ)),maxZ:Math.max(...e.map(e=>e.maxZ))}),_8=(e,t)=>e.id===`beach`?ne(t):d8,ex=e=>h8(e.id===`main`?Q.court:e.area,e.id===`campus`?2:3),tx=Q.halls.map(e=>{let t=e.area;if(e.from===`lawn`)return{id:e.id,x:e.x,z:e.z,direct:!0,outside:``,paving:Q.courtPath,next:`campus`};let n=e.from===`campus`;if(e.id===`main`)return{id:e.id,x:Q.court.minX,z:(Q.courtWalk.minZ+Q.courtWalk.maxZ)/2,direct:!0,outside:``,paving:Q.courtWalk,next:`campus`};if(e.id===`gate`)return{id:e.id,x:Q.building.x,z:t.minZ+.4,direct:!1,outside:``,paving:{minX:Q.building.x-4,maxX:Q.building.x+4,minZ:t.minZ,maxZ:t.minZ+16},next:`main`};let r=n?`campus`:Q.halls.some(t=>t.id===e.from)?e.from:``,i=e.from===`avenue`?(Q.north.avenue.maxX-Q.north.avenue.minX)/2:2,a=e.side===`w`?{minX:n?Q.promenade.maxX:t.minX-1,maxX:t.minX+6,minZ:e.z-i,maxZ:e.z+i}:e.side===`e`?{minX:t.maxX-6,maxX:n?Q.promenade.minX:t.maxX+1,minZ:e.z-i,maxZ:e.z+i}:e.side===`n`?{minX:e.x-i,maxX:e.x+i,minZ:n?Q.mainPath.maxZ:t.minZ-1,maxZ:t.minZ+6}:{minX:e.x-i,maxX:e.x+i,minZ:t.maxZ-6,maxZ:t.maxZ+1};return{id:e.id,x:e.x,z:e.z,direct:n,outside:r?``:e.from===`avenue`?`Avenue`:`North concourse`,paving:a,next:r}}),nx=[Q.northWalk,...Q.north.paths,Q.north.concourse,Q.north.avenue],rx=Q.halls.filter(e=>e.from===`lawn`).map(e=>e.area),ix=(e,t)=>rx.some(n=>hi(n,e,t)),ax=[Q.promenade,Q.mainPath,Q.southWalk,Q.domeWalk,Q.courtStep,Q.courtPass,Q.beachWalk,Q.beachPath,...Object.values(Q.shortcuts),p8,...nx,...tx.map(e=>e.paving)];function ox(e,t){let n=_i(e,t);return n.id===`campus`?hi(Q.garden,e,t)?`in the herb garden`:hi(Q.playground,e,t)?`in the playground`:hi(Q.plaza,e,t)?`on the centre square`:ax.some(n=>hi(n,e,t))?`on the paths`:`on the grass`:`at the ${n.name}`}function sx(e,t){let n={};for(let r of t){let t=x.filter(e=>e.giver===r),i=t.some(t=>{let n=re(e,t);return!!n&&t.steps[n.index].kind===`talk`&&t.steps[n.index].targets.includes(r)}),a=!t.some(t=>O(e,t)===`active`)&&t.some(t=>O(e,t)===`available`);n[r]=i?`?`:a?`!`:``}return n}function cx(e){let t=new Set;for(let n of x){let r=e.quests[n.id];r&&n.steps.forEach((e,n)=>{e.kind===`find`&&(r.status===`done`||n<r.step?e.targets.forEach(e=>t.add(e)):n===r.step&&r.got.forEach(e=>t.add(e)))})}return t}function lx(e,t,n=.6){return Z(`rect`,{x:e.minX,y:e.minZ,width:e.maxX-e.minX,height:e.maxZ-e.minZ,rx:n,class:t})}function ux(e,t,n){let r=n.filter(e=>e.id!==`campus`),i={minX:t.minX-20,maxX:d8,minZ:t.minZ-20,maxZ:t.maxZ+20},a=r.filter(e=>rx.includes(e.area)).map(e=>ea(lx(e.area,`vsc-map-ground`,.8),e)),o=r.flatMap(e=>{if(rx.includes(e.area))return[];let t=e.area,n=[];if(t.minX<d8&&n.push(ea(lx({...t,maxX:Math.min(t.maxX,d8)},`vsc-map-water`,1.2),e)),t.maxX>d8&&n.push(ea(lx({...t,minX:Math.max(t.minX,d8)},`vsc-map-ground`,1.2),e)),e.id===`beach`){let r=Array.from({length:24},(e,n)=>t.minZ+.4+(t.maxZ-t.minZ-.8)*n/23).map(e=>`${Math.max(t.minX,ne(e)).toFixed(1)} ${e.toFixed(1)}`);return n.push(ea(Z(`path`,{d:`M${d8+1} ${t.minZ}L${r.join(`L`)}L${d8+1} ${t.maxZ}Z`,class:`vsc-map-ground`}),e)),n.push(Z(`path`,{d:`M${r.join(`L`)}`,class:`vsc-map-quay`,fill:`none`})),n}return t.minX<d8&&t.maxX>d8&&n.push(Z(`line`,{x1:d8,y1:t.minZ,x2:d8,y2:t.maxZ,class:`vsc-map-quay`})),n}),s=Q.herbs.map(e=>Z(`rect`,{x:e.x-1.3,y:e.z-.7,width:2.6,height:1.4,rx:.3,class:`vsc-map-bed`}));return Z(`svg`,{viewBox:`${e.minX} ${e.minZ} ${e.maxX-e.minX} ${e.maxZ-e.minZ}`,class:`vsc-map-plan`,"aria-hidden":`true`,preserveAspectRatio:`none`},Z(`defs`,{},Z(`pattern`,{id:`vsc-map-waves`,width:7,height:4.5,patternUnits:`userSpaceOnUse`},Z(`path`,{d:`M0 2.4q1.75 -1.7 3.5 0t3.5 0`,class:`vsc-map-wave`}))),t.minX<d8?lx(i,`vsc-map-sea`,0):null,t.minX<d8?Z(`rect`,{x:i.minX,y:i.minZ,width:i.maxX-i.minX,height:i.maxZ-i.minZ,fill:`url(#vsc-map-waves)`}):null,...o,...[Q.green,Q.court,Q.bounds].map(e=>lx(e,`vsc-map-grass`,1.2)),lx(Q.plaza,`vsc-map-paving`),...ax.map(e=>lx(e,`vsc-map-path`,0)),lx(f8,`vsc-map-building`,.8),lx(Q.garden,`vsc-map-garden`,1.2),lx(Q.playground,`vsc-map-play`,1.2),...a,...s,Z(`line`,{x1:Q.seesaw.x-2.5,y1:Q.seesaw.z,x2:Q.seesaw.x+2.5,y2:Q.seesaw.z,class:`vsc-map-seesaw`}),Z(`circle`,{cx:Q.seesaw.x,cy:Q.seesaw.z,r:.5,class:`vsc-map-pivot`}),Z(`rect`,{x:Q.totem.x-.7,y:Q.totem.z-.4,width:1.4,height:.8,class:`vsc-map-totem`}))}var dx=e=>Z(`svg`,{viewBox:`-12 -12 24 24`,width:e,height:e,"aria-hidden":`true`},Z(`path`,{d:`M0 -10L7.5 8L0 4L-7.5 8Z`})),fx=null;function px(e,{game:t,store:n}){e.register(`map`,{title:`Map`,wide:!0,render(r){let i=n.data,a=t.stations,s=e=>t.anchors.filter(t=>t.kind===e),c=mi.filter(e=>e.id===`campus`||s(`hall`).some(t=>t.id===e.id)),l=h8(g8(c.map(ex)),1),u=s(`npc`),f=sx(i,u.map(e=>e.id)),p=cx(i),m=s(`herb`).filter(e=>p.has(e.id)||e.visible()),g=e=>Q.herbs.some(t=>t.id===e)||Q.kitchen.some(t=>t.id===e),_=()=>{let e=_i(t.player.position.x,t.player.position.z);return c.includes(e)?e:c[0]},v=c.length<2?`all`:fx??(matchMedia(`(max-width: 760px), (max-height: 480px)`).matches?`part`:`all`),y=_(),b=l,x=[],S=0,C=``,w=``,T=h(`span`,{class:`vsc-map-you`,attrs:{"data-test":`map-you`,role:`img`,"aria-label":`You are here`}},dx(30)),D=h(`p`,{class:`vsc-map-where`,attrs:{"data-test":`map-where`,"aria-live":`polite`}}),O=h(`button`,{text:`Whole museum`,attrs:{type:`button`,"data-test":`map-view-all`},on:{click:()=>L(`all`)}}),k=h(`button`,{attrs:{type:`button`,"data-test":`map-view-part`},on:{click:()=>L(`part`)}}),A=h(`div`,{class:`vsc-seg vsc-map-views`,attrs:{role:`group`,"aria-label":`How much of the museum the map shows`,hidden:c.length<2}},O,k),j=h(`p`,{class:`vsc-map-hint vsc-muted`}),M=h(`div`,{class:`vsc-map-sheet`,attrs:{role:`group`,"data-test":`map-sheet`}}),N=(e,t,n)=>(n.style.left=`${(e-b.minX)/(b.maxX-b.minX)*100}%`,n.style.top=`${(t-b.minZ)/(b.maxZ-b.minZ)*100}%`,n),P=(e,t,n)=>N(e,t,h(`span`,{class:`vsc-map-label is-area`,text:n})),F=e=>{let t=a.filter(t=>t.hall===e.id);return{got:t.filter(e=>i.stamps[e.id]).length,all:t.length}},ee=e=>{let{got:t,all:n}=F(e),r=e.area,i=h(`button`,{class:`vsc-map-part${rx.includes(e.area)?` is-inner`:``}`,attrs:{type:`button`,"data-test":`map-part-${e.id}`,title:e.name,"aria-label":`${e.number}, ${e.name}: ${n?`${t} of ${n} ${n===1?`station`:`stations`} stamped`:`no stations yet`}. Look closer.`},on:{click:()=>L(`part`,e)}},h(`em`,{class:`vsc-map-part-no vsc-num`,text:String(e.number)}));return i.style.left=`${(r.minX-b.minX)/(b.maxX-b.minX)*100}%`,i.style.top=`${(r.minZ-b.minZ)/(b.maxZ-b.minZ)*100}%`,i.style.width=`${(r.maxX-r.minX)/(b.maxX-b.minX)*100}%`,i.style.height=`${(r.maxZ-r.minZ)/(b.maxZ-b.minZ)*100}%`,ea(i,e)},I=(e,t,n,r)=>{let i=[[`n`,n-b.minZ],[`e`,b.maxX-t],[`s`,b.maxZ-n],[`w`,t-b.minX]].sort((e,t)=>e[1]-t[1])[0][0],a=h(`button`,r?{class:`vsc-map-way is-${i}`,attrs:{type:`button`,title:r,"data-test":`map-way-all`,"aria-label":`This way to the ${r.toLowerCase()}. Show the whole museum.`},on:{click:()=>L(`all`)}}:{class:`vsc-map-way is-${i}`,attrs:{type:`button`,title:e.name,"data-test":`map-way-${e.id}`,"aria-label":`This way to the ${e.name}. Show it on the map.`},on:{click:()=>L(`part`,e)}},h(`span`,{class:`vsc-map-way-pill`},h(`span`,{class:`vsc-map-way-name`,text:r??e.name})));return ea(N(t,n,a),e)},te=()=>{let e=v===`part`&&c.length>1;b=e?ex(y):l;let t=b.maxX-b.minX,n=b.maxZ-b.minZ,r=(t,n)=>hi(b,t,n)&&!(e&&y.id===`campus`&&ix(t,n));x=[];let p=[];if(e&&y.id===`campus`&&p.push(P(Q.plaza.minX+6,Q.plaza.minZ+3,`Centre square`),P((Q.garden.minX+Q.garden.maxX)/2,Q.garden.minZ-1.5,`Herb garden`),P((Q.playground.minX+Q.playground.maxX)/2,Q.playground.minZ-1.5,`Playground`)),e&&y.area.minX<d8&&p.push(P((Math.max(b.minX,y.area.minX)+_8(y,m8(y)))/2,m8(y),`Sea`)),!e)p.push(...c.map(ee));else{let e=!1;for(let t of tx){let n=c.find(e=>e.id===t.id);if(!n||(e||=!t.next,!hi(b,t.x,t.z)))continue;let r=rx.includes(n.area)?n.area:null;y.id===t.next?p.push(r?I(n,(r.minX+r.maxX)/2,(r.minZ+r.maxZ)/2+1):I(n,t.x,t.z)):y.id===n.id&&p.push(t.next?I(c.find(e=>e.id===t.next)??c[0],t.x,t.z):I(c[0],t.x,t.z,t.outside))}if(y.id===`campus`&&e)for(let e of Q.north.paths)p.push(I(c[0],(e.minX+e.maxX)/2,e.minZ,`More halls`))}for(let e of m){if(!r(e.position.x,e.position.z))continue;let t=g(e.id);p.push(N(e.position.x,e.position.z,h(`span`,{class:`vsc-map-herb`,attrs:{title:e.title,role:`img`,"aria-label":`${e.title}, found`,"data-test":`map-${t?`herb`:`find`}-${e.id}`}},V(t?Y.leaf:o.find,14))))}for(let e of s(`game`))r(e.position.x,e.position.z)&&p.push(N(e.position.x,e.position.z,h(`span`,{class:`vsc-map-game`,attrs:{title:`Mini-game: ${e.title}`,role:`img`,"aria-label":`Mini-game: ${e.title}`,"data-test":`map-game-${e.id.replace(/^game:/,``)}`}},V(Y.star,13))));for(let e of a){if(!r(e.position[0],e.position[2]))continue;let t=!!i.stamps[e.id];p.push(N(e.position[0],e.position[2],h(`span`,{class:`vsc-map-station${t?` is-done`:``}`,attrs:{title:`Station ${e.number}: ${e.title}`,role:`img`,"aria-label":`Station ${e.number}: ${e.title}${t?` (stamped)`:``}`,"data-test":`map-station-${e.id}`,"data-part":e.hall}},t?V(Y.tick,14):h(`i`,{class:`vsc-num`,text:String(e.number)}))))}for(let e of u){let{x:t,z:n}=e.position;if(!r(t,n))continue;let i=f[e.id],a=(e.sub??``).toLowerCase(),o=i===`!`?`, has a job for you`:i===`?`?`, waiting to hear from you`:``,s=N(t,n,h(`span`,{class:`vsc-map-npc`,attrs:{title:a?`${e.title}, ${a}`:e.title,role:`img`,"aria-label":`${e.title}${a?`, ${a}`:``}${o}`,"data-test":`map-npc-${e.id}`}},h(`i`,{text:rb(e.title)}),i?h(`b`,{class:i===`?`?`is-collect`:``,text:i}):null));x.push({el:s,x:t,z:n}),p.push(s)}let S=[100,50,20,10].find(e=>e<=t/4.5)??10,C=h(`span`,{class:`vsc-map-scale vsc-num`,text:`${S} m`});C.style.width=`${S/t*100}%`,d(M,ux(b,l,c),...p,T,h(`span`,{class:`vsc-map-north`,attrs:{"aria-hidden":`true`}},`N`),C),M.setAttribute(`aria-label`,`Map of ${e?`the ${y.name}`:c.length>1?`the whole museum`:`the campus`}, north at the top`),M.dataset.view=e?y.id:`all`,M.classList.toggle(`is-all`,!e),M.parentElement?.classList.toggle(`is-all`,!e&&c.length>1),M.style.aspectRatio=`${t} / ${n}`,M.style.setProperty(`--shape`,(t/n).toFixed(4)),k.textContent=y.name,O.setAttribute(`aria-pressed`,String(!e)),k.setAttribute(`aria-pressed`,String(e)),j.textContent=c.length<2?``:e?y===_()?``:`This is the ${y.name}.`:`Choose a part of the museum for a closer look.`,j.hidden=!j.textContent,w=``};function L(t,n){let r=M.contains(document.activeElement)||ie.contains(document.activeElement);v=fx=t,n&&(y=n),e.sound(`click`),te(),r&&(t===`all`?O:k).focus()}let R=(e,t)=>h(`li`,{},e,h(`span`,{text:t})),ne=u.length?rb(u[0].title):``,re=h(`ul`,{class:`vsc-map-legend`,attrs:{"aria-label":`Key`}},R(h(`span`,{class:`vsc-map-you is-sample`},dx(22)),`You`),u.length?R(h(`span`,{class:`vsc-map-npc is-sample`},h(`i`,{text:ne}),h(`b`,{text:`!`})),`Has a job for you`):null,u.length?R(h(`span`,{class:`vsc-map-npc is-sample`},h(`i`,{text:ne}),h(`b`,{class:`is-collect`,text:`?`})),`Waiting to hear back`):null,R(h(`span`,{class:`vsc-map-station is-sample`},h(`i`,{class:`vsc-num`,text:`1`})),`Station, with its number`),R(h(`span`,{class:`vsc-map-station is-done is-sample`},V(Y.tick,14)),`Station stamped`),s(`game`).length?R(h(`span`,{class:`vsc-map-game is-sample`},V(Y.star,13)),`Mini-game`):null,s(`herb`).some(e=>g(e.id))?R(h(`span`,{class:`vsc-map-herb is-sample`},V(Y.leaf,14)),`Herb found`):null,s(`herb`).some(e=>!g(e.id))?R(h(`span`,{class:`vsc-map-herb is-sample`},V(o.find,14)),`Found for a quest`):null,l.minX<d8?R(h(`span`,{class:`vsc-map-sea-sample`}),`Sea`):null),ie=h(`ol`,{class:`vsc-map-places`,attrs:{"aria-label":`The parts of the museum by number`}},...[...c].sort((e,t)=>e.number-t.number).map(e=>{let{got:t,all:n}=F(e);return ea(h(`li`,{},h(`button`,{attrs:{type:`button`,"data-test":`map-place-${e.id}`},on:{click:()=>L(`part`,e)}},h(`em`,{class:`vsc-map-part-no vsc-num`,text:String(e.number)}),h(`b`,{text:e.name}),n?h(`i`,{class:`vsc-num`,text:`${t} of ${n}`}):null)),e)})),ae=h(`div`,{class:`vsc-map`},h(`div`,{class:`vsc-map-bar`},h(`div`,{class:`vsc-map-says`},D,j),A),M,h(`div`,{class:`vsc-map-key`},ie,re));r.append(ae);let oe=()=>{let e=M.clientWidth,t=!1;for(let n of M.querySelectorAll(`.vsc-map-way`)){let r=n.classList.contains(`is-n`)||n.classList.contains(`is-s`),i=n.offsetWidth/2,a=n.offsetLeft-parseFloat(n.style.marginLeft||`0`);r&&(n.style.marginLeft=`${(E(a,i+4,e-i-4)-a).toFixed(1)}px`);let o=n.offsetLeft+(r?i:n.classList.contains(`is-e`)?0:n.offsetWidth);(n.classList.contains(`is-n`)||n.offsetTop<60)&&(t||=o>e-44)}M.classList.toggle(`is-north-left`,t)},se=(e,t,n)=>{let r=`${e.toFixed(1)},${t.toFixed(1)},${n.toFixed(3)},${T.hidden}`;if(r===w)return;w=r,oe();let i=T.offsetWidth/2;for(let r of x){let a=(r.x-e)*n,o=(r.z-t)*n,s=Math.hypot(a,o),c=i+r.el.offsetWidth/2+4,l=0;!T.hidden&&s<c&&(s<.5&&([a,o]=[1,0]),l=(c-s)/Math.hypot(a,o));let u=r.el.offsetWidth/2,[d,f]=[(r.x-b.minX)*n,(r.z-b.minZ)*n],[p,m]=[E(d+a*l,u+2,M.clientWidth-u-11)-d,E(f+o*l,u+11,M.clientHeight-u-2)-f];r.el.style.marginLeft=`${p.toFixed(1)}px`,r.el.style.marginTop=`${m.toFixed(1)}px`}},z=()=>{let e=t.player.position;N(e.x,e.z,T),T.hidden=!hi(b,e.x,e.z),T.style.setProperty(`--turn`,`${180-t.player.facing*180/Math.PI}deg`);let n=M.clientWidth;if(n){let t=n/(b.maxX-b.minX);M.classList.toggle(`is-tiny`,t<2.6),M.classList.toggle(`is-small`,t>=2.6&&t<5),se(e.x,e.z,t)}let r=`You are ${ox(e.x,e.z)}.`;r!==C&&(D.textContent=C=r),S=requestAnimationFrame(z)};return te(),z(),()=>cancelAnimationFrame(S)}})}var mx=[[[`W`,`A`,`S`,`D`],`Walk`],[[`Shift`],`Hold to run`],[[`Space`],`Jump`],[[`Drag`],`Look around with the mouse, all the way round and up at the sky`],[[`←`,`→`,`↑`,`↓`],`Look around with the arrow keys: turn the view, and tilt it up or down`],[[`Q`,`R`],`Turn the view left or right`],[[`Scroll`],`Move the camera closer or further away`],[[`Click`],`Click the ground to walk there`],[[`E`],`Talk, start a station or look at something`],[[`Tab`],`Passport`],[[`M`],`Map`],[[`L`],`Fold the quest list away, or open it`],[[`Esc`],`Menu, or leave a chat or a station`]],hx=[[`Left thumb`,`Drag on the lower left of the screen to run. Drag only a little to walk.`],[`Drag`,`Drag anywhere else to look around, all the way round and up at the sky.`],[`Pinch`,`Move the camera closer or further away.`],[`Tap`,`Tap the ground to go there.`],[`Buttons`,`Use the buttons on the screen to jump (also while you run), talk, start a station and open your passport, the map and the menu. Tap the word “Quests” to fold the quest list away or open it.`]],gx=[[`Step into a glowing ring`,`Each ring on the ground is a station, or a stand with a game. A blue ring is new. A green ring with a tick is one you have done.`],[`Try it`,`A question appears. Work on the real thing in front of you until you find the answer. To look closer, pinch, turn the mouse wheel or press “Look closer”, then drag to look about.`],[`Come back after dark`,`The clock at the top of the screen runs while you walk about. The stations at the camp and the campfire on the beach open only at night, from 7 pm. Be in bed at the hotel before midnight.`],[`Read why`,`A short explanation shows the science behind what you saw.`],[`Answer the checks`,`One or two questions, like the ones in an exam. You can try again if you get one wrong.`],[`Earn a stamp`,`Your passport gets a stamp and you earn XP, with a bonus for each check you get right first time.`]];function _x(){return{title:`How to play`,wide:!0,render(e,t){let r=h(`section`,{class:`vsc-help-col`},ib(`Keyboard and mouse`),h(`dl`,{class:`vsc-help-keys`},...mx.flatMap(([e,t])=>[h(`dt`,{},...e.map(e=>h(`span`,{class:`vsc-kbd`,text:e}))),h(`dd`,{text:t})]))),i=h(`section`,{class:`vsc-help-col`},ib(`Touch`),h(`dl`,{class:`vsc-help-keys is-touch`},...hx.flatMap(([e,t])=>[h(`dt`,{},h(`span`,{class:`vsc-chip`,text:e})),h(`dd`,{text:t})]))),a=h(`section`,{class:`vsc-help-station`},ib(`How a station works`),h(`ol`,{class:`vsc-help-steps`},...gx.map(([e,t],n)=>h(`li`,{},h(`span`,{class:`vsc-help-n vsc-num`,text:String(n+1)}),h(`div`,{},h(`strong`,{text:e}),h(`p`,{text:t})))))),o=n(),s=o&&!matchMedia(`(any-pointer: fine)`).matches,c=s?h(`details`,{class:`vsc-help-fold`,attrs:{"data-test":`help-keys`}},h(`summary`,{text:`Using a keyboard and mouse?`}),r):r;e.append(h(`div`,{class:`vsc-help`},h(`div`,{class:`vsc-help-controls${s?` is-single`:``}`},...o?[i,c]:[r,i]),a),h(`div`,{class:`vsc-panel-foot`},X(`Back to exploring`,{kind:`primary`,icon:Y.play,test:`help-done`,on:()=>t.close()})))}}}var e5=z({register:()=>t5});function t5(e,{account:t}){e.register(`help`,_x());let r=!1;e.onChange(e=>{e&&!r?j(`open`):!e&&r&&j(`close`),r=!!e}),e.register(`menu`,{title:`Menu`,render(r){let i=!n(),a=t=>()=>e.open(t),o=t.state.player,s=!1;r.append(h(`nav`,{class:`vsc-menu`,attrs:{"aria-label":`Menu`}},X(`Resume`,{kind:`primary`,icon:Y.play,autofocus:!0,test:`menu-resume`,hint:i?`Esc`:void 0,on:()=>e.close()}),X(`Passport`,{icon:Y.passport,test:`menu-passport`,hint:i?`Tab`:void 0,on:a(`passport`)}),X(`Map`,{icon:Y.map,test:`menu-map`,hint:i?`M`:void 0,on:a(`map`)}),X(`Leaderboards`,{icon:ob.podium,test:`menu-boards`,on:a(`boards`)}),X(`Settings`,{icon:Y.sliders,test:`menu-settings`,on:a(`settings`)}),X(`How to play`,{icon:Y.help,test:`menu-help`,on:a(`help`)}),o?X(`Sign out (${o.nickname})`,{icon:ob.signout,test:`menu-signout`,on:()=>{s||(s=!0,t.signOut().then(()=>e.current===`menu`&&e.open(`start`)))}}):X(`Sign in with a class code`,{icon:ob.signin,test:`menu-signin`,on:a(`account`)})),h(`p`,{class:`vsc-menu-version vsc-muted vsc-num`,attrs:{"data-test":`menu-version`},text:`Version 4`}))}})}var n5=z({register:()=>_5,subjectsOf:()=>l5,syllabusTag:()=>a5}),r5=new Set,i5=new Map;function a5(e){let t=e.syllabus[0],n=t.note?t.note.split(`:`)[0].trim():`Topic ${t.topic}`;return`${t.subject} · ${n}`}var o5=0;function s5(e){let t=`vsc-stamp-${++o5}`,n=`SCIENCE CENTRE • ${gi(e.hall).name.toUpperCase()} • `,r=e.id.length*7%17-8;return Z(`svg`,{viewBox:`0 0 120 120`,class:`vsc-stamp is-inked`,role:`img`,"aria-label":`Stamped`},Z(`defs`,{},Z(`path`,{id:`${t}-ring`,d:`M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0`}),Z(`filter`,{id:`${t}-ink`,x:`-5%`,y:`-5%`,width:`110%`,height:`110%`},Z(`feTurbulence`,{type:`fractalNoise`,baseFrequency:.85,numOctaves:2,seed:e.id.length,result:`grain`}),Z(`feColorMatrix`,{in:`grain`,type:`matrix`,values:`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.05`,result:`mask`}),Z(`feComposite`,{in:`SourceGraphic`,in2:`mask`,operator:`in`}))),Z(`g`,{filter:`url(#${t}-ink)`,transform:`rotate(${r} 60 60)`,fill:`none`,stroke:`currentColor`},Z(`circle`,{cx:60,cy:60,r:55,"stroke-width":3.5}),Z(`circle`,{cx:60,cy:60,r:36.5,"stroke-width":1.5}),Z(`text`,{class:`vsc-stamp-words`,fill:`currentColor`,stroke:`none`},Z(`textPath`,{href:`#${t}-ring`,textLength:254,lengthAdjust:`spacing`},n)),Z(`path`,{d:`M45 61l10.5 10.5 21-23`,"stroke-width":7.5,"stroke-linecap":`round`,"stroke-linejoin":`round`})))}function c5(e){return Z(`svg`,{viewBox:`0 0 120 120`,class:`vsc-stamp is-empty`,role:`img`,"aria-label":`Not stamped yet`},Z(`circle`,{cx:60,cy:60,r:54,fill:`none`,stroke:`currentColor`,"stroke-width":3,"stroke-dasharray":`8 8`}),Z(`text`,{x:60,y:62,class:`vsc-stamp-number`,"text-anchor":`middle`,"dominant-baseline":`middle`,fill:`currentColor`},String(e.number)))}var l5=e=>[...new Set(e.syllabus.map(e=>e.subject))];function u5(e,t){let n=t.stamps[e.id],r=e.checks.length;return h(`li`,{class:`vsc-stamp-card${n?` is-got`:``}`,attrs:{"data-test":`stamp-${e.id}`,"data-stamped":n?`yes`:`no`}},n?s5(e):c5(e),h(`div`,{class:`vsc-stamp-text`},h(`span`,{class:`vsc-eyebrow vsc-num`,text:`Station ${e.number}`}),h(`strong`,{text:e.title}),h(`span`,{class:`vsc-stamp-tags`},...l5(e).map(e=>h(`span`,{class:`vsc-chip is-cyan`,text:e}))),n?h(`span`,{class:`vsc-stamp-state is-got vsc-num`},V(Y.tick,14),h(`span`,{text:`Stamped · ${n.firstTry} of ${r} ${r===1?`check`:`checks`} right first time`})):h(`span`,{class:`vsc-stamp-state`,text:`Not stamped yet. Find its glowing ring.`})))}function d5(e,t,n){let r=t.filter(e=>n.stamps[e.id]).length,i=h(`span`,{class:`vsc-bar`,attrs:{"aria-hidden":`true`}});i.style.setProperty(`--value`,String(r/t.length));let a=h(`details`,{class:`vsc-stamp-group${r===t.length?` is-full`:``}`,attrs:{open:r5.has(e.id),"data-test":`stamps-${e.id}`,"data-got":r,"data-of":t.length}},h(`summary`,{},h(`span`,{class:`vsc-group-name vsc-display`,text:e.name}),i,h(`span`,{class:`vsc-chip vsc-num`,attrs:{"data-test":`stamps-count-${e.id}`},text:`${r} of ${t.length}`})),h(`ul`,{class:`vsc-stamp-list`},...t.map(e=>u5(e,n))));return a.addEventListener(`toggle`,()=>{a.open?r5.add(e.id):r5.delete(e.id)}),ea(a,e)}function f5(e,t,n){let r=O(t,e),i={"data-test":`quest-${e.id}`,"data-status":r};if(r===`done`)return h(`li`,{class:`vsc-quest is-done`,attrs:i},h(`span`,{class:`vsc-quest-mark`},V(Y.tick,18)),h(`div`,{},h(`strong`,{text:e.title}),h(`span`,{class:`vsc-muted`,text:`Finished`})),h(`span`,{class:`vsc-chip is-gold vsc-num`,text:`+${e.xp??c.quest} XP`}));if(r===`available`)return h(`li`,{class:`vsc-quest is-new`,attrs:i},h(`span`,{class:`vsc-quest-mark`},V(Y.speech,18)),h(`div`,{},h(`strong`,{text:`${n.name} has a job for you`}),h(`span`,{class:`vsc-muted`,text:`Talk to ${n.name} at the ${n.where} to start it.`})));let a=re(t,e),o=e.steps.map((e,t)=>{let n=!a||t<a.index?`done`:t===a.index?`now`:`later`,r=n===`now`&&a&&a.need>1?` (${a.got} of ${a.need})`:``;return h(`li`,{class:`is-${n}`,attrs:n===`now`?{"aria-current":`step`}:{}},h(`span`,{class:`vsc-step-dot`},n===`done`?V(Y.tick,14):null),h(`span`,{class:`vsc-num`,text:e.text+r}))});return h(`li`,{class:`vsc-quest is-active`,attrs:i},h(`div`,{class:`vsc-quest-main`},h(`span`,{class:`vsc-eyebrow`,text:`In progress`}),h(`strong`,{class:`vsc-quest-title`,text:e.title}),h(`p`,{class:`vsc-muted`,text:e.summary}),h(`ol`,{class:`vsc-steps`},...o)))}var p5={active:0,available:1,done:2,locked:3};function m5(e,t,n){let r=[...t].sort((e,t)=>p5[O(n,e)]-p5[O(n,t)]),i=r.filter(e=>O(n,e)!==`locked`),a=r.filter(e=>O(n,e)===`locked`),o=t.filter(e=>O(n,e)===`done`).length,s=t.some(e=>O(n,e)===`active`),c=t.some(e=>O(n,e)===`available`),l=a.length?x.find(e=>e.id===a[0].requires):void 0,u=a.length?h(`li`,{class:`vsc-quest is-locked`,attrs:{"data-test":`quest-locked-${e.id}`,"data-status":`locked`,"data-quests":a.map(e=>e.id).join(` `)}},h(`span`,{class:`vsc-quest-mark`},V(Y.lock,18)),h(`div`,{},h(`strong`,{class:`vsc-num`,text:a.length===1?`One more job to come`:`${a.length} more jobs to come`}),h(`span`,{class:`vsc-muted`,text:l?`Finish “${l.title}” first.`:`It opens later.`}))):null,d=h(`details`,{attrs:{open:i5.get(e.id)??s}},h(`summary`,{class:`vsc-giver-head`,on:{click:()=>i5.set(e.id,!d.open)}},h(`span`,{class:`vsc-giver-token`,attrs:{"aria-hidden":`true`},text:rb(e.name)}),h(`div`,{class:`vsc-giver-text`},h(`strong`,{text:e.name}),h(`span`,{class:`vsc-muted`,text:`${e.role} · ${e.where}`})),s?h(`span`,{class:`vsc-chip is-cyan`,text:`In progress`}):c?h(`span`,{class:`vsc-chip is-gold`,text:`New job`}):null,h(`span`,{class:`vsc-chip vsc-num`,text:`${o} of ${t.length}`})),h(`ul`,{class:`vsc-quest-list`},...i.map(t=>f5(t,n,e)),u));return h(`li`,{class:`vsc-giver`,attrs:{"data-test":`giver-${e.id}`}},d)}function h5(e,t,n,r){return h(`li`,{class:`vsc-badge${r?` is-earned`:``}`,attrs:{"data-test":`badge-${e}`,"data-earned":r?`yes`:`no`}},h(`span`,{class:`vsc-badge-token`},V(r?Y.star:Y.lock,22)),h(`div`,{},h(`strong`,{text:t}),h(`span`,{class:`vsc-muted`,text:n}),h(`span`,{class:`vsc-badge-state`,text:r?`Earned`:`Not yet earned`})))}function g5(e,t,n){let r=t.scores[e.id]??0,i=e.open||!!t.stamps[e.requires],a=n.find(t=>t.id===e.requires);return h(`li`,{class:`vsc-badge${r?` is-earned`:``}`,attrs:{"data-test":`game-${e.id}`,"data-best":r}},h(`span`,{class:`vsc-badge-token`},V(r||i?Y.star:Y.lock,22)),h(`div`,{},h(`strong`,{text:e.title}),h(`span`,{class:`vsc-muted vsc-num`,text:r?`Best: ${r} ${r===1?`point`:`points`}`:i?`Not played yet. Find its challenge post.`:`Stamp “${a?.title??`its station`}” to open this game.`}),h(`span`,{class:`vsc-muted vsc-num`,text:t8(e)}),e8(e,r)))}function _5(e,{game:n,store:r}){e.register(`passport`,{title:`Passport`,wide:!0,render(e){let i=n.stations,a=mi.map(e=>({part:e,stations:i.filter(t=>t.hall===e.id).sort((e,t)=>e.number-t.number)})).filter(e=>e.stations.length),o=m.flatMap(e=>{let t=n.anchors.find(t=>t.kind===`npc`&&t.id===e.id);return t?[{id:e.id,name:e.name,role:e.role,where:gi(t.hall).name}]:[]}),s=x.filter(e=>o.some(t=>t.id===e.giver)),c=_i(n.player.position.x,n.player.position.z);r5.add(a.some(e=>e.part.id===c.id)?c.id:a[0]?.part.id??c.id);let l=(t,r,i,a)=>h(`button`,{class:`vsc-pass-jump`,attrs:{type:`button`,"data-test":a},on:{click:()=>e.querySelector(`.${i}`)?.scrollIntoView({block:`start`,behavior:n.reducedMotion?`auto`:`smooth`})}},h(`span`,{text:t}),h(`b`,{class:`vsc-num`,text:r})),f=n=>{let r=w(n.xp),c=r.next===null?null:v[r.level]?.title,f=i.filter(e=>n.stamps[e.id]).length,p=s.filter(e=>O(n,e)===`done`).length,m=u.filter(e=>n.badges.includes(e.id)).length,g=t.filter(e=>n.scores[e.id]).length,_=e=>Math.min(3,...s.filter(t=>t.giver===e.id).map(e=>p5[O(n,e)])),y=[...o].filter(e=>s.some(t=>t.giver===e.id)).sort((e,t)=>_(e)-_(t)),b=h(`div`,{class:`vsc-bar`,attrs:{role:`progressbar`,"aria-label":`XP towards the next level`,"aria-valuemin":0,"aria-valuemax":100,"aria-valuenow":Math.round(r.progress*100)}});b.style.setProperty(`--value`,String(r.progress));let x=e.scrollTop;d(e,h(`div`,{class:`vsc-pass`},h(`header`,{class:`vsc-pass-level`},h(`div`,{class:`vsc-pass-rank vsc-num`,attrs:{"aria-hidden":`true`},text:String(r.level)}),h(`div`,{class:`vsc-pass-level-text`},h(`span`,{class:`vsc-eyebrow vsc-num`,text:`Level ${r.level}`}),h(`strong`,{class:`vsc-display vsc-pass-title`,attrs:{"data-test":`passport-level`},text:r.title}),b,h(`span`,{class:`vsc-muted vsc-num`,attrs:{"data-test":`passport-xp`},text:r.next===null?`${n.xp} XP · top level reached`:`${n.xp} XP · ${r.next-n.xp} XP to ${c}`}))),h(`nav`,{class:`vsc-pass-jumps`,attrs:{"aria-label":`Sections of the passport`}},l(`Stamps`,`${f} of ${i.length}`,`vsc-pass-stamps`,`pass-jump-stamps`),l(`Quests`,`${p} of ${s.length}`,`vsc-pass-quests`,`pass-jump-quests`),l(`Badges`,`${m} of ${u.length}`,`vsc-pass-badges`,`pass-jump-badges`),t.length?l(`Mini-games`,`${g} of ${t.length}`,`vsc-pass-games`,`pass-jump-games`):null),h(`section`,{class:`vsc-pass-stamps`,attrs:{"aria-label":`Stamps`}},ib(`Stamps`,`${f} of ${i.length}`),h(`div`,{class:`vsc-stamp-groups`},...a.map(e=>d5(e.part,e.stations,n)))),h(`section`,{class:`vsc-pass-quests`,attrs:{"aria-label":`Quests`}},ib(`Quests`,`${p} of ${s.length}`),h(`ul`,{class:`vsc-giver-list`},...y.map(e=>m5(e,s.filter(t=>t.giver===e.id),n)))),h(`div`,{class:`vsc-pass-side`},h(`section`,{class:`vsc-pass-badges`,attrs:{"aria-label":`Badges`}},ib(`Badges`,`${m} of ${u.length}`),h(`ul`,{class:`vsc-badge-list`},...u.map(e=>h5(e.id,e.title,e.text,n.badges.includes(e.id))))),t.length?h(`section`,{class:`vsc-pass-games`,attrs:{"aria-label":`Mini-games`}},ib(`Mini-games`,`${g} of ${t.length} played`),h(`ul`,{class:`vsc-badge-list`},...t.map(e=>g5(e,n,i)))):null))),e.scrollTop=x};return f(r.data),r.subscribe(f)}})}var e7=z({register:()=>n7}),t7={low:`Low`,medium:`Medium`,high:`High`};function n7(e,{game:t,store:n,account:r}){e.register(`settings`,{title:`Settings`,render(e){let i=n.data.settings,a=(e,r)=>{n.data.settings[e]=r,n.save(),t.applySettings()},o=0,s=(e,t,n,r)=>h(`div`,{class:`vsc-row`},h(r?`label`:`div`,{class:`vsc-row-label`,attrs:{for:r}},e,t?h(`small`,{text:t}):null),n),c=(e,t,n,r,i,a,s,c)=>{let l=`vsc-set-${++o}`,u=h(`output`,{class:`vsc-num`,attrs:{for:l},text:a(i)}),d=h(`input`,{attrs:{id:l,type:`range`,min:t,max:n,step:r,value:i,"aria-label":e,"data-test":c},on:{input:()=>{u.textContent=a(Number(d.value)),s(Number(d.value))}}});return[h(`div`,{class:`vsc-slider`},d,u),l]},l=h(`small`,{attrs:{"data-test":`set-quality-note`}}),u=()=>{l.textContent=n.data.settings.quality===`auto`?`Auto picks a level when the centre starts and steps down if it runs slowly. Running at ${t7[t.quality.name].toLowerCase()} now.`:`Lower levels run more smoothly on older laptops and tablets.`};u();let f=t.events.on(`quality`,u),p=nb(`Graphics`,[{value:`auto`,label:`Auto`},{value:`low`,label:`Low`},{value:`medium`,label:`Medium`},{value:`high`,label:`High`}],i.quality,e=>{a(`quality`,e),A(e)&&t.setQuality(e),u()},`set-quality`),[m,g]=c(`Look sensitivity`,.3,3,.1,i.sensitivity,e=>`${e.toFixed(1)}×`,e=>a(`sensitivity`,e),`set-sensitivity`),[_,v]=c(`Volume`,0,100,5,Math.round(i.volume*100),e=>`${e}%`,e=>{a(`volume`,e/100),j(`click`)},`set-volume`),y=h(`div`,{class:`vsc-reset`}),b=()=>{d(y,h(`p`,{class:`vsc-reset-warn`,attrs:{role:`alert`},text:`This clears your stamps, quests, XP and badges on this device. Your character and settings stay. It cannot be undone.`}),h(`div`,{class:`vsc-reset-actions`},X(`Keep my progress`,{small:!0,test:`set-reset-cancel`,on:x}),X(`Yes, reset`,{small:!0,class:`is-danger`,test:`set-reset-confirm`,on:()=>{n.resetProgress(),location.reload()}}))),y.querySelector(`button`)?.focus()};function x(){d(y,X(`Reset progress`,{small:!0,test:`set-reset`,on:b}))}return x(),e.append(h(`div`,{class:`vsc-set`},ib(`Graphics`),h(`div`,{class:`vsc-row is-stacked`},h(`div`,{class:`vsc-row-label`},`Quality`,l),p),ib(`Looking around`),s(`Look sensitivity`,`How fast the view turns when you drag.`,m,g),s(`Invert look`,`Dragging up looks down.`,tb(i.invertLook,`Invert look`,e=>a(`invertLook`,e),`set-invert`)),ib(`Comfort`),s(`Large text`,`Bigger words and buttons everywhere.`,tb(i.largeText,`Large text`,e=>a(`largeText`,e),`set-large`)),h(`div`,{class:`vsc-row is-stacked`},h(`div`,{class:`vsc-row-label`},`Reduced motion`,h(`small`,{text:`A calmer camera and fewer moving effects.`})),nb(`Reduced motion`,[{value:null,label:`Follow device`},{value:!0,label:`On`},{value:!1,label:`Off`}],i.reducedMotion,e=>a(`reducedMotion`,e),`set-motion`)),ib(`Sound`),s(`Volume`,null,_,v),s(`Mute sound`,null,tb(i.muted,`Mute sound`,e=>a(`muted`,e),`set-mute`)),ib(`Progress`),r.state.player?h(`div`,{class:`vsc-row is-stacked`,attrs:{"data-test":`set-class-progress`}},h(`div`,{class:`vsc-row-label`},`Signed in as ${r.state.player.nickname}`,h(`small`,{text:`Your progress is kept with your class, so it cannot be cleared here. To start again, ask your teacher to remove your player, then join the class as a new one.`}))):h(`div`,{class:`vsc-row is-stacked`},h(`div`,{class:`vsc-row-label`},`Start again`,h(`small`,{text:`A guest’s progress is kept on this device only.`})),y))),f}})}var r7=z({register:()=>a7});function i7(){return Z(`svg`,{viewBox:`0 0 64 64`,width:64,height:64,"aria-hidden":`true`,class:`vsc-start-mark`},Z(`circle`,{cx:32,cy:32,r:26,fill:`none`,stroke:`currentColor`,"stroke-width":5}),Z(`circle`,{cx:32,cy:32,r:17,fill:`none`,stroke:`currentColor`,"stroke-width":1.5,opacity:.55}),Z(`path`,{d:`M22 33l7 7 14-15`,fill:`none`,stroke:`currentColor`,"stroke-width":5,"stroke-linecap":`round`,"stroke-linejoin":`round`}))}function a7(e,{store:t,account:n}){let r=!1,i=!1;e.onChange(t=>{if(t===`start`)r=!1;else if(t===null&&r){if(r=!1,n.state.player&&!i)return;queueMicrotask(()=>e.open(`start`))}});let a=t=>{r=!0,i=!!n.state.player,e.open(t)};e.register(`start`,{title:`Virtual science centre`,bare:!0,render(r){let i=()=>{let i=t.data,{player:o,mode:s,ready:c,keeps:l}=n.state,u=i.xp>0||Object.keys(i.stamps).length>0||Object.keys(i.quests).length>0,f=w(i.xp),p=Object.keys(i.stamps).length,m=c&&s===`off`,g=r.contains(document.activeElement),_=h(`div`,{class:`vsc-start-ways`});if(o)_.append(X(`Carry on as ${o.nickname}`,{kind:`primary`,icon:Y.play,autofocus:!0,test:`start-go`,class:`vsc-start-go`,on:()=>e.close()}));else{let t=X(`Sign in with a class code`,{icon:ob.signin,test:`start-signin`,on:()=>a(`account`)});t.disabled=!c||m,_.append(X(u?`Carry on as a guest`:`Play as a guest`,{kind:`primary`,icon:Y.play,autofocus:!0,test:`start-go`,class:`vsc-start-go`,on:()=>e.close()}),t)}let v=h(`p`,{class:`vsc-start-note${m&&!o?` is-off`:``}`,attrs:{"data-test":`start-note`}});o?v.textContent=s===`cloud`?`Your progress is saved with your class code and nickname, so it follows you to any device.`:s===`device`?l?`Your class is kept on this device only. Sign in on this same device next time.`:`This window cannot keep anything, so your class lasts until you close the page.`:`The class service cannot be reached. Your progress is kept on this device and sent when it is back.`:m?v.append(`The class service cannot be reached just now. Play as a guest and sign in later: your progress comes with you.`,h(`button`,{class:`vsc-start-retry`,text:`Try again`,attrs:{type:`button`,"data-test":`start-retry`},on:{click:()=>void n.retry()}})):v.textContent=`${t.persistent?`A guest’s progress is saved on this device.`:`This window cannot save progress, so it lasts until you close the page.`} ${c?s===`cloud`?`Sign in with a class code and it follows you to any device. No name or email address is ever needed.`:l?`On this copy of the centre, classes are kept on this device only. No name or email address is ever needed.`:`Classes here also last only until the page closes. No name or email address is ever needed.`:`Looking for the class service…`}`,d(r,h(`div`,{class:`vsc-start`},i7(),h(`p`,{class:`vsc-start-eyebrow`,text:u?`Welcome back to the`:`Welcome to the`}),h(`h1`,{class:`vsc-display vsc-start-title`},`Virtual `,h(`em`,{text:`science`}),` centre`),h(`p`,{class:`vsc-start-line`,text:`Explore the museum, try the experiments for yourself and fill your passport with stamps.`}),o||u?h(`div`,{class:`vsc-start-chips`},o?h(`p`,{class:`vsc-start-player vsc-num`,attrs:{"data-test":`start-player`}},V(Y.person,18),h(`span`,{text:`${o.nickname} · class ${o.classCode}`})):null,u?h(`p`,{class:`vsc-start-progress vsc-num`,attrs:{"data-test":`start-progress`},text:`${f.title} · ${i.xp} XP · ${p} ${p===1?`stamp`:`stamps`}`}):null):null,h(`div`,{class:`vsc-start-actions`},_,h(`div`,{class:`vsc-start-more`},X(`Settings`,{icon:Y.sliders,test:`start-settings`,on:()=>a(`settings`)}),o?X(`Sign out`,{icon:ob.signout,test:`start-signout`,on:()=>void n.signOut()}):null)),v,h(`button`,{class:`vsc-start-teacher`,text:`For teachers`,attrs:{type:`button`,"data-test":`start-teacher`},on:{click:()=>a(`teacher`)}}))),g&&r.querySelector(`[data-test=start-go]`)?.focus({preventScroll:!0})};i();let o=n.subscribe(i),s=t.subscribe(i);return()=>{o(),s()}}})}var o7=z({register:()=>f7}),s7=6,c7=e=>new Date(e).toLocaleDateString(`en-GB`,{day:`numeric`,month:`short`,year:`numeric`}),l7=e=>new Date(e).toLocaleString(`en-GB`,{day:`numeric`,month:`short`,hour:`2-digit`,minute:`2-digit`}),u7=(e,t,n)=>`${e} ${e===1?t:n}`;function d7(e,t,n,r=!1){return h(`input`,{class:`vsc-input vsc-teach-pass`,attrs:{type:`password`,autocomplete:`off`,autocapitalize:`off`,autocorrect:`off`,spellcheck:`false`,maxlength:200,"aria-label":t,"data-test":e,autofocus:r},on:{keydown:e=>{e.key===`Enter`&&n()}}})}function f7(e,{game:n,account:r}){let i=mi.map(e=>({hall:e.id,name:e.name,ids:n.stations.filter(t=>t.hall===e.id).map(e=>e.id)})).filter(e=>e.ids.length);e.register(`teacher`,{title:`Teacher page`,wide:!0,render(e){let n=!0,a=!1,o=``,s=null,c=h(`div`,{class:`vsc-teach`});e.append(c);async function l(e){if(a)return null;a=!0,c.classList.add(`is-busy`);try{let t=await e;return n?t:null}finally{a=!1,c.classList.remove(`is-busy`)}}function u(...e){s?.(),s=null,d(c,...e),c.querySelector(`[autofocus]`)?.focus({preventScroll:!0})}let f=e=>e.error!==`bad-passphrase`&&e.error!==`locked`&&e.error!==`no-teacher`?!1:(o=``,_(e),!0),p=()=>h(`p`,{class:`vsc-acct-note`,attrs:{"data-test":`teach-stored`}},`What is kept for each player: the class code, a nickname made up by the centre, a scrambled copy of the PIN, progress (stamps, quests, XP, badges, places visited, films and rides, and the character’s look), mini-game scores and the time of the last save. No names, email addresses or anything else about a student.`),m=()=>r.state.mode===`device`?r.state.keeps?`On this copy of the centre, classes are kept on this device only. Students sign in on this same device and browser.`:`On this copy of the centre, classes last only until this page is closed.`:`Classes are kept by the centre’s class service, so students can sign in from any device.`;function g(){let e=db(`teach-error`),t=async()=>{if(n.value.trim().length<s7){e.set(`Use at least ${s7} characters.`),n.focus();return}if(n.value!==i.value){e.set(`The two passphrases are not the same.`),i.focus();return}let t=await l(r.teacher.setup(n.value));if(t){if(t.ok)o=n.value,v();else{if(t.error===`not-allowed`)return _();e.set(sb(t))}}},n=d7(`teach-setup-pass`,`Teacher passphrase`,()=>i.focus(),!0),i=d7(`teach-setup-pass2`,`The same passphrase again`,()=>void t());u(h(`h3`,{class:`vsc-display vsc-acct-q`,text:`Set a teacher passphrase`}),h(`p`,{class:`vsc-acct-lead`,text:`This page makes classes and can reset a student’s PIN, so it needs a passphrase that only teachers know. Use at least ${s7} characters.`}),h(`div`,{class:`vsc-acct-pins`},h(`label`,{class:`vsc-acct-pinrow`},h(`span`,{text:`Passphrase`}),n),h(`label`,{class:`vsc-acct-pinrow`},h(`span`,{text:`Same again`}),i)),e.el,h(`div`,{class:`vsc-acct-actions`},X(`Set the passphrase`,{kind:`primary`,icon:Y.tick,test:`teach-setup-go`,on:()=>void t()})),h(`p`,{class:`vsc-acct-note`,attrs:{"data-test":`teach-where`},text:`${m()} There is no way to recover a forgotten passphrase, so keep it somewhere safe.`}))}function _(e){let t=db(`teach-error`),n=h(`p`,{class:`vsc-acct-error vsc-num`,attrs:{role:`status`,"data-test":`teach-wait`,hidden:!0}}),i=e=>{t.set(``),c.value=``,s?.(),s=lb(n,d,e,()=>c.focus())},a=async()=>{if(d.disabled)return;if(!c.value){t.set(`Type the teacher passphrase.`),c.focus();return}let e=c.value,n=await l(r.teacher.classes(e));if(n){if(n.ok)return o=e,b(n.value);if(n.error===`locked`)return i(n.waitSeconds??60);if(n.error===`no-teacher`)return void w();t.set(sb(n)),c.value=``,c.focus()}},c=d7(`teach-pass`,`Teacher passphrase`,()=>void a(),!0),d=X(`Open`,{kind:`primary`,icon:Y.arrow,test:`teach-pass-go`,on:()=>void a()});u(h(`h3`,{class:`vsc-display vsc-acct-q`,text:`Teacher passphrase`}),h(`p`,{class:`vsc-acct-lead`,text:`This page is for teachers. Students do not need it.`}),h(`div`,{class:`vsc-acct-field`},c,d),t.el,n,h(`p`,{class:`vsc-acct-note`,attrs:{"data-test":`teach-where`},text:m()})),e?.error===`locked`?i(e.waitSeconds??60):e&&t.set(sb(e))}async function v(e=``){let t=await l(r.teacher.classes(o));t&&(t.ok?b(t.value,e):f(t)||y(t,()=>void v()))}function y(e,t){u(h(`p`,{class:`vsc-acct-error`,attrs:{role:`alert`,"data-test":`teach-error`},text:sb(e)}),h(`div`,{class:`vsc-acct-actions`},X(`Try again`,{kind:`primary`,icon:ob.refresh,test:`teach-retry`,autofocus:!0,on:t})))}function b(e,t=``){let n=db(`teach-error`),i=X(`Create a class`,{kind:`primary`,icon:ob.plus,test:`teach-create`,autofocus:!0,on:async()=>{let e=await l(r.teacher.create(o));if(e){if(e.ok)return void x(e.value,!0);f(e)||n.set(sb(e))}}}),a=[...e].sort((e,t)=>t.createdAt-e.createdAt);u(h(`div`,{class:`vsc-teach-head`},ib(`Your classes`,String(e.length)),i),t?h(`p`,{class:`vsc-teach-done`,attrs:{role:`status`,"data-test":`teach-note`},text:t}):null,n.el,a.length?h(`ul`,{class:`vsc-teach-classes`},...a.map(e=>h(`li`,{},h(`button`,{class:`vsc-teach-class`,attrs:{type:`button`,"data-test":`teach-class`,"data-code":e.classCode,"aria-label":`Class ${e.classCode.split(``).join(` `)}, ${u7(e.players,`player`,`players`)}, made ${c7(e.createdAt)}. Open.`},on:{click:()=>void x(e.classCode)}},h(`strong`,{class:`vsc-display vsc-teach-code`,text:e.classCode}),h(`span`,{class:`vsc-num`,text:u7(e.players,`player`,`players`)}),h(`span`,{class:`vsc-muted vsc-num`,text:`Made ${c7(e.createdAt)}`}))))):h(`p`,{class:`vsc-board-empty`,attrs:{"data-test":`teach-empty`},text:`No classes yet. Create one, then give its code to your students.`}),h(`p`,{class:`vsc-acct-note`,attrs:{"data-test":`teach-where`},text:m()}),p())}async function x(e,t=!1,n=``){let i=await l(r.teacher.players(o,e));if(i){if(!i.ok)return f(i)?void 0:i.error===`no-class`?void v(`That class is no longer there.`):y(i,()=>void x(e,t));C(e,i.value,t,n)}}function S(e,n,a){let s=h(`div`,{class:`vsc-teach-act`}),c=()=>d(s,X(`Reset PIN`,{small:!0,icon:Y.lock,test:`teach-reset`,on:async()=>{let t=await l(r.teacher.resetPin(o,e,n.nickname));t&&(t.ok?(d(s,h(`p`,{class:`vsc-teach-newpin`,attrs:{role:`status`}},`New PIN: `,h(`strong`,{class:`vsc-num`,attrs:{"data-test":`teach-newpin`},text:t.value}),h(`small`,{text:`Tell the student now. It is shown only once.`})),X(`Done`,{small:!0,test:`teach-newpin-ok`,on:c})),s.querySelector(`button`)?.focus()):f(t)||d(s,h(`p`,{class:`vsc-acct-error`,attrs:{role:`alert`},text:sb(t)})))}}),X(`Remove`,{small:!0,test:`teach-remove`,on:u})),u=()=>{d(s,h(`p`,{class:`vsc-reset-warn`,attrs:{role:`alert`},text:`Remove ${n.nickname} and all their progress? This cannot be undone.`}),h(`div`,{class:`vsc-reset-actions`},X(`Keep`,{small:!0,test:`teach-cancel`,on:c}),X(`Yes, remove`,{small:!0,class:`is-danger`,test:`teach-remove-yes`,on:async()=>{let t=await l(r.teacher.remove(o,e,n.nickname));if(t){if(t.ok||t.error===`no-player`)return a(`${n.nickname} has been removed.`);f(t)||d(s,h(`p`,{class:`vsc-acct-error`,attrs:{role:`alert`},text:sb(t)}))}}}))),s.querySelector(`button`)?.focus()};c();let p=t.filter(e=>n.scores[e.id]);return h(`li`,{class:`vsc-teach-player`,attrs:{"data-test":`teach-player`,"data-nick":n.nickname}},h(`div`,{class:`vsc-teach-who`},h(`strong`,{text:n.nickname}),h(`span`,{class:`vsc-muted vsc-num`,text:`Last saved ${l7(n.savedAt)}`})),h(`div`,{class:`vsc-teach-facts`},h(`span`,{class:`vsc-chip is-gold vsc-num`,attrs:{"data-test":`teach-xp`},text:`${n.xp} XP`}),...i.map(({hall:e,name:t,ids:r})=>{let i=r.filter(e=>n.stamps.includes(e)).length;return h(`span`,{class:`vsc-chip vsc-num${i?` is-ok`:``}`,attrs:{"data-test":`teach-stamps`,"data-hall":e},text:`${t}: ${i} of ${u7(r.length,`stamp`,`stamps`)}`})}),...p.map(e=>h(`span`,{class:`vsc-chip is-cyan vsc-num`,attrs:{"data-test":`teach-score`,"data-board":e.id},text:`${e.title}: ${n.scores[e.id]}`}))),s)}function C(e,t,n,i=``){let a=(t=``)=>void x(e,!1,t),s=h(`div`,{class:`vsc-reset`}),c=()=>d(s,X(`Delete this class and all its data`,{small:!0,test:`teach-delete`,on:m})),m=()=>{d(s,h(`p`,{class:`vsc-reset-warn`,attrs:{role:`alert`},text:`Delete class ${e}, with ${u7(t.length,`player`,`players`)} and all their progress? This cannot be undone.`}),h(`div`,{class:`vsc-reset-actions`},X(`Keep the class`,{small:!0,test:`teach-cancel`,on:c}),X(`Yes, delete it`,{small:!0,class:`is-danger`,test:`teach-delete-yes`,on:async()=>{let t=await l(r.teacher.deleteClass(o,e));if(t){if(t.ok||t.error===`no-class`)return void v(`Class ${e} and all its data have been deleted.`);f(t)||d(s,h(`p`,{class:`vsc-acct-error`,attrs:{role:`alert`},text:sb(t)}))}}}))),s.querySelector(`button`)?.focus()};c();let g=[...t].sort((e,t)=>e.nickname.localeCompare(t.nickname));u(h(`div`,{class:`vsc-teach-head`},X(`All classes`,{small:!0,kind:`quiet`,icon:ob.back,test:`teach-back`,autofocus:!n,on:()=>void v()}),X(`Refresh`,{small:!0,icon:ob.refresh,test:`teach-refresh`,on:()=>a()})),h(`div`,{class:`vsc-teach-banner`},h(`span`,{class:`vsc-eyebrow`,text:n?`New class. Its code is`:`Class code`}),h(`strong`,{class:`vsc-display vsc-teach-code is-big`,attrs:{"data-test":`teach-code`,"aria-label":e.split(``).join(` `)},text:e}),h(`span`,{class:`vsc-muted`,text:`Students choose “Sign in with a class code”, type these six characters, pick a nickname and set a PIN.`})),i?h(`p`,{class:`vsc-teach-done`,attrs:{role:`status`,"data-test":`teach-note`},text:i}):null,ib(`Players`,String(t.length)),g.length?h(`ul`,{class:`vsc-teach-players`},...g.map(t=>S(e,t,a))):h(`p`,{class:`vsc-board-empty`,attrs:{"data-test":`teach-empty`},text:`Nobody has joined yet.`}),ib(`Remove the class`),s,p())}async function w(){u(h(`p`,{class:`vsc-board-empty`,attrs:{"data-test":`teach-loading`},text:`Opening the teacher page…`}));let e=await l(r.teacher.status());e&&(e===`unavailable`?u(h(`h3`,{class:`vsc-display vsc-acct-q`,text:`The class service cannot be reached`}),h(`p`,{class:`vsc-acct-lead`,attrs:{"data-test":`teach-unavailable`},text:`Classes cannot be opened just now. Check the internet and try again. Students can still play as guests.`}),h(`div`,{class:`vsc-acct-actions`},X(`Try again`,{kind:`primary`,icon:ob.refresh,test:`teach-retry`,autofocus:!0,on:async()=>{await l(r.retry()),n&&w()}}))):e===`needs-setup`?g():_())}return w(),()=>{n=!1,o=``,s?.()}}})}var p7=z({mount:()=>_7}),m7=150,h7={high:5e5,medium:5e5,low:2e5},g7=e=>e>=1e4?`${Math.round(e/1e3)}k`:e>=1e3?`${(e/1e3).toFixed(1)}k`:String(e);function _7(e,{game:t,input:n,root:r}){let i=h(`div`,{class:`vsc-perf`,attrs:{"data-test":`perf`,"aria-hidden":`true`,hidden:!0}});r.append(i);let a=!1,o=null,s=(e,t,n=!1)=>h(`div`,{class:n?`is-over`:``},h(`span`,{text:e}),h(`b`,{text:t})),c=()=>{if(!a)return;if(!o){d(i,s(`fps`,`…`));return}let e=h7[o.quality];d(i,s(`fps`,String(o.fps),o.fps<30),s(`draw calls`,`${o.calls} / ${m7}`,o.calls>m7),s(`triangles`,`${g7(o.triangles)} / ${g7(e)}`,o.triangles>e),s(`textures`,String(o.textures)),s(`geometries`,String(o.geometries)),s(`quality`,o.quality),s(`pixels for each CSS pixel`,o.sharpness.toFixed(2)))},l=e=>{a=e,i.hidden=!a,c()};t.events.on(`perf`,e=>{o=e,c()}),n.on(`perf`,()=>l(!a)),new URLSearchParams(location.search).has(`perf`)&&l(!0)}var e9=14;function t9(e=document){let t=new Map;e.addEventListener(`touchstart`,e=>{let n=e,r=n.touches.length>1;if(r)for(let e of t.values())e.joined=!0;for(let e of n.changedTouches){let n=e.target?.closest?.(`button, summary, a[href]`);n&&t.set(e.identifier,{button:n,x:e.clientX,y:e.clientY,joined:r})}},{passive:!0}),e.addEventListener(`touchend`,e=>{let n=e;for(let e of n.changedTouches){let r=t.get(e.identifier);t.delete(e.identifier),!r?.joined||Math.hypot(e.clientX-r.x,e.clientY-r.y)>e9||(n.cancelable&&n.preventDefault(),r.button.isConnected&&!r.button.disabled&&r.button.dispatchEvent(new MouseEvent(`click`,{bubbles:!0,cancelable:!0,detail:1})))}},{passive:!1}),e.addEventListener(`touchcancel`,e=>{for(let n of e.changedTouches)t.delete(n.identifier)},{passive:!0})}var n9=`M6 6l12 12M18 6L6 18`;function r9(e,t,n){let r=h(`div`,{class:`vsc-layer vsc-hud`}),i=h(`div`,{class:`vsc-layer vsc-stage`}),a=h(`div`,{class:`vsc-layer vsc-modal`,attrs:{hidden:!0}}),o=h(`div`,{class:`vsc-toasts`,attrs:{role:`status`,"aria-live":`polite`}});e.append(r,i,a,o);let s=new Map,c=[],l=null,u,f=null,p=!1,m=()=>document.getElementById(`view`);addEventListener(`pointerdown`,()=>p=!0,!0),addEventListener(`keydown`,()=>p=!1,!0),e.addEventListener(`click`,()=>{p&&!l&&t.mode===`explore`&&e.contains(document.activeElement)&&m()?.focus({preventScroll:!0})}),t9();let g=e=>!!s.get(e)?.bare||!!s.get(e)?.locked;function _(){l&&(u?.(),u=void 0,l=null,a.hidden=!0,d(a),e.classList.remove(`vsc-paused`),t.covered=!1,t.pause(!1),E(),(p||!f?.isConnected?m():f)?.focus({preventScroll:!0}),c.forEach(e=>e(null)))}function v(n){let r=s.get(n);if(!r||l===n||!l&&(t.mode!==`explore`||t.asleep))return;l?(u?.(),u=void 0):f=document.activeElement,l=n,E(),t.pause(!0),t.covered=!r.bare&&!r.seeThrough;let i=h(`div`,{class:`vsc-panel-body`}),o=h(`section`,{class:`vsc-panel${r.wide?` is-wide`:``}${r.bare?` is-bare`:``}${r.full?` is-full`:``}`,attrs:{role:`dialog`,"aria-modal":`true`,"aria-label":r.title,tabindex:-1,"data-panel":n}},!r.bare&&!r.locked&&h(`header`,{class:`vsc-panel-head`},h(`h2`,{text:r.title}),h(`button`,{class:`vsc-icon-btn`,attrs:{"aria-label":`Close`,"data-test":`panel-close`},on:{click:_}},V(n9))),i);a.className=`vsc-layer vsc-modal${r.seeThrough?` is-clear`:``}${r.bare?` is-title`:``}${r.full?` is-whole`:``}`,d(a,o),a.hidden=!1,e.classList.add(`vsc-paused`),u=r.render(i,D),(o.querySelector(`[autofocus]`)??o).focus({preventScroll:!0}),c.forEach(e=>e(n))}a.addEventListener(`keydown`,e=>{if(e.key!==`Tab`)return;let t=[...a.querySelectorAll(`button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])`)].filter(e=>!e.hasAttribute(`disabled`)&&e.offsetParent!==null);if(!t.length)return;let n=t[0],r=t[t.length-1];e.shiftKey&&document.activeElement===n?(e.preventDefault(),r.focus()):!e.shiftKey&&document.activeElement===r&&(e.preventDefault(),n.focus()),e.stopPropagation()}),a.addEventListener(`keydown`,e=>{e.key===`Escape`&&l&&!g(l)&&(e.stopPropagation(),_());let t=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);e.code===`KeyM`&&l===`map`&&!t&&!e.repeat&&_()});let y=new Map,b=[],x=[],S=`none`,C=()=>!!l||S===`all`,w=e=>(e.tone??`note`)===`note`&&[...[...y.values()].map(e=>e.t),...b,...x].some(t=>t.title===e.title&&t.text===e.text);function T(){for(;b.length&&y.size<(innerWidth<560?2:3);){let e=b.shift(),t=h(`div`,{class:`vsc-toast is-${e.tone??`note`}`},h(`strong`,{text:e.title}),e.text?h(`span`,{text:e.text}):null);o.append(t);let n=window.setTimeout(()=>{t.classList.add(`is-leaving`),window.setTimeout(()=>{t.remove(),y.delete(t),T()},400)},(e.seconds??4)*1e3);y.set(t,{t:e,since:performance.now(),timer:n})}}function E(){if(C()){let e=[];for(let[t,n]of y)n.t.here||(window.clearTimeout(n.timer),t.remove(),y.delete(t),performance.now()-n.since<1500&&e.push(n.t));x.unshift(...e,...b.splice(0))}else S===`none`&&(b.push(...x.splice(0)),T())}let D={hud:r,stage:i,get current(){return l},register:(e,t)=>void s.set(e,t),open:v,close:_,toggle:e=>l===e?_():v(e),toast:function(e){if(!w(e)){if(C()&&!e.here)return void x.push(e);b.push(e),T()}},hush(e){e!==S&&(S=e,E())},sound:j,onChange:e=>void c.push(e)};return n.on(`menu`,()=>{l?g(l)||_():t.mode===`explore`?v(`menu`):t.toggleMenu()}),n.on(`passport`,()=>D.toggle(`passport`)),n.on(`map`,()=>D.toggle(`map`)),D}var i9=`https://chermistry.com`,a9=[`Experimental Chemistry`,`The Particulate Nature of Matter`,`Chemical Bonding and Structure`,`Chemical Calculations`,`Acid-Base Chemistry`,`Qualitative Analysis`,`Redox Chemistry`,`Patterns in the Periodic Table`,`Chemical Energetics`,`Rate of Reactions`,`Organic Chemistry`,`Maintaining Air Quality`],o9=[`Physical Quantities, Units and Measurement`,`Kinematics`,`Dynamics`,`Turning Effect of Forces`,`Pressure`,`Energy`,`Kinetic Particle Model of Matter`,`Thermal Processes`,`Thermal Properties of Matter`,`General Properties of Waves`,`Electromagnetic Spectrum`,`Light`,`Static Electricity`,`Current of Electricity`,`D.C. Circuits`,`Practical Electricity`,`Magnetism`,`Electromagnetism`,`Electromagnetic Induction`,`Radioactivity`],s9=[`Cell Structure and Organisation`,`Movement of Substances`,`Biological Molecules`,`Enzymes`,`Nutrition in Humans`,`Transport in Humans`,`Respiration in Humans`,`Excretion in Humans`,`Homeostasis and Hormonal Control`,`The Nervous System and the Eye`,`Infectious Diseases in Humans`,`Nutrition and Transport in Flowering Plants`,`Organisms and their Environment`,`Molecular Genetics`,`Modes of Reproduction`,`Reproduction in Plants`,`Reproduction in Humans`,`Inheritance`],c9={1:[1],2:[2],3:[3,4],4:[5],5:[6],6:[7],7:[8],8:[10],9:[11],10:[12],11:[13],12:[14],13:[15,16,17],14:[18]},l9={"atomic-structure":`Atomic Structure`,"chemical-bonding":`Chemical Bonding`,"gaseous-state":`The Gaseous State`,"acid-base-theories":`Theories of Acids and Bases`,"periodic-table":`The Periodic Table`,"mole-concept":`The Mole Concept`,"chemical-energetics":`Chemical Energetics`,"reaction-kinetics":`Reaction Kinetics`,"chemical-equilibria":`Chemical Equilibria`,"aqueous-solutions":`Chemistry of Aqueous Solutions`,"organic-chemistry":`Organic Chemistry`,electrochemistry:`Electrochemistry`,"data-and-practical-skills":`Data and Practical Skills`},u9={"quantities-and-measurement":`Quantities and Measurement`,"forces-and-moments":`Forces and Moments`,"motion-and-forces":`Motion and Forces`,"energy-and-fields":`Energy and Fields`,"circular-motion":`Circular Motion`,"gravitational-fields":`Gravitational Fields`,oscillations:`Oscillations`,"wave-motion":`Wave Motion`,superposition:`Superposition`,"temperature-and-ideal-gases":`Temperature and Ideal Gases`,"thermodynamic-systems":`Thermodynamic Systems`,"electric-fields":`Electric Fields`,currents:`Currents`,circuits:`Circuits`,"electromagnetic-forces":`Electromagnetic Forces`,"electromagnetic-induction":`Electromagnetic Induction`,"quantum-physics":`Quantum Physics`,"nuclear-physics":`Nuclear Physics`},d9={"/chem/kpt/":`Particle Reality Lab`,"/chem/limex/":`Limiting and Excess Reactants Lab`,"/chem/electrochemistry/":`Electrochemistry`,"/chem/rate-of-reaction/":`Rate of Reaction`,"/chem/redox-reactions/":`Redox Reactions`,"/chem/periodic-table/":`Periodic Table`,"/alchem/pvnrt/":`Ideal and Real Gas Simulator`,"/phy/reflection/":`Reflection`,"/phy/circuit/":`Circuits`,"/phy/measurement/":`Measurement`},f9=(e,t,n,r)=>e[t-1]?{title:e[t-1],kind:n,url:i9+r(t)}:null,p9=e=>f9(a9,e,`O-Level Chemistry notes`,e=>`/chem/notes-c${e}/`),m9=e=>f9(o9,e,`O-Level Physics notes`,e=>`/phy/notes-c${e}/`),h9=e=>f9(s9,e,`O-Level Biology notes`,e=>`/bio/notes/c${e}/`),g9=(...e)=>e.map(e=>({title:l9[e],kind:`A-Level Chemistry notes`,url:`${i9}/alchem/notes/${e}/`})),$=(...e)=>e.map(e=>({title:u9[e],kind:`A-Level Physics notes`,url:`${i9}/alphysics/notes/${e}/`})),_9=(...e)=>e.map(e=>({title:d9[e],kind:`interactive model`,url:i9+e}));function eS(e){return e.syllabus.flatMap(e=>{let t=e.topic??0;return e.code===`K323`?m9(t)??[]:e.code===`K324`?p9(t)??[]:e.code===`K325`?(c9[t]??[]).flatMap(e=>h9(e)??[]):[]})}var tS={"fair-ice":g9(`chemical-bonding`),"fair-fizz":g9(`chemical-equilibria`,`aqueous-solutions`),"fair-bottle":[...g9(`gaseous-state`),...$(`temperature-and-ideal-gases`),..._9(`/alchem/pvnrt/`)],"fair-burger":[...g9(`mole-concept`),..._9(`/chem/limex/`)],"fair-bomb":[...g9(`chemical-energetics`),...$(`thermodynamic-systems`)],"body-fluoride":g9(`aqueous-solutions`,`chemical-equilibria`),"body-whitening":[...g9(`electrochemistry`),..._9(`/chem/redox-reactions/`)],"body-floss":[h9(7),h9(11)],"aqua-ph":g9(`acid-base-theories`,`aqueous-solutions`),"beach-breeze":$(`thermodynamic-systems`),"beach-glass":$(`oscillations`,`wave-motion`),"campus-butterfly-pea":g9(`acid-base-theories`,`aqueous-solutions`),"campus-generator":$(`electromagnetic-induction`),"campus-pandan":_9(`/chem/kpt/`),"campus-swing":$(`energy-and-fields`,`oscillations`),"chem-ammonia":[...g9(`chemical-equilibria`,`reaction-kinetics`),..._9(`/chem/rate-of-reaction/`)],"chem-electrolysis":[...g9(`electrochemistry`),..._9(`/chem/electrochemistry/`)],"chem-electroplating":[...g9(`electrochemistry`),..._9(`/chem/electrochemistry/`)],"chem-flame-tests":[...g9(`atomic-structure`),...$(`quantum-physics`)],"chem-fractions":g9(`organic-chemistry`),"chem-metals":[...g9(`electrochemistry`),..._9(`/chem/redox-reactions/`)],"chem-periodic-floor":[...g9(`periodic-table`),..._9(`/chem/periodic-table/`)],"chem-rates":[...g9(`reaction-kinetics`),..._9(`/chem/rate-of-reaction/`)],"chem-titration":g9(`mole-concept`,`acid-base-theories`),"fair-drop-timer":$(`motion-and-forces`),"fair-high-striker":$(`energy-and-fields`),"fair-stopping-track":$(`motion-and-forces`,`energy-and-fields`),"hotel-fridge":$(`thermodynamic-systems`),"hotel-washing-machine":$(`circular-motion`),"light-mirrors":_9(`/phy/reflection/`),"light-ripple":$(`wave-motion`),"light-sound-scope":$(`wave-motion`),"light-spectrum":$(`quantum-physics`),"light-string":$(`superposition`),"light-waves":$(`wave-motion`),"main-pendulum":[...$(`oscillations`),..._9(`/phy/measurement/`)],"ocean-ballast":$(`forces-and-moments`),"ocean-depth-gauge":$(`forces-and-moments`),"ocean-divers-air":[...$(`temperature-and-ideal-gases`),..._9(`/alchem/pvnrt/`)],"ocean-shells":g9(`chemical-equilibria`,`aqueous-solutions`),"ocean-warming":$(`thermodynamic-systems`),"plane-alloy":g9(`chemical-bonding`),"plane-jet-engine":$(`motion-and-forces`),"plane-jet-fuel":g9(`chemical-energetics`,`organic-chemistry`),"plane-seatbelt":$(`motion-and-forces`),"plane-window-hole":$(`temperature-and-ideal-gases`),"plane-wing-fuel":$(`forces-and-moments`),"power-circuit-wall":[...$(`circuits`),..._9(`/phy/circuit/`)],"power-electromagnet":$(`electromagnetic-forces`),"power-half-life":$(`nuclear-physics`),"power-motor":$(`electromagnetic-forces`),"power-plug-and-fuse":$(`currents`),"power-radiation":$(`nuclear-physics`),"power-static-dome":$(`electric-fields`),"power-transformer":$(`electromagnetic-induction`),"power-wind-turbine":$(`energy-and-fields`),"rocket-exhaust":$(`motion-and-forces`),"rocket-fuel-tanks":g9(`chemical-energetics`),"rocket-gravity":$(`gravitational-fields`,`circular-motion`),"rocket-lift-off":$(`motion-and-forces`),"rocket-solar-panels":g9(`electrochemistry`),"rocket-weigh-yourself":$(`gravitational-fields`),"sky-drag":$(`motion-and-forces`,`forces-and-moments`),"tcm-baduanjin":$(`forces-and-moments`),"tcm-herbs":$(`thermodynamic-systems`)},nS={"camp-big-bang":[m9(11),...$(`wave-motion`)],"camp-dark-matter":$(`gravitational-fields`,`circular-motion`),"camp-planets":$(`gravitational-fields`,`circular-motion`),"camp-star-life":[m9(20),...$(`nuclear-physics`,`gravitational-fields`)],"camp-stargazing":[m9(11),...$(`quantum-physics`)],"fair-wheel":[{title:`Probability of Combined Events`,kind:`O-Level Mathematics notes`,url:`${i9}/math/em-c14/`},{title:`Counting and Probability`,kind:`A-Level Mathematics notes`,url:`${i9}/almath/notes/counting-and-probability/`},{title:`Binomial Distribution`,kind:`A-Level Mathematics notes`,url:`${i9}/almath/notes/binomial-distribution/`}],"sky-curves":[{title:`Quadratic Functions`,kind:`O-Level Additional Mathematics notes`,url:`${i9}/math/am-c1/`},{title:`Trigonometric Functions and Graphs`,kind:`O-Level Additional Mathematics notes`,url:`${i9}/math/am-c9/`},{title:`Graphs and Transformations`,kind:`A-Level Mathematics notes`,url:`${i9}/almath/notes/graphs-and-transformations/`}],"hotel-hilbert":[{title:`Sets`,kind:`O-Level Mathematics notes`,url:`${i9}/math/em-c5/`},{title:`Sequences and Series`,kind:`A-Level Mathematics notes`,url:`${i9}/almath/notes/sequences-and-series/`}]};[...Object.keys(tS),...Object.keys(nS)];function rS(e){let t=0x811c9dc5;for(let n=0;n<e.length;n++)t^=e.charCodeAt(n),t=Math.imul(t,16777619);return t>>>0}function iS(e,t,n){let r=Array.from({length:n},(e,t)=>t),i=rS(`${e}#${t}`),a=()=>{i=i+0x6d2b79f5>>>0;let e=i;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296};for(let e=n-1;e>0;e--){let t=Math.floor(a()*(e+1));[r[e],r[t]]=[r[t],r[e]]}return r}var aS=.7,oS=40,sS=class{calm;buttons=h(`div`,{class:`st-ctls`});el;slides=!1;constructor(e){this.calm=e;let t=e=>h(`span`,{class:`st-more is-${e<0?`back`:`on`}`,attrs:{"aria-hidden":`true`},on:{click:()=>this.glide(this.buttons.scrollLeft+e*this.buttons.clientWidth*aS)}},V(e<0?o.left:o.right,20));this.el=h(`div`,{class:`st-rail`},this.buttons,t(-1),t(1)),this.buttons.addEventListener(`scroll`,()=>this.ends(),{passive:!0})}set sliding(e){this.slides=e,e||(this.buttons.scrollLeft=0),this.ends()}follow(){if(!this.slides)return;this.ends();let e=this.buttons.getBoundingClientRect(),t=[...this.buttons.querySelectorAll(`button:not(:disabled)`)].map(e=>e.getBoundingClientRect());t.length&&!t.some(t=>cS(t,e))&&this.glide(this.buttons.scrollLeft+t[0].left-e.left-oS)}glide(e){this.buttons.scrollTo({left:e,behavior:this.calm()?`auto`:`smooth`})}ends(){let{scrollLeft:e,scrollWidth:t,clientWidth:n}=this.buttons;this.el.classList.toggle(`has-back`,this.slides&&e>4),this.el.classList.toggle(`has-on`,this.slides&&e<t-n-4)}},cS=(e,t)=>Math.min(e.right,t.right)-Math.max(e.left,t.left)>=.75*(e.right-e.left),lS=2.2,uS=1.4,dS=class{k=1;x=0;y=0;room={x:0,y:0,w:0,h:0};get on(){return this.k>1.02}fit(e){this.room=e,this.keep()}grow(e,t,n){let r=E(this.k*e,1,4),i=r/this.k,a=t-this.room.x,o=n-this.room.y;this.x=a-i*(a-this.x),this.y=o-i*(o-this.y),this.k=r,this.keep()}slide(e,t){this.x+=e,this.y+=t,this.keep()}back(){this.k=1,this.x=this.y=0}lie(e,t,n){let r=this.k-1;return{x:this.k*e.x+r*(this.room.x-t/2)-this.x,y:this.k*e.y+r*(this.room.y-n/2)-this.y,zoom:this.k*e.zoom}}keep(){let e=(this.k-1)*this.room.w*uS,t=(this.k-1)*this.room.h*uS;this.x=E(this.x,-e,e),this.y=E(this.y,-t,t)}},fS=z({mount:()=>iC}),pS=Object.assign({"../stations/diagrams/aqua-filter.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 300" role="img" aria-labelledby="aqf-t aqf-d" font-family="inherit" font-size="12">
  <title id="aqf-t">The sand filter and the living filter of an aquarium</title>
  <desc id="aqf-d">On the left, a filter column. Cloudy water from the tank enters at the top and flows down through activated carbon, then sand, then gravel, which lies on a plate with holes. The water that leaves is clear but still contains ammonia. It flows to the living filter on the right, a column with plastic wheels on which bacteria live. Air bubbles in at the bottom. The bacteria turn ammonia, NH3, into nitrite ions, NO2 minus, and then into nitrate ions, NO3 minus. The water goes back to the tank.</desc>
  <defs>
    <marker id="aqf-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker>
    <marker id="aqf-k" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="aqf-l" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4"><circle cx="5" cy="5" r="4" fill="#5b6577"/></marker>
  </defs>
  <!-- the filter column -->
  <rect x="22" y="52" width="66" height="34" fill="#a39c5c"/>
  <rect x="22" y="86" width="66" height="26" fill="#33383e"/>
  <rect x="22" y="112" width="66" height="42" fill="#dcc48c"/>
  <rect x="22" y="154" width="66" height="28" fill="#a8a69d"/>
  <g fill="#77766f"><circle cx="33" cy="175" r="6"/><circle cx="48" cy="174" r="6.500"/><circle cx="63" cy="175" r="6"/><circle cx="78" cy="174" r="6.500"/><circle cx="29" cy="162" r="3.500"/><circle cx="39" cy="161" r="3"/><circle cx="49" cy="162" r="3.500"/><circle cx="59" cy="161" r="3"/><circle cx="69" cy="162" r="3.500"/><circle cx="80" cy="161" r="3"/></g>
  <path d="M22 38V184L50 200V212M88 38V184L60 200V212" fill="none" stroke="#14213a" stroke-width="2"/>
  <path d="M22 184H88" stroke="#14213a" stroke-width="2.500" stroke-dasharray="5 4"/>
  <!-- the living filter -->
  <rect x="214" y="58" width="66" height="126" fill="#d6eef7"/>
  <g fill="none" stroke="#8a6a3c" stroke-width="3.500"><circle cx="228" cy="78" r="6"/><circle cx="247" cy="74" r="6"/><circle cx="266" cy="80" r="6"/><circle cx="236" cy="97" r="6"/><circle cx="257" cy="99" r="6"/><circle cx="227" cy="117" r="6"/><circle cx="246" cy="120" r="6"/><circle cx="267" cy="117" r="6"/><circle cx="235" cy="140" r="6"/><circle cx="258" cy="140" r="6"/></g>
  <g fill="#ffffff" stroke="#4a90b8" stroke-width="1"><circle cx="240" cy="166" r="3"/><circle cx="250" cy="156" r="2.500"/><circle cx="262" cy="165" r="3"/><circle cx="246" cy="108" r="2.500"/><circle cx="270" cy="100" r="2.500"/><circle cx="238" cy="86" r="2.500"/><circle cx="256" cy="64" r="3"/><circle cx="270" cy="152" r="2.500"/></g>
  <path d="M214 38V184L242 200V212M280 38V184L252 200V212" fill="none" stroke="#14213a" stroke-width="2"/>
  <!-- the way of the water -->
  <g fill="none" stroke="#1565c0" stroke-width="2.400" marker-end="url(#aqf-a)">
    <path d="M55 18V47"/>
    <path d="M55 214V226H200V26H247V52"/>
    <path d="M247 214V226H318"/>
  </g>
  <path d="M322 176H284" fill="none" stroke="#14213a" stroke-width="2" marker-end="url(#aqf-k)"/>
  <!-- words -->
  <g fill="#14213a">
    <text x="62" y="20" font-weight="700">cloudy tank water</text>
    <text x="326" y="173" font-weight="700">air</text>
    <text x="256" y="20" font-weight="700">living filter</text>
    <text x="326" y="230">to the</text><text x="326" y="243">tank</text>
  </g>
  <g fill="none" stroke="#5b6577" stroke-width="1" marker-end="url(#aqf-l)"><path d="M104 98H78"/><path d="M104 132H78"/><path d="M104 168H78"/><path d="M104 188L86 184.500"/><path d="M298 98H262"/></g>
  <g fill="#14213a" font-size="11.500">
    <text x="108" y="95" font-weight="700">carbon</text><text x="108" y="107" font-size="10.500">adsorbs colour</text>
    <text x="108" y="129" font-weight="700">sand</text><text x="108" y="141" font-size="10.500">catches the bits</text>
    <text x="108" y="165" font-weight="700">gravel</text><text x="108" y="177" font-size="10.500">holds the sand up</text>
    <text x="108" y="193" font-size="10.500">plate with holes</text>
    <text x="301" y="95" font-size="10.500">bacteria on</text><text x="301" y="107" font-size="10.500">the wheels</text>
    <text x="60" y="242" font-weight="700" font-size="11">clear, but ammonia is still in it</text>
  </g>
  <rect x="10" y="254" width="340" height="38" rx="5" fill="#eef6f3" stroke="#b9cfc6"/>
  <g fill="#14213a" font-weight="700"><text x="22" y="270">ammonia, NH₃</text><text x="146" y="270">nitrite, NO₂⁻</text><text x="262" y="270">nitrate, NO₃⁻</text></g>
  <g fill="none" stroke="#14213a" stroke-width="1.800" marker-end="url(#aqf-k)"><path d="M108 266H140"/><path d="M226 266H256"/></g>
  <g fill="#b3261e" font-size="10.500"><text x="22" y="285">toxic</text><text x="146" y="285">harmful</text></g><text x="262" y="285" fill="#1f6b3a" font-size="10.500">far less harmful</text>
</svg>
`,"../stations/diagrams/aqua-minerals.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 304" role="img" aria-labelledby="aqm-t aqm-d" font-family="inherit" font-size="12">
  <title id="aqm-t">The salts in sea water, and tests for ions</title>
  <desc id="aqm-d">Above, a bar chart of the main ions in 1 cubic decimetre of sea water: chloride 19.8 grams, sodium 11.0, sulfate 2.8, magnesium 1.3, calcium 0.42 and potassium 0.41, out of about 35.9 grams of salts in all. Below, three pairs of test results for the top-up solution. Aqueous sodium hydroxide gives a white precipitate and aqueous ammonia gives none: calcium ions. Dilute nitric acid and aqueous silver nitrate give a white precipitate: chloride ions. Dilute nitric acid and aqueous barium nitrate give no precipitate: no sulfate ions.</desc>
  <text x="12" y="16" fill="#14213a" font-weight="700">In 1 dm³ of sea water: 35.9 g of salts</text>
  <g fill="#14213a"><text x="92" y="38" text-anchor="end">chloride, Cl⁻</text><text x="92" y="57" text-anchor="end">sodium, Na⁺</text><text x="92" y="76" text-anchor="end">sulfate, SO₄²⁻</text><text x="92" y="95" text-anchor="end">magnesium</text><text x="92" y="114" text-anchor="end" fill="#a34508" font-weight="700">calcium, Ca²⁺</text><text x="92" y="133" text-anchor="end">potassium</text></g>
  <g fill="#1565c0"><rect x="98" y="27" width="198" height="13"/><rect x="98" y="46" width="110" height="13"/><rect x="98" y="65" width="28" height="13"/><rect x="98" y="84" width="13" height="13"/><rect x="98" y="122" width="4.100" height="13"/></g>
  <rect x="98" y="103" width="4.200" height="13" fill="#d9601a"/>
  <g fill="#14213a" font-weight="700"><text x="302" y="38">19.8 g</text><text x="214" y="57">11.0 g</text><text x="132" y="76">2.8 g</text><text x="117" y="95">1.3 g</text><text x="108" y="114" fill="#a34508">0.42 g</text><text x="108" y="133">0.41 g</text></g>
  <path d="M12 146H348" stroke="#b7c0cf"/>
  <text x="12" y="163" fill="#14213a" font-weight="700">Tests on the top-up solution, calcium chloride</text>
  <!-- tubes -->
  <g fill="#e3f1f7"><path d="M34 196V228a10 10 0 0 0 20 0V196z"/><path d="M118 196V228a10 10 0 0 0 20 0V196z"/><path d="M202 196V228a10 10 0 0 0 20 0V196z"/><path d="M286 196V228a10 10 0 0 0 20 0V196z"/></g>
  <g fill="#ffffff" stroke="#8a97a8" stroke-width=".800"><path d="M35 200V228a9 9 0 0 0 18 0V200z"/><path d="M203 200V228a9 9 0 0 0 18 0V200z"/></g>
  <g fill="#aab6c4"><circle cx="40" cy="210" r="1.500"/><circle cx="47" cy="216" r="1.500"/><circle cx="41" cy="224" r="1.500"/><circle cx="48" cy="229" r="1.500"/><circle cx="208" cy="210" r="1.500"/><circle cx="215" cy="216" r="1.500"/><circle cx="209" cy="224" r="1.500"/><circle cx="216" cy="229" r="1.500"/></g>
  <g fill="none" stroke="#14213a" stroke-width="1.800"><path d="M34 184V228a10 10 0 0 0 20 0V184"/><path d="M118 184V228a10 10 0 0 0 20 0V184"/><path d="M202 184V228a10 10 0 0 0 20 0V184"/><path d="M286 184V228a10 10 0 0 0 20 0V184"/></g>
  <g fill="#14213a" text-anchor="middle" font-size="11"><g font-weight="700"><text x="44" y="179">NaOH(aq)</text><text x="128" y="179">NH₃(aq)</text><text x="212" y="179">AgNO₃(aq)</text><text x="296" y="179">Ba(NO₃)₂(aq)</text></g>
    <text x="44" y="253">white</text><text x="44" y="266">precipitate</text><text x="128" y="253">no</text><text x="128" y="266">precipitate</text><text x="212" y="253">white</text><text x="212" y="266">precipitate</text><text x="296" y="253">no</text><text x="296" y="266">precipitate</text></g>
  <g fill="#5b6577" font-size="10.500"><text x="226" y="212">with dilute</text><text x="226" y="224">nitric acid</text><text x="310" y="212">with dilute</text><text x="310" y="224">nitric acid</text></g>
  <g fill="none" stroke="#5b6577"><path d="M12 274V279H160V274M178 274V279H246V274M262 274V279H330V274"/></g>
  <g fill="#1f6b3a" text-anchor="middle" font-weight="700"><text x="86" y="294">calcium ions, Ca²⁺</text><text x="212" y="294">chloride, Cl⁻</text><text x="296" y="294">no sulfate</text></g>
</svg>
`,"../stations/diagrams/aqua-ph.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 296" role="img" aria-labelledby="aqp-t aqp-d" font-family="inherit" font-size="12">
  <title id="aqp-t">Carbon dioxide and the pH of a reef tank by day and by night</title>
  <desc id="aqp-d">Two pictures of a tank above a graph. By day, with the lamps on, algae take in more carbon dioxide by photosynthesis than all living things give off by respiration, so the pH rises. At night, without light, only respiration goes on, carbon dioxide builds up and the pH falls. The graph shows the pH from 7 pm to 7 pm on the next day: it falls from 8.2 to 7.8 at 7 am and rises to 8.2 again.</desc>
  <defs>
    <marker id="aqp-a" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c2560c"/></marker>
    <marker id="aqp-g" viewBox="0 0 10 10" refX="8.500" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1f7a3a"/></marker>
  </defs>
  <!-- night -->
  <rect x="12" y="24" width="160" height="92" rx="4" fill="#2a3b5c"/>
  <!-- day -->
  <rect x="188" y="24" width="160" height="92" rx="4" fill="#d3eef8"/><rect x="206" y="14" width="124" height="7" rx="2" fill="#ffd257" stroke="#8a6d10"/>
  <g id="aqp-weed" fill="none" stroke="#3f9a4a" stroke-width="3.500" stroke-linecap="round"><path d="M30 114C26 100 34 96 30 84M40 114C44 102 36 96 41 80M50 114C47 104 54 100 51 88"/><path d="M206 114C202 100 210 96 206 84M216 114C220 102 212 96 217 80M226 114C223 104 230 100 227 88"/></g>
  <g fill="#f2a531"><path d="M118 92C126 82 142 82 150 92C142 102 126 102 118 92zM152 92L163 84V100z"/><path d="M294 92C302 82 318 82 326 92C318 102 302 102 294 92zM328 92L339 84V100z"/></g>
  <g fill="#14213a"><circle cx="126" cy="90" r="1.800"/><circle cx="302" cy="90" r="1.800"/></g>
  <g fill="none" stroke="#ff9d3c" stroke-width="2.600" marker-end="url(#aqp-a)"><path d="M134 80V54"/><path d="M41 76V54"/><path d="M208 78V54"/><path d="M310 80V54"/></g>
  <path d="M240 54L224 78" fill="none" stroke="#1f7a3a" stroke-width="5" marker-end="url(#aqp-g)"/>
  <g font-weight="700"><text x="92" y="17" text-anchor="middle" fill="#14213a">night: respiration only</text><text x="198" y="42" fill="#14213a">day</text><text x="24" y="45" fill="#ffd0a0">CO₂</text><text x="122" y="45" fill="#ffd0a0">CO₂</text><text x="298" y="45" fill="#a34508">CO₂</text><text x="236" y="45" fill="#1f6b3a">CO₂</text></g>
  <text x="268" y="129" text-anchor="middle" fill="#14213a" font-size="11">algae take in more CO₂</text>
  <text x="92" y="129" text-anchor="middle" fill="#14213a" font-size="11">CO₂ builds up</text>
  <!-- graph -->
  <rect x="46" y="146" width="146" height="108" fill="#d9dfea"/><rect x="192" y="146" width="146" height="108" fill="#fff6d2"/>
  <g stroke="#b7c0cf" stroke-width="1"><path d="M46 164H338M46 200H338M46 236H338"/></g>
  <path d="M46 146V254H338" fill="none" stroke="#14213a" stroke-width="1.600"/>
  <path d="M46 164C96 181 142 202 192 235C240 211 290 184 338 163" fill="none" stroke="#1565c0" stroke-width="3"/>
  <circle cx="46" cy="164" r="4" fill="#1565c0"/><circle cx="192" cy="235" r="4" fill="#1565c0"/><circle cx="338" cy="163" r="4" fill="#1565c0"/>
  <g fill="#14213a"><text x="40" y="168" text-anchor="end">8.2</text><text x="40" y="204" text-anchor="end">8.0</text><text x="40" y="240" text-anchor="end">7.8</text><text x="14" y="152" font-weight="700">pH</text>
    <text x="50" y="269">7 pm</text><text x="192" y="269" text-anchor="middle">7 am</text><text x="338" y="269" text-anchor="end">7 pm</text>
    <text x="119" y="159" text-anchor="middle" font-size="11">lamps off</text><text x="265" y="159" text-anchor="middle" font-size="11">lamps on</text></g>
  <text x="180" y="288" text-anchor="middle" fill="#14213a" font-weight="700">CO₂(aq) + H₂O(l) ⇌ H₂CO₃(aq) ⇌ H⁺(aq) + HCO₃⁻(aq)</text>
</svg>
`,"../stations/diagrams/beach-breeze.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 256" role="img" aria-labelledby="bz-t bz-d" font-family="inherit" font-size="12.5">
  <title id="bz-t">The sea breeze and the land breeze</title>
  <desc id="bz-d">Two pictures of a beach, with the sea on the left and the land on the right. By day the sand is at 50 °C and the sea at 30 °C: warm air rises over the land, moves out over the sea higher up, sinks there, and cooler air flows in from the sea near the ground. This is the sea breeze. By night the sand is at 26 °C and the sea at 29 °C, and the loop runs the other way: air rises over the sea, sinks over the land, and near the ground cooler air flows from the land to the sea. This is the land breeze.</desc>
  <defs>
    <marker id="bz-r" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c8452a"/></marker>
    <marker id="bz-b" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1f6fb5"/></marker>
    <marker id="bz-k" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#4a5d78"/></marker>
    <marker id="bz-nr" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#ff9a78"/></marker>
    <marker id="bz-nb" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#9fd0ff"/></marker>
    <marker id="bz-nk" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c9d6f2"/></marker>
  </defs>

  <g transform="translate(4 0)">
    <text x="91" y="15" text-anchor="middle" font-weight="700" fill="#14213a">By day: sea breeze</text>
    <rect x="0" y="24" width="182" height="130" fill="#d8ecf8"/>
    <circle cx="15" cy="39" r="9" fill="#f5b52e"/>
    <path d="M0 150H92C98 150 100 146 108 146H182V188H0Z" fill="#ecd29c"/>
    <path d="M0 150H94C90 160 86 172 84 188H0Z" fill="#2f86a8"/>
    <path d="M54 137H130" stroke="#1f6fb5" stroke-width="4" fill="none" marker-end="url(#bz-b)"/>
    <path d="M148 128V68" stroke="#c8452a" stroke-width="4" fill="none" marker-end="url(#bz-r)"/>
    <path d="M140 52H46" stroke="#4a5d78" stroke-width="2.2" fill="none" marker-end="url(#bz-k)"/>
    <path d="M36 66V126" stroke="#4a5d78" stroke-width="2.2" fill="none" marker-end="url(#bz-k)"/>
    <text x="133" y="84" text-anchor="end" fill="#14213a">warm air</text>
    <text x="133" y="99" text-anchor="end" fill="#14213a">rises</text>
    <text x="45" y="118" fill="#14213a">air sinks</text>
    <text x="40" y="174" text-anchor="middle" font-weight="700" fill="#ffffff">sea 30 °C</text>
    <text x="136" y="174" text-anchor="middle" font-weight="700" fill="#14213a">sand 50 °C</text>
    <text x="91" y="206" text-anchor="middle" fill="#1f6fb5">cooler air flows in</text>
    <text x="91" y="221" text-anchor="middle" fill="#1f6fb5">from the sea</text>
  </g>
  <g transform="translate(194 0)">
    <text x="91" y="15" text-anchor="middle" font-weight="700" fill="#14213a">By night: land breeze</text>
    <rect x="0" y="24" width="182" height="130" fill="#1a2a52"/>
    <path d="M170 33a9 9 0 1 0 5 14a8 8 0 0 1 -5 -14z" fill="#f4ecc8"/>
    <g fill="#ffffff"><circle cx="16" cy="36" r="1"/><circle cx="58" cy="32" r="1"/><circle cx="104" cy="35" r="1.1"/><circle cx="132" cy="30" r="0.9"/></g>
    <path d="M0 150H92C98 150 100 146 108 146H182V188H0Z" fill="#85765a"/>
    <path d="M0 150H94C90 160 86 172 84 188H0Z" fill="#1d4a6b"/>
    <path d="M128 137H50" stroke="#9fd0ff" stroke-width="4" fill="none" marker-end="url(#bz-nb)"/>
    <path d="M36 128V68" stroke="#ff9a78" stroke-width="4" fill="none" marker-end="url(#bz-nr)"/>
    <path d="M44 52H138" stroke="#c9d6f2" stroke-width="2.2" fill="none" marker-end="url(#bz-nk)"/>
    <path d="M148 66V126" stroke="#c9d6f2" stroke-width="2.2" fill="none" marker-end="url(#bz-nk)"/>
    <text x="51" y="84" fill="#ffffff">warm air</text>
    <text x="51" y="99" fill="#ffffff">rises</text>
    <text x="139" y="118" text-anchor="end" fill="#ffffff">air sinks</text>
    <text x="40" y="174" text-anchor="middle" font-weight="700" fill="#ffffff">sea 29 °C</text>
    <text x="136" y="174" text-anchor="middle" font-weight="700" fill="#ffffff">sand 26 °C</text>
    <text x="91" y="206" text-anchor="middle" fill="#1f6fb5">cooler air flows in</text>
    <text x="91" y="221" text-anchor="middle" fill="#1f6fb5">from the land</text>
  </g>
  <text x="190" y="247" text-anchor="middle" font-weight="700" fill="#14213a">A breeze is named after the place it comes from.</text>
</svg>
`,"../stations/diagrams/beach-campfire.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 256" role="img" aria-labelledby="cfire-t cfire-d" font-family="inherit" font-size="12.5">
  <title id="cfire-t">Three ways heat leaves a campfire</title>
  <desc id="cfire-d">A fire burns in the middle. Above it, red arrows point up: hot air expands, becomes less dense and rises. Blue arrows along the ground point towards the fire from both sides: cooler air flows in. This is convection. Wavy red lines go out sideways to a face on the left: infrared radiation. A steel poker lies with one end in the embers on the right. Heat passes along it from the hot end to the handle by conduction.</desc>
  <defs>
    <marker id="cfire-r" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c8452a"/></marker>
    <marker id="cfire-b" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1f6fb5"/></marker>
    <marker id="cfire-k" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>

  <!-- ground -->
  <path d="M6 214H374" stroke="#8a7a62" stroke-width="2"/>

  <!-- convection -->
  <text x="190" y="14" text-anchor="middle" font-weight="700" fill="#c8452a">Convection</text>
  <text x="190" y="29" text-anchor="middle" fill="#14213a">hot air is less dense and rises</text>
  <g fill="none" stroke="#c8452a" stroke-width="2.6" marker-end="url(#cfire-r)">
    <path d="M176 112C172 92 180 74 174 42"/><path d="M192 104V40"/><path d="M208 112C212 92 204 74 210 42"/>
  </g>
  <g fill="none" stroke="#1f6fb5" stroke-width="2.6" marker-end="url(#cfire-b)">
    <path d="M70 203H142"/><path d="M322 203H250"/>
  </g>
  <text x="190" y="234" text-anchor="middle" fill="#1f6fb5">cooler, denser air flows in along the ground</text>

  <!-- fire -->
  <path d="M192 118C202 136 226 150 224 178C223 200 210 208 192 208C174 208 161 200 160 178C159 158 176 150 178 136C184 142 190 134 192 118Z" fill="#f08a2c"/>
  <path d="M193 152C199 164 211 170 210 188C209 201 202 207 192 207C182 207 175 201 175 188C175 174 189 170 193 152Z" fill="#ffd45c"/>
  <path d="M156 212L226 200M158 200L228 212" stroke="#5a3d28" stroke-width="8" stroke-linecap="round"/>

  <!-- radiation to a face -->
  <text x="78" y="62" text-anchor="middle" font-weight="700" fill="#c8452a">Radiation</text>
  <text x="78" y="77" text-anchor="middle" fill="#14213a">infrared, needs</text>
  <text x="78" y="91" text-anchor="middle" fill="#14213a">no medium</text>
  <g fill="none" stroke="#c8452a" stroke-width="2" marker-end="url(#cfire-r)">
    <path d="M154 142q-5 -8 -10 0t-10 0t-10 0t-10 0t-10 0t-10 0L80 142"/>
    <path d="M152 164q-5 -8 -10 0t-10 0t-10 0t-10 0t-10 0t-10 0L80 164"/>
  </g>
  <path d="M34 128C52 122 66 132 66 146L73 157L66 160C67 168 65 173 57 173L54 186H34C24 176 20 162 22 150C23 140 26 132 34 128Z" fill="#d9a577" stroke="#14213a" stroke-width="1.4"/>
  <circle cx="57" cy="148" r="2" fill="#14213a"/>
  <path d="M34 128C52 122 62 128 64 136C50 134 42 140 40 152C34 152 28 158 26 166C18 150 22 134 34 128Z" fill="#2a1c14"/>

  <!-- conduction along the poker -->
  <path d="M222 196L352 150" stroke="#7b858e" stroke-width="8" stroke-linecap="round"/>
  <path d="M222 196L250 186" stroke="#d8452a" stroke-width="8" stroke-linecap="round"/>
  <path d="M330 158L352 150" stroke="#7a2f1c" stroke-width="10" stroke-linecap="round"/>
  <path d="M258 170L314 150" fill="none" stroke="#14213a" stroke-width="2.4" marker-end="url(#cfire-k)"/>
  <text x="300" y="92" text-anchor="middle" font-weight="700" fill="#14213a">Conduction</text>
  <text x="300" y="107" text-anchor="middle" fill="#14213a">vibrating particles and</text>
  <text x="300" y="121" text-anchor="middle" fill="#14213a">free electrons pass energy</text>
  <text x="300" y="135" text-anchor="middle" fill="#14213a">along the metal</text>
</svg>
`,"../stations/diagrams/beach-glass.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 412" role="img" aria-labelledby="bggla-title bggla-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="bggla-title">Resonance of a glass</title>
  <desc id="bggla-desc">Above, the rim of a vibrating glass seen from above: an oval one way, a circle at rest, an oval the other way. Below, the amplitude against the frequency of the sound. The curve has a high, narrow peak at 520 Hz, the natural frequency. With a cloth on the rim the peak is about a third as high, and broader.</desc>
  <text x="4" y="14" font-weight="700">The rim of the glass, from above</text>
    <circle cx="66" cy="66" r="32" fill="none" stroke="#5b6577" stroke-width="1.4" stroke-dasharray="4 4"/>
    <ellipse cx="66" cy="66" rx="38.4" ry="25.6" fill="none" stroke="#1565c0" stroke-width="3"/>
  <text x="66" y="120" text-anchor="middle">pushed</text>
    <circle cx="180" cy="66" r="32" fill="none" stroke="#5b6577" stroke-width="1.4" stroke-dasharray="4 4"/>
    <ellipse cx="180" cy="66" rx="32" ry="32" fill="none" stroke="#1565c0" stroke-width="3"/>
  <text x="180" y="120" text-anchor="middle">at rest</text>
    <circle cx="294" cy="66" r="32" fill="none" stroke="#5b6577" stroke-width="1.4" stroke-dasharray="4 4"/>
    <ellipse cx="294" cy="66" rx="25.6" ry="38.4" fill="none" stroke="#1565c0" stroke-width="3"/>
  <text x="294" y="120" text-anchor="middle">pulled</text>
  <text x="180" y="137" fill="#5b6577" text-anchor="middle" font-size="11">One vibration goes there and back, 520 times a second</text>
  <text x="4" y="168" font-weight="700">How far it shakes, at each frequency of the sound</text>
  <path d="M34 372 L34 188" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M34 372 L332 372" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M34 355.9 L36.4 355.6 L38.9 355.4 L41.3 355.1 L43.8 354.9 L46.2 354.6 L48.6 354.3 L51.1 354 L53.5 353.7 L56 353.4 L58.4 353.1 L60.8 352.8 L63.3 352.4 L65.7 352 L68.2 351.6 L70.6 351.2 L73 350.8 L75.5 350.4 L77.9 349.9 L80.4 349.4 L82.8 348.9 L85.2 348.4 L87.7 347.8 L90.1 347.2 L92.6 346.6 L95 346 L97.4 345.3 L99.9 344.5 L102.3 343.8 L104.8 342.9 L107.2 342 L109.6 341.1 L112.1 340.1 L114.5 339 L117 337.9 L119.4 336.6 L121.8 335.3 L124.3 333.8 L126.7 332.3 L129.2 330.6 L131.6 328.7 L134 326.7 L136.5 324.4 L138.9 322 L141.4 319.2 L143.8 316.2 L146.2 312.8 L148.7 308.9 L151.1 304.6 L153.6 299.7 L156 294.1 L158.4 287.6 L160.9 280.2 L163.3 271.8 L165.8 262.1 L168.2 251.3 L170.6 239.6 L173.1 227.6 L175.5 216.9 L178 209.4 L180.4 207 L182.8 210.6 L185.3 219.1 L187.7 230.5 L190.2 242.8 L192.6 254.8 L195 265.7 L197.5 275.4 L199.9 283.8 L202.4 291.2 L204.8 297.6 L207.2 303.2 L209.7 308.1 L212.1 312.4 L214.6 316.2 L217 319.6 L219.4 322.7 L221.9 325.4 L224.3 327.9 L226.8 330.1 L229.2 332.1 L231.6 334 L234.1 335.7 L236.5 337.2 L239 338.7 L241.4 340 L243.8 341.2 L246.3 342.4 L248.7 343.5 L251.2 344.5 L253.6 345.4 L256 346.3 L258.5 347.1 L260.9 347.9 L263.4 348.6 L265.8 349.3 L268.2 350 L270.7 350.6 L273.1 351.2 L275.6 351.7 L278 352.3 L280.4 352.8 L282.9 353.3 L285.3 353.7 L287.8 354.2 L290.2 354.6 L292.6 355 L295.1 355.4 L297.5 355.7 L300 356.1 L302.4 356.4 L304.8 356.8 L307.3 357.1 L309.7 357.4 L312.2 357.7 L314.6 358 L317 358.2 L319.5 358.5 L321.9 358.8 L324.4 359 L326.8 359.2" fill="none" stroke="#1565c0" stroke-width="2.4"/>
  <path d="M34 356.3 L36.4 356.1 L38.9 355.8 L41.3 355.6 L43.8 355.4 L46.2 355.1 L48.6 354.9 L51.1 354.6 L53.5 354.3 L56 354.1 L58.4 353.8 L60.8 353.5 L63.3 353.2 L65.7 352.8 L68.2 352.5 L70.6 352.2 L73 351.8 L75.5 351.4 L77.9 351 L80.4 350.6 L82.8 350.2 L85.2 349.8 L87.7 349.3 L90.1 348.9 L92.6 348.4 L95 347.9 L97.4 347.3 L99.9 346.8 L102.3 346.2 L104.8 345.6 L107.2 344.9 L109.6 344.3 L112.1 343.6 L114.5 342.9 L117 342.1 L119.4 341.3 L121.8 340.5 L124.3 339.6 L126.7 338.7 L129.2 337.8 L131.6 336.8 L134 335.8 L136.5 334.8 L138.9 333.7 L141.4 332.6 L143.8 331.4 L146.2 330.2 L148.7 329 L151.1 327.9 L153.6 326.7 L156 325.5 L158.4 324.4 L160.9 323.3 L163.3 322.3 L165.8 321.4 L168.2 320.6 L170.6 320 L173.1 319.5 L175.5 319.2 L178 319.1 L180.4 319.2 L182.8 319.5 L185.3 320 L187.7 320.7 L190.2 321.5 L192.6 322.4 L195 323.5 L197.5 324.7 L199.9 325.9 L202.4 327.2 L204.8 328.5 L207.2 329.8 L209.7 331.1 L212.1 332.4 L214.6 333.6 L217 334.9 L219.4 336 L221.9 337.2 L224.3 338.3 L226.8 339.4 L229.2 340.4 L231.6 341.4 L234.1 342.3 L236.5 343.2 L239 344.1 L241.4 344.9 L243.8 345.7 L246.3 346.5 L248.7 347.2 L251.2 347.9 L253.6 348.5 L256 349.1 L258.5 349.7 L260.9 350.3 L263.4 350.9 L265.8 351.4 L268.2 351.9 L270.7 352.4 L273.1 352.9 L275.6 353.3 L278 353.7 L280.4 354.1 L282.9 354.5 L285.3 354.9 L287.8 355.3 L290.2 355.7 L292.6 356 L295.1 356.3 L297.5 356.6 L300 356.9 L302.4 357.2 L304.8 357.5 L307.3 357.8 L309.7 358.1 L312.2 358.3 L314.6 358.6 L317 358.8 L319.5 359.1 L321.9 359.3 L324.4 359.5 L326.8 359.7" fill="none" stroke="#c2571a" stroke-width="2.4"/>
  <path d="M180.4 372 L180.4 207" fill="none" stroke="#5b6577" stroke-width="1.4" stroke-dasharray="4 4"/>
  <text x="196.4" y="218.5" fill="#1565c0" font-weight="700">little damping</text>
  <text x="229.2" y="317.6" fill="#c2571a" font-weight="700">with a cloth</text>
  <path d="M34 372 L34 376" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="34" y="388" text-anchor="middle" font-size="11">400</text>
  <path d="M82.8 372 L82.8 376" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="82.8" y="388" text-anchor="middle" font-size="11">440</text>
  <path d="M131.6 372 L131.6 376" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="131.6" y="388" text-anchor="middle" font-size="11">480</text>
  <path d="M229.2 372 L229.2 376" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="229.2" y="388" text-anchor="middle" font-size="11">560</text>
  <path d="M278 372 L278 376" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="278" y="388" text-anchor="middle" font-size="11">600</text>
  <path d="M326.8 372 L326.8 376" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="326.8" y="388" text-anchor="middle" font-size="11">640</text>
  <text x="180.4" y="388" font-weight="700" text-anchor="middle" font-size="11">520</text>
  <text x="180.4" y="404" text-anchor="middle">frequency of the sound, in Hz</text>
  <text x="180.4" y="200" font-weight="700" text-anchor="middle" font-size="11">natural frequency</text>
  <text x="40" y="209" fill="#5b6577" font-size="11">amplitude</text>
</svg>
`,"../stations/diagrams/body-air-sacs.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 262" role="img" aria-labelledby="sacs-t sacs-d" font-family="inherit" font-size="11">
  <title id="sacs-t">Gas exchange between an alveolus and a capillary</title>
  <desc id="sacs-d">An alveolus cut open, with a capillary round its lower half. The wall of the alveolus and the wall of the capillary are each one cell thick, and a film of moisture lines the alveolus. Oxygen diffuses from the air into the blood. Carbon dioxide diffuses from the blood into the air. Blood flows in from the left with little oxygen and out on the right with much oxygen. A table compares inspired and expired air: oxygen 21% and 16%, carbon dioxide 0.04% and 4%, water vapour variable and saturated.</desc>
  <defs>
    <marker id="sacs-o" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b3231a"/></marker>
    <marker id="sacs-c" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#3b4148"/></marker>
    <marker id="sacs-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>
  <path d="M129.500 0V34H170.5V0z" fill="#fdeeee"/>
  <circle cx="150" cy="96" r="62" fill="#fdeeee"/>
  <path d="M129.6 0V32M170.4 0V32" stroke="#ee8f96" stroke-width="6"/>
  <path d="M52.3 131.6A104 104 0 0 0 247.7 131.6L223.3 122.7A78 78 0 0 1 76.7 122.7z" fill="#f8e2c6"/>
  <path d="M129.5 29.1A70 70 0 1 0 170.5 29.1L168.1 36.7A62 62 0 1 1 131.9 36.7z" fill="#ee8f96"/>
  <path d="M76.7 122.7A78 78 0 0 0 223.3 122.7L216.7 120.3A71 71 0 0 1 83.3 120.3zM44.8 134.3A112 112 0 0 0 255.2 134.3L247.7 131.6A104 104 0 0 1 52.3 131.6z" fill="#dd7a83"/>
  <path d="M131.9 36.7A62 62 0 1 0 168.1 36.7L167.2 39.6A59 59 0 1 1 132.8 39.6z" fill="#8fd4f2"/>
  <path d="M131.9 36.7L129.5 29.1M108.5 50.0L103.1 44.0M92.9 71.9L85.5 68.8M88.0 98.4L80.1 98.7M94.9 124.4L87.8 128.1M112.2 145.1L107.3 151.4M136.5 156.5L134.8 164.3M163.5 156.5L165.2 164.3M187.8 145.1L192.7 151.4M205.1 124.4L212.2 128.1M212.0 98.4L219.9 98.7M207.1 71.9L214.5 68.8M191.5 50.0L196.9 44.0M168.1 36.7L170.5 29.1M83.3 120.3L76.7 122.7M98.4 144.7L93.3 149.5M121.9 161.2L119.1 167.6M150.0 167.0L150.0 174.0M178.1 161.2L180.9 167.6M201.6 144.7L206.7 149.5M216.7 120.3L223.3 122.7M52.3 131.6L44.8 134.3M70.3 162.8L64.2 168.0M98.0 186.1L94.0 193.0M131.9 198.4L130.6 206.3M168.1 198.4L169.4 206.3M202.0 186.1L206.0 193.0M229.7 162.8L235.8 168.0M247.7 131.6L255.2 134.3" stroke="#7a2f3a" stroke-width="1" fill="none"/>
  <g fill="#54204a"><ellipse cx="117.5" cy="38.6" rx="4.6" ry="1.9" transform="rotate(-30 117.5 38.6)"/><ellipse cx="96.2" cy="57.8" rx="4.6" ry="1.9" transform="rotate(-55 96.2 57.8)"/><ellipse cx="85.1" cy="84.2" rx="4.6" ry="1.9" transform="rotate(-80 85.1 84.2)"/><ellipse cx="86.2" cy="112.8" rx="4.6" ry="1.9" transform="rotate(-105 86.2 112.8)"/><ellipse cx="99.3" cy="138.3" rx="4.6" ry="1.9" transform="rotate(-130 99.3 138.3)"/><ellipse cx="122.0" cy="155.8" rx="4.6" ry="1.9" transform="rotate(-155 122.0 155.8)"/><ellipse cx="150.0" cy="162.0" rx="4.6" ry="1.9" transform="rotate(-180 150.0 162.0)"/><ellipse cx="178.0" cy="155.8" rx="4.6" ry="1.9" transform="rotate(-205 178.0 155.8)"/><ellipse cx="200.7" cy="138.3" rx="4.6" ry="1.9" transform="rotate(-230 200.7 138.3)"/><ellipse cx="213.8" cy="112.8" rx="4.6" ry="1.9" transform="rotate(-255 213.8 112.8)"/><ellipse cx="214.9" cy="84.2" rx="4.6" ry="1.9" transform="rotate(-280 214.9 84.2)"/><ellipse cx="203.8" cy="57.8" rx="4.6" ry="1.9" transform="rotate(-305 203.8 57.8)"/><ellipse cx="182.5" cy="38.6" rx="4.6" ry="1.9" transform="rotate(-330 182.5 38.6)"/><ellipse cx="86.6" cy="135.1" rx="4.6" ry="1.9" transform="rotate(-122 86.6 135.1)"/><ellipse cx="107.3" cy="157.0" rx="4.6" ry="1.9" transform="rotate(-145 107.3 157.0)"/><ellipse cx="134.9" cy="169.0" rx="4.6" ry="1.9" transform="rotate(-168 134.9 169.0)"/><ellipse cx="165.1" cy="169.0" rx="4.6" ry="1.9" transform="rotate(-192 165.1 169.0)"/><ellipse cx="192.7" cy="157.0" rx="4.6" ry="1.9" transform="rotate(-215 192.7 157.0)"/><ellipse cx="213.4" cy="135.1" rx="4.6" ry="1.9" transform="rotate(-238 213.4 135.1)"/><ellipse cx="56.5" cy="150.0" rx="4.6" ry="1.9" transform="rotate(-120 56.5 150.0)"/><ellipse cx="80.6" cy="178.7" rx="4.6" ry="1.9" transform="rotate(-140 80.6 178.7)"/><ellipse cx="113.1" cy="197.5" rx="4.6" ry="1.9" transform="rotate(-160 113.1 197.5)"/><ellipse cx="150.0" cy="204.0" rx="4.6" ry="1.9" transform="rotate(-180 150.0 204.0)"/><ellipse cx="186.9" cy="197.5" rx="4.6" ry="1.9" transform="rotate(-200 186.9 197.5)"/><ellipse cx="219.4" cy="178.7" rx="4.6" ry="1.9" transform="rotate(-220 219.4 178.7)"/><ellipse cx="243.5" cy="150.0" rx="4.6" ry="1.9" transform="rotate(-240 243.5 150.0)"/></g>
  <ellipse cx="71.2" cy="141.5" rx="6" ry="10" fill="rgb(138, 28, 44)" transform="rotate(-120 71.2 141.5)"/><ellipse cx="91.5" cy="165.7" rx="6" ry="10" fill="rgb(154, 33, 44)" transform="rotate(-140 91.5 165.7)"/><ellipse cx="118.9" cy="181.5" rx="6" ry="10" fill="rgb(169, 37, 44)" transform="rotate(-160 118.9 181.5)"/><ellipse cx="150.0" cy="187.0" rx="6" ry="10" fill="rgb(185, 42, 44)" transform="rotate(-180 150.0 187.0)"/><ellipse cx="181.1" cy="181.5" rx="6" ry="10" fill="rgb(201, 47, 44)" transform="rotate(-200 181.1 181.5)"/><ellipse cx="208.5" cy="165.7" rx="6" ry="10" fill="rgb(216, 51, 44)" transform="rotate(-220 208.5 165.7)"/><ellipse cx="228.8" cy="141.5" rx="6" ry="10" fill="rgb(232, 56, 44)" transform="rotate(-240 228.8 141.5)"/>
  <g fill="#e23a2c"><circle cx="115.4" cy="62.0" r="3.2"/><circle cx="120.6" cy="62.0" r="3.2"/><circle cx="137.4" cy="84.0" r="3.2"/><circle cx="142.6" cy="84.0" r="3.2"/><circle cx="167.4" cy="58.0" r="3.2"/><circle cx="172.6" cy="58.0" r="3.2"/><circle cx="181.4" cy="92.0" r="3.2"/><circle cx="186.6" cy="92.0" r="3.2"/><circle cx="107.4" cy="104.0" r="3.2"/><circle cx="112.6" cy="104.0" r="3.2"/><circle cx="189.4" cy="112.0" r="3.2"/><circle cx="194.6" cy="112.0" r="3.2"/><circle cx="127.4" cy="40.0" r="3.2"/><circle cx="132.6" cy="40.0" r="3.2"/><circle cx="141.4" cy="106.0" r="3.2"/><circle cx="146.6" cy="106.0" r="3.2"/><circle cx="155.4" cy="24.0" r="3.2"/><circle cx="160.6" cy="24.0" r="3.2"/><circle cx="143.4" cy="8.0" r="3.2"/><circle cx="148.6" cy="8.0" r="3.2"/></g>
  <circle cx="147.4" cy="60" r="2.7" fill="#e23a2c"/><circle cx="156.6" cy="60" r="2.7" fill="#e23a2c"/><circle cx="152" cy="60" r="3.2" fill="#3b4148"/><circle cx="183.4" cy="70" r="2.7" fill="#e23a2c"/><circle cx="192.6" cy="70" r="2.7" fill="#e23a2c"/><circle cx="188" cy="70" r="3.2" fill="#3b4148"/>
  <path d="M132.1 136.2L114.6 175.5" stroke="#b3231a" stroke-width="3" marker-end="url(#sacs-o)"/><path d="M190.3 178.7L170.2 137.3" stroke="#3b4148" stroke-width="3" marker-end="url(#sacs-c)"/>
  <g stroke="#14213a" stroke-width="1.8" fill="none"><path d="M14 122L46 128" marker-end="url(#sacs-a)"/><path d="M254 128L286 122" marker-end="url(#sacs-a)"/></g>
  <g stroke="#14213a" stroke-width="0.9" fill="none"><path d="M74 40L93 58M232 32L205 60M262 82L222 84M262 166L232 146"/></g>
  <g fill="#14213a">
    <text x="4" y="100" font-weight="700" font-size="10.5">blood in</text>
    <text x="4" y="112" font-size="10">little oxygen</text>
    <text x="256" y="112" font-weight="700" font-size="10.5">blood out</text>
    <text x="262" y="142" font-size="10">much oxygen</text>
    <text x="4" y="26" font-size="10.5" font-weight="700">film of</text><text x="4" y="38" font-size="10.5" font-weight="700">moisture</text>
    <text x="234" y="20" font-size="10.5" font-weight="700">wall of the alveolus</text><text x="234" y="32" font-size="10">one cell thick</text>
    <text x="264" y="74" font-size="10.5" font-weight="700">wall of the</text><text x="264" y="86" font-size="10.5" font-weight="700">capillary</text><text x="264" y="98" font-size="10">one cell thick</text>
    <text x="264" y="164" font-size="10.5" font-weight="700">red blood cell</text>
    <text x="104" y="136" font-size="10" font-weight="700" fill="#b3231a">oxygen</text>
    <text x="143" y="124" font-size="10" font-weight="700">carbon</text><text x="143" y="134" font-size="10" font-weight="700">dioxide</text>
  </g>
  <g transform="translate(0 216)" fill="#14213a">
    <path d="M4 4H356M4 18.5H356M4 45H356" stroke="#b9b2a4" stroke-width="1"/>
    <g font-size="10.5" font-weight="700"><text x="96" y="14">oxygen</text><text x="160" y="14">carbon dioxide</text><text x="262" y="14">water vapour</text></g>
    <g font-size="10.5"><text x="6" y="29.5" font-weight="700">inspired air</text><text x="6" y="41.5" font-weight="700">expired air</text>
    <text x="96" y="29.5">21%</text><text x="96" y="41.5">16%</text><text x="160" y="29.5">0.04%</text><text x="160" y="41.5">4%</text><text x="262" y="29.5">variable</text><text x="262" y="41.5">saturated</text></g>
  </g>
</svg>
`,"../stations/diagrams/body-dialysis.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 268" role="img" aria-labelledby="dia-t dia-d" font-family="inherit" font-size="11">
  <title id="dia-t">How a dialysis machine cleans the blood</title>
  <desc id="dia-d">Blood from the arm is pumped through long coiled tubing that lies in a tank of dialysis fluid, then goes back to the arm. The blood flows from left to right. Fresh dialysis fluid enters at the right and used fluid leaves at the left, so the fluid flows in the opposite direction to the blood. A magnified view of the tubing wall, a partially permeable membrane, shows urea diffusing out of the blood into the fluid, glucose at the same concentration on both sides with no net movement, and a red blood cell and a protein molecule that are too large to pass.</desc>
  <defs>
    <marker id="dia-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5382d"/></marker>
    <marker id="dia-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="dia-k" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>

  <!-- the tank of dialysis fluid with the coiled tubing in it -->
  <rect x="96" y="30" width="216" height="84" rx="6" fill="#d3eaf6" stroke="#0b6f8c" stroke-width="1.4"/>
  <text x="176" y="24" text-anchor="middle" fill="#14213a" font-weight="700">dialysis fluid at body temperature</text>
  <path d="M96 72h14c4 0 4-22 9-22s5 44 10 44 5-44 10-44 5 44 10 44 5-44 10-44 5 44 10 44 5-44 10-44 5 44 10 44 5-44 10-44 5 44 10 44 5-44 10-44 5 44 10 44 5-44 10-44 5 44 10 44 5-44 10-44 5 44 10 44 5-22 9-22h14" fill="none" stroke="#b5382d" stroke-width="3" stroke-linejoin="round"/>
  <!-- blood in from the arm, through the pump, and back -->
  <path d="M14 72H50" stroke="#b5382d" stroke-width="3" marker-end="url(#dia-r)"/>
  <circle cx="68" cy="72" r="14" fill="#e9edf0" stroke="#14213a" stroke-width="1.4"/>
  <text x="68" y="76" text-anchor="middle" fill="#14213a" font-size="10">pump</text>
  <path d="M82 72H96" stroke="#b5382d" stroke-width="3"/>
  <path d="M312 72H346" stroke="#b5382d" stroke-width="3" marker-end="url(#dia-r)"/>
  <text x="6" y="60" fill="#14213a">blood from</text>
  <text x="6" y="92" fill="#14213a">the arm</text>
  <text x="356" y="60" text-anchor="end" fill="#14213a" font-size="9.5">back to</text>
  <text x="356" y="90" text-anchor="end" fill="#14213a" font-size="9.5">the arm</text>
  <!-- the fluid flows the opposite way to the blood -->
  <path d="M292 16V36" stroke="#0b6f8c" stroke-width="2" marker-end="url(#dia-b)"/>
  <text x="318" y="12" text-anchor="middle" fill="#0b6f8c" font-size="10">fresh fluid in</text>
  <path d="M116 108V128" stroke="#0b6f8c" stroke-width="2" marker-end="url(#dia-b)"/>
  <text x="116" y="140" text-anchor="middle" fill="#0b6f8c" font-size="10">used fluid out, with urea</text>
  <path d="M276 104H150" stroke="#0b6f8c" stroke-width="1.6" stroke-dasharray="5 3" marker-end="url(#dia-b)"/>
  <path d="M150 40H262" stroke="#b5382d" stroke-width="1.6" stroke-dasharray="5 3" marker-end="url(#dia-r)"/>
  <text x="270" y="44" fill="#b5382d" font-size="10">blood</text>
  <text x="282" y="108" fill="#0b6f8c" font-size="10">fluid</text>

  <!-- the wall of the tubing, magnified -->
  <text x="180" y="160" text-anchor="middle" fill="#14213a" font-weight="700">The wall of the tubing, magnified</text>
  <rect x="40" y="168" width="280" height="36" fill="#f6d3d0"/>
  <rect x="40" y="212" width="280" height="36" fill="#d3eaf6"/>
  <g fill="#7a6a58"><rect x="40" y="204" width="34" height="8"/><rect x="92" y="204" width="76" height="8"/><rect x="186" y="204" width="134" height="8"/></g>
  <text x="46" y="180" fill="#b5382d" font-size="10" font-weight="700">blood</text>
  <text x="46" y="244" fill="#0b6f8c" font-size="10" font-weight="700">dialysis fluid</text>
  <!-- urea: much in the blood, none in the fluid, so it diffuses out -->
  <g fill="#e08a1e"><circle cx="70" cy="190" r="3.5"/><circle cx="96" cy="184" r="3.5"/><circle cx="104" cy="196" r="3.5"/><circle cx="83" cy="226" r="3.5"/></g>
  <path d="M83 192V218" stroke="#14213a" stroke-width="1.4" marker-end="url(#dia-k)"/>
  <text x="94" y="223" fill="#14213a" font-size="10">urea</text>
  <text x="94" y="234" fill="#14213a" font-size="10">diffuses out</text>
  <!-- glucose: the same concentration on both sides -->
  <g fill="#2f9e62"><path d="M160 180l4 2.5v5l-4 2.5l-4-2.5v-5z"/><path d="M192 186l4 2.5v5l-4 2.5l-4-2.5v-5z"/><path d="M164 226l4 2.5v5l-4 2.5l-4-2.5v-5z"/><path d="M194 222l4 2.5v5l-4 2.5l-4-2.5v-5z"/></g>
  <text x="177" y="176" text-anchor="middle" fill="#14213a" font-size="10">glucose: no net movement</text>
  <!-- too large to pass -->
  <ellipse cx="246" cy="188" rx="14" ry="10" fill="#c43c3c"/><ellipse cx="246" cy="188" rx="6" ry="4" fill="#a52f2f"/>
  <ellipse cx="290" cy="188" rx="12" ry="9" fill="#8e6bd1"/>
  <text x="268" y="230" text-anchor="middle" fill="#14213a" font-size="10">blood cells and proteins</text>
  <text x="268" y="241" text-anchor="middle" fill="#14213a" font-size="10">are too large to pass</text>
  <text x="40" y="260" fill="#14213a" font-size="9.5">brown: partially permeable membrane, with gaps drawn much too large</text>
</svg>
`,"../stations/diagrams/body-dna.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="dna-t dna-d" font-family="inherit" font-size="11">
  <title id="dna-t">DNA: a double helix of two strands of nucleotides, paired by their bases</title>
  <desc id="dna-d">On the left, a double helix: two strands twisted round each other, joined by pairs of bases. On the right, a short stretch untwisted to show its parts. Each strand is a chain of nucleotides. One nucleotide is outlined: a phosphate group, a sugar and a base. The bases of the two strands pair up: A with T, and C with G. A gene is a sequence of nucleotides that codes for a polypeptide.</desc>

  <text x="180" y="15" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12.5">Two strands of nucleotides, paired by their bases</text>

  <!-- the double helix -->
  <g stroke-width="4" stroke-linecap="round">
    <path d="M33 50H60" stroke="#2e9e5b"/><path d="M60 50H87" stroke="#d9483b"/>
    <path d="M40 62H60" stroke="#2f7fe0"/><path d="M60 62H80" stroke="#d98f00"/>
    <path d="M40 98H60" stroke="#d9483b"/><path d="M60 98H80" stroke="#2e9e5b"/>
    <path d="M32 110H60" stroke="#d98f00"/><path d="M60 110H88" stroke="#2f7fe0"/>
    <path d="M40 122H60" stroke="#2e9e5b"/><path d="M60 122H80" stroke="#d9483b"/>
    <path d="M40 158H60" stroke="#2f7fe0"/><path d="M60 158H80" stroke="#d98f00"/>
    <path d="M32 170H60" stroke="#d9483b"/><path d="M60 170H88" stroke="#2e9e5b"/>
    <path d="M40 182H60" stroke="#d98f00"/><path d="M60 182H80" stroke="#2f7fe0"/>
    <path d="M36 214H60" stroke="#2e9e5b"/><path d="M60 214H84" stroke="#d9483b"/>
  </g>
  <g fill="none" stroke-width="5" stroke-linecap="round">
    <path d="M30 40C30 70 90 80 90 110S30 150 30 170S90 200 90 226" stroke="#4f66a8"/>
    <path d="M90 40C90 70 30 80 30 110S90 150 90 170S30 200 30 226" stroke="#8257a8"/>
  </g>
  <text x="60" y="243" text-anchor="middle" fill="#14213a" font-weight="700">double helix</text>

  <!-- a stretch untwisted: four pairs -->
  <g stroke="#4a4f5a" stroke-width="2.5" fill="none">
    <path d="M158 51L170 72L158 93L170 114L158 135L170 156L158 177L170 198"/>
    <path d="M310 72L322 93L310 114L322 135L310 156L322 177L310 198L322 219"/>
  </g>
  <g fill="#f0c84a" stroke="#8a6d10" stroke-width="1">
    <circle cx="158" cy="51" r="7"/><circle cx="158" cy="93" r="7"/><circle cx="158" cy="135" r="7"/><circle cx="158" cy="177" r="7"/>
    <circle cx="322" cy="93" r="7"/><circle cx="322" cy="135" r="7"/><circle cx="322" cy="177" r="7"/><circle cx="322" cy="219" r="7"/>
  </g>
  <g fill="#cfc7e6" stroke="#6a5f93" stroke-width="1">
    <path d="M170 61l10.5 7.6l-4 12.3h-13l-4-12.3z"/><path d="M170 103l10.5 7.6l-4 12.3h-13l-4-12.3z"/><path d="M170 145l10.5 7.6l-4 12.3h-13l-4-12.3z"/><path d="M170 187l10.5 7.6l-4 12.3h-13l-4-12.3z"/>
    <path d="M310 61l10.5 7.6l-4 12.3h-13l-4-12.3z"/><path d="M310 103l10.5 7.6l-4 12.3h-13l-4-12.3z"/><path d="M310 145l10.5 7.6l-4 12.3h-13l-4-12.3z"/><path d="M310 187l10.5 7.6l-4 12.3h-13l-4-12.3z"/>
  </g>
  <!-- the base pairs: A with T, C with G -->
  <rect x="183" y="61" width="56" height="22" rx="3" fill="#2e9e5b"/><rect x="241" y="61" width="56" height="22" rx="3" fill="#d9483b"/>
  <rect x="183" y="103" width="56" height="22" rx="3" fill="#d9483b"/><rect x="241" y="103" width="56" height="22" rx="3" fill="#2e9e5b"/>
  <rect x="183" y="145" width="56" height="22" rx="3" fill="#2f7fe0"/><rect x="241" y="145" width="56" height="22" rx="3" fill="#d98f00"/>
  <rect x="183" y="187" width="56" height="22" rx="3" fill="#d98f00"/><rect x="241" y="187" width="56" height="22" rx="3" fill="#2f7fe0"/>
  <g fill="#ffffff" font-weight="800" font-size="14" text-anchor="middle">
    <text x="211" y="77">A</text><text x="269" y="77">T</text>
    <text x="211" y="119">T</text><text x="269" y="119">A</text>
    <text x="211" y="161">C</text><text x="269" y="161">G</text>
    <text x="211" y="203">G</text><text x="269" y="203">C</text>
  </g>

  <!-- one nucleotide, and the names of its parts -->
  <rect x="147" y="125" width="95" height="45" rx="6" fill="none" stroke="#14213a" stroke-width="1.3" stroke-dasharray="4 3"/>
  <g fill="#14213a">
    <text x="141" y="145" text-anchor="end" font-weight="700" font-size="10">one</text>
    <text x="141" y="157" text-anchor="end" font-weight="700" font-size="10">nucleotide</text>
    <text x="176" y="40">phosphate group</text>
    <text x="151" y="76" text-anchor="end">sugar</text>
    <text x="240" y="56" text-anchor="middle">bases</text>
  </g>
  <path d="M166 46L173 41" stroke="#14213a" stroke-width="1" fill="none"/>
  <path d="M153 72H158" stroke="#14213a" stroke-width="1" fill="none"/>

  <text x="240" y="241" text-anchor="middle" fill="#14213a" font-weight="700">A pairs with T. C pairs with G.</text>
  <text x="180" y="255" text-anchor="middle" fill="#5b6577" font-size="10.5">A gene is a sequence of nucleotides that codes for a polypeptide.</text>
</svg>
`,"../stations/diagrams/body-enzymes.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="enz-t enz-d" font-family="inherit" font-size="11">
  <title id="enz-t">How an enzyme works, and how temperature changes its rate</title>
  <desc id="enz-d">Top: the lock and key hypothesis in three steps. A starch molecule, the substrate, has a shape complementary to the active site of amylase. It fits the active site and forms an enzyme-substrate complex. The products, maltose, leave, and the enzyme is unchanged. Bottom: a graph of the rate of reaction against temperature for the model amylase. The rate rises to a peak at the optimum temperature, 37 degrees Celsius, then falls to zero by 60 degrees Celsius as the enzyme is denatured.</desc>
  <defs>
    <marker id="enz-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>

  <!-- the lock and key hypothesis -->
  <text x="168" y="14" text-anchor="middle" fill="#14213a" font-weight="700" font-size="13">Lock and key hypothesis</text>
  <g transform="translate(26 62)">
    <path d="M0 0h18a12 12 0 0 0 24 0h18v26q0 8-8 8h-44q-8 0-8-8z" fill="#2f9aa8"/>
    <g transform="translate(0 -18)" fill="#e3b93f"><rect x="8" y="-12" width="44" height="12" rx="3"/><path d="M19 0a11 11 0 0 0 22 0z"/></g>
    <text x="30" y="26" text-anchor="middle" fill="#ffffff" font-weight="700">amylase</text>
    <text x="30" y="-36" text-anchor="middle" fill="#14213a">starch (substrate)</text>
    <text x="72" y="-2" fill="#14213a" font-size="10">active</text>
    <text x="72" y="9" fill="#14213a" font-size="10">site</text>
    <path d="M70 -1L45 4" stroke="#14213a" stroke-width="1" marker-end="url(#enz-a)"/>
  </g>
  <path d="M112 74H138" stroke="#14213a" stroke-width="1.4" marker-end="url(#enz-a)"/>
  <g transform="translate(150 62)">
    <path d="M0 0h18a12 12 0 0 0 24 0h18v26q0 8-8 8h-44q-8 0-8-8z" fill="#2f9aa8"/>
    <g fill="#e3b93f"><rect x="8" y="-12" width="44" height="12" rx="3"/><path d="M19 0a11 11 0 0 0 22 0z"/></g>
    <text x="30" y="-22" text-anchor="middle" fill="#14213a">enzyme-substrate</text>
    <text x="30" y="48" text-anchor="middle" fill="#14213a">complex</text>
  </g>
  <path d="M222 74H248" stroke="#14213a" stroke-width="1.4" marker-end="url(#enz-a)"/>
  <g transform="translate(262 62)">
    <path d="M0 0h18a12 12 0 0 0 24 0h18v26q0 8-8 8h-44q-8 0-8-8z" fill="#2f9aa8"/>
    <g fill="#e3b93f">
      <g transform="translate(-9 -22)"><rect x="8" y="-12" width="21" height="12" rx="3"/><path d="M19 0a11 11 0 0 0 11 11v-11z"/></g>
      <g transform="translate(9 -22)"><rect x="31" y="-12" width="21" height="12" rx="3"/><path d="M30 0v11a11 11 0 0 0 11 -11z"/></g>
    </g>
    <text x="30" y="-40" text-anchor="middle" fill="#14213a">products (maltose)</text>
    <text x="30" y="26" text-anchor="middle" fill="#ffffff" font-weight="700">amylase</text>
    <text x="30" y="48" text-anchor="middle" fill="#14213a">unchanged</text>
  </g>

  <!-- rate of reaction against temperature: the model's curve -->
  <line x1="40" y1="240" x2="330" y2="240" stroke="#14213a" stroke-width="1.2"/>
  <line x1="40" y1="240" x2="40" y2="138" stroke="#14213a" stroke-width="1.2"/>
  <path d="M40 233.7L57.5 231L92.5 221.5L127.5 202L145 185.6L169.5 150L197.5 181.3L250 240L320 240" fill="none" stroke="#b5382d" stroke-width="2.2" stroke-linejoin="round"/>
  <line x1="169.5" y1="150" x2="169.5" y2="240" stroke="#7a6a58" stroke-width="1" stroke-dasharray="3 3"/>
  <g fill="#14213a" text-anchor="middle" font-size="10">
    <text x="40" y="252">0</text><text x="110" y="252">20</text><text x="169.5" y="252">37</text><text x="250" y="252">60</text><text x="320" y="252">80</text>
  </g>
  <text x="296" y="230" text-anchor="middle" fill="#14213a" font-size="10">temperature / °C</text>
  <text x="46" y="134" fill="#14213a" font-size="10">rate of reaction</text>
  <text x="169.5" y="144" text-anchor="middle" fill="#b5382d" font-weight="700">optimum temperature</text>
  <text x="84" y="188" text-anchor="middle" fill="#14213a" font-size="10">slow in the cold:</text>
  <text x="84" y="199" text-anchor="middle" fill="#14213a" font-size="10">enzyme less active</text>
  <text x="286" y="172" text-anchor="middle" fill="#14213a" font-size="10">enzyme denatured:</text>
  <text x="286" y="183" text-anchor="middle" fill="#14213a" font-size="10">active site changes shape</text>
  <text x="286" y="194" text-anchor="middle" fill="#14213a" font-size="10">(a model curve)</text>
</svg>
`,"../stations/diagrams/body-exercise.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="exe-t exe-d" font-family="inherit" font-size="11">
  <title id="exe-t">Pulse rate during and after gentle exercise and a sprint</title>
  <desc id="exe-d">A graph of the model pulse rate against time. In gentle exercise the pulse rises from the resting 72 beats per minute to 120 and stays there; after the exercise stops it falls back to 72 in 2 minutes. In a sprint the pulse rises to 168 beats per minute, the muscles also respire anaerobically and lactic acid builds up until they are fatigued; after the sprint stops the pulse takes 6 minutes to fall back to 72, while extra oxygen removes the lactic acid: the oxygen debt. Below are the word equations for aerobic respiration and for anaerobic respiration in muscles.</desc>

  <!-- axes: 20 px for each minute, 1 px for each beat per minute above 60 -->
  <line x1="44" y1="170" x2="340" y2="170" stroke="#14213a" stroke-width="1.2"/>
  <line x1="44" y1="170" x2="44" y2="28" stroke="#14213a" stroke-width="1.2"/>
  <g stroke="#b9b2a4" stroke-width="1" stroke-dasharray="3 3">
    <line x1="44" y1="158" x2="340" y2="158"/><line x1="44" y1="110" x2="340" y2="110"/><line x1="44" y1="62" x2="340" y2="62"/>
  </g>
  <g fill="#14213a" text-anchor="end" font-size="10"><text x="40" y="161">72</text><text x="40" y="113">120</text><text x="40" y="65">168</text></g>
  <text x="48" y="24" fill="#14213a" font-size="10">pulse rate / beats per minute</text>
  <g fill="#14213a" text-anchor="middle" font-size="10">
    <text x="44" y="182">0</text><text x="84" y="182">2</text><text x="124" y="182">4</text><text x="164" y="182">6</text><text x="204" y="182">8</text><text x="244" y="182">10</text><text x="284" y="182">12</text><text x="324" y="182">14</text>
  </g>
  <text x="340" y="194" text-anchor="end" fill="#14213a" font-size="10">time / min (model values)</text>

  <!-- gentle exercise: 2 min, then 2 min of recovery -->
  <rect x="54" y="30" width="40" height="140" fill="#2f9e62" opacity="0.12"/>
  <path d="M44 158H54L64 110H94L134 158H154" fill="none" stroke="#2f7d4f" stroke-width="2.2" stroke-linejoin="round"/>
  <text x="74" y="42" text-anchor="middle" fill="#2f7d4f" font-weight="700">gentle</text>
  <text x="116" y="102" text-anchor="middle" fill="#2f7d4f" font-size="10">back in 2 min</text>

  <!-- a sprint to fatigue: 1.5 min, then 6 min of recovery -->
  <rect x="154" y="30" width="30" height="140" fill="#b5382d" opacity="0.12"/>
  <path d="M154 158L174 62H184L304 158H340" fill="none" stroke="#b5382d" stroke-width="2.2" stroke-linejoin="round"/>
  <text x="169" y="42" text-anchor="middle" fill="#b5382d" font-weight="700">sprint</text>
  <text x="286" y="84" text-anchor="middle" fill="#b5382d" font-size="10">back in 6 min:</text>
  <text x="286" y="95" text-anchor="middle" fill="#b5382d" font-size="10">oxygen debt repaid</text>

  <!-- the two kinds of respiration -->
  <text x="14" y="214" fill="#2f7d4f" font-weight="700">Aerobic respiration</text>
  <text x="14" y="227" fill="#14213a">glucose + oxygen → carbon dioxide + water (large amount of energy)</text>
  <text x="14" y="244" fill="#b5382d" font-weight="700">Anaerobic respiration in muscles</text>
  <text x="14" y="257" fill="#14213a">glucose → lactic acid (small amount of energy released)</text>
</svg>
`,"../stations/diagrams/body-eye.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 252" role="img" aria-labelledby="eye-t eye-d" font-family="inherit" font-size="10.5">
  <title id="eye-t">The eye focused on something far away and on something near</title>
  <desc id="eye-d">Two eyes cut open from front to back. In the upper one the ciliary muscles are relaxed, the suspensory ligaments are taut and the lens is thin: a tree far away is in focus. In the lower one the ciliary muscles are contracted, the ligaments are slack and the lens is thick and more convex: a book close by is in focus. In both, light bends most at the cornea and a smaller, upside down image forms on the retina. Labels name the cornea, iris, pupil, lens, retina, fovea, blind spot and optic nerve.</desc>
  <defs><marker id="eye-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker></defs>
  <path d="M238.8 81.1L249.0 85.7Q266 95 280 96" fill="none" stroke="#e3bb3d" stroke-width="8"/><circle cx="196" cy="62" r="49.6" fill="#fbeee7"/><path d="M150.8 37.1A51.6 51.6 0 1 1 150.8 86.9" fill="none" stroke="#8d8674" stroke-width="4"/><path d="M167.1 25.1A46.9 46.9 0 1 1 167.1 98.9" fill="none" stroke="#e8894a" stroke-width="3"/><path d="M150.8 37.1A33.5 33.5 0 0 0 150.8 86.9z" fill="#dff1f8"/><path d="M150.8 37.1A33.5 33.5 0 0 0 150.8 86.9" fill="none" stroke="#3f9cc9" stroke-width="3"/><ellipse cx="164.2" cy="30.2" rx="4.2" ry="4.4" fill="#c23a35"/><path d="M161.2 42.4L162.4 33.6" stroke="#3d5a80" stroke-width="1.1"/><path d="M164.2 42.4L164.2 33.6" stroke="#3d5a80" stroke-width="1.1"/><path d="M167.2 42.4L166.0 33.6" stroke="#3d5a80" stroke-width="1.1"/><path d="M154.7 51.7L156.2 34.9" stroke="#9a6433" stroke-width="3" stroke-linecap="round"/><ellipse cx="164.2" cy="93.8" rx="4.2" ry="4.4" fill="#c23a35"/><path d="M161.2 81.6L162.4 90.4" stroke="#3d5a80" stroke-width="1.1"/><path d="M164.2 81.6L164.2 90.4" stroke="#3d5a80" stroke-width="1.1"/><path d="M167.2 81.6L166.0 90.4" stroke="#3d5a80" stroke-width="1.1"/><path d="M154.7 72.3L156.2 89.1" stroke="#9a6433" stroke-width="3" stroke-linecap="round"/><ellipse cx="164.2" cy="62" rx="7.1" ry="20.6" fill="#a9dcf2" stroke="#3f7fa5" stroke-width="1"/><path d="M49.8 47.8L139.8 64.9L164.2 66.6L242.1 70.6" fill="none" stroke="#e07a00" stroke-width="1.1"/><path d="M49.8 47.8L139.9 58.4L164.2 61.3L242.1 70.6" fill="none" stroke="#e07a00" stroke-width="1.1"/><path d="M49.8 47.8L141.2 52.0L164.2 56.1L242.1 70.6" fill="none" stroke="#e07a00" stroke-width="1.1"/><path d="M49.8 76.2L141.2 72.0L164.2 67.9L242.1 53.4" fill="none" stroke="#1f5fd0" stroke-width="1.1"/><path d="M49.8 76.2L139.9 65.6L164.2 62.7L242.1 53.4" fill="none" stroke="#1f5fd0" stroke-width="1.1"/><path d="M49.8 76.2L139.8 59.1L164.2 57.4L242.1 53.4" fill="none" stroke="#1f5fd0" stroke-width="1.1"/><path d="M237.1 53.4V69.6" stroke="#14213a" stroke-width="1.6" marker-end="url(#eye-a)"/><circle cx="242.9" cy="62" r="2" fill="#b8402c"/><g><path d="M49.8 77V62" stroke="#7a5230" stroke-width="3"/><circle cx="49.8" cy="54" r="7" fill="#3f8f3a"/><circle cx="45.3" cy="61" r="5.5" fill="#3f8f3a"/><circle cx="54.3" cy="61" r="5.5" fill="#3f8f3a"/></g>
  <path d="M238.8 207.1L249.0 211.7Q266 221 280 222" fill="none" stroke="#e3bb3d" stroke-width="8"/><circle cx="196" cy="188" r="49.6" fill="#fbeee7"/><path d="M150.8 163.1A51.6 51.6 0 1 1 150.8 212.9" fill="none" stroke="#8d8674" stroke-width="4"/><path d="M167.1 151.1A46.9 46.9 0 1 1 167.1 224.9" fill="none" stroke="#e8894a" stroke-width="3"/><path d="M150.8 163.1A33.5 33.5 0 0 0 150.8 212.9z" fill="#dff1f8"/><path d="M150.8 163.1A33.5 33.5 0 0 0 150.8 212.9" fill="none" stroke="#3f9cc9" stroke-width="3"/><ellipse cx="164.2" cy="159.4" rx="5.4" ry="7.7" fill="#c23a35"/><path d="M161.2 170.9Q157.8 168.5 162.4 166.1" fill="none" stroke="#3d5a80" stroke-width="1.1"/><path d="M164.2 170.9Q168.2 168.5 164.2 166.1" fill="none" stroke="#3d5a80" stroke-width="1.1"/><path d="M167.2 170.9Q170.6 168.5 166.0 166.1" fill="none" stroke="#3d5a80" stroke-width="1.1"/><path d="M152.6 177.7L154.1 160.9" stroke="#9a6433" stroke-width="3" stroke-linecap="round"/><ellipse cx="164.2" cy="216.6" rx="5.4" ry="7.7" fill="#c23a35"/><path d="M161.2 205.1Q157.8 207.5 162.4 209.9" fill="none" stroke="#3d5a80" stroke-width="1.1"/><path d="M164.2 205.1Q168.2 207.5 164.2 209.9" fill="none" stroke="#3d5a80" stroke-width="1.1"/><path d="M167.2 205.1Q170.6 207.5 166.0 209.9" fill="none" stroke="#3d5a80" stroke-width="1.1"/><path d="M152.6 198.3L154.1 215.1" stroke="#9a6433" stroke-width="3" stroke-linecap="round"/><ellipse cx="164.2" cy="188" rx="11.2" ry="18.1" fill="#a9dcf2" stroke="#3f7fa5" stroke-width="1"/><path d="M95.0 174.7L139.7 189.1L164.2 192.8L241.1 200.7" fill="none" stroke="#e07a00" stroke-width="1.1"/><path d="M95.0 174.7L140.1 182.6L164.2 187.0L241.1 200.7" fill="none" stroke="#e07a00" stroke-width="1.1"/><path d="M95.0 174.7L141.8 176.2L164.2 181.2L241.1 200.7" fill="none" stroke="#e07a00" stroke-width="1.1"/><path d="M95.0 201.3L141.8 199.8L164.2 194.8L241.1 175.3" fill="none" stroke="#1f5fd0" stroke-width="1.1"/><path d="M95.0 201.3L140.1 193.4L164.2 189.0L241.1 175.3" fill="none" stroke="#1f5fd0" stroke-width="1.1"/><path d="M95.0 201.3L139.7 186.9L164.2 183.2L241.1 175.3" fill="none" stroke="#1f5fd0" stroke-width="1.1"/><path d="M236.1 175.3V199.7" stroke="#14213a" stroke-width="1.6" marker-end="url(#eye-a)"/><circle cx="242.9" cy="188" r="2" fill="#b8402c"/><path d="M92.0 174.7h5V201.3h-5z" fill="#22539b"/>
  <g stroke="#14213a" stroke-width="0.8" fill="none">
    <path d="M104 22L144 42M104 104L153.5 84M104 118L152 72M254 18L229 26M262 62L245 62M262 82L241 82"/>
    <path d="M102 148L161 159M62 226L163 208M254 144L171 180"/>
  </g>
  <g fill="#14213a">
    <text x="4" y="14" font-weight="700" font-size="11.5">Far away</text>
    <text x="66" y="26" font-weight="700">cornea</text>
    <text x="80" y="106" font-weight="700">iris</text><text x="70" y="121" font-weight="700">pupil</text>
    <text x="257" y="20" font-weight="700">retina</text>
    <text x="265" y="65" font-weight="700">fovea</text><text x="265" y="84" font-weight="700">blind spot</text>
    <text x="284" y="100" font-weight="700">optic nerve</text>
    <text x="265" y="36">muscles relaxed,</text><text x="265" y="48">ligaments taut</text>
    <text x="4" y="142" font-weight="700" font-size="11.5">Near</text>
    <text x="30" y="151" font-weight="700">ciliary muscle</text>
    <text x="4" y="224" font-weight="700">suspensory</text><text x="4" y="236" font-weight="700">ligaments</text>
    <text x="257" y="146" font-weight="700">lens</text><text x="281" y="146">thick, convex</text>
    <text x="265" y="172">muscles contracted,</text><text x="265" y="184">ligaments slack</text>
    <text x="265" y="198">image upside down</text>
  </g>
</svg>
`,"../stations/diagrams/body-floss.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 242" role="img" aria-labelledby="bfflo-title bfflo-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="bfflo-title">The five surfaces of a tooth</title>
  <desc id="bfflo-desc">Left, three teeth from above. The brush reaches the outer side, the inner side and the top of the middle one. The two sides that face its neighbours are pink: only floss or a small brush gets there. Right, two teeth from the front with floss in the gap, curved round one tooth and moved up and down to just under the edge of the gum.</desc>
  <text x="84" y="16" font-weight="700" text-anchor="middle">From above: five surfaces</text>
  <text x="272" y="16" font-weight="700" text-anchor="middle">From the front</text>
  <clipPath id="bfl-c"><rect x="4" y="40" width="160" height="130"/></clipPath><g clip-path="url(#bfl-c)">
  <rect x="-6" y="62" width="58" height="76" fill="#fbfaf3" stroke="#14213a" stroke-width="1.6" rx="16"/>
  <rect x="9" y="80" width="28" height="40" fill="#efeee2" stroke="#c9c6b2" stroke-width="1" rx="8"/>
  <rect x="116" y="62" width="58" height="76" fill="#fbfaf3" stroke="#14213a" stroke-width="1.6" rx="16"/>
  <rect x="131" y="80" width="28" height="40" fill="#efeee2" stroke="#c9c6b2" stroke-width="1" rx="8"/>
  <rect x="55" y="62" width="58" height="76" fill="#fbfaf3" stroke="#14213a" stroke-width="1.6" rx="16"/>
  <path d="M69 66 L99 66" fill="none" stroke="#1d8a4f" stroke-width="7" stroke-linecap="round"/>
  <path d="M69 134 L99 134" fill="none" stroke="#1d8a4f" stroke-width="7" stroke-linecap="round"/>
  <rect x="70" y="80" width="28" height="40" fill="#8fd3b0" stroke="#1d8a4f" stroke-width="1.2" rx="8"/>
  <path d="M58 78 L58 122" fill="none" stroke="#d6477a" stroke-width="7" stroke-linecap="round"/>
  <path d="M110 78 L110 122" fill="none" stroke="#d6477a" stroke-width="7" stroke-linecap="round"/>
  </g>
  <text x="84" y="56" fill="#1d8a4f" font-weight="700" text-anchor="middle">outer side</text>
  <text x="84" y="154" fill="#1d8a4f" font-weight="700" text-anchor="middle">inner side</text>
  <text x="84" y="104" fill="#14213a" font-weight="700" text-anchor="middle">top</text>
  <path d="M56 116 L40 176" fill="none" stroke="#d6477a" stroke-width="1.2"/>
  <path d="M112 116 L128 176" fill="none" stroke="#d6477a" stroke-width="1.2"/>
  <text x="84" y="190" fill="#b02c5e" font-weight="700" text-anchor="middle">two sides in the gaps</text>
  <circle cx="10" cy="212" r="5" fill="#1d8a4f"/>
  <text x="20" y="216">the brush gets there</text>
  <circle cx="10" cy="230" r="5" fill="#d6477a"/>
  <text x="20" y="234">only floss or a small brush</text>
  <path d="M190 196 L190 150 Q206 126 236 146 Q262 150 272 124 Q282 150 308 146 Q338 126 356 150 L356 196 z" fill="#f2a3a0" stroke="#b5382d" stroke-width="1.5"/>
  <path d="M203 150 L200 88 Q201 60 217 58 L253 58 Q269 60 270 88 L267 150 z" fill="#fbfaf3" stroke="#14213a" stroke-width="1.8"/>
  <path d="M277 150 L274 88 Q275 60 291 58 L327 58 Q343 60 344 88 L341 150 z" fill="#fbfaf3" stroke="#14213a" stroke-width="1.8"/>
  <path d="M190 196 L190 150 Q212 138 236 150 Q262 152 271.500 128 Q281 152 308 150 Q332 138 356 150 L356 196 z" fill="#f2a3a0" stroke="#b5382d" stroke-width="1.5"/>
  <path d="M266 92 Q265 114 266 130 M278 92 Q279 114 277 130" fill="none" stroke="#d6477a" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M226 34 Q268 44 271 70 Q271 92 270 126 " fill="none" stroke="#0b6f8c" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M290 72 L290 105" fill="none" stroke="#0b6f8c" stroke-width="1.8"/><path d="M290 112 L286.1 105 L293.9 105 z" fill="#0b6f8c"/>
  <path d="M290 112 L290 79" fill="none" stroke="#0b6f8c" stroke-width="1.8"/><path d="M290 72 L293.9 79 L286.1 79 z" fill="#0b6f8c"/>
  <text x="196" y="44" fill="#0b6f8c" font-weight="700">floss</text>
  <text x="272" y="190" text-anchor="middle">gum</text>
  <text x="272" y="216" text-anchor="middle" font-size="11">curve it round one tooth, slide it</text>
  <text x="272" y="230" text-anchor="middle" font-size="11">up and down, then the neighbour</text>
</svg>
`,"../stations/diagrams/body-fluoride.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 312" role="img" aria-labelledby="bfflu-title bfflu-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="bfflu-title">How fluoride protects enamel</title>
  <desc id="bfflu-desc">A graph of the pH on a tooth after a sweet drink. It falls from about 7 to 5 and comes back in about half an hour. While it is below 5.5, plain enamel dissolves. It does not reach 4.5, where enamel with fluoride would dissolve. Below: in the crystal surface fluoride ions take the places of hydroxide ions, and hydroxyapatite becomes fluorapatite.</desc>
  <path d="M44 20 L44 146 L350 146" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M120.6 86 L120.6 86.1 L121.8 89.1 L123 91.9 L124.2 94.5 L125.4 97 L126.6 99.2 L127.8 101.1 L129 102.7 L130.2 104.1 L131.4 105.1 L132.6 105.7 L133.8 106 L135 106 L136.2 106 L137.4 106 L138.6 106 L139.8 106 L141 106 L142.2 106 L143.4 106 L144.6 106 L145.8 106 L147 106 L148.2 106 L149.4 106 L150.6 106 L151.8 106 L153 106 L154.2 105.8 L155.4 104.5 L156.6 103.3 L157.8 102.1 L159 100.9 L160.2 99.7 L161.4 98.5 L162.6 97.3 L163.8 96.1 L165 95 L166.2 93.8 L167.4 92.7 L168.6 91.6 L169.8 90.5 L171 89.4 L172.2 88.3 L173.4 87.2 L174.6 86.1 L174.7 86 z" fill="#f3b8a2"/>
  <path d="M44 86.0 L350 86.0" fill="none" stroke="#b5451b" stroke-width="1.5" stroke-dasharray="6 4"/>
  <path d="M44 126.0 L350 126.0" fill="none" stroke="#1d8a4f" stroke-width="1.5" stroke-dasharray="6 4"/>
  <path d="M44 30 L46.5 30 L49 30 L51.5 30 L54 30 L56.5 30 L59 30 L61.5 30 L64 30 L66.5 30 L69 30 L71.5 30 L74 30 L76.5 30 L79 30 L81.5 30 L84 30 L86.5 30 L89 30 L91.5 30 L94 30 L96.5 30.9 L99 33.3 L101.5 37 L104 41.9 L106.5 47.6 L109 54 L111.5 60.9 L114 68 L116.5 75.1 L119 82 L121.5 88.4 L124 94.1 L126.5 99 L129 102.7 L131.5 105.1 L134 106 L136.5 106 L139 106 L141.5 106 L144 106 L146.5 106 L149 106 L151.5 106 L154 106 L156.5 103.4 L159 100.9 L161.5 98.4 L164 95.9 L166.5 93.5 L169 91.2 L171.5 88.9 L174 86.7 L176.5 84.5 L179 82.3 L181.5 80.2 L184 78.1 L186.5 76.1 L189 74.2 L191.5 72.2 L194 70.4 L196.5 68.5 L199 66.8 L201.5 65 L204 63.3 L206.5 61.7 L209 60.1 L211.5 58.5 L214 57 L216.5 55.6 L219 54.1 L221.5 52.8 L224 51.4 L226.5 50.1 L229 48.9 L231.5 47.7 L234 46.5 L236.5 45.4 L239 44.4 L241.5 43.3 L244 42.3 L246.5 41.4 L249 40.5 L251.5 39.6 L254 38.8 L256.5 38 L259 37.3 L261.5 36.5 L264 35.9 L266.5 35.3 L269 34.7 L271.5 34.1 L274 33.6 L276.5 33.1 L279 32.7 L281.5 32.3 L284 31.9 L286.5 31.6 L289 31.3 L291.5 31 L294 30.8 L296.5 30.6 L299 30.4 L301.5 30.3 L304 30.2 L306.5 30.1 L309 30 L311.5 30 L314 30 L316.5 30 L319 30 L321.5 30 L324 30 L326.5 30 L329 30 L331.5 30 L334 30 L336.5 30 L339 30 L341.5 30 L344 30" fill="none" stroke="#0b6f8c" stroke-width="2.5"/>
  <text x="38" y="150" text-anchor="end">4</text>
  <text x="38" y="110" text-anchor="end">5</text>
  <text x="38" y="70" text-anchor="end">6</text>
  <text x="38" y="30" text-anchor="end">7</text>
  <text x="4" y="10">pH on the tooth</text>
  <text x="350" y="176" text-anchor="end">minutes</text>
  <text x="44" y="161" text-anchor="middle">0</text>
  <text x="94" y="161" text-anchor="middle">10</text>
  <text x="144" y="161" text-anchor="middle">20</text>
  <text x="194" y="161" text-anchor="middle">30</text>
  <text x="244" y="161" text-anchor="middle">40</text>
  <text x="294" y="161" text-anchor="middle">50</text>
  <text x="344" y="161" text-anchor="middle">60</text>
  <text x="350" y="99" fill="#b5451b" text-anchor="end" font-size="11">below 5.5: plain enamel dissolves</text>
  <text x="350" y="139" fill="#1d8a4f" text-anchor="end" font-size="11">below 4.5: enamel with fluoride dissolves too</text>
  <path d="M106.0 18 L97.0 27" fill="none" stroke="#5b6577" stroke-width="1"/>
  <text x="109" y="20">a sweet drink</text>
  <text x="4" y="204" font-weight="700">In the surface of a crystal</text>
  <rect x="4" y="216" width="144" height="52" fill="#f4f8fb" stroke="#c9d3de" stroke-width="1" rx="6"/>
  <circle cx="19" cy="230" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="19" cy="253" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="42" cy="230" r="9" fill="#f0c26a" stroke="#14213a" stroke-width="1"/>
  <circle cx="42" cy="253" r="6.5" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="65" cy="230" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="65" cy="253" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="88" cy="230" r="9" fill="#f0c26a" stroke="#14213a" stroke-width="1"/>
  <circle cx="88" cy="253" r="6.5" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="111" cy="230" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="111" cy="253" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="134" cy="230" r="9" fill="#f0c26a" stroke="#14213a" stroke-width="1"/>
  <circle cx="134" cy="253" r="6.5" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <rect x="212" y="216" width="144" height="52" fill="#f4f8fb" stroke="#c9d3de" stroke-width="1" rx="6"/>
  <circle cx="227" cy="230" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="227" cy="253" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="250" cy="230" r="9" fill="#f0c26a" stroke="#14213a" stroke-width="1"/>
  <circle cx="250" cy="253" r="6.5" fill="#2f9e6b" stroke="#14213a" stroke-width="1"/>
  <circle cx="273" cy="230" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="273" cy="253" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="296" cy="230" r="9" fill="#f0c26a" stroke="#14213a" stroke-width="1"/>
  <circle cx="296" cy="253" r="6.5" fill="#2f9e6b" stroke="#14213a" stroke-width="1"/>
  <circle cx="319" cy="230" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="319" cy="253" r="8" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <circle cx="342" cy="230" r="9" fill="#f0c26a" stroke="#14213a" stroke-width="1"/>
  <circle cx="342" cy="253" r="6.5" fill="#2f9e6b" stroke="#14213a" stroke-width="1"/>
  <path d="M156 242 L195 242" fill="none" stroke="#14213a" stroke-width="2.5"/><path d="M204 242 L195 246.9 L195 237.1 z" fill="#14213a"/>
  <text x="180" y="234" fill="#1d8a4f" font-weight="700" text-anchor="middle">F⁻</text>
  <text x="76" y="284" text-anchor="middle">hydroxyapatite</text>
  <text x="284" y="284" text-anchor="middle">fluorapatite</text>
  <circle cx="10" cy="300" r="6" fill="#7fb4e6" stroke="#14213a" stroke-width="1"/>
  <text x="21" y="304">Ca²⁺</text>
  <circle cx="78" cy="300" r="6" fill="#f0c26a" stroke="#14213a" stroke-width="1"/>
  <text x="89" y="304">PO₄³⁻</text>
  <circle cx="156" cy="300" r="6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <text x="167" y="304">OH⁻</text>
  <circle cx="224" cy="300" r="6" fill="#2f9e6b" stroke="#14213a" stroke-width="1"/>
  <text x="235" y="304">F⁻</text>
</svg>
`,"../stations/diagrams/body-heart.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 278" role="img" aria-labelledby="heart-t heart-d" font-family="inherit" font-size="11">
  <title id="heart-t">Double circulation: blood passes through the heart twice in one complete circuit</title>
  <desc id="heart-d">A plan of the heart seen from the front, so its right side is on the left of the picture. Deoxygenated blood, drawn blue, comes from the rest of the body through the venae cavae into the right atrium, passes down through a valve into the right ventricle and is pumped up through the pulmonary artery to the lungs. Oxygenated blood, drawn red, returns from the lungs through the pulmonary veins to the left atrium, passes down through a valve into the left ventricle and is pumped through the aorta to the rest of the body. The septum separates the right side from the left side. The wall of the left ventricle is drawn thicker than the wall of the right ventricle.</desc>
  <defs>
    <marker id="heart-b" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f5fb5"/></marker>
    <marker id="heart-r" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5382d"/></marker>
    <linearGradient id="heart-lungs" gradientUnits="userSpaceOnUse" x1="150" x2="210" y1="0" y2="0"><stop offset="0" stop-color="#8fb0ea"/><stop offset="1" stop-color="#ec9a8f"/></linearGradient>
  </defs>

  <text x="180" y="13" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">Through the heart twice in one circuit</text>

  <!-- the lungs and the rest of the body -->
  <ellipse cx="154.8" cy="55.2" rx="24" ry="19" fill="#fae3e6" stroke="#8a3a4a" stroke-width="1"/>
  <ellipse cx="205.2" cy="55.2" rx="24" ry="19" fill="#fae3e6" stroke="#8a3a4a" stroke-width="1"/>
  <text x="180" y="31" text-anchor="middle" fill="#8a3a4a" font-weight="700">lungs</text>
  <rect x="124.8" y="223" width="110.4" height="30" rx="8" fill="#efe5d6" stroke="#6a5a3a" stroke-width="1"/>

  <!-- vessels: blue carries deoxygenated blood, red carries oxygenated blood -->
  <g fill="none" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
    <path d="M124.8 238H50.4V112.8H112.8" stroke="#8fb0ea"/>
    <path d="M171 151V79.2H132V55.2H150" stroke="#8fb0ea"/>
    <path d="M210 55.2H276V112.8H247.2" stroke="#ec9a8f"/>
    <path d="M189 151V79.2H266a10 10 0 0 1 20 0H309.6V238H235.2" stroke="#ec9a8f"/>
    <path d="M150 55.2H210" stroke="url(#heart-lungs)"/>
  </g>
  <text x="180" y="242" text-anchor="middle" fill="#3d3423" font-weight="700">rest of the body</text>

  <!-- the heart: muscle, then the four chambers -->
  <rect x="105.6" y="86.4" width="153.6" height="115.2" rx="14" fill="#d87a70" stroke="#7a2f2a" stroke-width="1.2"/>
  <rect x="112.8" y="93.6" width="48" height="38.4" rx="6" fill="#cfe0fa"/>
  <rect x="112.8" y="146.4" width="60" height="45.6" rx="6" fill="#cfe0fa"/>
  <rect x="199.2" y="93.6" width="48" height="38.4" rx="6" fill="#fbd5cf"/>
  <rect x="186" y="146.4" width="54" height="40.8" rx="6" fill="#fbd5cf"/>
  <!-- the openings between the atria and the ventricles, and the feet of the two arteries -->
  <rect x="124.8" y="129" width="24" height="20" fill="#cfe0fa"/>
  <rect x="211.2" y="129" width="24" height="20" fill="#fbd5cf"/>
  <rect x="166.5" y="80" width="9" height="72" fill="#cfe0fa"/>
  <rect x="184.5" y="80" width="9" height="72" fill="#fbd5cf"/>
  <rect x="50" y="108.3" width="66" height="9" fill="#cfe0fa"/>
  <rect x="244" y="108.3" width="32" height="9" fill="#fbd5cf"/>
  <!-- valves: they let blood through one way only -->
  <g fill="none" stroke="#6d2a2a" stroke-width="1.6" stroke-linecap="round">
    <path d="M124.8 137l9 7M148.8 137l-9 7M211.2 137l9 7M235.2 137l-9 7"/>
    <path d="M166.5 142l3.6 -6M175.5 142l-3.6 -6M184.5 142l3.6 -6M193.5 142l-3.6 -6"/>
  </g>

  <!-- which way the blood flows -->
  <g fill="none" stroke-width="1.6">
    <path d="M50.4 190V160" stroke="#2f5fb5" marker-end="url(#heart-b)"/>
    <path d="M70 112.8H96" stroke="#2f5fb5" marker-end="url(#heart-b)"/>
    <path d="M136.8 126V142" stroke="#2f5fb5" marker-end="url(#heart-b)"/>
    <path d="M171 124V100" stroke="#2f5fb5" marker-end="url(#heart-b)"/>
    <path d="M132 74V62" stroke="#2f5fb5" marker-end="url(#heart-b)"/>
    <path d="M100 238H80" stroke="#2f5fb5" marker-end="url(#heart-b)"/>
    <path d="M232 55.2H258" stroke="#b5382d" marker-end="url(#heart-r)"/>
    <path d="M276 76V98" stroke="#b5382d" marker-end="url(#heart-r)"/>
    <path d="M223.2 126V142" stroke="#b5382d" marker-end="url(#heart-r)"/>
    <path d="M189 124V100" stroke="#b5382d" marker-end="url(#heart-r)"/>
    <path d="M222 79.2H248" stroke="#b5382d" marker-end="url(#heart-r)"/>
    <path d="M309.6 140V172" stroke="#b5382d" marker-end="url(#heart-r)"/>
    <path d="M284 238H262" stroke="#b5382d" marker-end="url(#heart-r)"/>
  </g>

  <!-- names -->
  <g fill="#14213a" text-anchor="middle" font-size="10">
    <text x="136.8" y="106">right</text><text x="136.8" y="117">atrium</text>
    <text x="223.2" y="106">left</text><text x="223.2" y="117">atrium</text>
    <text x="142.8" y="168">right</text><text x="142.8" y="179">ventricle</text>
    <text x="213" y="166">left</text><text x="213" y="177">ventricle</text>
  </g>
  <path d="M180 202V208" stroke="#7a2f2a" stroke-width="1"/>
  <text x="180" y="218" text-anchor="middle" fill="#7a2f2a" font-size="10">septum</text>
  <text x="126" y="72" text-anchor="end" fill="#2f5fb5" font-weight="700">pulmonary artery</text>
  <text x="356" y="48" text-anchor="end" fill="#b5382d" font-weight="700">pulmonary veins</text>
  <text x="317" y="130" fill="#b5382d" font-weight="700">aorta</text>
  <text x="44" y="208" fill="#2f5fb5" font-weight="700" transform="rotate(-90 44 208)">venae cavae</text>
  <text x="60" y="132" fill="#2f5fb5" font-size="10">from the</text><text x="60" y="143" fill="#2f5fb5" font-size="10">body</text>
  <text x="296" y="218" text-anchor="end" fill="#b5382d" font-size="10">thicker wall</text>
  <path d="M250 196L262 210" stroke="#7a2f2a" stroke-width="1" fill="none"/>

  <!-- key -->
  <circle cx="10" cy="29" r="4" fill="#3f78d8"/><text x="18" y="33" fill="#14213a" font-size="10">deoxygenated</text>
  <circle cx="10" cy="43" r="4" fill="#d9483b"/><text x="18" y="47" fill="#14213a" font-size="10">oxygenated</text>

  <text x="180" y="272" text-anchor="middle" fill="#5b6577" font-size="10.5">Seen from the front: the right side of the heart is on your left.</text>
</svg>
`,"../stations/diagrams/body-lungs.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="lungs-t lungs-d" font-family="inherit" font-size="11">
  <title id="lungs-t">Breathing in and breathing out</title>
  <desc id="lungs-d">Two drawings of the chest. Breathing in: the diaphragm contracts and flattens and the ribs move upwards and outwards, so the volume of the thoracic cavity increases, the air pressure in the lungs falls below atmospheric pressure and air is forced in. Breathing out: the diaphragm relaxes and arches upwards and the ribs move downwards and inwards, so the volume decreases, the air pressure in the lungs rises above atmospheric pressure and air is forced out.</desc>
  <defs>
    <marker id="lungs-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f5fb5"/></marker>
    <marker id="lungs-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5382d"/></marker>
  </defs>
  <line x1="180" y1="8" x2="180" y2="252" stroke="#d6d0c4" stroke-width="1"/>

  <!-- breathing in: a bigger chest, a flat diaphragm -->
  <text x="90" y="15" text-anchor="middle" fill="#14213a" font-weight="700" font-size="13">Breathing in</text>
  <path d="M38 62Q34 150 40 168H140Q146 150 142 62Q90 30 38 62z" fill="#fbf1ea" stroke="#7a6a58" stroke-width="1.5"/>
  <g fill="none" stroke="#b9ab97" stroke-width="3" stroke-linecap="round">
    <path d="M39 80Q64 86 84 84M39 104Q64 110 84 108M40 128Q64 134 84 132M141 80Q116 86 96 84M141 104Q116 110 96 108M140 128Q116 134 96 132"/>
  </g>
  <ellipse cx="66" cy="110" rx="21" ry="45" fill="#f3a3b5" stroke="#b2506b" stroke-width="1.2"/>
  <ellipse cx="114" cy="110" rx="21" ry="45" fill="#f3a3b5" stroke="#b2506b" stroke-width="1.2"/>
  <path d="M90 22V62M90 62L72 76M90 62L108 76" fill="none" stroke="#c9b29c" stroke-width="6" stroke-linecap="round"/>
  <path d="M40 168Q90 160 140 168" fill="none" stroke="#b7654f" stroke-width="5" stroke-linecap="round"/>
  <path d="M112 30V52" stroke="#2f5fb5" stroke-width="2" marker-end="url(#lungs-a)"/>
  <text x="118" y="38" fill="#2f5fb5" font-weight="700">air in</text>
  <path d="M90 150V164" stroke="#b5382d" stroke-width="2" marker-end="url(#lungs-m)"/>
  <path d="M30 122L22 104" stroke="#b5382d" stroke-width="2" marker-end="url(#lungs-m)"/>
  <path d="M150 122L158 104" stroke="#b5382d" stroke-width="2" marker-end="url(#lungs-m)"/>
  <g fill="#14213a" text-anchor="middle">
    <text x="90" y="190" font-size="10">diaphragm contracts and flattens</text>
    <text x="90" y="203" font-size="10">ribs move upwards and outwards</text>
    <text x="90" y="222" font-weight="700">volume increases</text>
    <text x="90" y="236" font-weight="700">pressure falls below</text>
    <text x="90" y="250" font-weight="700">atmospheric: air forced in</text>
  </g>

  <!-- breathing out: a smaller chest, a domed diaphragm -->
  <text x="270" y="15" text-anchor="middle" fill="#14213a" font-weight="700" font-size="13">Breathing out</text>
  <path d="M226 66Q222 150 226 168H314Q318 150 314 66Q270 38 226 66z" fill="#fbf1ea" stroke="#7a6a58" stroke-width="1.5"/>
  <g fill="none" stroke="#b9ab97" stroke-width="3" stroke-linecap="round">
    <path d="M227 82Q248 96 264 98M227 106Q248 120 264 122M227 130Q248 144 264 146M313 82Q292 96 276 98M313 106Q292 120 276 122M313 130Q292 144 276 146"/>
  </g>
  <ellipse cx="250" cy="104" rx="16" ry="36" fill="#f3a3b5" stroke="#b2506b" stroke-width="1.2"/>
  <ellipse cx="290" cy="104" rx="16" ry="36" fill="#f3a3b5" stroke="#b2506b" stroke-width="1.2"/>
  <path d="M270 22V64M270 64L254 76M270 64L286 76" fill="none" stroke="#c9b29c" stroke-width="6" stroke-linecap="round"/>
  <path d="M226 168Q270 132 314 168" fill="none" stroke="#b7654f" stroke-width="5" stroke-linecap="round"/>
  <path d="M292 52V30" stroke="#2f5fb5" stroke-width="2" marker-end="url(#lungs-a)"/>
  <text x="298" y="46" fill="#2f5fb5" font-weight="700">air out</text>
  <path d="M270 172V156" stroke="#b5382d" stroke-width="2" marker-end="url(#lungs-m)"/>
  <path d="M212 104L220 122" stroke="#b5382d" stroke-width="2" marker-end="url(#lungs-m)"/>
  <path d="M328 104L320 122" stroke="#b5382d" stroke-width="2" marker-end="url(#lungs-m)"/>
  <g fill="#14213a" text-anchor="middle">
    <text x="270" y="190" font-size="10">diaphragm relaxes and arches up</text>
    <text x="270" y="203" font-size="10">ribs move downwards and inwards</text>
    <text x="270" y="222" font-weight="700">volume decreases</text>
    <text x="270" y="236" font-weight="700">pressure rises above</text>
    <text x="270" y="250" font-weight="700">atmospheric: air forced out</text>
  </g>
</svg>
`,"../stations/diagrams/body-punnett.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="pun-t pun-d" font-family="inherit" font-size="11">
  <title id="pun-t">A genetic diagram: two heterozygous tall pea plants are crossed</title>
  <desc id="pun-d">A genetic diagram set out in rows. Parental phenotypes: tall and tall. Parental genotypes: T t and T t. Gametes, drawn in circles: T and t from each parent. A Punnett square shows the four ways the gametes can meet: T T, T t, T t and t t. Offspring phenotypes: three tall and one short, a ratio of 3 to 1. Below, the test cross: a tall plant that is T t crossed with a short plant, t t, gives 1 tall to 1 short; a tall plant that is T T gives all tall.</desc>

  <text x="180" y="14" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12.5">Tall × tall: how a short plant can appear</text>

  <g fill="#14213a">
    <text x="8" y="36" font-weight="700">Parental phenotypes</text>
    <text x="8" y="58" font-weight="700">Parental genotypes</text>
    <text x="8" y="84" font-weight="700">Gametes</text>
    <text x="8" y="130" font-weight="700">Offspring genotypes</text>
    <text x="8" y="143" font-size="10">(Punnett square)</text>
    <text x="8" y="186" font-weight="700">Offspring phenotypes</text>
    <text x="8" y="204" font-weight="700">Phenotypic ratio</text>
  </g>

  <g fill="#14213a" text-anchor="middle">
    <text x="190" y="36">tall</text><text x="236" y="36">×</text><text x="282" y="36">tall</text>
    <text x="190" y="58" font-weight="700" font-size="13">Tt</text><text x="236" y="58">×</text><text x="282" y="58" font-weight="700" font-size="13">Tt</text>
  </g>

  <!-- gametes: one allele of the pair in each, drawn in circles -->
  <g text-anchor="middle" font-weight="700" font-size="12">
    <circle cx="176" cy="80" r="9" fill="#6a3d9a"/><text x="176" y="84" fill="#ffffff">T</text>
    <circle cx="204" cy="80" r="9" fill="#f2b233"/><text x="204" y="84" fill="#14213a">t</text>
    <circle cx="268" cy="80" r="9" fill="#6a3d9a"/><text x="268" y="84" fill="#ffffff">T</text>
    <circle cx="296" cy="80" r="9" fill="#f2b233"/><text x="296" y="84" fill="#14213a">t</text>
  </g>
  <text x="236" y="84" text-anchor="middle" fill="#14213a">×</text>

  <!-- the Punnett square: one parent's gametes head the columns, the other's the rows -->
  <g text-anchor="middle" font-weight="700" font-size="11">
    <circle cx="222" cy="106" r="7.5" fill="#6a3d9a"/><text x="222" y="110" fill="#ffffff">T</text>
    <circle cx="262" cy="106" r="7.5" fill="#f2b233"/><text x="262" y="110" fill="#14213a">t</text>
    <circle cx="188" cy="132" r="7.5" fill="#6a3d9a"/><text x="188" y="136" fill="#ffffff">T</text>
    <circle cx="188" cy="160" r="7.5" fill="#f2b233"/><text x="188" y="164" fill="#14213a">t</text>
  </g>
  <g fill="#ffffff" stroke="#14213a" stroke-width="1.2">
    <rect x="202" y="118" width="40" height="28"/><rect x="242" y="118" width="40" height="28"/>
    <rect x="202" y="146" width="40" height="28"/><rect x="242" y="146" width="40" height="28" fill="#fdf1cf"/>
  </g>
  <g fill="#14213a" text-anchor="middle" font-weight="700" font-size="13">
    <text x="222" y="137">TT</text><text x="262" y="137">Tt</text>
    <text x="222" y="165">Tt</text><text x="262" y="165">tt</text>
  </g>

  <g fill="#14213a" text-anchor="middle">
    <text x="190" y="186">tall</text><text x="222" y="186">tall</text><text x="254" y="186">tall</text><text x="290" y="186" font-weight="700" fill="#8a5a00">short</text>
    <text x="236" y="204" font-weight="700">3 tall : 1 short</text>
  </g>

  <line x1="8" y1="214" x2="352" y2="214" stroke="#c9c2b4" stroke-width="1"/>
  <text x="8" y="229" fill="#14213a" font-weight="700">Test cross: tall plant × short plant (tt)</text>
  <text x="8" y="243" fill="#14213a">If the tall plant is Tt: offspring Tt and tt, 1 tall : 1 short.</text>
  <text x="8" y="256" fill="#14213a">If the tall plant is TT: offspring all Tt, all tall.</text>
</svg>
`,"../stations/diagrams/body-reflex.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="rfx-t rfx-d" font-family="inherit" font-size="11">
  <title id="rfx-t">The reflex arc, and the longer pathway of a voluntary action</title>
  <desc id="rfx-d">Top: a reflex arc drawn as five boxes joined by arrows that all point one way: receptor in the skin of the fingertip, sensory neurone, relay neurone in the spinal cord, motor neurone, effector, the biceps, which contracts and pulls the hand away. A dashed arrow rises from the spinal cord to the brain: pain is felt only after the hand has moved. Bottom: catching a falling ruler is a voluntary action: eye, sensory neurone, brain which decides, motor neurone, muscles of the hand. A card gives the time for the distance the ruler falls: 5 centimetres, 0.10 seconds; 20 centimetres, 0.20 seconds; 45 centimetres, 0.30 seconds.</desc>
  <defs>
    <marker id="rfx-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#14213a"/></marker>
    <marker id="rfx-b" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#b5451b"/></marker>
  </defs>

  <text x="8" y="14" fill="#14213a" font-weight="700" font-size="12.5">Reflex action: the reflex arc</text>

  <!-- the brain, told afterwards -->
  <rect x="148" y="22" width="64" height="24" rx="12" fill="#f4d9db" stroke="#14213a" stroke-width="1.2"/>
  <text x="180" y="38" text-anchor="middle" fill="#14213a" font-weight="700">brain</text>
  <text x="218" y="32" fill="#b5451b" font-size="10">pain is felt only after</text>
  <text x="218" y="44" fill="#b5451b" font-size="10">the hand has moved</text>
  <line x1="180" y1="70" x2="180" y2="49" stroke="#b5451b" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#rfx-b)"/>

  <!-- the arc: every arrow points from the receptor towards the effector -->
  <g stroke="#14213a" stroke-width="1.2">
    <rect x="6" y="72" width="58" height="36" rx="5" fill="#ece3f3"/>
    <rect x="78" y="72" width="58" height="36" rx="5" fill="#dbe8f8"/>
    <rect x="150" y="72" width="60" height="36" rx="5" fill="#dcefe2"/>
    <rect x="224" y="72" width="58" height="36" rx="5" fill="#f8e1d6"/>
    <rect x="296" y="72" width="58" height="36" rx="5" fill="#f3d4d3"/>
  </g>
  <g fill="#14213a" text-anchor="middle">
    <text x="35" y="88" font-weight="700">receptor</text><text x="35" y="101" font-size="9.5">in fingertip</text>
    <text x="107" y="88" font-weight="700">sensory</text><text x="107" y="101" font-weight="700">neurone</text>
    <text x="180" y="88" font-weight="700">relay</text><text x="180" y="101" font-weight="700">neurone</text>
    <text x="253" y="88" font-weight="700">motor</text><text x="253" y="101" font-weight="700">neurone</text>
    <text x="325" y="88" font-weight="700">effector</text><text x="325" y="101" font-size="9.5">biceps</text>
  </g>
  <g stroke="#14213a" stroke-width="1.4" marker-end="url(#rfx-a)">
    <line x1="64" y1="90" x2="77" y2="90"/>
    <line x1="136" y1="90" x2="149" y2="90"/>
    <line x1="210" y1="90" x2="223" y2="90"/>
    <line x1="282" y1="90" x2="295" y2="90"/>
  </g>
  <text x="180" y="121" text-anchor="middle" fill="#14213a" font-size="10">in the spinal cord</text>
  <text x="35" y="121" text-anchor="middle" fill="#14213a" font-size="10">stimulus: heat</text>
  <text x="325" y="121" text-anchor="middle" fill="#14213a" font-size="10">contracts</text>
  <text x="8" y="138" fill="#14213a" font-size="10.2">Rapid and automatic, with no conscious control. Impulses travel one way only.</text>

  <line x1="8" y1="147" x2="352" y2="147" stroke="#c9c2b4" stroke-width="1"/>

  <text x="8" y="163" fill="#14213a" font-weight="700" font-size="12.5">Voluntary action: catching the ruler</text>
  <g stroke="#14213a" stroke-width="1.2" fill="#ffffff">
    <rect x="6" y="171" width="38" height="22" rx="5"/>
    <rect x="58" y="171" width="52" height="22" rx="5"/>
    <rect x="124" y="171" width="64" height="22" rx="5" fill="#f4d9db"/>
    <rect x="202" y="171" width="48" height="22" rx="5"/>
    <rect x="264" y="171" width="90" height="22" rx="5"/>
  </g>
  <g fill="#14213a" text-anchor="middle" font-size="10">
    <text x="25" y="186">eye</text>
    <text x="84" y="186">sensory n.</text>
    <text x="156" y="186">brain decides</text>
    <text x="226" y="186">motor n.</text>
    <text x="309" y="186">muscles of the hand</text>
  </g>
  <g stroke="#14213a" stroke-width="1.4" marker-end="url(#rfx-a)">
    <line x1="44" y1="182" x2="57" y2="182"/>
    <line x1="110" y1="182" x2="123" y2="182"/>
    <line x1="188" y1="182" x2="201" y2="182"/>
    <line x1="250" y1="182" x2="263" y2="182"/>
  </g>

  <text x="8" y="212" fill="#14213a" font-size="10.5">A longer pathway, and the brain must decide: slower than the reflex.</text>
  <text x="8" y="230" fill="#14213a" font-weight="700">Ruler drop: distance = ½ × g × t × t, g = 10 m/s²</text>
  <g fill="#14213a">
    <text x="8" y="248">5 cm → 0.10 s</text>
    <text x="128" y="248">20 cm → 0.20 s</text>
    <text x="248" y="248">45 cm → 0.30 s</text>
  </g>
</svg>
`,"../stations/diagrams/body-villi.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" role="img" aria-labelledby="villi-t villi-d" font-family="inherit" font-size="11">
  <title id="villi-t">How the wall of the small intestine gets its large surface, and one villus cut open</title>
  <desc id="villi-d">On the left the wall is drawn in steps: a flat wall, folds that give 1.6 times the surface, villi that give 6.5 times that, and microvilli on the cells that give 13 times that. On the right one villus is cut open. Its epithelium is one cell thick and has microvilli on its outer side. Inside are blood capillaries, which take up glucose and amino acids, and in the middle the lacteal, which takes up fats.</desc>
  <defs>
    <marker id="villi-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>
  <g fill="#14213a">
    <g fill="none"><path d="M14 24H110L110 32H14z" fill="#f7d3c5" stroke="none"/><path d="M14 24H110" stroke="#c9584d" stroke-width="2.4"/></g><text x="62.0" y="46" text-anchor="middle" font-weight="700">flat wall</text><text x="118" y="26" font-size="12" font-weight="700" fill="#b0342a">1</text>
    <g fill="none"><path d="M14.0 78.0L16.0 77.5L18.0 76.1L20.0 74.0L22.0 71.5L24.0 69.0L26.0 66.9L28.0 65.5L30.0 65.0L32.0 65.5L34.0 66.9L36.0 69.0L38.0 71.5L40.0 74.0L42.0 76.1L44.0 77.5L46.0 78.0L48.0 77.5L50.0 76.1L52.0 74.0L54.0 71.5L56.0 69.0L58.0 66.9L60.0 65.5L62.0 65.0L64.0 65.5L66.0 66.9L68.0 69.0L70.0 71.5L72.0 74.0L74.0 76.1L76.0 77.5L78.0 78.0L80.0 77.5L82.0 76.1L84.0 74.0L86.0 71.5L88.0 69.0L90.0 66.9L92.0 65.5L94.0 65.0L96.0 65.5L98.0 66.9L100.0 69.0L102.0 71.5L104.0 74.0L106.0 76.1L108.0 77.5L110.0 78.0L110 86H14z" fill="#f7d3c5" stroke="none"/><path d="M14.0 78.0L16.0 77.5L18.0 76.1L20.0 74.0L22.0 71.5L24.0 69.0L26.0 66.9L28.0 65.5L30.0 65.0L32.0 65.5L34.0 66.9L36.0 69.0L38.0 71.5L40.0 74.0L42.0 76.1L44.0 77.5L46.0 78.0L48.0 77.5L50.0 76.1L52.0 74.0L54.0 71.5L56.0 69.0L58.0 66.9L60.0 65.5L62.0 65.0L64.0 65.5L66.0 66.9L68.0 69.0L70.0 71.5L72.0 74.0L74.0 76.1L76.0 77.5L78.0 78.0L80.0 77.5L82.0 76.1L84.0 74.0L86.0 71.5L88.0 69.0L90.0 66.9L92.0 65.5L94.0 65.0L96.0 65.5L98.0 66.9L100.0 69.0L102.0 71.5L104.0 74.0L106.0 76.1L108.0 77.5L110.0 78.0" stroke="#c9584d" stroke-width="2.4"/></g><text x="62.0" y="100" text-anchor="middle" font-weight="700">folds</text><text x="118" y="80" font-size="12" font-weight="700" fill="#b0342a">× 1.6</text>
    <g fill="none"><path d="M16.3 135.3l-4.6 -6.5M20.0 132.0l-5.8 -5.5M23.0 128.2l-6.2 -5.0M26.3 124.7l-4.6 -6.5M30.8 123.2l1.9 -7.8M34.8 125.8l5.8 -5.5M38.0 129.5l6.2 -5.0M41.2 133.2l5.8 -5.5M45.2 135.8l1.9 -7.8M49.7 134.3l-4.6 -6.5M53.0 130.8l-6.2 -5.0M56.0 127.0l-5.8 -5.5M59.7 123.7l-4.6 -6.5M64.3 123.7l4.6 -6.5M68.0 127.0l5.8 -5.5M71.0 130.8l6.2 -5.0M74.3 134.3l4.6 -6.5M78.8 135.8l-1.9 -7.8M82.8 133.2l-5.8 -5.5M86.0 129.5l-6.2 -5.0M89.2 125.8l-5.8 -5.5M93.2 123.2l-1.9 -7.8M97.7 124.7l4.6 -6.5M101.0 128.2l6.2 -5.0M104.0 132.0l5.8 -5.5M107.7 135.3l4.6 -6.5" stroke="#d9705f" stroke-width="3.2" stroke-linecap="round"/><path d="M14.0 136.0L16.0 135.5L18.0 134.1L20.0 132.0L22.0 129.5L24.0 127.0L26.0 124.9L28.0 123.5L30.0 123.0L32.0 123.5L34.0 124.9L36.0 127.0L38.0 129.5L40.0 132.0L42.0 134.1L44.0 135.5L46.0 136.0L48.0 135.5L50.0 134.1L52.0 132.0L54.0 129.5L56.0 127.0L58.0 124.9L60.0 123.5L62.0 123.0L64.0 123.5L66.0 124.9L68.0 127.0L70.0 129.5L72.0 132.0L74.0 134.1L76.0 135.5L78.0 136.0L80.0 135.5L82.0 134.1L84.0 132.0L86.0 129.5L88.0 127.0L90.0 124.9L92.0 123.5L94.0 123.0L96.0 123.5L98.0 124.9L100.0 127.0L102.0 129.5L104.0 132.0L106.0 134.1L108.0 135.5L110.0 136.0L110 144H14z" fill="#f7d3c5" stroke="none"/><path d="M14.0 136.0L16.0 135.5L18.0 134.1L20.0 132.0L22.0 129.5L24.0 127.0L26.0 124.9L28.0 123.5L30.0 123.0L32.0 123.5L34.0 124.9L36.0 127.0L38.0 129.5L40.0 132.0L42.0 134.1L44.0 135.5L46.0 136.0L48.0 135.5L50.0 134.1L52.0 132.0L54.0 129.5L56.0 127.0L58.0 124.9L60.0 123.5L62.0 123.0L64.0 123.5L66.0 124.9L68.0 127.0L70.0 129.5L72.0 132.0L74.0 134.1L76.0 135.5L78.0 136.0L80.0 135.5L82.0 134.1L84.0 132.0L86.0 129.5L88.0 127.0L90.0 124.9L92.0 123.5L94.0 123.0L96.0 123.5L98.0 124.9L100.0 127.0L102.0 129.5L104.0 132.0L106.0 134.1L108.0 135.5L110.0 136.0" stroke="#c9584d" stroke-width="2.4"/></g><text x="62.0" y="158" text-anchor="middle" font-weight="700">villi</text><text x="118" y="138" font-size="12" font-weight="700" fill="#b0342a">× 6.5</text>
    <path d="M14 182h96v14h-96z" fill="#f0a596"/><path d="M14 196v-14h96v14M46 182v14M78 182v14" fill="none" stroke="#a2463d" stroke-width="1.2"/><path d="M15.5 182v-7M18.5 182v-7M21.5 182v-7M24.5 182v-7M27.5 182v-7M30.5 182v-7M33.5 182v-7M36.5 182v-7M39.5 182v-7M42.5 182v-7M45.5 182v-7M48.5 182v-7M51.5 182v-7M54.5 182v-7M57.5 182v-7M60.5 182v-7M63.5 182v-7M66.5 182v-7M69.5 182v-7M72.5 182v-7M75.5 182v-7M78.5 182v-7M81.5 182v-7M84.5 182v-7M87.5 182v-7M90.5 182v-7M93.5 182v-7M96.5 182v-7M99.5 182v-7M102.5 182v-7M105.5 182v-7M108.5 182v-7" stroke="#a2463d" stroke-width="1.3"/>
    <g fill="#7d3550"><circle cx="30" cy="190" r="2.6"/><circle cx="62" cy="190" r="2.6"/><circle cx="94" cy="190" r="2.6"/></g>
    <text x="62" y="211" text-anchor="middle" font-weight="700">microvilli on the cells</text><text x="118" y="188" font-size="12" font-weight="700" fill="#b0342a">× 13</text>
    <text x="10" y="236" font-weight="700">1.6 × 6.5 × 13 = 135 times</text>
  </g>
  <line x1="160" y1="8" x2="160" y2="242" stroke="#d6d0c4"/>

  <!-- the villus -->
  <path d="M206.0 82.0h-3.6M298.0 82.0h3.6M206.0 84.6h-3.6M298.0 84.6h3.6M206.0 87.2h-3.6M298.0 87.2h3.6M206.0 89.8h-3.6M298.0 89.8h3.6M206.0 92.4h-3.6M298.0 92.4h3.6M206.0 95.0h-3.6M298.0 95.0h3.6M206.0 97.6h-3.6M298.0 97.6h3.6M206.0 100.2h-3.6M298.0 100.2h3.6M206.0 102.8h-3.6M298.0 102.8h3.6M206.0 105.4h-3.6M298.0 105.4h3.6M206.0 108.0h-3.6M298.0 108.0h3.6M206.0 110.6h-3.6M298.0 110.6h3.6M206.0 113.2h-3.6M298.0 113.2h3.6M206.0 115.8h-3.6M298.0 115.8h3.6M206.0 118.4h-3.6M298.0 118.4h3.6M206.0 121.0h-3.6M298.0 121.0h3.6M206.0 123.6h-3.6M298.0 123.6h3.6M206.0 126.2h-3.6M298.0 126.2h3.6M206.0 128.8h-3.6M298.0 128.8h3.6M206.0 131.4h-3.6M298.0 131.4h3.6M206.0 134.0h-3.6M298.0 134.0h3.6M206.0 136.6h-3.6M298.0 136.6h3.6M206.0 139.2h-3.6M298.0 139.2h3.6M206.0 141.8h-3.6M298.0 141.8h3.6M206.0 144.4h-3.6M298.0 144.4h3.6M206.0 147.0h-3.6M298.0 147.0h3.6M206.0 149.6h-3.6M298.0 149.6h3.6M206.0 152.2h-3.6M298.0 152.2h3.6M206.0 154.8h-3.6M298.0 154.8h3.6M206.0 157.4h-3.6M298.0 157.4h3.6M206.0 160.0h-3.6M298.0 160.0h3.6M206.0 162.6h-3.6M298.0 162.6h3.6M206.0 165.2h-3.6M298.0 165.2h3.6M206.0 167.8h-3.6M298.0 167.8h3.6M206.0 170.4h-3.6M298.0 170.4h3.6M206.0 173.0h-3.6M298.0 173.0h3.6M206.0 175.6h-3.6M298.0 175.6h3.6M206.0 178.2h-3.6M298.0 178.2h3.6M206.0 180.8h-3.6M298.0 180.8h3.6M206.0 183.4h-3.6M298.0 183.4h3.6M206.0 186.0h-3.6M298.0 186.0h3.6M206.0 188.6h-3.6M298.0 188.6h3.6M206.0 191.2h-3.6M298.0 191.2h3.6M206.0 193.8h-3.6M298.0 193.8h3.6M206.0 196.4h-3.6M298.0 196.4h3.6M206.0 199.0h-3.6M298.0 199.0h3.6M206.0 201.6h-3.6M298.0 201.6h3.6M206.0 204.2h-3.6M298.0 204.2h3.6M206.0 206.8h-3.6M298.0 206.8h3.6M206.0 209.4h-3.6M298.0 209.4h3.6M206.0 212.0h-3.6M298.0 212.0h3.6M206.0 82.0L202.4 82.0M206.1 79.4L202.5 79.2M206.3 76.8L202.7 76.4M206.6 74.3L203.1 73.7M207.2 71.8L203.6 71.0M207.8 69.3L204.3 68.3M208.6 66.8L205.2 65.6M209.5 64.4L206.2 63.0M210.6 62.0L207.3 60.5M211.7 59.7L208.6 58.0M213.1 57.5L210.0 55.6M214.5 55.4L211.5 53.3M216.0 53.3L213.2 51.1M217.7 51.3L215.0 48.9M219.5 49.5L216.9 46.9M221.3 47.7L218.9 45.0M223.3 46.0L221.1 43.2M225.4 44.5L223.3 41.5M227.5 43.1L225.6 40.0M229.7 41.7L228.0 38.6M232.0 40.6L230.5 37.3M234.4 39.5L233.0 36.2M236.8 38.6L235.6 35.2M239.3 37.8L238.3 34.3M241.8 37.2L241.0 33.6M244.3 36.6L243.7 33.1M246.8 36.3L246.4 32.7M249.4 36.1L249.2 32.5M252.0 36.0L252.0 32.4M254.6 36.1L254.8 32.5M257.2 36.3L257.6 32.7M259.7 36.6L260.3 33.1M262.2 37.2L263.0 33.6M264.7 37.8L265.7 34.3M267.2 38.6L268.4 35.2M269.6 39.5L271.0 36.2M272.0 40.6L273.5 37.3M274.3 41.7L276.0 38.6M276.5 43.1L278.4 40.0M278.6 44.5L280.7 41.5M280.7 46.0L282.9 43.2M282.7 47.7L285.1 45.0M284.5 49.5L287.1 46.9M286.3 51.3L289.0 48.9M288.0 53.3L290.8 51.1M289.5 55.4L292.5 53.3M290.9 57.5L294.0 55.6M292.3 59.7L295.4 58.0M293.4 62.0L296.7 60.5M294.5 64.4L297.8 63.0M295.4 66.8L298.8 65.6M296.2 69.3L299.7 68.3M296.8 71.8L300.4 71.0M297.4 74.3L300.9 73.7M297.7 76.8L301.3 76.4M297.9 79.4L301.5 79.2M298.0 82.0L301.6 82.0" stroke="#a2463d" stroke-width="0.9"/>
  <path d="M206 212V82A46 46 0 0 1 298 82V212z" fill="#f0a596" stroke="#a2463d" stroke-width="1.2"/>
  <path d="M218 212V82A34 34 0 0 1 286 82V212z" fill="#fce9dd" stroke="#a2463d" stroke-width="1"/>
  <path d="M206.0 82.0L218.0 82.0M298.0 82.0L286.0 82.0M206.0 96.4L218.0 96.4M298.0 96.4L286.0 96.4M206.0 110.9L218.0 110.9M298.0 110.9L286.0 110.9M206.0 125.3L218.0 125.3M298.0 125.3L286.0 125.3M206.0 139.8L218.0 139.8M298.0 139.8L286.0 139.8M206.0 154.2L218.0 154.2M298.0 154.2L286.0 154.2M206.0 168.7L218.0 168.7M298.0 168.7L286.0 168.7M206.0 183.1L218.0 183.1M298.0 183.1L286.0 183.1M206.0 197.6L218.0 197.6M298.0 197.6L286.0 197.6M206.0 212.0L218.0 212.0M298.0 212.0L286.0 212.0M208.8 66.3L220.1 70.4M216.8 52.4L226.0 60.1M229.0 42.2L235.0 52.6M244.0 36.7L246.1 48.5M260.0 36.7L257.9 48.5M275.0 42.2L269.0 52.6M287.2 52.4L278.0 60.1M295.2 66.3L283.9 70.4" stroke="#a2463d" stroke-width="1" fill="none"/>
  <g fill="#7d3550"><circle cx="213.2" cy="89.2" r="1.9"/><circle cx="290.8" cy="89.2" r="1.9"/><circle cx="213.2" cy="103.7" r="1.9"/><circle cx="290.8" cy="103.7" r="1.9"/><circle cx="213.2" cy="118.1" r="1.9"/><circle cx="290.8" cy="118.1" r="1.9"/><circle cx="213.2" cy="132.6" r="1.9"/><circle cx="290.8" cy="132.6" r="1.9"/><circle cx="213.2" cy="147.0" r="1.9"/><circle cx="290.8" cy="147.0" r="1.9"/><circle cx="213.2" cy="161.4" r="1.9"/><circle cx="290.8" cy="161.4" r="1.9"/><circle cx="213.2" cy="175.9" r="1.9"/><circle cx="290.8" cy="175.9" r="1.9"/><circle cx="213.2" cy="190.3" r="1.9"/><circle cx="290.8" cy="190.3" r="1.9"/><circle cx="213.2" cy="204.8" r="1.9"/><circle cx="290.8" cy="204.8" r="1.9"/><circle cx="213.8" cy="75.3" r="1.9"/><circle cx="218.4" cy="62.6" r="1.9"/><circle cx="227.1" cy="52.3" r="1.9"/><circle cx="238.7" cy="45.5" r="1.9"/><circle cx="252.0" cy="43.2" r="1.9"/><circle cx="265.3" cy="45.5" r="1.9"/><circle cx="276.9" cy="52.3" r="1.9"/><circle cx="285.6" cy="62.6" r="1.9"/><circle cx="290.2" cy="75.3" r="1.9"/></g>
  <g fill="none" stroke-width="2" stroke="#8a4a8e"><path d="M232 100H272M232 122H272M232 144H272M232 166H272M232 188H272"/></g>
  <path d="M231 212V88Q231 62 252 60" fill="none" stroke="#cf3a30" stroke-width="4.5"/>
  <path d="M273 212V88Q273 62 252 60" fill="none" stroke="#3f67b8" stroke-width="4.5"/>
  <path d="M252 212V92" stroke="#e6c95a" stroke-width="10" stroke-linecap="round"/>
  <path d="M231 226V216" stroke="#cf3a30" stroke-width="1.8" marker-end="url(#villi-a)"/>
  <path d="M273 214V227" stroke="#3f67b8" stroke-width="1.8" marker-end="url(#villi-a)"/>
  <path d="M252 214V227" stroke="#a8882a" stroke-width="1.8" marker-end="url(#villi-a)"/>
  <g stroke="#14213a" stroke-width="0.9" fill="none">
    <path d="M301 30L286 54M301 100L277 104M301 158L259 150"/>
  </g>
  <g fill="#14213a">
    <text x="206" y="24" text-anchor="middle" font-weight="700" font-size="12">One villus</text>
    <text x="304" y="22" font-size="10" font-weight="700">epithelium</text>
    <text x="304" y="34" font-size="10">one cell</text><text x="304" y="45" font-size="10">thick</text>
    <text x="304" y="92" font-size="10.5" font-weight="700">capillary</text>
    <text x="304" y="104" font-size="10">glucose</text><text x="304" y="115" font-size="10">and amino</text><text x="304" y="126" font-size="10">acids</text>
    <text x="304" y="158" font-size="10.5" font-weight="700">lacteal</text><text x="304" y="170" font-size="10">fats</text>
    <text x="164" y="58" font-size="10" >microvilli</text>
    <text x="300" y="240" text-anchor="middle" font-size="10">to the liver</text>
    <text x="206" y="240" text-anchor="middle" font-size="10">blood in</text>
  </g>
  <path d="M192 62L203 72" stroke="#14213a" stroke-width="0.9"/>
</svg>
`,"../stations/diagrams/body-whitening.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 234" role="img" aria-labelledby="bwwhi-title bwwhi-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="bwwhi-title">Three ways to a whiter tooth</title>
  <desc id="bwwhi-desc">Four cuts through the surface of a tooth, with film, enamel and dentine. Before: a brown film outside and coloured molecules inside. Polishing paste takes the film off and leaves the colour inside. Peroxide gel goes in and breaks the coloured molecules into smaller pieces without colour. A veneer covers the tooth and changes nothing inside.</desc>
  <text x="83" y="12" font-weight="700" text-anchor="middle">before</text>
  <text x="83" y="26" font-weight="700" text-anchor="middle"></text>
  <rect x="48" y="56" width="70" height="50" fill="#f7f6ee"/>
  <rect x="48" y="106" width="70" height="66" fill="#e8c46a"/>
  <circle cx="62.9" cy="70" r="3" fill="#9a5a1e"/>
  <circle cx="85" cy="84" r="3" fill="#9a5a1e"/>
  <circle cx="107" cy="74" r="3" fill="#9a5a1e"/>
  <circle cx="73.9" cy="94" r="3" fill="#9a5a1e"/>
  <circle cx="99.7" cy="97" r="3" fill="#9a5a1e"/>
  <circle cx="67.1" cy="149.2" r="3" fill="#9a5a1e"/>
  <circle cx="94.7" cy="137.9" r="3" fill="#9a5a1e"/>
  <circle cx="87.1" cy="124.7" r="3" fill="#9a5a1e"/>
  <circle cx="57.5" cy="132" r="3" fill="#9a5a1e"/>
  <circle cx="104.1" cy="124.5" r="3" fill="#9a5a1e"/>
  <circle cx="71.1" cy="114.3" r="3" fill="#9a5a1e"/>
  <circle cx="64.7" cy="162.1" r="3" fill="#9a5a1e"/>
  <circle cx="77.6" cy="138.2" r="3" fill="#9a5a1e"/>
  <circle cx="101.8" cy="153.2" r="3" fill="#9a5a1e"/>
  <circle cx="58.9" cy="117" r="3" fill="#9a5a1e"/>
  <circle cx="89.8" cy="152.4" r="3" fill="#9a5a1e"/>
  <circle cx="77.9" cy="162.1" r="3" fill="#9a5a1e"/>
  <rect x="48" y="49" width="70" height="7" fill="#7a4a22"/>
  <rect x="48" y="56" width="70" height="116" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="161" y="12" font-weight="700" text-anchor="middle">polishing</text>
  <text x="161" y="26" font-weight="700" text-anchor="middle">paste</text>
  <rect x="126" y="56" width="70" height="50" fill="#f7f6ee"/>
  <rect x="126" y="106" width="70" height="66" fill="#e8c46a"/>
  <circle cx="140.9" cy="70" r="3" fill="#9a5a1e"/>
  <circle cx="163" cy="84" r="3" fill="#9a5a1e"/>
  <circle cx="185" cy="74" r="3" fill="#9a5a1e"/>
  <circle cx="151.9" cy="94" r="3" fill="#9a5a1e"/>
  <circle cx="177.7" cy="97" r="3" fill="#9a5a1e"/>
  <circle cx="145.1" cy="149.2" r="3" fill="#9a5a1e"/>
  <circle cx="172.7" cy="137.9" r="3" fill="#9a5a1e"/>
  <circle cx="165.1" cy="124.7" r="3" fill="#9a5a1e"/>
  <circle cx="135.5" cy="132" r="3" fill="#9a5a1e"/>
  <circle cx="182.1" cy="124.5" r="3" fill="#9a5a1e"/>
  <circle cx="149.1" cy="114.3" r="3" fill="#9a5a1e"/>
  <circle cx="142.7" cy="162.1" r="3" fill="#9a5a1e"/>
  <circle cx="155.6" cy="138.2" r="3" fill="#9a5a1e"/>
  <circle cx="179.8" cy="153.2" r="3" fill="#9a5a1e"/>
  <circle cx="136.9" cy="117" r="3" fill="#9a5a1e"/>
  <circle cx="167.8" cy="152.4" r="3" fill="#9a5a1e"/>
  <circle cx="155.9" cy="162.1" r="3" fill="#9a5a1e"/>
  <circle cx="134" cy="48" r="3.5" fill="#c9d3de" stroke="#14213a" stroke-width="0.8"/>
  <circle cx="145" cy="51" r="3.5" fill="#c9d3de" stroke="#14213a" stroke-width="0.8"/>
  <circle cx="156" cy="48" r="3.5" fill="#c9d3de" stroke="#14213a" stroke-width="0.8"/>
  <circle cx="167" cy="51" r="3.5" fill="#c9d3de" stroke="#14213a" stroke-width="0.8"/>
  <circle cx="178" cy="48" r="3.5" fill="#c9d3de" stroke="#14213a" stroke-width="0.8"/>
  <circle cx="189" cy="51" r="3.5" fill="#c9d3de" stroke="#14213a" stroke-width="0.8"/>
  <path d="M138 37 L177 37" fill="none" stroke="#14213a" stroke-width="1.8"/><path d="M184 37 L177 40.9 L177 33.1 z" fill="#14213a"/>
  <rect x="126" y="56" width="70" height="116" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="239" y="12" font-weight="700" text-anchor="middle">peroxide</text>
  <text x="239" y="26" font-weight="700" text-anchor="middle">gel</text>
  <rect x="204" y="56" width="70" height="50" fill="#ffffff"/>
  <rect x="204" y="106" width="70" height="66" fill="#f3e2b0"/>
  <circle cx="215.9" cy="69" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="221.9" cy="71" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="238" cy="83" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="244" cy="85" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="260" cy="73" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="266" cy="75" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="226.9" cy="93" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="232.9" cy="95" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="252.7" cy="96" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="258.7" cy="98" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="220.1" cy="148.2" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="226.1" cy="150.2" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="247.7" cy="136.9" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="253.7" cy="138.9" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="240.1" cy="123.7" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="246.1" cy="125.7" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="210.5" cy="131" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="216.5" cy="133" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="257.1" cy="123.5" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="263.1" cy="125.5" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="224.1" cy="113.3" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="230.1" cy="115.3" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="217.7" cy="161.1" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="223.7" cy="163.1" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="230.6" cy="137.2" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="236.6" cy="139.2" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="254.8" cy="152.2" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="260.8" cy="154.2" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="211.9" cy="116" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="217.9" cy="118" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="242.8" cy="151.4" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="248.8" cy="153.4" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="230.9" cy="161.1" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/><circle cx="236.9" cy="163.1" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <rect x="204" y="40" width="70" height="16" fill="#a9dcef"/>
  <path d="M218 58 L218 116" fill="none" stroke="#0b6f8c" stroke-width="1.6"/><path d="M218 122 L214.7 116 L221.3 116 z" fill="#0b6f8c"/>
  <path d="M239 58 L239 116" fill="none" stroke="#0b6f8c" stroke-width="1.6"/><path d="M239 122 L235.7 116 L242.3 116 z" fill="#0b6f8c"/>
  <path d="M260 58 L260 116" fill="none" stroke="#0b6f8c" stroke-width="1.6"/><path d="M260 122 L256.7 116 L263.3 116 z" fill="#0b6f8c"/>
  <text x="239" y="52" fill="#14213a" font-weight="700" text-anchor="middle" font-size="11">H₂O₂</text>
  <rect x="204" y="56" width="70" height="116" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="317" y="12" font-weight="700" text-anchor="middle">veneer</text>
  <text x="317" y="26" font-weight="700" text-anchor="middle"></text>
  <rect x="282" y="56" width="70" height="50" fill="#f7f6ee"/>
  <rect x="282" y="106" width="70" height="66" fill="#e8c46a"/>
  <circle cx="296.9" cy="70" r="3" fill="#9a5a1e"/>
  <circle cx="319" cy="84" r="3" fill="#9a5a1e"/>
  <circle cx="341" cy="74" r="3" fill="#9a5a1e"/>
  <circle cx="307.9" cy="94" r="3" fill="#9a5a1e"/>
  <circle cx="333.7" cy="97" r="3" fill="#9a5a1e"/>
  <circle cx="301.1" cy="149.2" r="3" fill="#9a5a1e"/>
  <circle cx="328.7" cy="137.9" r="3" fill="#9a5a1e"/>
  <circle cx="321.1" cy="124.7" r="3" fill="#9a5a1e"/>
  <circle cx="291.5" cy="132" r="3" fill="#9a5a1e"/>
  <circle cx="338.1" cy="124.5" r="3" fill="#9a5a1e"/>
  <circle cx="305.1" cy="114.3" r="3" fill="#9a5a1e"/>
  <circle cx="298.7" cy="162.1" r="3" fill="#9a5a1e"/>
  <circle cx="311.6" cy="138.2" r="3" fill="#9a5a1e"/>
  <circle cx="335.8" cy="153.2" r="3" fill="#9a5a1e"/>
  <circle cx="292.9" cy="117" r="3" fill="#9a5a1e"/>
  <circle cx="323.8" cy="152.4" r="3" fill="#9a5a1e"/>
  <circle cx="311.9" cy="162.1" r="3" fill="#9a5a1e"/>
  <rect x="280" y="44" width="74" height="12" fill="#ffffff" stroke="#14213a" stroke-width="1.5" rx="3"/>
  <rect x="282" y="56" width="70" height="116" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="2" y="46">film</text>
  <text x="2" y="84">enamel</text>
  <text x="2" y="136">dentine</text>
  <path d="M28 44 L46 51" fill="none" stroke="#5b6577" stroke-width="1"/>
  <text x="83" y="190" text-anchor="middle" font-size="11">film, and</text>
  <text x="83" y="204" text-anchor="middle" font-size="11">colour inside</text>
  <text x="161" y="190" text-anchor="middle" font-size="11">film gone,</text>
  <text x="161" y="204" text-anchor="middle" font-size="11">colour stays</text>
  <text x="239" y="190" text-anchor="middle" font-size="11">colour inside</text>
  <text x="239" y="204" text-anchor="middle" font-size="11">broken up</text>
  <text x="317" y="190" text-anchor="middle" font-size="11">all covered,</text>
  <text x="317" y="204" text-anchor="middle" font-size="11">not changed</text>
  <circle cx="10" cy="222" r="3" fill="#9a5a1e"/>
  <text x="18" y="226">coloured molecule</text>
  <circle cx="140" cy="221" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <circle cx="146" cy="223" r="1.5" fill="#ffffff" stroke="#9aa7b5" stroke-width="0.8"/>
  <text x="154" y="226">smaller pieces without colour</text>
</svg>
`,"../stations/diagrams/camp-big-bang.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 292" role="img" aria-labelledby="bang-t bang-d" font-family="inherit" font-size="12.5">
  <title id="bang-t">Space expands, galaxies recede and light is stretched</title>
  <desc id="bang-d">Left: a small square of space with our galaxy and three others close together, and a short light wave. Right: the same square, larger, today. The galaxies are the same size but farther apart, and the light wave is longer and redder. Below: a graph of speed against distance is a straight line through the origin, with 2100 kilometres per second at 100 million light years, 4100 at 200 and 6200 at 300.</desc>
  <defs>
    <marker id="bang-k" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <g id="bang-g"><circle r="2.6" fill="#fff0c8"/><path d="M2 -1C7 -4 8 3 3 6M-2 1C-7 4 -8 -3 -3 -6" fill="none" stroke="#cfe0ff" stroke-width="2" stroke-linecap="round"/></g>
  </defs>
  <text x="66" y="16" text-anchor="middle" fill="#14213a">long ago</text>
  <text x="268" y="16" text-anchor="middle" fill="#14213a">today</text>
  <!-- the sheet, 60 % of its size -->
  <g transform="translate(12 40)">
    <rect width="108" height="78" fill="#14213a"/>
    <path d="M27 0V78M54 0V78M81 0V78M0 19.5H108M0 39H108M0 58.5H108" stroke="#4d6b94" stroke-width="1"/>
    <use href="#bang-g" x="27" y="26"/><use href="#bang-g" x="54" y="18"/><use href="#bang-g" x="72" y="38"/><use href="#bang-g" x="96" y="14"/>
    <path d="M6 66q4 -12 8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0t8 0" fill="none" stroke="#a884ff" stroke-width="2.2"/>
  </g>
  <path d="M130 78H164" stroke="#14213a" stroke-width="2.4" marker-end="url(#bang-k)"/>
  <!-- today -->
  <g transform="translate(178 24)">
    <rect width="180" height="130" fill="#14213a"/>
    <path d="M45 0V130M90 0V130M135 0V130M0 32.5H180M0 65H180M0 97.5H180" stroke="#4d6b94" stroke-width="1"/>
    <use href="#bang-g" x="45" y="43.3"/><use href="#bang-g" x="90" y="30"/><use href="#bang-g" x="120" y="63.3"/><use href="#bang-g" x="160" y="23.3"/>
    <path d="M10 110q6.67 -12 13.33 0t13.33 0t13.33 0t13.33 0t13.33 0t13.33 0t13.33 0t13.33 0t13.33 0t13.33 0t13.33 0t13.33 0" fill="none" stroke="#ff6a4a" stroke-width="2.2"/>
  </g>
  <text x="66" y="136" text-anchor="middle" fill="#14213a">light: violet,</text>
  <text x="66" y="150" text-anchor="middle" fill="#14213a">420 nm</text>
  <text x="268" y="170" text-anchor="middle" fill="#14213a">the same light: red, 700 nm</text>
  <path d="M8 180H372" stroke="#c9c2b2" stroke-width="1"/>

  <!-- Hubble's law: x = 150 + 0.55 d, y = 268 - 0.0119 v -->
  <path d="M150 192V268H352" fill="none" stroke="#14213a" stroke-width="1.8"/>
  <path d="M150 268L322 191.1" stroke="#c8452a" stroke-width="2.2"/>
  <g fill="#c8452a"><circle cx="205" cy="243.4" r="4"/><circle cx="260" cy="218.8" r="4"/><circle cx="315" cy="194.2" r="4"/></g>
  <g fill="#14213a">
    <text x="205" y="283" text-anchor="middle">100</text><text x="260" y="283" text-anchor="middle">200</text><text x="315" y="283" text-anchor="middle">300</text>
    <text x="212" y="256">2100 km/s</text><text x="267" y="231">4100 km/s</text><text x="306" y="214">6200 km/s</text>
    <text x="12" y="204">Hubble’s law:</text>
    <text x="12" y="220">twice as far,</text>
    <text x="12" y="236">twice as fast</text>
    <text x="142" y="204" text-anchor="end">speed</text>
    <text x="142" y="274" text-anchor="end">distance in million</text>
    <text x="142" y="287" text-anchor="end">light years</text>
  </g>
</svg>
`,"../stations/diagrams/camp-dark-matter.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 292" role="img" aria-labelledby="dark-t dark-d" font-family="inherit" font-size="12.5">
  <title id="dark-t">The speed of stars in a galaxy, measured and expected, and what the universe is made of</title>
  <desc id="dark-d">Top: a graph of speed against distance from the middle. The measured speed stays level at 225 kilometres per second out to 100 000 light years. The speed that the visible matter can hold falls to 92. The gap is filled by dark matter. Bottom: a bar with 5 percent ordinary matter, 27 percent dark matter and 68 percent dark energy.</desc>
  <path d="M75.0 56.5H282.0V117.7L282.0 117.8 L268.2 116.5 L254.4 115.0 L240.6 113.4 L226.8 111.7 L213.0 109.7 L199.2 107.4 L185.4 104.9 L171.6 102.1 L157.8 98.8 L144.0 95.1 L130.2 90.9 L116.4 86.0 L102.6 80.2 L88.8 72.7 L75.0 60.3Z" fill="#7a5bd0" opacity="0.2"/>
  <path d="M52 20V160H296" fill="none" stroke="#14213a" stroke-width="1.8"/>
  <path d="M75.0 56.5H282.0" stroke="#0b6f8c" stroke-width="2.6"/>
  <g fill="#0b6f8c"><circle cx="75.0" cy="56.5" r="4"/><circle cx="98.0" cy="56.5" r="4"/><circle cx="167.0" cy="56.5" r="4"/><circle cx="282.0" cy="56.5" r="4"/></g>
  <path d="M75.0 60.3 L88.8 72.7 L102.6 80.2 L116.4 86.0 L130.2 90.9 L144.0 95.1 L157.8 98.8 L171.6 102.1 L185.4 104.9 L199.2 107.4 L213.0 109.7 L226.8 111.7 L240.6 113.4 L254.4 115.0 L268.2 116.5 L282.0 117.8" fill="none" stroke="#c8452a" stroke-width="2.4" stroke-dasharray="6 4"/>
  <g fill="#14213a">
    <text x="60" y="20">speed of the stars</text>
    <text x="46" y="60.5" text-anchor="end">225</text><text x="46" y="121.7" text-anchor="end">92</text><text x="46" y="164" text-anchor="end">0</text>
    <text x="14" y="36">km/s</text>
    <text x="167.0" y="176" text-anchor="middle">50 000</text><text x="282.0" y="176" text-anchor="middle">100 000 light years</text>
  </g>
  <text x="167.0" y="48.5" text-anchor="middle" fill="#0b6f8c">measured</text>
  <text x="203.8" y="92" text-anchor="middle" fill="#4b2f8f">held by dark matter</text>
  <text x="183.1" y="138" text-anchor="middle" fill="#c8452a">held by what we see</text>
  <path d="M8 190H372" stroke="#c9c2b2" stroke-width="1"/>

  <text x="20" y="208" fill="#14213a">What the universe is made of</text>
  <!-- 340 units are 100 % -->
  <rect x="20" y="218" width="17" height="26" fill="#0b6f8c"/>
  <rect x="37" y="218" width="91.8" height="26" fill="#7a5bd0"/>
  <rect x="128.8" y="218" width="231.2" height="26" fill="#3a4560"/>
  <path d="M28 244V268H34" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="38" y="272" fill="#14213a">5 % ordinary matter</text>
  <text x="83" y="235" text-anchor="middle" fill="#ffffff">27 %</text>
  <text x="244" y="235" text-anchor="middle" fill="#ffffff">68 % dark energy</text>
  <text x="50" y="258" fill="#4b2f8f">dark matter</text>
</svg>
`,"../stations/diagrams/camp-planets.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 292" role="img" aria-labelledby="orr-t orr-d" font-family="inherit" font-size="12.5">
  <title id="orr-t">The tilted axis of the Earth in June and in December</title>
  <desc id="orr-d">The Sun is in the middle. On the left is the Earth in June, on the right the Earth in December. The axis leans to the right in both places. In June the north end leans towards the Sun and most of the circle of latitude of London is in daylight. In December it leans away and most of that circle is in the dark. The circle of Singapore is half in daylight in both. Not to scale.</desc>
  <defs>
    <marker id="orr-k" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <clipPath id="orr-c"><circle r="46"/></clipPath>
    <g id="orr-e">
      <!-- circles of latitude, seen from the side: straight lines square to the axis -->
      <g transform="rotate(23.4)">
        <path d="M0 -66V66" stroke="#14213a" stroke-width="2"/>
        <path d="M-28.6 -36H28.6" stroke="#b06a00" stroke-width="2.6"/>
        <path d="M-46 -1.1H46" stroke="#c8452a" stroke-width="2.6"/>
      </g>
    </g>
  </defs>
  <text x="190" y="16" text-anchor="middle" fill="#14213a">The axis points the same way all year</text>
  <ellipse cx="190" cy="118" rx="112" ry="26" fill="none" stroke="#7a8699" stroke-width="1.4" stroke-dasharray="4 4"/>
  <circle cx="190" cy="118" r="24" fill="#ffc44d" stroke="#b06a00" stroke-width="1.6"/>
  <text x="190" y="122" text-anchor="middle" fill="#14213a">Sun</text>

  <!-- June: the Sun is on the right -->
  <g transform="translate(74 118)">
    <circle r="46" fill="#cfe4f5"/>
    <path d="M0 -46A46 46 0 0 0 0 46Z" fill="#5f6f8c"/>
    <circle r="46" fill="none" stroke="#14213a" stroke-width="1.6"/>
    <use href="#orr-e"/>
  </g>
  <!-- December: the Sun is on the left -->
  <g transform="translate(306 118)">
    <circle r="46" fill="#cfe4f5"/>
    <path d="M0 -46A46 46 0 0 1 0 46Z" fill="#5f6f8c"/>
    <circle r="46" fill="none" stroke="#14213a" stroke-width="1.6"/>
    <use href="#orr-e"/>
  </g>
  <path d="M160 118H130" stroke="#b06a00" stroke-width="2"/>
  <path d="M220 118H250" stroke="#b06a00" stroke-width="2"/>
  <text x="74" y="44" text-anchor="middle" fill="#14213a">June</text>
  <text x="306" y="44" text-anchor="middle" fill="#14213a">December</text>
  <text x="190" y="164" text-anchor="middle" fill="#7a5200">sunlight</text>

  <path d="M8 196H372" stroke="#c9c2b2" stroke-width="1"/>
  <path d="M14 214H34" stroke="#b06a00" stroke-width="3"/>
  <text x="42" y="218" fill="#14213a">London: over 16 h of daylight in June, about 8 h in December</text>
  <path d="M14 234H34" stroke="#c8452a" stroke-width="3"/>
  <text x="42" y="238" fill="#14213a">Singapore: about 12 h of daylight all year</text>
  <path d="M20 245A8 8 0 1 0 28 252" fill="none" stroke="#14213a" stroke-width="2" marker-end="url(#orr-k)"/>
  <text x="42" y="258" fill="#14213a">one turn about the axis: a day</text>
  <path d="M8 278C14 270 34 270 40 278" fill="none" stroke="#7a8699" stroke-width="1.6" stroke-dasharray="4 3"/>
  <text x="48" y="280" fill="#14213a">once round the Sun: a year. Not to scale.</text>
</svg>
`,"../stations/diagrams/camp-singing.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 292" role="img" aria-labelledby="sing-t sing-d" font-family="inherit" font-size="12.5">
  <title id="sing-t">A sound wave from a string to a listener, and an echo from a rock face</title>
  <desc id="sing-d">Top: a vibrating string on the left and an ear on the right with dots of air between them. The dots are crowded together at the compressions and spread out at the rarefactions. The wave travels to the right. A double arrow shows that the particles vibrate to and fro along the same line. Middle: the whole string gives 110 hertz and half the string gives 220 hertz. Bottom: a clap goes to a rock face and back in 0.50 seconds. The rock face is 85 metres away.</desc>
  <defs>
    <marker id="sing-k" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="sing-r" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#c8452a"/></marker>
    <marker id="sing-b" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- the string and the air -->
  <path d="M40 24V84" stroke="#14213a" stroke-width="1.2" stroke-dasharray="2 3"/>
  <path d="M40 24Q54 54 40 84M40 24Q26 54 40 84" fill="none" stroke="#c8452a" stroke-width="2"/>
  <text x="34" y="14" text-anchor="middle" fill="#14213a">string</text>
  <path d="M62.0 34h.01M63.9 34h.01M66.8 34h.01M71.6 34h.01M78.6 34h.01M88.0 34h.01M99.0 34h.01M110.8 34h.01M122.4 34h.01M132.7 34h.01M141.0 34h.01M146.9 34h.01M150.8 34h.01M153.1 34h.01M154.8 34h.01M157.1 34h.01M160.8 34h.01M166.6 34h.01M174.8 34h.01M185.0 34h.01M196.5 34h.01M208.3 34h.01M219.4 34h.01M228.9 34h.01M236.1 34h.01M241.0 34h.01M244.0 34h.01M245.9 34h.01M247.7 34h.01M250.6 34h.01M255.2 34h.01M262.2 34h.01M271.4 34h.01M282.3 34h.01M294.1 34h.01M305.7 34h.01M316.1 34h.01M324.5 34h.01M330.7 34h.01M62.9 42h.01M65.1 42h.01M68.9 42h.01M74.8 42h.01M83.0 42h.01M93.3 42h.01M104.9 42h.01M116.7 42h.01M127.7 42h.01M137.1 42h.01M144.3 42h.01M149.1 42h.01M152.1 42h.01M154.0 42h.01M155.8 42h.01M158.7 42h.01M163.4 42h.01M170.4 42h.01M179.7 42h.01M190.6 42h.01M202.5 42h.01M214.0 42h.01M224.4 42h.01M232.8 42h.01M238.8 42h.01M242.7 42h.01M245.0 42h.01M246.8 42h.01M249.0 42h.01M252.6 42h.01M258.4 42h.01M266.5 42h.01M276.7 42h.01M288.2 42h.01M300.0 42h.01M311.1 42h.01M320.6 42h.01M327.9 42h.01M62.0 50h.01M63.9 50h.01M66.8 50h.01M71.6 50h.01M78.6 50h.01M88.0 50h.01M99.0 50h.01M110.8 50h.01M122.4 50h.01M132.7 50h.01M141.0 50h.01M146.9 50h.01M150.8 50h.01M153.1 50h.01M154.8 50h.01M157.1 50h.01M160.8 50h.01M166.6 50h.01M174.8 50h.01M185.0 50h.01M196.5 50h.01M208.3 50h.01M219.4 50h.01M228.9 50h.01M236.1 50h.01M241.0 50h.01M244.0 50h.01M245.9 50h.01M247.7 50h.01M250.6 50h.01M255.2 50h.01M262.2 50h.01M271.4 50h.01M282.3 50h.01M294.1 50h.01M305.7 50h.01M316.1 50h.01M324.5 50h.01M330.7 50h.01M62.9 58h.01M65.1 58h.01M68.9 58h.01M74.8 58h.01M83.0 58h.01M93.3 58h.01M104.9 58h.01M116.7 58h.01M127.7 58h.01M137.1 58h.01M144.3 58h.01M149.1 58h.01M152.1 58h.01M154.0 58h.01M155.8 58h.01M158.7 58h.01M163.4 58h.01M170.4 58h.01M179.7 58h.01M190.6 58h.01M202.5 58h.01M214.0 58h.01M224.4 58h.01M232.8 58h.01M238.8 58h.01M242.7 58h.01M245.0 58h.01M246.8 58h.01M249.0 58h.01M252.6 58h.01M258.4 58h.01M266.5 58h.01M276.7 58h.01M288.2 58h.01M300.0 58h.01M311.1 58h.01M320.6 58h.01M327.9 58h.01M62.0 66h.01M63.9 66h.01M66.8 66h.01M71.6 66h.01M78.6 66h.01M88.0 66h.01M99.0 66h.01M110.8 66h.01M122.4 66h.01M132.7 66h.01M141.0 66h.01M146.9 66h.01M150.8 66h.01M153.1 66h.01M154.8 66h.01M157.1 66h.01M160.8 66h.01M166.6 66h.01M174.8 66h.01M185.0 66h.01M196.5 66h.01M208.3 66h.01M219.4 66h.01M228.9 66h.01M236.1 66h.01M241.0 66h.01M244.0 66h.01M245.9 66h.01M247.7 66h.01M250.6 66h.01M255.2 66h.01M262.2 66h.01M271.4 66h.01M282.3 66h.01M294.1 66h.01M305.7 66h.01M316.1 66h.01M324.5 66h.01M330.7 66h.01M62.9 74h.01M65.1 74h.01M68.9 74h.01M74.8 74h.01M83.0 74h.01M93.3 74h.01M104.9 74h.01M116.7 74h.01M127.7 74h.01M137.1 74h.01M144.3 74h.01M149.1 74h.01M152.1 74h.01M154.0 74h.01M155.8 74h.01M158.7 74h.01M163.4 74h.01M170.4 74h.01M179.7 74h.01M190.6 74h.01M202.5 74h.01M214.0 74h.01M224.4 74h.01M232.8 74h.01M238.8 74h.01M242.7 74h.01M245.0 74h.01M246.8 74h.01M249.0 74h.01M252.6 74h.01M258.4 74h.01M266.5 74h.01M276.7 74h.01M288.2 74h.01M300.0 74h.01M311.1 74h.01M320.6 74h.01M327.9 74h.01" stroke="#2b62b8" stroke-width="3" stroke-linecap="round"/>
  <path d="M346 38C360 34 368 44 364 56C361 65 356 66 355 74C354 82 344 82 343 74" fill="#e8b48e" stroke="#14213a" stroke-width="1.6"/>
  <path d="M349 48C356 46 359 52 355 58" fill="none" stroke="#14213a" stroke-width="1.4"/>
  <text x="354" y="26" text-anchor="middle" fill="#14213a">ear</text>
  <path d="M154 78V86" stroke="#14213a" stroke-width="1.2"/><text x="154" y="98" text-anchor="middle" fill="#14213a">compression</text>
  <path d="M246 78V86" stroke="#14213a" stroke-width="1.2"/><text x="246" y="98" text-anchor="middle" fill="#14213a">compression</text>
  <path d="M200 30V22" stroke="#14213a" stroke-width="1.2"/><text x="200" y="18" text-anchor="middle" fill="#14213a">rarefaction</text>
  <path d="M64 114H124" stroke="#c8452a" stroke-width="2.2" marker-start="url(#sing-r)" marker-end="url(#sing-r)"/>
  <text x="132" y="118" fill="#c8452a">particles vibrate to and fro</text>
  <path d="M64 132H124" stroke="#0b6f8c" stroke-width="2.6" marker-end="url(#sing-b)"/>
  <text x="132" y="136" fill="#0b6f8c">the wave carries energy to the ear</text>
  <path d="M8 148H372" stroke="#c9c2b2" stroke-width="1"/>

  <!-- length and pitch -->
  <path d="M24 172H224" stroke="#14213a" stroke-width="1.2" stroke-dasharray="2 3"/>
  <path d="M24 172Q124 156 224 172M24 172Q124 188 224 172" fill="none" stroke="#c8452a" stroke-width="2"/>
  <path d="M24 164V180M224 164V180" stroke="#14213a" stroke-width="3"/>
  <text x="236" y="176" fill="#14213a">1.32 m: 110 Hz</text>
  <path d="M24 200H224" stroke="#14213a" stroke-width="1.4"/>
  <path d="M24 200Q74 184 124 200M24 200Q74 216 124 200" fill="none" stroke="#c8452a" stroke-width="2"/>
  <path d="M24 192V208M224 192V208" stroke="#14213a" stroke-width="3"/>
  <rect x="120" y="190" width="8" height="20" rx="2" fill="#e2572f"/>
  <text x="236" y="197" fill="#14213a">0.66 m: 220 Hz,</text>
  <text x="236" y="211" fill="#14213a">one octave higher</text>
  <path d="M8 222H372" stroke="#c9c2b2" stroke-width="1"/>

  <!-- the echo -->
  <path d="M40 236L46 262M52 236L46 262" stroke="#8a4f2a" stroke-width="4" stroke-linecap="round"/>
  <path d="M322 230L334 238L330 250L340 260L336 272H372V228Z" fill="#b7a892" stroke="#14213a" stroke-width="1.4"/>
  <path d="M64 240H316" stroke="#0b6f8c" stroke-width="2.4" marker-end="url(#sing-b)"/>
  <path d="M316 254H64" stroke="#0b6f8c" stroke-width="2.4" stroke-dasharray="7 4" marker-end="url(#sing-b)"/>
  <text x="190" y="234" text-anchor="middle" fill="#0b6f8c">clap</text>
  <text x="190" y="267" text-anchor="middle" fill="#0b6f8c">echo, back after 0.50 s</text>
  <text x="190" y="286" text-anchor="middle" font-weight="700" fill="#14213a">distance = 340 m/s × 0.50 s ÷ 2 = 85 m</text>
</svg>
`,"../stations/diagrams/camp-star-life.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 292" role="img" aria-labelledby="life-t life-d" font-family="inherit" font-size="12.5">
  <title id="life-t">The lives of a star like the Sun and of a massive star</title>
  <desc id="life-d">A cloud of gas and dust leads to two rows. Top row: a star like the Sun, then a red giant, a planetary nebula and a white dwarf. Bottom row: a massive star, then a red supergiant, a supernova and a neutron star or a black hole. An arrow leads from the nebula and the supernova back to new clouds. Sizes are not to scale.</desc>
  <defs>
    <marker id="life-k" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="life-g" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f5c"/></marker>
  </defs>
  <!-- the cloud -->
  <path d="M14 142C6 128 18 112 32 116C38 102 60 102 62 118C78 118 80 140 68 146C68 162 46 168 38 156C24 164 10 156 14 142Z" fill="#b9a3cf" stroke="#14213a" stroke-width="1.4"/>
  <text x="42" y="182" text-anchor="middle" fill="#14213a">cloud of gas</text>
  <text x="42" y="196" text-anchor="middle" fill="#14213a">and dust</text>
  <g stroke="#14213a" stroke-width="1.8" marker-end="url(#life-k)" fill="none">
    <path d="M68 112L92 86"/><path d="M68 160L92 186"/>
    <path d="M130 72H152"/><path d="M216 72H232"/><path d="M296 72H318"/>
    <path d="M138 206H150"/><path d="M224 206H234"/><path d="M302 206H318"/>
  </g>

  <!-- a star like the Sun -->
  <text x="190" y="16" text-anchor="middle" fill="#14213a">Like the Sun: about 10 billion years</text>
  <circle cx="112" cy="72" r="13" fill="#ffd66b" stroke="#a86f00" stroke-width="1.4"/>
  <text x="112" y="112" text-anchor="middle" fill="#14213a">star</text>
  <circle cx="184" cy="72" r="26" fill="#f0743a" stroke="#8a3514" stroke-width="1.4"/>
  <text x="184" y="112" text-anchor="middle" fill="#14213a">red giant</text>
  <circle cx="264" cy="72" r="25" fill="#bfe8dd" stroke="#0b6f5c" stroke-width="5" stroke-opacity="0.55"/>
  <circle cx="264" cy="72" r="3" fill="#ffffff" stroke="#14213a" stroke-width="1"/>
  <text x="264" y="112" text-anchor="middle" fill="#14213a">planetary</text>
  <text x="264" y="126" text-anchor="middle" fill="#14213a">nebula</text>
  <circle cx="344" cy="72" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1.4"/>
  <text x="344" y="112" text-anchor="middle" fill="#14213a">white dwarf</text>

  <!-- a massive star -->
  <circle cx="114" cy="206" r="19" fill="#a9c4f5" stroke="#2b4f9c" stroke-width="1.4"/>
  <text x="114" y="254" text-anchor="middle" fill="#14213a">massive star</text>
  <circle cx="188" cy="206" r="32" fill="#e2572f" stroke="#7a2410" stroke-width="1.4"/>
  <text x="188" y="254" text-anchor="middle" fill="#14213a">supergiant</text>
  <path d="M268 174L275 195L296 186L285 204L304 213L282 216L288 237L269 223L254 240L254 218L234 218L250 205L238 188L259 194Z" fill="#ffd66b" stroke="#a86f00" stroke-width="1.4"/>
  <text x="268" y="254" text-anchor="middle" fill="#14213a">supernova</text>
  <circle cx="344" cy="190" r="4" fill="#dfe8ff" stroke="#14213a" stroke-width="1.4"/>
  <circle cx="344" cy="220" r="8" fill="#14213a" stroke="#f0a53a" stroke-width="2.4"/>
  <text x="344" y="178" text-anchor="middle" fill="#14213a">neutron star</text>
  <text x="344" y="207" text-anchor="middle" fill="#14213a">or</text>
  <text x="344" y="244" text-anchor="middle" fill="#14213a">black hole</text>
  <text x="190" y="272" text-anchor="middle" fill="#14213a">20 times the mass: about 10 million years</text>

  <!-- back into new clouds -->
  <path d="M250 138C200 150 130 146 86 138" fill="none" stroke="#0b6f5c" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#life-g)"/>
  <text x="226" y="160" text-anchor="middle" fill="#0b6f5c">new elements go into new clouds</text>
  <text x="190" y="288" text-anchor="middle" fill="#14213a">Sizes are not to scale.</text>
</svg>
`,"../stations/diagrams/camp-stargazing.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 292" role="img" aria-labelledby="sky-t sky-d" font-family="inherit" font-size="12.5">
  <title id="sky-t">How stars move across the sky of Singapore, and what their colours mean</title>
  <desc id="sky-d">Top: a half circle over a level horizon with east on the left and west on the right. A star rises in the east, climbs 15 degrees in each hour and sets in the west. Bottom: a scale of star colours from orange-red at 3600 kelvins through the yellowish white Sun at 5800 kelvins to blue-white at 12 000 kelvins.</desc>
  <defs>
    <marker id="sky-k" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c8452a"/></marker>
    <linearGradient id="sky-g"><stop offset="0" stop-color="#f0743a"/><stop offset="0.42" stop-color="#fbe6b0"/><stop offset="0.62" stop-color="#eef2fb"/><stop offset="1" stop-color="#7fa6ec"/></linearGradient>
  </defs>
  <path d="M50 172A140 140 0 0 1 330 172Z" fill="#1b2a49"/>
  <path d="M20 172H360" stroke="#14213a" stroke-width="2.4"/>
  <!-- the sky turned by 15, 30, 45 and 60 degrees from the eastern horizon -->
  <g stroke="#7fa0cc" stroke-width="1.2" stroke-dasharray="3 3">
    <path d="M190 172L54.8 135.8M190 172L68.8 102M190 172L91 73M190 172L120 50.8"/>
  </g>
  <g fill="#ffe9a8">
    <circle cx="54.8" cy="135.8" r="4"/><circle cx="68.8" cy="102" r="4"/><circle cx="91" cy="73" r="4"/><circle cx="120" cy="50.8" r="5.5"/>
  </g>
  <path d="M150 38A140 140 0 0 1 226 36" fill="none" stroke="#c8452a" stroke-width="2.4" marker-end="url(#sky-k)" transform="translate(0 -12)"/>
  <g fill="#ffffff">
    <text x="86" y="158">15°</text><text x="98" y="132">30°</text><text x="116" y="108">45°</text><text x="139" y="88">60°</text>
  </g>
  <text x="190" y="150" text-anchor="middle" fill="#ffffff">15° in each hour</text>
  <circle cx="190" cy="172" r="4" fill="#c8452a"/>
  <text x="20" y="190" fill="#14213a">East: stars rise</text>
  <text x="360" y="190" text-anchor="end" fill="#14213a">West: stars set</text>
  <text x="190" y="190" text-anchor="middle" fill="#14213a">you</text>

  <path d="M8 202H372" stroke="#c9c2b2" stroke-width="1"/>
  <text x="20" y="220" fill="#14213a">Colour shows the temperature of a star’s surface</text>
  <rect x="20" y="230" width="340" height="16" rx="8" fill="url(#sky-g)" stroke="#14213a" stroke-width="1"/>
  <g stroke="#14213a" stroke-width="1.4"><path d="M44 246V254M164 246V254M330 246V254"/></g>
  <g fill="#14213a" text-anchor="middle">
    <text x="58" y="268">Betelgeuse</text><text x="58" y="283">3600 K</text>
    <text x="164" y="268">Sun</text><text x="164" y="283">5800 K</text>
    <text x="330" y="268">Rigel</text><text x="330" y="283">12 000 K</text>
  </g>
</svg>
`,"../stations/diagrams/camp-zodiac.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 292" role="img" aria-labelledby="zod-t zod-d" font-family="inherit" font-size="12.5">
  <title id="zod-t">Constellations and signs along the path of the Sun in one year</title>
  <desc id="zod-d">Two strips, each for half a year. The upper row of each strip shows the thirteen constellations with their true widths, the lower row the twelve equal signs. Signs and constellations with the same name have the same colour, and today they are shifted by almost one sign. Ophiuchus lies between Scorpius and Sagittarius and has no sign. Below, a small earth whose tilted axis swings round in a circle.</desc>
  <g fill="#14213a"><text x="12" y="28">March: constellations</text><text x="368" y="28" text-anchor="end">September</text></g>
  <rect x="69.5" y="38" width="47.9" height="26" fill="#7a2f3a"/>
  <text x="93.9" y="55.5" text-anchor="middle" fill="#ffffff">Aries</text>
  <rect x="118.4" y="38" width="71.6" height="26" fill="#6a5a1e"/>
  <text x="154.7" y="55.5" text-anchor="middle" fill="#ffffff">Taurus</text>
  <rect x="191.0" y="38" width="54.1" height="26" fill="#235f52"/>
  <text x="218.6" y="55.5" text-anchor="middle" fill="#ffffff">Gemini</text>
  <rect x="246.1" y="38" width="38.7" height="26" fill="#33467f"/>
  <rect x="285.8" y="38" width="69.8" height="26" fill="#7a2f3a"/>
  <text x="321.2" y="55.5" text-anchor="middle" fill="#ffffff">Leo</text>
  <rect x="356.6" y="38" width="10.4" height="26" fill="#6a5a1e"/>
  <rect x="12.0" y="38" width="56.5" height="26" fill="#33467f"/>
  <text x="40.7" y="55.5" text-anchor="middle" fill="#ffffff">Pisces</text>
  <rect x="12.0" y="68" width="58.3" height="26" fill="#7a2f3a"/>
  <text x="41.7" y="85.5" text-anchor="middle" fill="#ffffff">Aries</text>
  <rect x="71.3" y="68" width="58.3" height="26" fill="#6a5a1e"/>
  <text x="101.0" y="85.5" text-anchor="middle" fill="#ffffff">Taurus</text>
  <rect x="130.7" y="68" width="58.3" height="26" fill="#235f52"/>
  <text x="160.3" y="85.5" text-anchor="middle" fill="#ffffff">Gemini</text>
  <rect x="190.0" y="68" width="58.3" height="26" fill="#33467f"/>
  <text x="219.7" y="85.5" text-anchor="middle" fill="#ffffff">Cancer</text>
  <rect x="249.3" y="68" width="58.3" height="26" fill="#7a2f3a"/>
  <text x="279.0" y="85.5" text-anchor="middle" fill="#ffffff">Leo</text>
  <rect x="308.7" y="68" width="58.3" height="26" fill="#6a5a1e"/>
  <text x="338.3" y="85.5" text-anchor="middle" fill="#ffffff">Virgo</text>
  <text x="265.9" y="55.5" text-anchor="middle" fill="#ffffff" textLength="35" lengthAdjust="spacingAndGlyphs">Cancer</text>
  <text x="12" y="108" fill="#14213a">signs of a horoscope</text>
  <rect x="12.0" y="142" width="74.5" height="26" fill="#6a5a1e"/>
  <text x="49.8" y="159.5" text-anchor="middle" fill="#ffffff">Virgo</text>
  <rect x="87.5" y="142" width="45.0" height="26" fill="#235f52"/>
  <text x="110.5" y="159.5" text-anchor="middle" fill="#ffffff">Libra</text>
  <rect x="133.5" y="142" width="12.0" height="26" fill="#33467f"/>
  <path d="M140.0 142V136" stroke="#14213a"/><text x="144.0" y="133" text-anchor="end" fill="#14213a">Scorpius</text>
  <rect x="146.5" y="142" width="35.8" height="26" fill="#5a5f6b"/>
  <path d="M164.9 142V136" stroke="#14213a"/><text x="160.9" y="133" text-anchor="start" fill="#14213a">Ophiuchus</text>
  <rect x="183.3" y="142" width="65.1" height="26" fill="#7a2f3a"/>
  <text x="216.4" y="159.5" text-anchor="middle" fill="#ffffff" textLength="60" lengthAdjust="spacingAndGlyphs">Sagittarius</text>
  <rect x="249.4" y="142" width="54.0" height="26" fill="#6a5a1e"/>
  <text x="276.9" y="159.5" text-anchor="middle" fill="#ffffff" textLength="49" lengthAdjust="spacingAndGlyphs">Capricornus</text>
  <rect x="304.5" y="142" width="46.8" height="26" fill="#235f52"/>
  <text x="328.3" y="159.5" text-anchor="middle" fill="#ffffff" textLength="42" lengthAdjust="spacingAndGlyphs">Aquarius</text>
  <rect x="352.2" y="142" width="14.8" height="26" fill="#33467f"/>
  <rect x="12.0" y="172" width="58.3" height="26" fill="#235f52"/>
  <text x="41.7" y="189.5" text-anchor="middle" fill="#ffffff">Libra</text>
  <rect x="71.3" y="172" width="58.3" height="26" fill="#33467f"/>
  <text x="101.0" y="189.5" text-anchor="middle" fill="#ffffff">Scorpio</text>
  <rect x="130.7" y="172" width="58.3" height="26" fill="#7a2f3a"/>
  <text x="160.3" y="189.5" text-anchor="middle" fill="#ffffff" textLength="54" lengthAdjust="spacingAndGlyphs">Sagittarius</text>
  <rect x="190.0" y="172" width="58.3" height="26" fill="#6a5a1e"/>
  <text x="219.7" y="189.5" text-anchor="middle" fill="#ffffff" textLength="54" lengthAdjust="spacingAndGlyphs">Capricorn</text>
  <rect x="249.3" y="172" width="58.3" height="26" fill="#235f52"/>
  <text x="279.0" y="189.5" text-anchor="middle" fill="#ffffff">Aquarius</text>
  <rect x="308.7" y="172" width="58.3" height="26" fill="#33467f"/>
  <text x="338.3" y="189.5" text-anchor="middle" fill="#ffffff">Pisces</text>
  <text x="12" y="132" fill="#14213a">September</text><text x="368" y="132" text-anchor="end" fill="#14213a">March</text>
  <path d="M8 208H372" stroke="#c9c2b2" stroke-width="1"/>
  <!-- the swinging axis -->
  <g transform="translate(66 256)">
    <ellipse cx="0" cy="-31" rx="19" ry="5.5" fill="none" stroke="#c8452a" stroke-width="1.8"/>
    <path d="M-3 -25.5L3 -29M-3 -25.5L3 -22" stroke="#c8452a" stroke-width="1.8" fill="none"/>
    <path d="M-15 24L19 -31" stroke="#14213a" stroke-width="2"/>
    <circle r="19" fill="#2f7fd0"/><path d="M-6 -14C2 -16 9 -9 6 -3C2 3 -6 -2 -6 -14M-14 4C-8 2 -4 8 -8 13C-12 13 -15 9 -14 4" fill="#4f9a55"/>
  </g>
  <g fill="#14213a"><text x="112" y="236">The Earth’s axis swings round once in</text><text x="112" y="252">about 26 000 years. In 2000 years the stars</text><text x="112" y="268">have moved on by almost one sign.</text></g>
</svg>
`,"../stations/diagrams/campus-butterfly-pea.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="bpea-t bpea-d" font-family="inherit" font-size="13">
  <title id="bpea-t">The colour of butterfly pea tea at different pH values</title>
  <desc id="bpea-d">A pH scale from 2 to 11. Butterfly pea tea is pink at pH 3 and below, purple at pH 4 and 5, blue from pH 6 to 8, which includes neutral pH 7, and green from pH 9 to 11. Adding lime juice, an acid, lowers the pH. Adding sodium carbonate solution, which is alkaline, raises the pH.</desc>
  <defs>
    <marker id="bpea-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
    <marker id="bpea-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <text x="180" y="18" text-anchor="middle" fill="#14213a" font-weight="700">Butterfly pea tea is a natural indicator</text>

  <!-- what is added -->
  <path d="M168 44H44" stroke="#b5451b" stroke-width="2.4" marker-end="url(#bpea-a)"/>
  <text x="106" y="38" text-anchor="middle" fill="#b5451b" font-weight="700" font-size="12">add lime juice (acid)</text>
  <path d="M192 44H316" stroke="#0b6f8c" stroke-width="2.4" marker-end="url(#bpea-b)"/>
  <text x="254" y="38" text-anchor="middle" fill="#0b6f8c" font-weight="700" font-size="12">add sodium carbonate solution</text>

  <!-- the pH scale: one cell for each whole number from 2 to 11 -->
  <g stroke="#ffffff" stroke-width="1.5">
    <rect x="30" y="58" width="30" height="40" fill="#e8428a"/><rect x="60" y="58" width="30" height="40" fill="#e8428a"/>
    <rect x="90" y="58" width="30" height="40" fill="#803bbd"/><rect x="120" y="58" width="30" height="40" fill="#803bbd"/>
    <rect x="150" y="58" width="30" height="40" fill="#264fcc"/><rect x="180" y="58" width="30" height="40" fill="#264fcc"/><rect x="210" y="58" width="30" height="40" fill="#264fcc"/>
    <rect x="240" y="58" width="30" height="40" fill="#299961"/><rect x="270" y="58" width="30" height="40" fill="#299961"/><rect x="300" y="58" width="30" height="40" fill="#299961"/>
  </g>
  <g fill="#ffffff" font-weight="800" text-anchor="middle" font-size="14">
    <text x="45" y="83">2</text><text x="75" y="83">3</text><text x="105" y="83">4</text><text x="135" y="83">5</text><text x="165" y="83">6</text>
    <text x="195" y="83">7</text><text x="225" y="83">8</text><text x="255" y="83">9</text><text x="285" y="83">10</text><text x="315" y="83">11</text>
  </g>
  <text x="18" y="83" text-anchor="middle" fill="#14213a" font-weight="700">pH</text>

  <!-- the names of the colours -->
  <g text-anchor="middle" font-weight="700">
    <text x="60" y="116" fill="#b02465">pink</text>
    <text x="120" y="116" fill="#6a2ba3">purple</text>
    <text x="195" y="116" fill="#1f41ad">blue</text>
    <text x="285" y="116" fill="#1d7a4b">green</text>
  </g>

  <!-- acidic, neutral, alkaline -->
  <path d="M30 132H178" stroke="#5b6577" stroke-width="1.4"/><path d="M30 127V137M178 127V137" stroke="#5b6577" stroke-width="1.4"/>
  <text x="104" y="150" text-anchor="middle" fill="#14213a">acidic: pH below 7</text>
  <path d="M212 132H330" stroke="#5b6577" stroke-width="1.4"/><path d="M212 127V137M330 127V137" stroke="#5b6577" stroke-width="1.4"/>
  <text x="271" y="150" text-anchor="middle" fill="#14213a">alkaline: pH above 7</text>
  <path d="M195 100V160" stroke="#14213a" stroke-width="1.4" stroke-dasharray="3 3"/>
  <text x="195" y="174" text-anchor="middle" fill="#14213a" font-weight="700">neutral: pH 7</text>

  <!-- what happens on the bench -->
  <rect x="24" y="188" width="312" height="62" rx="8" fill="#f1ecdf"/>
  <text x="36" y="207" fill="#14213a"><tspan font-weight="700" fill="#b5451b">More acid</tspan>, lower pH: blue → purple → pink</text>
  <text x="36" y="225" fill="#14213a"><tspan font-weight="700" fill="#0b6f8c">Alkaline</tspan>, pH above 7: blue → green</text>
  <text x="36" y="242" fill="#5b6577" font-size="12">The exact pH of each change depends on the tea.</text>
</svg>
`,"../stations/diagrams/campus-generator.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="gen-t gen-d" font-family="inherit" font-size="13">
  <title id="gen-t">A simple a.c. generator and its e.m.f. against time</title>
  <desc id="gen-d">A coil turns between the north and south poles of a magnet. Slip rings and brushes connect it to a lamp. Below, a graph of e.m.f. against time is a wave: it is zero when the plane of the coil is at right angles to the field, greatest when the plane is parallel to the field, and it changes direction every half turn. One turn of the coil gives one cycle.</desc>
  <defs>
    <marker id="gen-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5b6577"/></marker>
    <marker id="gen-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- magnet poles -->
  <rect x="38" y="20" width="46" height="84" rx="4" fill="#c0392b"/>
  <text x="61" y="68" text-anchor="middle" font-weight="800" font-size="20" fill="#fff">N</text>
  <rect x="196" y="20" width="46" height="84" rx="4" fill="#2b62b8"/>
  <text x="219" y="68" text-anchor="middle" font-weight="800" font-size="20" fill="#fff">S</text>
  <!-- field lines N to S -->
  <g stroke="#5b6577" stroke-width="1.4" marker-end="url(#gen-a)">
    <path d="M86 36H192"/><path d="M86 62H192"/><path d="M86 88H192"/>
  </g>
  <!-- coil, seen along the shaft: its plane is drawn tilted -->
  <path d="M112 90L168 34" stroke="#c9773a" stroke-width="7" stroke-linecap="round"/>
  <circle cx="140" cy="62" r="5" fill="#14213a"/>
  <path d="M158 84A28 28 0 0 0 166 66" fill="none" stroke="#0b6f8c" stroke-width="2.2" marker-end="url(#gen-r)"/>
  <text x="140" y="14" text-anchor="middle" fill="#14213a" font-weight="700">Coil turns in the magnetic field</text>
  <!-- slip rings, brushes, lamp -->
  <!-- two slip rings on the shaft, a brush on each, and a wire from each brush to the lamp -->
  <rect x="196" y="55" width="7" height="14" rx="1.5" fill="#d9a441" stroke="#14213a" stroke-width="1.2"/>
  <rect x="212" y="55" width="7" height="14" rx="1.5" fill="#d9a441" stroke="#14213a" stroke-width="1.2"/>
  <path d="M145 62H196M203 62H212" stroke="#14213a" stroke-width="2.4"/>
  <rect x="196.5" y="69" width="6" height="8" fill="#5b6577"/>
  <rect x="212.5" y="69" width="6" height="8" fill="#5b6577"/>
  <path d="M199.5 77V118H280V91" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M215.5 77V106H292V91" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <circle cx="286" cy="78" r="14" fill="#ffe7a3" stroke="#14213a" stroke-width="1.6"/>
  <path d="M277 69L295 87M295 69L277 87" stroke="#14213a" stroke-width="1.6"/>
  <text x="286" y="52" text-anchor="middle" fill="#14213a">Lamp</text>
  <text x="212" y="134" text-anchor="middle" fill="#5b6577" font-size="12">two slip rings, each with a brush</text>

  <!-- graph -->
  <path d="M40 150V246" stroke="#14213a" stroke-width="1.6"/>
  <path d="M40 198H336" stroke="#14213a" stroke-width="1.6" marker-end="url(#gen-a)"/>
  <text x="34" y="156" text-anchor="end" fill="#14213a">e.m.f.</text>
  <text x="336" y="216" text-anchor="end" fill="#14213a">time</text>
  <path d="M40 198C60 138 100 138 120 198S180 258 200 198S260 138 280 198" fill="none" stroke="#1d8a4f" stroke-width="2.6"/>
  <path d="M120 150V246M200 150V246" stroke="#5b6577" stroke-width="1" stroke-dasharray="3 3"/>
  <text x="80" y="160" text-anchor="middle" fill="#14213a" font-size="12">half a turn</text>
  <text x="160" y="160" text-anchor="middle" fill="#14213a" font-size="12">half a turn</text>
  <path d="M42 252H198" stroke="#0b6f8c" stroke-width="1.6" marker-end="url(#gen-r)"/>
  <text x="262" y="256" text-anchor="middle" fill="#0b6f8c" font-weight="700" font-size="12">one turn = one cycle</text>
</svg>
`,"../stations/diagrams/campus-hot-bench.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="bench-t bench-d" font-family="inherit" font-size="13">
  <title id="bench-t">Radiation from the Sun reaching a dull black bench and a shiny white bench</title>
  <desc id="bench-d">The same radiation from the Sun reaches two benches. The dull black bench absorbs most of it and reflects little, so it takes in energy at a greater rate and levels off at a higher temperature: 67 degrees Celsius in the model at noon. The shiny white bench reflects most of the radiation and absorbs little, so it levels off at a lower temperature: 41 degrees Celsius in the model.</desc>
  <defs>
    <marker id="bench-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#d8342b"/></marker>
  </defs>

  <!-- the Sun -->
  <circle cx="180" cy="34" r="18" fill="#ffd23a" stroke="#e2a51f" stroke-width="2"/>
  <text x="180" y="72" text-anchor="middle" fill="#14213a" font-size="12">the same radiation reaches both benches</text>

  <!-- radiation reaching each bench -->
  <g stroke="#d8342b" stroke-width="5" marker-end="url(#bench-a)">
    <path d="M78 84V140"/>
    <path d="M262 84V140"/>
  </g>
  <!-- radiation reflected: little by the black, most by the white -->
  <g stroke="#d8342b" marker-end="url(#bench-a)">
    <path d="M112 148L128 110" stroke-width="0.8"/>
    <path d="M296 148L314 106" stroke-width="3.75"/>
  </g>
  <text x="134" y="106" fill="#5b6577" font-size="12">little reflected</text>
  <text x="352" y="94" text-anchor="end" fill="#5b6577" font-size="12">most reflected</text>

  <!-- the benches -->
  <rect x="30" y="152" width="130" height="12" rx="3" fill="#15161a"/>
  <path d="M44 164V192M146 164V192" stroke="#7f878c" stroke-width="5"/>
  <rect x="200" y="152" width="130" height="12" rx="3" fill="#ffffff" stroke="#14213a" stroke-width="1.4"/>
  <path d="M214 165V192M316 165V192" stroke="#7f878c" stroke-width="5"/>
  <path d="M16 193H344" stroke="#c9c3b4" stroke-width="1.5"/>

  <text x="95" y="212" text-anchor="middle" fill="#14213a" font-weight="700">Dull black</text>
  <text x="95" y="228" text-anchor="middle" fill="#14213a" font-size="12">better absorber</text>
  <text x="95" y="250" text-anchor="middle" fill="#b3261e" font-weight="800" font-size="15">67 °C</text>
  <text x="265" y="212" text-anchor="middle" fill="#14213a" font-weight="700">Shiny white</text>
  <text x="265" y="228" text-anchor="middle" fill="#14213a" font-size="12">poorer absorber</text>
  <text x="265" y="250" text-anchor="middle" fill="#0b6f8c" font-weight="800" font-size="15">41 °C</text>
  <text x="180" y="250" text-anchor="middle" fill="#5b6577" font-size="11">model, at noon</text>
</svg>
`,"../stations/diagrams/campus-pandan.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="pan-t pan-d" font-family="inherit" font-size="13">
  <title id="pan-t">Diffusion of scent particles from a crushed leaf, in warm air and in cool air</title>
  <desc id="pan-d">Two tubes of air, each with a piece of crushed leaf at the left end and a nose at the right end. Green scent particles are crowded near the leaf and fewer further away. One particle's path is a zigzag, because it keeps colliding with air particles. The scent as a whole spreads from where it is more concentrated to where it is less concentrated. After the same time the scent has spread further in the warm tube than in the cool tube.</desc>
  <defs>
    <marker id="pan-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
    <marker id="pan-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>

  <text x="180" y="16" text-anchor="middle" fill="#14213a" font-weight="700">The same time after the leaf is crushed</text>

  <!-- warm tube -->
  <text x="40" y="38" fill="#b5451b" font-weight="700">Warm air: particles move faster</text>
  <rect x="40" y="44" width="262" height="40" rx="20" fill="#fbf8f0" stroke="#5b6577" stroke-width="1.6"/>
  <rect x="44" y="52" width="12" height="24" rx="3" fill="#2f8436"/>
  <g fill="#9aa6b6"><circle cx="209" cy="71" r="1.8"/><circle cx="250" cy="77" r="1.8"/><circle cx="237" cy="77" r="1.8"/><circle cx="69" cy="63" r="1.8"/><circle cx="285" cy="68" r="1.8"/><circle cx="275" cy="52" r="1.8"/><circle cx="173" cy="56" r="1.8"/><circle cx="190" cy="66" r="1.8"/><circle cx="65" cy="56" r="1.8"/><circle cx="128" cy="76" r="1.8"/><circle cx="243" cy="54" r="1.8"/><circle cx="250" cy="53" r="1.8"/><circle cx="208" cy="53" r="1.8"/><circle cx="62" cy="75" r="1.8"/><circle cx="111" cy="55" r="1.8"/><circle cx="294" cy="75" r="1.8"/><circle cx="130" cy="78" r="1.8"/><circle cx="189" cy="69" r="1.8"/><circle cx="110" cy="77" r="1.8"/><circle cx="225" cy="78" r="1.8"/><circle cx="273" cy="58" r="1.8"/><circle cx="147" cy="54" r="1.8"/><circle cx="96" cy="51" r="1.8"/><circle cx="133" cy="67" r="1.8"/><circle cx="63" cy="69" r="1.8"/><circle cx="142" cy="58" r="1.8"/></g>
  <g fill="#1d8a4f"><circle cx="231" cy="63" r="2.6"/><circle cx="100" cy="63" r="2.6"/><circle cx="183" cy="51" r="2.6"/><circle cx="298" cy="50" r="2.6"/><circle cx="199" cy="74" r="2.6"/><circle cx="64" cy="73" r="2.6"/><circle cx="107" cy="66" r="2.6"/><circle cx="63" cy="50" r="2.6"/><circle cx="82" cy="78" r="2.6"/><circle cx="84" cy="72" r="2.6"/><circle cx="298" cy="77" r="2.6"/><circle cx="104" cy="60" r="2.6"/><circle cx="136" cy="72" r="2.6"/><circle cx="73" cy="71" r="2.6"/><circle cx="220" cy="75" r="2.6"/><circle cx="66" cy="77" r="2.6"/><circle cx="71" cy="59" r="2.6"/><circle cx="156" cy="77" r="2.6"/><circle cx="103" cy="77" r="2.6"/><circle cx="140" cy="58" r="2.6"/><circle cx="100" cy="54" r="2.6"/><circle cx="70" cy="53" r="2.6"/><circle cx="178" cy="79" r="2.6"/><circle cx="79" cy="50" r="2.6"/><circle cx="298" cy="65" r="2.6"/><circle cx="114" cy="56" r="2.6"/><circle cx="151" cy="74" r="2.6"/><circle cx="122" cy="62" r="2.6"/><circle cx="68" cy="76" r="2.6"/><circle cx="65" cy="64" r="2.6"/><circle cx="243" cy="53" r="2.6"/><circle cx="192" cy="77" r="2.6"/><circle cx="161" cy="73" r="2.6"/><circle cx="73" cy="62" r="2.6"/><circle cx="78" cy="74" r="2.6"/><circle cx="97" cy="63" r="2.6"/><circle cx="298" cy="75" r="2.6"/><circle cx="298" cy="63" r="2.6"/><circle cx="128" cy="71" r="2.6"/><circle cx="127" cy="58" r="2.6"/><circle cx="113" cy="53" r="2.6"/><circle cx="109" cy="79" r="2.6"/><circle cx="298" cy="68" r="2.6"/><circle cx="131" cy="59" r="2.6"/><circle cx="71" cy="57" r="2.6"/><circle cx="213" cy="75" r="2.6"/></g>
  <path d="M312 52q14 10 6 24q-8 4 -10 -4" fill="#e6d3bd" stroke="#5b6577" stroke-width="1.2"/>
  <text x="330" y="96" text-anchor="middle" fill="#5b6577" font-size="12">nose</text>
  <text x="50" y="98" text-anchor="middle" fill="#5b6577" font-size="12">leaf</text>

  <!-- cool tube -->
  <text x="40" y="126" fill="#0b6f8c" font-weight="700">Cool air: particles move more slowly</text>
  <rect x="40" y="132" width="262" height="40" rx="20" fill="#fbf8f0" stroke="#5b6577" stroke-width="1.6"/>
  <rect x="44" y="140" width="12" height="24" rx="3" fill="#2f8436"/>
  <g fill="#9aa6b6"><circle cx="147" cy="161" r="1.8"/><circle cx="245" cy="158" r="1.8"/><circle cx="219" cy="160" r="1.8"/><circle cx="148" cy="158" r="1.8"/><circle cx="128" cy="152" r="1.8"/><circle cx="244" cy="158" r="1.8"/><circle cx="131" cy="165" r="1.8"/><circle cx="215" cy="154" r="1.8"/><circle cx="65" cy="153" r="1.8"/><circle cx="121" cy="157" r="1.8"/><circle cx="171" cy="162" r="1.8"/><circle cx="215" cy="161" r="1.8"/><circle cx="144" cy="156" r="1.8"/><circle cx="236" cy="162" r="1.8"/><circle cx="145" cy="162" r="1.8"/><circle cx="267" cy="158" r="1.8"/><circle cx="292" cy="166" r="1.8"/><circle cx="184" cy="153" r="1.8"/><circle cx="101" cy="162" r="1.8"/><circle cx="283" cy="151" r="1.8"/><circle cx="225" cy="159" r="1.8"/><circle cx="234" cy="142" r="1.8"/><circle cx="246" cy="154" r="1.8"/><circle cx="219" cy="150" r="1.8"/><circle cx="209" cy="160" r="1.8"/><circle cx="212" cy="159" r="1.8"/></g>
  <g fill="#1d8a4f"><circle cx="63" cy="142" r="2.6"/><circle cx="89" cy="157" r="2.6"/><circle cx="74" cy="158" r="2.6"/><circle cx="109" cy="138" r="2.6"/><circle cx="92" cy="144" r="2.6"/><circle cx="65" cy="141" r="2.6"/><circle cx="80" cy="142" r="2.6"/><circle cx="72" cy="138" r="2.6"/><circle cx="92" cy="148" r="2.6"/><circle cx="107" cy="155" r="2.6"/><circle cx="75" cy="164" r="2.6"/><circle cx="62" cy="149" r="2.6"/><circle cx="77" cy="149" r="2.6"/><circle cx="68" cy="162" r="2.6"/><circle cx="84" cy="138" r="2.6"/><circle cx="107" cy="140" r="2.6"/><circle cx="99" cy="147" r="2.6"/><circle cx="103" cy="166" r="2.6"/><circle cx="143" cy="150" r="2.6"/><circle cx="141" cy="156" r="2.6"/><circle cx="84" cy="141" r="2.6"/><circle cx="105" cy="154" r="2.6"/><circle cx="211" cy="166" r="2.6"/><circle cx="106" cy="148" r="2.6"/><circle cx="168" cy="137" r="2.6"/><circle cx="67" cy="154" r="2.6"/><circle cx="107" cy="141" r="2.6"/><circle cx="109" cy="164" r="2.6"/><circle cx="84" cy="150" r="2.6"/><circle cx="74" cy="146" r="2.6"/><circle cx="232" cy="148" r="2.6"/><circle cx="215" cy="164" r="2.6"/><circle cx="105" cy="145" r="2.6"/><circle cx="249" cy="152" r="2.6"/><circle cx="87" cy="147" r="2.6"/><circle cx="258" cy="152" r="2.6"/><circle cx="78" cy="151" r="2.6"/><circle cx="68" cy="156" r="2.6"/><circle cx="90" cy="146" r="2.6"/><circle cx="134" cy="162" r="2.6"/><circle cx="63" cy="153" r="2.6"/><circle cx="77" cy="165" r="2.6"/><circle cx="134" cy="144" r="2.6"/><circle cx="77" cy="142" r="2.6"/><circle cx="274" cy="146" r="2.6"/><circle cx="106" cy="151" r="2.6"/></g>
  <path d="M312 140q14 10 6 24q-8 4 -10 -4" fill="#e6d3bd" stroke="#5b6577" stroke-width="1.2"/>

  <!-- one particle's path -->
  <path d="M70 158L92 146L104 163L124 150L133 166L152 154" fill="none" stroke="#14213a" stroke-width="1.5" marker-end="url(#pan-b)"/>
  <text x="40" y="189" fill="#14213a" font-size="12">One particle takes a random, zigzag path</text>
  <text x="40" y="203" fill="#14213a" font-size="12">as it collides with air particles.</text>

  <!-- net movement -->
  <path d="M60 220H292" stroke="#b5451b" stroke-width="2.6" marker-end="url(#pan-a)"/>
  <text x="60" y="236" fill="#b5451b" font-weight="700" font-size="12">more concentrated</text>
  <text x="300" y="236" text-anchor="end" fill="#b5451b" font-weight="700" font-size="12">less concentrated</text>
  <text x="180" y="253" text-anchor="middle" fill="#14213a">Net movement of the scent: diffusion</text>
</svg>
`,"../stations/diagrams/campus-pond.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="pond-t pond-d" font-family="inherit" font-size="13">
  <title id="pond-t">The pond food chain, and what happens when the tadpoles are removed</title>
  <desc id="pond-d">A food chain: algae, the producer, then tadpoles, then small fish, then a kingfisher. Each arrow points from the organism that is eaten to the organism that eats it and shows the direction of energy flow. Some energy is lost at each step, so the arrows get thinner. When the tadpoles are removed, the algae increase because fewer are eaten, the small fish decrease because they have less food, and later the kingfishers decrease because there are fewer fish.</desc>
  <defs>
    <marker id="pond-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5b6577"/></marker>
  </defs>

  <text x="180" y="16" text-anchor="middle" fill="#14213a" font-weight="700">Energy passes along the food chain</text>

  <!-- energy lost at each step -->
  <g fill="none" stroke="#5b6577" stroke-width="1.3" marker-end="url(#pond-g)">
    <path d="M45 60q-6 -6 0 -11q6 -5 0 -11"/><path d="M135 60q-6 -6 0 -11q6 -5 0 -11"/><path d="M225 60q-6 -6 0 -11q6 -5 0 -11"/><path d="M315 60q-6 -6 0 -11q6 -5 0 -11"/>
  </g>
  <text x="180" y="32" text-anchor="middle" fill="#5b6577" font-size="12">some energy is lost to the environment at each step</text>

  <!-- the chain -->
  <g stroke="#14213a" stroke-width="1.5">
    <rect x="10" y="64" width="70" height="40" rx="8" fill="#dff0e0"/>
    <rect x="100" y="64" width="70" height="40" rx="8" fill="#e4edf2"/>
    <rect x="190" y="64" width="70" height="40" rx="8" fill="#e0edf6"/>
    <rect x="280" y="64" width="70" height="40" rx="8" fill="#f4ecd8"/>
  </g>
  <g text-anchor="middle" fill="#14213a" font-weight="700" font-size="12.5">
    <text x="45" y="88">Algae</text><text x="135" y="88">Tadpoles</text><text x="225" y="88">Small fish</text><text x="315" y="88">Kingfisher</text>
  </g>
  <!-- arrows of energy flow: thinner at each step -->
  <g fill="#b5451b">
    <path d="M82 80.5h8v-4.5l8 8l-8 8v-4.5h-8z"/>
    <path d="M172 81.5h8.5v-4l7.5 6.500l-7.5 6.500v-4h-8.5z"/>
    <path d="M262 82.500h9v-3.500l7 5l-7 5v-3.500h-9z"/>
  </g>
  <g text-anchor="middle" fill="#5b6577" font-size="12">
    <text x="45" y="120">producer</text><text x="135" y="120">eats algae</text><text x="225" y="120">eats tadpoles</text><text x="315" y="120">eats fish</text>
  </g>
  <text x="180" y="140" text-anchor="middle" fill="#b5451b" font-weight="700" font-size="12">Arrow: from the one eaten to the one that eats it</text>

  <!-- the tadpoles are removed -->
  <rect x="8" y="150" width="344" height="104" rx="8" fill="#f1ecdf"/>
  <text x="180" y="168" text-anchor="middle" fill="#14213a" font-weight="700">If the tadpoles are removed</text>
  <g text-anchor="middle" font-weight="800" font-size="17">
    <text x="45" y="188" fill="#1d8a4f">▲</text><text x="135" y="188" fill="#5b6577">✕</text><text x="225" y="188" fill="#b5451b">▼</text><text x="315" y="188" fill="#b5451b">▼</text>
  </g>
  <g text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">
    <text x="45" y="204">Algae</text><text x="135" y="204">Tadpoles</text><text x="225" y="204">Small fish</text><text x="315" y="204">Kingfishers</text>
  </g>
  <g text-anchor="middle" fill="#14213a" font-size="12">
    <text x="45" y="219">increase</text><text x="135" y="219">removed</text><text x="225" y="219">decrease</text><text x="315" y="219">decrease later</text>
  </g>
  <g text-anchor="middle" fill="#5b6577" font-size="11">
    <text x="45" y="233">fewer are eaten</text><text x="225" y="233">less food</text><text x="315" y="233">fewer fish</text>
  </g>
  <text x="180" y="248" text-anchor="middle" fill="#5b6577" font-size="11">A real pond is a food web, so the changes are less simple.</text>
</svg>
`,"../stations/diagrams/campus-swing.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="swing-t swing-d" font-family="inherit" font-size="13">
  <title id="swing-t">Energy stores of a swing at its highest and lowest points</title>
  <desc id="swing-d">A swing hangs from a pivot. At the highest point, 0.80 m above the lowest point, the rider is at rest for a moment: the gravitational potential store holds 320 J and the kinetic store is empty. At the lowest point the gravitational potential store is at its least and the kinetic store is greatest, so the speed is greatest there. A little energy is transferred to the surroundings by friction and air resistance, so the kinetic store never quite reaches 320 J.</desc>
  <defs>
    <marker id="swing-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5b6577"/></marker>
    <marker id="swing-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- frame and pivot -->
  <path d="M110 14H250" stroke="#3c6770" stroke-width="6" stroke-linecap="round"/>
  <circle cx="180" cy="14" r="5" fill="#14213a"/>
  <!-- the path of the rider: 53 degrees either side of the vertical, radius 130 for the 2.0 m swing -->
  <path d="M76 92A130 130 0 0 0 284 92" fill="none" stroke="#5b6577" stroke-width="1.2" stroke-dasharray="4 4"/>
  <!-- the swing at the highest point (left) and at the lowest point -->
  <path d="M180 14L76 92" stroke="#8d9499" stroke-width="2"/>
  <path d="M180 14V144" stroke="#8d9499" stroke-width="2"/>
  <circle cx="76" cy="92" r="10" fill="#e8b33a" stroke="#14213a" stroke-width="1.4"/>
  <circle cx="180" cy="144" r="10" fill="#e8b33a" stroke="#14213a" stroke-width="1.4"/>
  <!-- direction of travel, drawn inside the path -->
  <path d="M100 96A114 114 0 0 0 151 124" fill="none" stroke="#0b6f8c" stroke-width="2.2" marker-end="url(#swing-b)"/>

  <!-- height raised: 0.80 m is 52 units at this scale -->
  <path d="M30 144H166" stroke="#5b6577" stroke-width="1" stroke-dasharray="3 3"/>
  <path d="M30 92H62" stroke="#5b6577" stroke-width="1" stroke-dasharray="3 3"/>
  <path d="M38 96V140" stroke="#5b6577" stroke-width="1.4" marker-start="url(#swing-a)" marker-end="url(#swing-a)"/>
  <text x="45" y="130" fill="#14213a" font-size="11.5">h = 0.80 m</text>

  <!-- labels -->
  <text x="8" y="44" fill="#14213a" font-weight="700">Highest point</text>
  <text x="8" y="59" fill="#5b6577" font-size="11.5">at rest for a moment</text>
  <text x="180" y="172" text-anchor="middle" fill="#14213a" font-weight="700">Lowest point</text>
  <text x="180" y="186" text-anchor="middle" fill="#5b6577" font-size="11.5">greatest speed</text>

  <!-- the stores at each point -->
  <g font-size="11">
    <text x="12" y="209" fill="#14213a">gravitational potential store</text>
    <rect x="12" y="213" width="104" height="8" rx="2" fill="#f0a500"/>
    <text x="121" y="220.5" fill="#14213a">320 J</text>
    <text x="12" y="238" fill="#14213a">kinetic store</text>
    <rect x="12" y="242" width="2" height="8" rx="1" fill="#1798bd"/>
    <text x="19" y="249.5" fill="#14213a">0 J</text>

    <text x="196" y="209" fill="#14213a">gravitational potential store</text>
    <rect x="196" y="213" width="2" height="8" rx="1" fill="#f0a500"/>
    <text x="203" y="220.5" fill="#14213a">0 J</text>
    <text x="196" y="238" fill="#14213a">kinetic store</text>
    <rect x="196" y="242" width="101" height="8" rx="2" fill="#1798bd"/>
    <text x="302" y="249.5" fill="#14213a">greatest</text>
  </g>
  <path d="M178 198V254" stroke="#c9c3b4" stroke-width="1"/>
</svg>
`,"../stations/diagrams/chem-ammonia.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 374" role="img" aria-labelledby="caamm-title caamm-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="caamm-title">What changes the amount of ammonia</title>
  <desc id="caamm-desc">Three small graphs of the ammonia in the gas against time. With iron the line climbs much faster to the same level. At 350 atm it climbs faster than at 200 atm and ends higher. At 550 degrees Celsius it climbs faster than at 450 and ends lower. Below, the yield at equilibrium against pressure from 0 to 400 atm: it rises with the pressure, and at every pressure it is highest at 350 degrees, lower at 450 and lowest at 550.</desc>
  <text transform="translate(12 82) rotate(-90)" text-anchor="middle" font-size="11">% ammonia</text>
  <text x="18" y="14" font-weight="700">Iron</text>
  <path d="M22 34 L22 128 L114 128" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M22 128 L24.3 128 L26.6 128 L28.9 128 L31.2 128 L33.5 128 L35.8 128 L38.1 128 L40.4 128 L42.7 128 L45 128 L47.3 128 L49.6 128 L51.9 128 L54.2 128 L56.5 128 L58.8 128 L61.1 128 L63.4 128 L65.7 128 L68 128 L70.3 128 L72.6 128 L74.9 128 L77.2 128 L79.5 128 L81.8 128 L84.1 128 L86.4 128 L88.7 128 L91 128 L93.3 128 L95.6 128 L97.9 128 L100.2 128 L102.5 128 L104.8 128 L107.1 128 L109.4 128 L111.7 128 L114 128" fill="none" stroke="#5b6577" stroke-width="2.4"/>
  <text x="114" y="123" fill="#5b6577" font-weight="700" text-anchor="end" font-size="11">no iron</text>
  <path d="M22 76.4 L114 76.4" fill="none" stroke="#1565c0" stroke-width="1" stroke-dasharray="3 3"/>
  <path d="M22 128 L24.3 119 L26.6 111.6 L28.9 105.4 L31.2 100.4 L33.5 96.2 L35.8 92.7 L38.1 89.9 L40.4 87.5 L42.7 85.6 L45 84 L47.3 82.7 L49.6 81.6 L51.9 80.7 L54.2 80 L56.5 79.3 L58.8 78.8 L61.1 78.4 L63.4 78.1 L65.7 77.8 L68 77.6 L70.3 77.4 L72.6 77.2 L74.9 77.1 L77.2 77 L79.5 76.9 L81.8 76.8 L84.1 76.7 L86.4 76.7 L88.7 76.6 L91 76.6 L93.3 76.6 L95.6 76.6 L97.9 76.5 L100.2 76.5 L102.5 76.5 L104.8 76.5 L107.1 76.5 L109.4 76.5 L111.7 76.5 L114 76.5" fill="none" stroke="#1565c0" stroke-width="2.4"/>
  <text x="114" y="70.5" fill="#1565c0" font-weight="700" text-anchor="end" font-size="11">iron</text>
  <text x="68" y="142" text-anchor="middle" font-size="11">time</text>
  <text x="18" y="162" font-size="11">much faster,</text>
  <text x="18" y="176" font-size="11">same level</text>
  <text x="135" y="14" font-weight="700">Pressure</text>
  <path d="M139 34 L139 128 L231 128" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M139 76.4 L231 76.4" fill="none" stroke="#1565c0" stroke-width="1" stroke-dasharray="3 3"/>
  <path d="M139 128 L141.3 119 L143.6 111.6 L145.9 105.4 L148.2 100.4 L150.5 96.2 L152.8 92.7 L155.1 89.9 L157.4 87.5 L159.7 85.6 L162 84 L164.3 82.7 L166.6 81.6 L168.9 80.7 L171.2 80 L173.5 79.3 L175.8 78.8 L178.1 78.4 L180.4 78.1 L182.7 77.8 L185 77.6 L187.3 77.4 L189.6 77.2 L191.9 77.1 L194.2 77 L196.5 76.9 L198.8 76.8 L201.1 76.7 L203.4 76.7 L205.7 76.6 L208 76.6 L210.3 76.6 L212.6 76.6 L214.9 76.5 L217.2 76.5 L219.5 76.5 L221.8 76.5 L224.1 76.5 L226.4 76.5 L228.7 76.5 L231 76.5" fill="none" stroke="#1565c0" stroke-width="2.4"/>
  <text x="231" y="89.5" fill="#1565c0" font-weight="700" text-anchor="end" font-size="11">200 atm</text>
  <path d="M139 54 L231 54" fill="none" stroke="#b5451b" stroke-width="1" stroke-dasharray="3 3"/>
  <path d="M139 128 L141.3 106.9 L143.6 91.8 L145.9 81 L148.2 73.3 L150.5 67.8 L152.8 63.9 L155.1 61.1 L157.4 59.1 L159.7 57.6 L162 56.6 L164.3 55.9 L166.6 55.3 L168.9 55 L171.2 54.7 L173.5 54.5 L175.8 54.4 L178.1 54.3 L180.4 54.2 L182.7 54.1 L185 54.1 L187.3 54.1 L189.6 54.1 L191.9 54.1 L194.2 54 L196.5 54 L198.8 54 L201.1 54 L203.4 54 L205.7 54 L208 54 L210.3 54 L212.6 54 L214.9 54 L217.2 54 L219.5 54 L221.8 54 L224.1 54 L226.4 54 L228.7 54 L231 54" fill="none" stroke="#b5451b" stroke-width="2.4"/>
  <text x="231" y="48" fill="#b5451b" font-weight="700" text-anchor="end" font-size="11">350 atm</text>
  <text x="185" y="142" text-anchor="middle" font-size="11">time</text>
  <text x="135" y="162" font-size="11">faster,</text>
  <text x="135" y="176" font-size="11">higher level</text>
  <text x="252" y="14" font-weight="700">Temperature</text>
  <path d="M256 34 L256 128 L348 128" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M256 76.4 L348 76.4" fill="none" stroke="#1565c0" stroke-width="1" stroke-dasharray="3 3"/>
  <path d="M256 128 L258.3 119 L260.6 111.6 L262.9 105.4 L265.2 100.4 L267.5 96.2 L269.8 92.7 L272.1 89.9 L274.4 87.5 L276.7 85.6 L279 84 L281.3 82.7 L283.6 81.6 L285.9 80.7 L288.2 80 L290.5 79.3 L292.8 78.8 L295.1 78.4 L297.4 78.1 L299.7 77.8 L302 77.6 L304.3 77.4 L306.6 77.2 L308.9 77.1 L311.2 77 L313.5 76.9 L315.8 76.8 L318.1 76.7 L320.4 76.7 L322.7 76.6 L325 76.6 L327.3 76.6 L329.6 76.6 L331.9 76.5 L334.2 76.5 L336.5 76.5 L338.8 76.5 L341.1 76.5 L343.4 76.5 L345.7 76.5 L348 76.5" fill="none" stroke="#1565c0" stroke-width="2.4"/>
  <text x="348" y="70.5" fill="#1565c0" font-weight="700" text-anchor="end" font-size="11">450 °C</text>
  <path d="M256 103.2 L348 103.2" fill="none" stroke="#b5451b" stroke-width="1" stroke-dasharray="3 3"/>
  <path d="M256 128 L258.3 109 L260.6 104.5 L262.9 103.5 L265.2 103.3 L267.5 103.2 L269.8 103.2 L272.1 103.2 L274.4 103.2 L276.7 103.2 L279 103.2 L281.3 103.2 L283.6 103.2 L285.9 103.2 L288.2 103.2 L290.5 103.2 L292.8 103.2 L295.1 103.2 L297.4 103.2 L299.7 103.2 L302 103.2 L304.3 103.2 L306.6 103.2 L308.9 103.2 L311.2 103.2 L313.5 103.2 L315.8 103.2 L318.1 103.2 L320.4 103.2 L322.7 103.2 L325 103.2 L327.3 103.2 L329.6 103.2 L331.9 103.2 L334.2 103.2 L336.5 103.2 L338.8 103.2 L341.1 103.2 L343.4 103.2 L345.7 103.2 L348 103.2" fill="none" stroke="#b5451b" stroke-width="2.4"/>
  <text x="348" y="116.2" fill="#b5451b" font-weight="700" text-anchor="end" font-size="11">550 °C</text>
  <text x="302" y="142" text-anchor="middle" font-size="11">time</text>
  <text x="252" y="162" font-size="11">faster,</text>
  <text x="252" y="176" font-size="11">lower level</text>
  <text x="4" y="206" font-weight="700">Yield at equilibrium</text>
  <path d="M40 340 L300 340" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="35" y="344" text-anchor="end" font-size="11">0%</text>
  <path d="M40 305.7 L300 305.7" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="35" y="309.7" text-anchor="end" font-size="11">20%</text>
  <path d="M40 271.4 L300 271.4" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="35" y="275.4" text-anchor="end" font-size="11">40%</text>
  <path d="M40 237.1 L300 237.1" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="35" y="241.1" text-anchor="end" font-size="11">60%</text>
  <text x="40" y="354" text-anchor="middle" font-size="11">0</text>
  <text x="105" y="354" text-anchor="middle" font-size="11">100</text>
  <text x="170" y="354" text-anchor="middle" font-size="11">200</text>
  <text x="235" y="354" text-anchor="middle" font-size="11">300</text>
  <text x="300" y="354" text-anchor="middle" font-size="11">400</text>
  <text x="170" y="368" text-anchor="middle">pressure / atm</text>
  <path d="M40 220 L40 340 L300 340" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M40 340 L45.2 329.6 L50.4 321.1 L55.6 314 L60.8 307.9 L66 302.6 L71.2 297.9 L76.4 293.6 L81.6 289.8 L86.8 286.3 L92 283 L97.2 280.1 L102.4 277.3 L107.6 274.7 L112.8 272.3 L118 270 L123.2 267.8 L128.4 265.8 L133.6 263.9 L138.8 262.1 L144 260.3 L149.2 258.6 L154.4 257 L159.6 255.5 L164.8 254.1 L170 252.7 L175.2 251.3 L180.4 250 L185.6 248.7 L190.8 247.5 L196 246.4 L201.2 245.2 L206.4 244.1 L211.6 243.1 L216.8 242 L222 241 L227.2 240.1 L232.4 239.1 L237.6 238.2 L242.8 237.3 L248 236.4 L253.2 235.6 L258.4 234.8 L263.6 234 L268.8 233.2 L274 232.4 L279.2 231.7 L284.4 230.9 L289.6 230.2 L294.8 229.5 L300 228.8" fill="none" stroke="#1565c0" stroke-width="2.4"/>
  <text x="306" y="232.8" fill="#1565c0" font-weight="700">350 °C</text>
  <path d="M40 340 L45.2 337.2 L50.4 334.5 L55.6 331.9 L60.8 329.5 L66 327.1 L71.2 324.9 L76.4 322.7 L81.6 320.6 L86.8 318.6 L92 316.6 L97.2 314.7 L102.4 312.9 L107.6 311.1 L112.8 309.3 L118 307.7 L123.2 306 L128.4 304.4 L133.6 302.9 L138.8 301.3 L144 299.9 L149.2 298.4 L154.4 297 L159.6 295.7 L164.8 294.3 L170 293 L175.2 291.7 L180.4 290.4 L185.6 289.2 L190.8 288 L196 286.8 L201.2 285.7 L206.4 284.5 L211.6 283.4 L216.8 282.3 L222 281.2 L227.2 280.2 L232.4 279.1 L237.6 278.1 L242.8 277.1 L248 276.1 L253.2 275.1 L258.4 274.2 L263.6 273.2 L268.8 272.3 L274 271.4 L279.2 270.5 L284.4 269.6 L289.6 268.7 L294.8 267.9 L300 267" fill="none" stroke="#1d8a4f" stroke-width="2.4"/>
  <text x="306" y="271" fill="#1d8a4f" font-weight="700">450 °C</text>
  <path d="M40 340 L45.2 339 L50.4 338.1 L55.6 337.1 L60.8 336.2 L66 335.2 L71.2 334.3 L76.4 333.3 L81.6 332.4 L86.8 331.5 L92 330.6 L97.2 329.6 L102.4 328.7 L107.6 327.8 L112.8 326.9 L118 326 L123.2 325.2 L128.4 324.3 L133.6 323.4 L138.8 322.5 L144 321.6 L149.2 320.8 L154.4 319.9 L159.6 319.1 L164.8 318.2 L170 317.4 L175.2 316.5 L180.4 315.7 L185.6 314.9 L190.8 314 L196 313.2 L201.2 312.4 L206.4 311.6 L211.6 310.8 L216.8 310 L222 309.2 L227.2 308.4 L232.4 307.6 L237.6 306.8 L242.8 306 L248 305.3 L253.2 304.5 L258.4 303.7 L263.6 303 L268.8 302.2 L274 301.4 L279.2 300.7 L284.4 300 L289.6 299.2 L294.8 298.5 L300 297.7" fill="none" stroke="#b5451b" stroke-width="2.4"/>
  <text x="306" y="301.7" fill="#b5451b" font-weight="700">550 °C</text>
  <circle cx="202.5" cy="285.4" r="4.5" fill="#1d8a4f" stroke="#14213a" stroke-width="1.2"/>
  <circle cx="190.8" cy="332.3" r="4.5" fill="#1d8a4f" stroke="#14213a" stroke-width="1.2"/>
  <text x="199.8" y="336.3" font-size="11">250 atm: 32%</text>
</svg>
`,"../stations/diagrams/chem-electrolysis.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 300" role="img" aria-labelledby="cel-title cel-desc" font-family="inherit" font-size="12">
  <title id="cel-title">Electrolysis of dilute and of concentrated sodium chloride solution</title>
  <desc id="cel-desc">Two cells side by side, each with a cathode joined to the negative terminal and an anode joined to the positive terminal. In dilute solution hydrogen collects at the cathode and half as much oxygen at the anode. In concentrated solution hydrogen collects at the cathode and about the same volume of chlorine at the anode, and the solution becomes alkaline.</desc>
  <text x="92" y="16" text-anchor="middle" font-weight="700" fill="#5b49b5">Dilute NaCl(aq)</text>
  <rect x="65" y="130" width="54" height="10" fill="#a9d3e6" stroke="#14213a" stroke-width="1.4"/>
  <rect x="88" y="56" width="8" height="74" fill="#a9d3e6" stroke="#14213a" stroke-width="1.4"/>
  <rect x="82" y="38" width="20" height="20" rx="4" fill="#a9d3e6" stroke="#14213a" stroke-width="1.4"/>
  <rect x="43" y="42" width="22" height="108" fill="#a9d3e6"/>
  <rect x="43" y="42" width="22" height="48" fill="#ffffff"/>
  <rect x="51" y="116" width="6" height="34" fill="#23262b"/>
  <path d="M43 150 L43 42 L65 42 L65 150 z" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <rect x="41" y="150" width="26" height="7" fill="#8c4a35"/>
  <rect x="119" y="42" width="22" height="108" fill="#a9d3e6"/>
  <rect x="119" y="42" width="22" height="24" fill="#ffffff"/>
  <rect x="127" y="116" width="6" height="34" fill="#23262b"/>
  <path d="M119 150 L119 42 L141 42 L141 150 z" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <rect x="117" y="150" width="26" height="7" fill="#8c4a35"/>
  <path d="M54 157 L54 172 L83 172 M130 157 L130 172 L101 172" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M83 166 L83 178" stroke="#14213a" stroke-width="3"/><path d="M101 162 L101 182" stroke="#14213a" stroke-width="1.6"/>
  <text x="54" y="36" text-anchor="middle" font-weight="700" fill="#14213a">hydrogen</text>
  <text x="130" y="36" text-anchor="middle" font-weight="700" fill="#14213a">oxygen</text>
  <text x="30" y="168" text-anchor="middle" font-size="11" fill="#14213a">cathode</text><text x="30" y="181" text-anchor="middle" font-size="11" fill="#14213a">(−)</text>
  <text x="154" y="168" text-anchor="middle" font-size="11" fill="#b3261e">anode</text><text x="154" y="181" text-anchor="middle" font-size="11" fill="#b3261e">(+)</text>
  <text x="268" y="16" text-anchor="middle" font-weight="700" fill="#5b49b5">Concentrated NaCl(aq)</text>
  <rect x="241" y="130" width="54" height="10" fill="#a9d3e6" stroke="#14213a" stroke-width="1.4"/>
  <rect x="264" y="56" width="8" height="74" fill="#a9d3e6" stroke="#14213a" stroke-width="1.4"/>
  <rect x="258" y="38" width="20" height="20" rx="4" fill="#a9d3e6" stroke="#14213a" stroke-width="1.4"/>
  <rect x="219" y="42" width="22" height="108" fill="#a9d3e6"/>
  <rect x="219" y="42" width="22" height="48" fill="#ffffff"/>
  <rect x="227" y="116" width="6" height="34" fill="#23262b"/>
  <path d="M219 150 L219 42 L241 42 L241 150 z" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <rect x="217" y="150" width="26" height="7" fill="#8c4a35"/>
  <rect x="295" y="42" width="22" height="108" fill="#a9d3e6"/>
  <rect x="295" y="42" width="22" height="44" fill="#d9e58f"/>
  <rect x="303" y="116" width="6" height="34" fill="#23262b"/>
  <path d="M295 150 L295 42 L317 42 L317 150 z" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <rect x="293" y="150" width="26" height="7" fill="#8c4a35"/>
  <path d="M230 157 L230 172 L259 172 M306 157 L306 172 L277 172" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M259 166 L259 178" stroke="#14213a" stroke-width="3"/><path d="M277 162 L277 182" stroke="#14213a" stroke-width="1.6"/>
  <text x="230" y="36" text-anchor="middle" font-weight="700" fill="#14213a">hydrogen</text>
  <text x="306" y="36" text-anchor="middle" font-weight="700" fill="#5f7000">chlorine</text>
  <text x="206" y="168" text-anchor="middle" font-size="11" fill="#14213a">cathode</text><text x="206" y="181" text-anchor="middle" font-size="11" fill="#14213a">(−)</text>
  <text x="330" y="168" text-anchor="middle" font-size="11" fill="#b3261e">anode</text><text x="330" y="181" text-anchor="middle" font-size="11" fill="#b3261e">(+)</text>
  <line x1="180" y1="8" x2="180" y2="190" stroke="#b9c4cc"/>
  <line x1="8" y1="194" x2="352" y2="194" stroke="#b9c4cc"/>
  <g fill="#14213a">
    <text x="8" y="213" font-weight="700">Cathode, both solutions</text><text x="180" y="213">2H⁺(aq) + 2e⁻ → H₂(g)</text>
    <text x="8" y="234" font-weight="700" fill="#b3261e">Anode, dilute</text><text x="118" y="234">4OH⁻(aq) → O₂(g) + 2H₂O(l) + 4e⁻</text>
    <text x="8" y="255" font-weight="700" fill="#b3261e">Anode, concentrated</text><text x="180" y="255">2Cl⁻(aq) → Cl₂(g) + 2e⁻</text>
    <text x="8" y="280" font-size="11">Dilute: 2 volumes of hydrogen to 1 of oxygen.</text>
    <text x="8" y="294" font-size="11">Concentrated: Na⁺ and OH⁻ are left, so the solution becomes alkaline.</text>
  </g>
</svg>
`,"../stations/diagrams/chem-electroplating.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ce-title ce-desc" font-family="inherit" font-size="11">
  <title id="ce-title">Electroplating a steel key with copper: the circuit, the electrodes and what moves</title>
  <desc id="ce-desc">A d.c. supply is joined to two electrodes in a beaker of aqueous copper(II) sulfate. The copper strip on the left is joined to the positive terminal: it is the anode. The steel key on the right is joined to the negative terminal: it is the cathode. In the wires, arrows show electrons flowing from the negative terminal to the key, and from the copper strip to the positive terminal. In the solution, an arrow shows copper(II) ions moving towards the key, the cathode, and another shows sulfate ions moving towards the copper strip, the anode. At the cathode: copper(II) ion plus two electrons gives copper, a reduction. At the anode: copper gives copper(II) ion plus two electrons, an oxidation.</desc>
  <defs>
    <marker id="ce-e" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#b7791f"/></marker>
    <marker id="ce-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#c2571a"/></marker>
    <marker id="ce-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#14213a"/></marker>
  </defs>
  <!-- the d.c. supply: positive terminal on the left, negative on the right -->
  <rect x="140" y="10" width="80" height="30" rx="4" fill="#39424e"/>
  <text x="180" y="29" text-anchor="middle" fill="#ffffff" font-weight="700">d.c. supply</text>
  <circle cx="140" cy="25" r="7" fill="#c8372d"/><text x="140" y="29" text-anchor="middle" fill="#ffffff" font-weight="700">+</text>
  <circle cx="220" cy="25" r="7" fill="#15181d"/><text x="220" y="29" text-anchor="middle" fill="#ffffff" font-weight="700">−</text>
  <!-- the leads -->
  <path d="M133 25 H112 V78" fill="none" stroke="#c8372d" stroke-width="2.5"/>
  <path d="M227 25 H248 V78" fill="none" stroke="#15181d" stroke-width="2.5"/>
  <!-- electrons: from the negative terminal to the cathode (down the right-hand lead), and from the anode to the positive terminal (up the left-hand lead) -->
  <path d="M258 36 V66" fill="none" stroke="#b7791f" stroke-width="2" marker-end="url(#ce-e)"/>
  <text x="264" y="54" fill="#8a5a10">electrons</text>
  <path d="M102 66 V36" fill="none" stroke="#b7791f" stroke-width="2" marker-end="url(#ce-e)"/>
  <text x="96" y="54" text-anchor="end" fill="#8a5a10">electrons</text>
  <!-- the beaker of copper(II) sulfate solution -->
  <path d="M84 92 V176 Q84 184 92 184 H268 Q276 184 276 176 V92" fill="#cfe4fb" stroke="#14213a" stroke-width="1.5"/>
  <rect x="85" y="104" width="190" height="79" fill="#7fb6f2"/>
  <!-- the copper strip (anode) and the steel key (cathode) -->
  <rect x="106" y="78" width="12" height="92" fill="#c8733a" stroke="#7a4a2a"/>
  <line x1="248" y1="78" x2="248" y2="118" stroke="#6b7480" stroke-width="2"/>
  <circle cx="248" cy="128" r="10" fill="#c8733a" stroke="#6b7480" stroke-width="2"/>
  <rect x="245" y="138" width="6" height="30" fill="#c8733a" stroke="#6b7480"/>
  <rect x="251" y="150" width="7" height="4" fill="#c8733a" stroke="#6b7480"/><rect x="251" y="160" width="7" height="4" fill="#c8733a" stroke="#6b7480"/>
  <text x="80" y="100" text-anchor="end" fill="#14213a" font-weight="700">anode (+)</text>
  <text x="80" y="113" text-anchor="end" fill="#14213a">copper strip</text>
  <text x="282" y="100" fill="#14213a" font-weight="700">cathode (−)</text>
  <text x="282" y="113" fill="#14213a">steel key</text>
  <!-- ions in the solution: Cu2+ towards the cathode, SO4 2- towards the anode -->
  <path d="M150 128 H216" fill="none" stroke="#c2571a" stroke-width="2.5" marker-end="url(#ce-c)"/>
  <text x="183" y="122" text-anchor="middle" fill="#8a3a0c" font-weight="700">Cu²⁺</text>
  <path d="M216 160 H150" fill="none" stroke="#14213a" stroke-width="2.5" marker-end="url(#ce-a)"/>
  <text x="183" y="154" text-anchor="middle" fill="#14213a" font-weight="700">SO₄²⁻</text>
  <text x="180" y="198" text-anchor="middle" fill="#14213a">aqueous copper(II) sulfate: it stays blue</text>
  <g fill="#14213a">
    <text x="12" y="222">Cathode: Cu²⁺(aq) + 2e⁻ → Cu(s)   reduction (gain of electrons)</text>
    <text x="12" y="238">Anode: Cu(s) → Cu²⁺(aq) + 2e⁻   oxidation (loss of electrons)</text>
    <text x="12" y="254" fill="#5b6478">Mass gained by the cathode = mass lost by the anode.</text>
  </g>
</svg>
`,"../stations/diagrams/chem-filtration.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="cfl-title cfl-desc" font-family="inherit" font-size="13">
  <title id="cfl-title">Filtration of a mixture of sand and salt solution, and evaporation of the filtrate</title>
  <desc id="cfl-desc">On the left a mixture of sand and salt solution is poured down a glass rod into a filter funnel lined with folded filter paper. The liquid stays below the edge of the paper. Sand is left on the paper as the residue. Clear salt solution, the filtrate, drips into a conical flask below. On the right the filtrate is heated in an evaporating dish over a Bunsen burner. Water leaves as steam and salt is left.</desc>
  <!-- the beaker, tipped, and the glass rod -->
  <path d="M86 46 L45 54.700 L43.200 46 z" fill="#cdb789"/>
  <path d="M79 12.700 L38 21.500 L45 54.700 L88 45.500" fill="none" stroke="#14213a" stroke-width="1.500" stroke-linejoin="round"/>
  <path d="M87 46 Q88 52 80 92" fill="none" stroke="#cdb789" stroke-width="4"/>
  <line x1="101" y1="16" x2="79" y2="92" stroke="#7d97a6" stroke-width="4" stroke-linecap="round"/>
  <!-- the funnel with its paper -->
  <path d="M30 70 L68 134 L68 172 M116 70 L78 134 L78 172" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <path d="M46 96 L100 96 L73 138 z" fill="#d9e6e2"/>
  <path d="M58 115 L88 115 L73 138 z" fill="#c39a58"/>
  <path d="M38 82 L73 138 L108 82" fill="none" stroke="#c9b77d" stroke-width="4"/>
  <line x1="28" y1="82" x2="126" y2="82" stroke="#b3261e" stroke-width="1.500" stroke-dasharray="5 3"/>
  <!-- the flask -->
  <path d="M60 164 L86 164 L86 184 L112 232 Q115 240 106 240 L40 240 Q31 240 34 232 L60 184 z" fill="#f6fbfd" stroke="#14213a" stroke-width="1.500"/>
  <path d="M46.500 212 L99.500 212 L110 232 Q112 238 106 238 L40 238 Q34 238 36 232 z" fill="#b9ddec"/>
  <g fill="#4d9dbf"><circle cx="73" cy="180" r="2.200"/><circle cx="73" cy="194" r="2.200"/></g>
  <g font-size="12" fill="#14213a">
    <text x="4" y="10">sand in salt solution</text>
    <text x="108" y="30">glass rod</text>
    <text x="130" y="80" fill="#b3261e" font-weight="700">edge of the paper</text>
    <text x="130" y="94" fill="#b3261e">keep the liquid below it</text>
    <text x="124" y="124" font-weight="700">residue: sand</text>
    <text x="124" y="138">insoluble, too big</text>
    <text x="124" y="152">for the holes</text>
    <text x="126" y="212" font-weight="700">filtrate:</text>
    <text x="126" y="226">salt solution</text>
  </g>
  <g stroke="#14213a" stroke-width="1"><line x1="121" y1="121" x2="82" y2="122"/><line x1="123" y1="209" x2="100" y2="222"/></g>
  <!-- evaporation -->
  <line x1="232" y1="146" x2="232" y2="240" stroke="#14213a" stroke-width="2"/>
  <line x1="318" y1="146" x2="318" y2="240" stroke="#14213a" stroke-width="2"/>
  <line x1="226" y1="146" x2="324" y2="146" stroke="#14213a" stroke-width="3"/>
  <path d="M238 122 Q244 144 262 144 L288 144 Q306 144 312 122 z" fill="#f4f3ee" stroke="#14213a" stroke-width="1.500"/>
  <path d="M243 127 L307 127 Q302 141 288 141 L262 141 Q248 141 243 127 z" fill="#b9ddec"/>
  <g fill="#ffffff" stroke="#6d7f8a" stroke-width="0.800"><rect x="262" y="134" width="5" height="5"/><rect x="271" y="135" width="5" height="5"/><rect x="280" y="134" width="5" height="5"/></g>
  <path d="M275 190 Q264 174 275 154 Q286 174 275 190 z" fill="#8ab4f0" stroke="#2e6fd0" stroke-width="1"/>
  <rect x="270" y="190" width="10" height="42" fill="#b7a26a" stroke="#14213a" stroke-width="1"/>
  <path d="M256 240 L294 240 L284 232 L266 232 z" fill="#4a525c"/>
  <g fill="none" stroke="#8fa6b3" stroke-width="2"><path d="M258 116 q-5 -7 0 -13 q5 -6 0 -13"/><path d="M275 114 q-5 -7 0 -13 q5 -6 0 -13"/><path d="M292 116 q-5 -7 0 -13 q5 -6 0 -13"/></g>
  <line x1="20" y1="241" x2="340" y2="241" stroke="#14213a" stroke-width="2"/>
  <g font-size="12" fill="#14213a" text-anchor="middle">
    <text x="275" y="50">water leaves as steam</text>
    <text x="275" y="32" font-weight="700" fill="#5b49b5">Evaporation to dryness</text>
    <text x="275" y="256">salt is left in the dish</text>
    <text x="73" y="256">filtration</text>
  </g>
</svg>
`,"../stations/diagrams/chem-flame-tests.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 290" role="img" aria-labelledby="cft-title cft-desc" font-family="inherit" font-size="12">
  <title id="cft-title">A flame test, the colours of six metals, and where the light comes from</title>
  <desc id="cft-desc">A loop of wire that carries a powder is held at the edge of a blue Bunsen flame. Lithium gives crimson red, sodium yellow, potassium lilac, calcium orange-red, copper blue-green and barium pale green. An electron takes in energy in the hot flame and moves to a higher energy level. It falls back and gives the energy out as light.</desc>
  <g stroke="#14213a" stroke-width="1.4">
    <path d="M38 158 L82 158 L74 150 L46 150 z" fill="#343a43"/>
    <rect x="54" y="96" width="12" height="54" fill="#cdb97e"/>
    <circle cx="60" cy="138" r="3" fill="#14213a"/>
  </g>
  <path d="M60.0 50.0 C65.8 67.5 76.6 75.3 71.9 89.6 Q67.5 96.0 60.0 96.0 Q52.5 96.0 48.1 89.6 C43.4 75.3 54.2 67.5 60.0 50.0 z" fill="#5b8df0" opacity="0.9"/>
  <path d="M63.0 16.0 C70.8 39.6 85.3 50.1 79.1 69.3 Q73.0 78.0 63.0 78.0 Q53.0 78.0 46.9 69.3 C40.7 50.1 55.2 39.6 63.0 16.0 z" fill="#e0103a" opacity="0.85"/>
  <circle cx="69" cy="74" r="4" fill="#ffffff" stroke="#14213a" stroke-width="1.6"/>
  <path d="M72 71 L98 47" stroke="#14213a" stroke-width="1.6"/><path d="M98 47 L122 25" stroke="#4d9ccc" stroke-width="6" stroke-linecap="round"/>
  <g fill="#14213a" font-size="11">
    <text x="94" y="76">clean wire</text><text x="94" y="89">with powder</text>
    <text x="94" y="117">blue flame</text><path d="M91 113 L70 91" stroke="#14213a" stroke-width="1"/>
    <text x="94" y="142">air hole open</text><path d="M91 138 L65 138" stroke="#14213a" stroke-width="1"/>
  </g>
  <rect x="176" y="8" width="178" height="150" rx="8" fill="#10151d"/>
  <path d="M206.0 14.0 C210.3 26.9 218.2 32.7 214.8 43.2 Q211.5 48.0 206.0 48.0 Q200.5 48.0 197.2 43.2 C193.8 32.7 201.7 26.9 206.0 14.0 z" fill="#e0103a"/>
  <text x="206" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">lithium</text>
  <text x="206" y="73" text-anchor="middle" font-size="10" fill="#e6ebf2">crimson red</text>
  <path d="M265.0 14.0 C269.3 26.9 277.2 32.7 273.8 43.2 Q270.5 48.0 265.0 48.0 Q259.5 48.0 256.2 43.2 C252.8 32.7 260.7 26.9 265.0 14.0 z" fill="#ffb400"/>
  <text x="265" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">sodium</text>
  <text x="265" y="73" text-anchor="middle" font-size="10" fill="#e6ebf2">yellow</text>
  <path d="M324.0 14.0 C328.3 26.9 336.2 32.7 332.8 43.2 Q329.5 48.0 324.0 48.0 Q318.5 48.0 315.2 43.2 C311.8 32.7 319.7 26.9 324.0 14.0 z" fill="#b98cf0"/>
  <text x="324" y="61" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">potassium</text>
  <text x="324" y="73" text-anchor="middle" font-size="10" fill="#e6ebf2">lilac</text>
  <path d="M206.0 86.0 C210.3 98.9 218.2 104.7 214.8 115.2 Q211.5 120.0 206.0 120.0 Q200.5 120.0 197.2 115.2 C193.8 104.7 201.7 98.9 206.0 86.0 z" fill="#f4531c"/>
  <text x="206" y="133" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">calcium</text>
  <text x="206" y="145" text-anchor="middle" font-size="10" fill="#e6ebf2">orange-red</text>
  <path d="M265.0 86.0 C269.3 98.9 277.2 104.7 273.8 115.2 Q270.5 120.0 265.0 120.0 Q259.5 120.0 256.2 115.2 C252.8 104.7 260.7 98.9 265.0 86.0 z" fill="#17c3a0"/>
  <text x="265" y="133" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">copper</text>
  <text x="265" y="145" text-anchor="middle" font-size="10" fill="#e6ebf2">blue-green</text>
  <path d="M324.0 86.0 C328.3 98.9 336.2 104.7 332.8 115.2 Q329.5 120.0 324.0 120.0 Q318.5 120.0 315.2 115.2 C311.8 104.7 319.7 98.9 324.0 86.0 z" fill="#a4e36a"/>
  <text x="324" y="133" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">barium</text>
  <text x="324" y="145" text-anchor="middle" font-size="10" fill="#e6ebf2">pale green</text>
  <line x1="8" y1="170" x2="352" y2="170" stroke="#b9c4cc"/>
  <text x="8" y="188" font-weight="700" fill="#5b49b5">Where the light comes from</text>
  <g stroke="#14213a" stroke-width="2"><path d="M20 210 L200 210 M20 268 L200 268"/></g>
  <path d="M66 262 L66 222" stroke="#c2410c" stroke-width="2.4"/><path d="M66 214 L60 225 L72 225 z" fill="#c2410c"/>
  <path d="M150 216 L150 254" stroke="#e0103a" stroke-width="5"/><path d="M150 265 L142 252 L158 252 z" fill="#e0103a"/>
  <circle cx="66" cy="268" r="5" fill="#2f6fc0"/><circle cx="150" cy="210" r="5" fill="#2f6fc0"/>
  <g fill="#14213a" font-size="11">
    <text x="60" y="243" text-anchor="end">heat</text><text x="140" y="243" text-anchor="end">light</text>
    <text x="208" y="214" font-weight="700">higher energy level</text><text x="208" y="272" font-weight="700">lower energy level</text>
    <text x="208" y="236">An electron falls back and</text><text x="208" y="250">gives out energy as light.</text>
  </g>
</svg>
`,"../stations/diagrams/chem-fractional-distillation.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="cfd-title cfd-desc" font-family="inherit" font-size="12">
  <title id="cfd-title">Fractional distillation of ethanol and water, and the temperature at the top of the column</title>
  <desc id="cfd-desc">On the left a round-bottomed flask of ethanol and water is heated. Above it stands a fractionating column packed with glass beads, with a thermometer at the top whose bulb is beside the side arm. A condenser slopes down to a conical flask. Water vapour condenses on the beads and runs back, and ethanol vapour passes over. On the right a graph of temperature against time rises, stays flat at 78 °C while ethanol distils over, rises again, and stays flat at 100 °C while water distils over. The flask is changed between the two flat parts.</desc>
  <!-- flask -->
  <path d="M19.700 206 A25 25 0 0 0 66.300 206 z" fill="#b9ddec"/>
  <path d="M36 168 L36 173 A25 25 0 1 0 50 173 L50 168" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <!-- column with beads -->
  <path d="M38 172 L38 164 L30 156 L30 92 L36 84 L36 50 M48 172 L48 164 L56 156 L56 92 L50 84 L50 74 M50 62 L50 50" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <g fill="#e3f0f6" stroke="#5d7f92" stroke-width="0.900">
    <circle cx="35" cy="152" r="4"/><circle cx="43" cy="152" r="4"/><circle cx="51" cy="152" r="4"/>
    <circle cx="39" cy="145" r="4"/><circle cx="47" cy="145" r="4"/>
    <circle cx="35" cy="138" r="4"/><circle cx="43" cy="138" r="4"/><circle cx="51" cy="138" r="4"/>
    <circle cx="39" cy="131" r="4"/><circle cx="47" cy="131" r="4"/>
    <circle cx="35" cy="124" r="4"/><circle cx="43" cy="124" r="4"/><circle cx="51" cy="124" r="4"/>
    <circle cx="39" cy="117" r="4"/><circle cx="47" cy="117" r="4"/>
    <circle cx="35" cy="110" r="4"/><circle cx="43" cy="110" r="4"/><circle cx="51" cy="110" r="4"/>
    <circle cx="39" cy="103" r="4"/><circle cx="47" cy="103" r="4"/>
    <circle cx="35" cy="96" r="4"/><circle cx="43" cy="96" r="4"/><circle cx="51" cy="96" r="4"/>
  </g>
  <!-- stopper and thermometer -->
  <path d="M33 42 L53 42 L50 54 L36 54 z" fill="#8c4a35" stroke="#14213a" stroke-width="1"/>
  <rect x="41" y="8" width="4" height="56" rx="2" fill="#ffffff" stroke="#14213a" stroke-width="1"/>
  <line x1="43" y1="26" x2="43" y2="62" stroke="#c4202c" stroke-width="1.800"/>
  <circle cx="43" cy="66" r="3.800" fill="#c4202c" stroke="#14213a" stroke-width="1"/>
  <!-- condenser, slope 35 degrees -->
  <g transform="translate(50 62) rotate(35)">
    <path d="M0 0 L122 0 M6 9 L117 9" stroke="#14213a" stroke-width="1.500"/>
    <rect x="30" y="-7" width="72" height="23" rx="6" fill="#a8d2ec" stroke="#14213a" stroke-width="1.500"/>
    <rect x="28" y="0.750" width="76" height="7.500" fill="#f6fbfd"/>
    <path d="M28 0 L106 0 M28 9 L106 9" stroke="#14213a" stroke-width="1.500"/>
    <path d="M38 -7 L38 -15 M44 -7 L44 -15 M86 16 L86 24 M92 16 L92 24" stroke="#14213a" stroke-width="1.500"/>
    <rect x="38.750" y="-15" width="4.500" height="9" fill="#a8d2ec"/>
    <rect x="86.750" y="15" width="4.500" height="9" fill="#a8d2ec"/>
  </g>
  <path d="M150 132 L150 154 M140.700 136.500 L140.700 154" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <circle cx="145.500" cy="166" r="2" fill="#4d9dbf"/>
  <path d="M137 146 L137 170 L122 208 Q120 215 127 215 L164 215 Q171 215 169 208 L154 170 L154 146" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <path d="M128 197 L163 197 L168 209 Q169 214 164 214 L127 214 Q122 214 123 209 z" fill="#b9ddec"/>
  <rect x="112" y="216" width="66" height="20" fill="#c69a65" stroke="#14213a" stroke-width="1"/>
  <!-- flame -->
  <line x1="8" y1="222" x2="78" y2="222" stroke="#14213a" stroke-width="2.500"/>
  <path d="M12 222 L9 237 M74 222 L77 237" stroke="#14213a" stroke-width="1.800"/>
  <path d="M43 234 Q38 229 43 223.500 Q48 229 43 234 z" fill="#8ab4f0" stroke="#2e6fd0" stroke-width="1"/>
  <line x1="4" y1="237" x2="184" y2="237" stroke="#14213a" stroke-width="2"/>
  <g fill="#14213a">
    <text x="54" y="20" font-weight="700">78 °C while</text>
    <text x="54" y="34" font-weight="700">ethanol comes over</text>
    <text x="62" y="150" font-weight="700">glass beads:</text>
    <text x="62" y="163">water runs</text>
    <text x="62" y="176">back down</text>
    <text x="74" y="196">ethanol</text>
    <text x="74" y="210">+ water</text>
    <text x="4" y="253">heat gently</text>
    <text x="118" y="253">ethanol first</text>
  </g>
  <line x1="72" y1="199" x2="60" y2="209" stroke="#14213a" stroke-width="1"/>
  <!-- the graph -->
  <rect x="190" y="44" width="166" height="194" rx="6" fill="#ffffff" stroke="#5b49b5" stroke-width="1.500"/>
  <g stroke="#14213a" stroke-width="1.500" fill="none"><path d="M222 72 L222 212 L348 212"/></g>
  <g stroke="#8796a3" stroke-width="1" stroke-dasharray="4 3"><line x1="222" y1="87" x2="348" y2="87"/><line x1="222" y1="114.500" x2="348" y2="114.500"/></g>
  <path d="M222 181 L234 178 Q243 172 246 140 Q248 115 256 114.500 L298 114.500 Q304 114 307 102 Q310 87 318 87 L346 87" fill="none" stroke="#c4202c" stroke-width="2.500"/>
  <line x1="302" y1="150" x2="302" y2="120" stroke="#5b49b5" stroke-width="1.500"/>
  <g fill="#14213a" font-size="11">
    <text x="198" y="60" font-weight="700" fill="#5b49b5">Temperature at the top</text>
    <text x="196" y="91">100</text>
    <text x="202" y="118">78</text>
    <text x="200" y="76">°C</text>
    <text x="322" y="226">time</text>
    <text x="254" y="129" fill="#b3261e">ethanol</text>
    <text x="316" y="81" fill="#1f56a8">water</text>
    <text x="272" y="163" fill="#5b49b5" font-weight="700">change the</text>
    <text x="272" y="176" fill="#5b49b5" font-weight="700">flask here</text>
  </g>
</svg>
`,"../stations/diagrams/chem-fractions.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="cf-title cf-desc" font-family="inherit" font-size="13">
  <title id="cf-title">A fractionating column for crude oil, with the seven fractions and their uses</title>
  <desc id="cf-desc">Heated crude oil enters the foot of a tall column from a furnace. The column is hottest at the bottom and coolest at the top. Seven fractions leave it, from the top down: petroleum gas (fuel for cooking), petrol (fuel for cars), naphtha (chemical feedstock), kerosene (aircraft fuel), diesel (buses and lorries), lubricating oil (lubricants, waxes and polishes) and bitumen (road surfaces). An arrow beside the column shows that boiling points and the size of the molecules increase downwards.</desc>
  <defs>
    <linearGradient id="cf-heat" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4f9be0"/>
      <stop offset="0.5" stop-color="#f1c84a"/>
      <stop offset="1" stop-color="#d7421f"/>
    </linearGradient>
  </defs>
  <!-- the furnace and the feed -->
  <rect x="8" y="196" width="46" height="40" fill="#b5634a" stroke="#14213a" stroke-width="1.5"/>
  <path d="M22 230 Q31 206 40 230 z" fill="#f1a13a"/>
  <text x="31" y="250" text-anchor="middle" font-size="11" fill="#14213a">furnace</text>
  <path d="M54 216 H86" stroke="#14213a" stroke-width="3" fill="none"/>
  <text x="34" y="188" text-anchor="middle" font-size="11" fill="#14213a">crude oil</text>
  <!-- the column -->
  <rect x="86" y="14" width="44" height="222" rx="10" fill="url(#cf-heat)" stroke="#14213a" stroke-width="1.5"/>
  <text x="108" y="30" text-anchor="middle" font-size="10" fill="#14213a">cool</text>
  <text x="108" y="230" text-anchor="middle" font-size="10" fill="#ffffff">hot</text>
  <!-- the draw-offs -->
  <g stroke="#14213a" stroke-width="2">
    <line x1="130" y1="24" x2="152" y2="24"/>
    <line x1="130" y1="58" x2="152" y2="58"/>
    <line x1="130" y1="92" x2="152" y2="92"/>
    <line x1="130" y1="126" x2="152" y2="126"/>
    <line x1="130" y1="160" x2="152" y2="160"/>
    <line x1="130" y1="194" x2="152" y2="194"/>
    <line x1="130" y1="228" x2="152" y2="228"/>
  </g>
  <g>
    <rect x="154" y="17" width="12" height="14" fill="#e6f1f4" stroke="#14213a"/>
    <rect x="154" y="51" width="12" height="14" fill="#f3e9a6" stroke="#14213a"/>
    <rect x="154" y="85" width="12" height="14" fill="#e8cf6a" stroke="#14213a"/>
    <rect x="154" y="119" width="12" height="14" fill="#d9a441" stroke="#14213a"/>
    <rect x="154" y="153" width="12" height="14" fill="#a86a2a" stroke="#14213a"/>
    <rect x="154" y="187" width="12" height="14" fill="#5a3a1c" stroke="#14213a"/>
    <rect x="154" y="221" width="12" height="14" fill="#15110e" stroke="#14213a"/>
  </g>
  <g fill="#14213a" font-size="11">
    <text x="172" y="22" font-weight="700">petroleum gas</text><text x="172" y="34">fuel for cooking</text>
    <text x="172" y="56" font-weight="700">petrol</text><text x="172" y="68">fuel for cars</text>
    <text x="172" y="90" font-weight="700">naphtha</text><text x="172" y="102">chemical feedstock</text>
    <text x="172" y="124" font-weight="700">kerosene (paraffin)</text><text x="172" y="136">aircraft fuel</text>
    <text x="172" y="158" font-weight="700">diesel</text><text x="172" y="170">buses and lorries</text>
    <text x="172" y="192" font-weight="700">lubricating oil</text><text x="172" y="204">lubricants, waxes, polishes</text>
    <text x="172" y="226" font-weight="700">bitumen</text><text x="172" y="238">road surfaces</text>
  </g>
  <!-- the trend -->
  <line x1="338" y1="24" x2="338" y2="216" stroke="#b5451b" stroke-width="2"/>
  <path d="M332 216 L338 230 L344 216 z" fill="#b5451b"/>
  <text transform="translate(330 120) rotate(-90)" text-anchor="middle" font-size="11" fill="#b5451b" font-weight="700">higher boiling points, bigger molecules</text>
</svg>
`,"../stations/diagrams/chem-gas-tests.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="cg-title cg-desc" font-family="inherit" font-size="8.500">
  <title id="cg-title">How four gases are made and the test that identifies each</title>
  <desc id="cg-desc">A chart with four rows. Hydrogen, made from zinc and dilute hydrochloric acid, burns with a pop with a lighted splint. Carbon dioxide, made from marble chips and dilute hydrochloric acid, gives a white precipitate with limewater. Oxygen, made from hydrogen peroxide with manganese(IV) oxide as a catalyst, relights a glowing splint. Ammonia, made by warming ammonium chloride with aqueous sodium hydroxide, turns damp red litmus paper blue. A note below says that chlorine and sulfur dioxide are toxic and are shown only in sealed jars: chlorine, a greenish-yellow gas, turns damp blue litmus paper red and then bleaches it; sulfur dioxide turns acidified aqueous potassium manganate(VII) from purple to colourless.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <rect x="2" y="2" width="356" height="22" rx="4" fill="#5b49b5"/>
  <g fill="#ffffff" font-weight="700" font-size="9.500">
    <text x="8" y="17">Gas</text>
    <text x="84" y="17">Made from</text>
    <text x="204" y="17">Test</text>
    <text x="268" y="17">What you see</text>
  </g>
  <g>
    <rect x="2" y="28" width="356" height="44" rx="3" fill="#faf9fd"/>
    <text x="8" y="47" font-size="10" font-weight="700" fill="#14213a">Hydrogen</text>
    <text x="8" y="60" fill="#44506a">H₂</text>
    <text x="84" y="47" fill="#14213a">zinc + dilute</text>
    <text x="84" y="59" fill="#14213a">hydrochloric acid</text>
    <line x1="210" y1="49" x2="224" y2="65" stroke="#b98a54" stroke-width="2.500" stroke-linecap="round"/><path d="M210 49 q-5 -7 0 -15 q5 8 0 15 z" fill="#ffb428" stroke="#d9641a" stroke-width="0.800"/><path d="M229 51 h9 m-3 -3 l3 3 l-3 3" fill="none" stroke="#14213a" stroke-width="1.200"/><line x1="246" y1="49" x2="260" y2="65" stroke="#b98a54" stroke-width="2.500" stroke-linecap="round"/><path d="M246 37 l2.500 5 l5.500 -2 l-2 5.500 l5 2.500 l-5 2.500 l2 5.500 l-5.500 -2 l-2.500 5 l-2.500 -5 l-5.500 2 l2 -5.500 l-5 -2.500 l5 -2.500 l-2 -5.500 l5.500 2 z" fill="#ffd66b" stroke="#d9641a" stroke-width="0.800"/><text x="246" y="50.5" font-size="6" font-weight="700" text-anchor="middle" fill="#14213a">pop</text>
    <text x="268" y="47" fill="#14213a">lighted splint:</text>
    <text x="268" y="59" font-weight="700" fill="#14213a">burns with a "pop"</text>
  </g>
  <g>
    <rect x="2" y="74" width="356" height="44" rx="3" fill="#f3f0fa"/>
    <text x="8" y="93" font-size="10" font-weight="700" fill="#14213a">Carbon dioxide</text>
    <text x="8" y="106" fill="#44506a">CO₂</text>
    <text x="84" y="93" fill="#14213a">marble chips + dilute</text>
    <text x="84" y="105" fill="#14213a">hydrochloric acid</text>
    <path d="M208 85 v16 a5 5 0 0 0 10 0 v-16" fill="#f4f8fb" stroke="#14213a" stroke-width="1"/><path d="M208.5 93 v8 a4.500 4.500 0 0 0 9 0 v-8 z" fill="#d3e4ec"/><path d="M227 97 h9 m-3 -3 l3 3 l-3 3" fill="none" stroke="#14213a" stroke-width="1.200"/><path d="M244 85 v16 a5 5 0 0 0 10 0 v-16" fill="#f4f8fb" stroke="#14213a" stroke-width="1"/><path d="M244.5 93 v8 a4.500 4.500 0 0 0 9 0 v-8 z" fill="#ffffff"/><g fill="#9aa7b5"><circle cx="247" cy="99" r="0.800"/><circle cx="250" cy="102" r="0.800"/><circle cx="251" cy="97" r="0.800"/></g>
    <text x="268" y="93" fill="#14213a">limewater:</text>
    <text x="268" y="105" font-weight="700" fill="#14213a">white precipitate</text>
  </g>
  <g>
    <rect x="2" y="120" width="356" height="44" rx="3" fill="#faf9fd"/>
    <text x="8" y="139" font-size="10" font-weight="700" fill="#14213a">Oxygen</text>
    <text x="8" y="152" fill="#44506a">O₂</text>
    <text x="84" y="139" fill="#14213a">hydrogen peroxide +</text>
    <text x="84" y="151" fill="#14213a">manganese(IV) oxide</text>
    <line x1="210" y1="141" x2="224" y2="157" stroke="#b98a54" stroke-width="2.500" stroke-linecap="round"/><circle cx="210" cy="141" r="2.500" fill="#ff5a14"/><path d="M229 143 h9 m-3 -3 l3 3 l-3 3" fill="none" stroke="#14213a" stroke-width="1.200"/><line x1="246" y1="141" x2="260" y2="157" stroke="#b98a54" stroke-width="2.500" stroke-linecap="round"/><path d="M246 141 q-5.75 -8.049999999999999 0 -17.25 q5.75 9.2 0 17.25 z" fill="#ffb428" stroke="#d9641a" stroke-width="0.800"/>
    <text x="268" y="139" fill="#14213a">glowing splint:</text>
    <text x="268" y="151" font-weight="700" fill="#14213a">relights</text>
  </g>
  <g>
    <rect x="2" y="166" width="356" height="44" rx="3" fill="#f3f0fa"/>
    <text x="8" y="185" font-size="10" font-weight="700" fill="#14213a">Ammonia</text>
    <text x="8" y="198" fill="#44506a">NH₃</text>
    <text x="84" y="185" fill="#14213a">ammonium chloride + aqueous</text>
    <text x="84" y="197" fill="#14213a">sodium hydroxide, warmed</text>
    <rect x="210" y="177" width="7" height="22" fill="#d8343c" stroke="#14213a" stroke-width="0.800"/><path d="M227 189 h9 m-3 -3 l3 3 l-3 3" fill="none" stroke="#14213a" stroke-width="1.200"/><rect x="246" y="177" width="7" height="22" fill="#2848c8" stroke="#14213a" stroke-width="0.800"/>
    <text x="268" y="185" fill="#14213a">damp red litmus</text>
    <text x="268" y="197" font-weight="700" fill="#14213a">paper: turns blue</text>
  </g>
  <rect x="2" y="214" width="356" height="44" rx="3" fill="#fdecea" stroke="#c8372d" stroke-width="1"/>
  <g fill="#14213a" font-size="7.800">
    <text x="8" y="226" font-weight="700">Toxic: shown only in sealed jars, as kept in a fume cupboard.</text>
    <text x="8" y="238">Chlorine (greenish-yellow) turns damp blue litmus paper red, then bleaches it.</text>
    <text x="8" y="250">Sulfur dioxide turns acidified aqueous potassium manganate(VII) from purple to colourless.</text>
  </g>
</svg>
`,"../stations/diagrams/chem-ion-tests.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ci-title ci-desc" font-family="inherit" font-size="8">
  <title id="ci-title">Tests for six cations with aqueous sodium hydroxide and aqueous ammonia</title>
  <desc id="ci-desc">A chart. Each row is a cation and shows a test-tube after a few drops of the reagent and after the reagent is in excess. With aqueous sodium hydroxide: copper(II) gives a light blue precipitate, insoluble in excess; iron(II) a green precipitate, insoluble in excess; iron(III) a red-brown precipitate, insoluble in excess; zinc and aluminium a white precipitate, soluble in excess giving a colourless solution; calcium a white precipitate, insoluble in excess. With aqueous ammonia: copper(II) gives a light blue precipitate, soluble in excess giving a dark blue solution; iron(II) a green precipitate, insoluble in excess; iron(III) a red-brown precipitate, insoluble in excess; zinc a white precipitate, soluble in excess giving a colourless solution; aluminium a white precipitate, insoluble in excess; calcium no precipitate, or a very slight white precipitate.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <rect x="2" y="2" width="356" height="30" rx="4" fill="#5b49b5"/>
  <g fill="#ffffff" font-weight="700">
    <text x="8" y="21" font-size="10">Cation</text>
    <text x="78" y="14" font-size="9.500">Aqueous sodium hydroxide</text>
    <text x="78" y="26" font-weight="400">a few drops, then in excess</text>
    <text x="220" y="14" font-size="9.500">Aqueous ammonia</text>
    <text x="220" y="26" font-weight="400">a few drops, then in excess</text>
  </g>
  <g>
    <rect x="2" y="36" width="356" height="32" rx="3" fill="#faf9fd"/>
    <text x="8" y="50" font-size="10" font-weight="700" fill="#14213a">copper(II)</text>
    <text x="8" y="62" fill="#44506a">Cu²⁺, blue</text>
    <path d="M78 39 L78 59 A6 6 0 0 0 90 59 L90 39 z" fill="#f4f8fb"/><path d="M78 53.3 L78 59 A6 6 0 0 0 90 59 L90 53.3 z" fill="#3f9fe0"/><path d="M78 58.21 L78 59 A6 6 0 0 0 90 59 L90 58.21 z" fill="#a3d6f7"/><path d="M78 39 L78 59 A6 6 0 0 0 90 59 L90 39" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M95 39 L95 59 A6 6 0 0 0 107 59 L107 39 z" fill="#f4f8fb"/><path d="M95 44.2 L95 59 A6 6 0 0 0 107 59 L107 44.2 z" fill="#d3e4ec"/><path d="M95 52.94 L95 59 A6 6 0 0 0 107 59 L107 52.94 z" fill="#a3d6f7"/><path d="M95 39 L95 59 A6 6 0 0 0 107 59 L107 39" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="113" y="50" font-weight="700" fill="#14213a">light blue precipitate</text>
    <text x="113" y="61" fill="#14213a">insoluble in excess</text>
    <path d="M220 39 L220 59 A6 6 0 0 0 232 59 L232 39 z" fill="#f4f8fb"/><path d="M220 53.3 L220 59 A6 6 0 0 0 232 59 L232 53.3 z" fill="#3f9fe0"/><path d="M220 58.21 L220 59 A6 6 0 0 0 232 59 L232 58.21 z" fill="#a3d6f7"/><path d="M220 39 L220 59 A6 6 0 0 0 232 59 L232 39" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M237 39 L237 59 A6 6 0 0 0 249 59 L249 39 z" fill="#f4f8fb"/><path d="M237 44.2 L237 59 A6 6 0 0 0 249 59 L249 44.2 z" fill="#14228f"/><path d="M237 39 L237 59 A6 6 0 0 0 249 59 L249 39" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="255" y="46" font-weight="700" fill="#14213a">light blue precipitate</text>
    <text x="255" y="55" fill="#14213a">soluble in excess:</text>
    <text x="255" y="64" fill="#14213a">dark blue solution</text>
  </g>
  <g>
    <rect x="2" y="70" width="356" height="32" rx="3" fill="#f3f0fa"/>
    <text x="8" y="84" font-size="10" font-weight="700" fill="#14213a">iron(II)</text>
    <text x="8" y="96" fill="#44506a">Fe²⁺, pale green</text>
    <path d="M78 73 L78 93 A6 6 0 0 0 90 93 L90 73 z" fill="#f4f8fb"/><path d="M78 87.3 L78 93 A6 6 0 0 0 90 93 L90 87.3 z" fill="#c3e2ae"/><path d="M78 92.21 L78 93 A6 6 0 0 0 90 93 L90 92.21 z" fill="#4c8a42"/><path d="M78 73 L78 93 A6 6 0 0 0 90 93 L90 73" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M95 73 L95 93 A6 6 0 0 0 107 93 L107 73 z" fill="#f4f8fb"/><path d="M95 78.2 L95 93 A6 6 0 0 0 107 93 L107 78.2 z" fill="#d3e4ec"/><path d="M95 86.94 L95 93 A6 6 0 0 0 107 93 L107 86.94 z" fill="#4c8a42"/><path d="M95 73 L95 93 A6 6 0 0 0 107 93 L107 73" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="113" y="84" font-weight="700" fill="#14213a">green precipitate</text>
    <text x="113" y="95" fill="#14213a">insoluble in excess</text>
    <path d="M220 73 L220 93 A6 6 0 0 0 232 93 L232 73 z" fill="#f4f8fb"/><path d="M220 87.3 L220 93 A6 6 0 0 0 232 93 L232 87.3 z" fill="#c3e2ae"/><path d="M220 92.21 L220 93 A6 6 0 0 0 232 93 L232 92.21 z" fill="#4c8a42"/><path d="M220 73 L220 93 A6 6 0 0 0 232 93 L232 73" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M237 73 L237 93 A6 6 0 0 0 249 93 L249 73 z" fill="#f4f8fb"/><path d="M237 78.2 L237 93 A6 6 0 0 0 249 93 L249 78.2 z" fill="#d3e4ec"/><path d="M237 86.94 L237 93 A6 6 0 0 0 249 93 L249 86.94 z" fill="#4c8a42"/><path d="M237 73 L237 93 A6 6 0 0 0 249 93 L249 73" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="255" y="84" font-weight="700" fill="#14213a">green precipitate</text>
    <text x="255" y="95" fill="#14213a">insoluble in excess</text>
  </g>
  <g>
    <rect x="2" y="104" width="356" height="32" rx="3" fill="#faf9fd"/>
    <text x="8" y="118" font-size="10" font-weight="700" fill="#14213a">iron(III)</text>
    <text x="8" y="130" fill="#44506a">Fe³⁺, yellow</text>
    <path d="M78 107 L78 127 A6 6 0 0 0 90 127 L90 107 z" fill="#f4f8fb"/><path d="M78 121.3 L78 127 A6 6 0 0 0 90 127 L90 121.3 z" fill="#e8c436"/><path d="M78 126.21 L78 127 A6 6 0 0 0 90 127 L90 126.21 z" fill="#8a3a1b"/><path d="M78 107 L78 127 A6 6 0 0 0 90 127 L90 107" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M95 107 L95 127 A6 6 0 0 0 107 127 L107 107 z" fill="#f4f8fb"/><path d="M95 112.2 L95 127 A6 6 0 0 0 107 127 L107 112.2 z" fill="#d3e4ec"/><path d="M95 120.94 L95 127 A6 6 0 0 0 107 127 L107 120.94 z" fill="#8a3a1b"/><path d="M95 107 L95 127 A6 6 0 0 0 107 127 L107 107" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="113" y="118" font-weight="700" fill="#14213a">red-brown precipitate</text>
    <text x="113" y="129" fill="#14213a">insoluble in excess</text>
    <path d="M220 107 L220 127 A6 6 0 0 0 232 127 L232 107 z" fill="#f4f8fb"/><path d="M220 121.3 L220 127 A6 6 0 0 0 232 127 L232 121.3 z" fill="#e8c436"/><path d="M220 126.21 L220 127 A6 6 0 0 0 232 127 L232 126.21 z" fill="#8a3a1b"/><path d="M220 107 L220 127 A6 6 0 0 0 232 127 L232 107" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M237 107 L237 127 A6 6 0 0 0 249 127 L249 107 z" fill="#f4f8fb"/><path d="M237 112.2 L237 127 A6 6 0 0 0 249 127 L249 112.2 z" fill="#d3e4ec"/><path d="M237 120.94 L237 127 A6 6 0 0 0 249 127 L249 120.94 z" fill="#8a3a1b"/><path d="M237 107 L237 127 A6 6 0 0 0 249 127 L249 107" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="255" y="118" font-weight="700" fill="#14213a">red-brown precipitate</text>
    <text x="255" y="129" fill="#14213a">insoluble in excess</text>
  </g>
  <g>
    <rect x="2" y="138" width="356" height="32" rx="3" fill="#f3f0fa"/>
    <text x="8" y="152" font-size="10" font-weight="700" fill="#14213a">zinc</text>
    <text x="8" y="164" fill="#44506a">Zn²⁺, colourless</text>
    <path d="M78 141 L78 161 A6 6 0 0 0 90 161 L90 141 z" fill="#f4f8fb"/><path d="M78 155.3 L78 161 A6 6 0 0 0 90 161 L90 155.3 z" fill="#d3e4ec"/><path d="M78 160.21 L78 161 A6 6 0 0 0 90 161 L90 160.21 z" fill="#ffffff"/><path d="M78 141 L78 161 A6 6 0 0 0 90 161 L90 141" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M95 141 L95 161 A6 6 0 0 0 107 161 L107 141 z" fill="#f4f8fb"/><path d="M95 146.2 L95 161 A6 6 0 0 0 107 161 L107 146.2 z" fill="#d3e4ec"/><path d="M95 141 L95 161 A6 6 0 0 0 107 161 L107 141" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="113" y="148" font-weight="700" fill="#14213a">white precipitate</text>
    <text x="113" y="157" fill="#14213a">soluble in excess:</text>
    <text x="113" y="166" fill="#14213a">colourless solution</text>
    <path d="M220 141 L220 161 A6 6 0 0 0 232 161 L232 141 z" fill="#f4f8fb"/><path d="M220 155.3 L220 161 A6 6 0 0 0 232 161 L232 155.3 z" fill="#d3e4ec"/><path d="M220 160.21 L220 161 A6 6 0 0 0 232 161 L232 160.21 z" fill="#ffffff"/><path d="M220 141 L220 161 A6 6 0 0 0 232 161 L232 141" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M237 141 L237 161 A6 6 0 0 0 249 161 L249 141 z" fill="#f4f8fb"/><path d="M237 146.2 L237 161 A6 6 0 0 0 249 161 L249 146.2 z" fill="#d3e4ec"/><path d="M237 141 L237 161 A6 6 0 0 0 249 161 L249 141" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="255" y="148" font-weight="700" fill="#14213a">white precipitate</text>
    <text x="255" y="157" fill="#14213a">soluble in excess:</text>
    <text x="255" y="166" fill="#14213a">colourless solution</text>
  </g>
  <g>
    <rect x="2" y="172" width="356" height="32" rx="3" fill="#faf9fd"/>
    <text x="8" y="186" font-size="10" font-weight="700" fill="#14213a">aluminium</text>
    <text x="8" y="198" fill="#44506a">Al³⁺, colourless</text>
    <path d="M78 175 L78 195 A6 6 0 0 0 90 195 L90 175 z" fill="#f4f8fb"/><path d="M78 189.3 L78 195 A6 6 0 0 0 90 195 L90 189.3 z" fill="#d3e4ec"/><path d="M78 194.21 L78 195 A6 6 0 0 0 90 195 L90 194.21 z" fill="#ffffff"/><path d="M78 175 L78 195 A6 6 0 0 0 90 195 L90 175" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M95 175 L95 195 A6 6 0 0 0 107 195 L107 175 z" fill="#f4f8fb"/><path d="M95 180.2 L95 195 A6 6 0 0 0 107 195 L107 180.2 z" fill="#d3e4ec"/><path d="M95 175 L95 195 A6 6 0 0 0 107 195 L107 175" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="113" y="182" font-weight="700" fill="#14213a">white precipitate</text>
    <text x="113" y="191" fill="#14213a">soluble in excess:</text>
    <text x="113" y="200" fill="#14213a">colourless solution</text>
    <path d="M220 175 L220 195 A6 6 0 0 0 232 195 L232 175 z" fill="#f4f8fb"/><path d="M220 189.3 L220 195 A6 6 0 0 0 232 195 L232 189.3 z" fill="#d3e4ec"/><path d="M220 194.21 L220 195 A6 6 0 0 0 232 195 L232 194.21 z" fill="#ffffff"/><path d="M220 175 L220 195 A6 6 0 0 0 232 195 L232 175" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M237 175 L237 195 A6 6 0 0 0 249 195 L249 175 z" fill="#f4f8fb"/><path d="M237 180.2 L237 195 A6 6 0 0 0 249 195 L249 180.2 z" fill="#d3e4ec"/><path d="M237 188.94 L237 195 A6 6 0 0 0 249 195 L249 188.94 z" fill="#ffffff"/><path d="M237 175 L237 195 A6 6 0 0 0 249 195 L249 175" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="255" y="186" font-weight="700" fill="#14213a">white precipitate</text>
    <text x="255" y="197" fill="#14213a">insoluble in excess</text>
  </g>
  <g>
    <rect x="2" y="206" width="356" height="32" rx="3" fill="#f3f0fa"/>
    <text x="8" y="220" font-size="10" font-weight="700" fill="#14213a">calcium</text>
    <text x="8" y="232" fill="#44506a">Ca²⁺, colourless</text>
    <path d="M78 209 L78 229 A6 6 0 0 0 90 229 L90 209 z" fill="#f4f8fb"/><path d="M78 223.3 L78 229 A6 6 0 0 0 90 229 L90 223.3 z" fill="#d3e4ec"/><path d="M78 228.21 L78 229 A6 6 0 0 0 90 229 L90 228.21 z" fill="#ffffff"/><path d="M78 209 L78 229 A6 6 0 0 0 90 229 L90 209" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M95 209 L95 229 A6 6 0 0 0 107 229 L107 209 z" fill="#f4f8fb"/><path d="M95 214.2 L95 229 A6 6 0 0 0 107 229 L107 214.2 z" fill="#d3e4ec"/><path d="M95 222.94 L95 229 A6 6 0 0 0 107 229 L107 222.94 z" fill="#ffffff"/><path d="M95 209 L95 229 A6 6 0 0 0 107 229 L107 209" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="113" y="220" font-weight="700" fill="#14213a">white precipitate</text>
    <text x="113" y="231" fill="#14213a">insoluble in excess</text>
    <path d="M220 209 L220 229 A6 6 0 0 0 232 229 L232 209 z" fill="#f4f8fb"/><path d="M220 223.3 L220 229 A6 6 0 0 0 232 229 L232 223.3 z" fill="#d3e4ec"/><path d="M220 209 L220 229 A6 6 0 0 0 232 229 L232 209" fill="none" stroke="#14213a" stroke-width="1"/>
    <path d="M237 209 L237 229 A6 6 0 0 0 249 229 L249 209 z" fill="#f4f8fb"/><path d="M237 214.2 L237 229 A6 6 0 0 0 249 229 L249 214.2 z" fill="#d3e4ec"/><path d="M237 209 L237 229 A6 6 0 0 0 249 229 L249 209" fill="none" stroke="#14213a" stroke-width="1"/>
    <text x="255" y="220" font-weight="700" fill="#14213a">no precipitate</text>
    <text x="255" y="231" fill="#14213a">(or a very slight white one)</text>
  </g>
  <text x="8" y="252" font-size="8.5" fill="#14213a">A precipitate is an insoluble solid: here, the metal hydroxide. Use a fresh sample each time.</text>
</svg>
`,"../stations/diagrams/chem-metals.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 290" role="img" aria-labelledby="cmt-title cmt-desc" font-family="inherit" font-size="12">
  <title id="cmt-title">Four metals in dilute hydrochloric acid, and zinc in copper(II) sulfate solution</title>
  <desc id="cmt-desc">Four tubes of dilute hydrochloric acid. Magnesium gives many bubbles of hydrogen, zinc fewer, iron a few and copper none. Below, a zinc strip stands in blue copper(II) sulfate solution. Later the solution is colourless and the strip is covered with reddish-brown copper. The order of reactivity is magnesium, zinc, iron, hydrogen, copper.</desc>
  <path d="M36.5 50 L67.5 50 L67.5 99.0 A15.5 15.5 0 0 1 36.5 99.0 z" fill="#dcecf3"/>
  <rect x="46" y="60" width="12" height="46" fill="#d7dde2" stroke="#14213a" stroke-width="0.8"/>
  <g fill="#ffffff" stroke="#2f6fc0" stroke-width="0.8"><circle cx="41.0" cy="60.5" r="2.2"/><circle cx="63.1" cy="57.8" r="1.2"/><circle cx="61.3" cy="64.8" r="2.3"/><circle cx="62.7" cy="78.1" r="1.6"/><circle cx="42.8" cy="61.4" r="2.2"/><circle cx="63.7" cy="83.2" r="1.3"/><circle cx="42.5" cy="56.3" r="2.2"/><circle cx="63.0" cy="93.6" r="1.6"/><circle cx="62.0" cy="88.6" r="1.7"/><circle cx="39.6" cy="59.1" r="1.3"/><circle cx="42.7" cy="83.2" r="2.1"/><circle cx="62.1" cy="90.0" r="1.8"/><circle cx="62.9" cy="93.0" r="2.0"/><circle cx="39.7" cy="96.6" r="1.9"/><circle cx="40.5" cy="68.7" r="1.8"/><circle cx="40.4" cy="63.9" r="2.1"/><circle cx="61.4" cy="57.7" r="2.1"/><circle cx="60.4" cy="88.6" r="1.7"/><circle cx="43.9" cy="72.9" r="1.7"/><circle cx="43.8" cy="80.8" r="1.2"/><circle cx="62.8" cy="93.7" r="1.5"/><circle cx="39.0" cy="68.0" r="1.3"/><circle cx="39.3" cy="95.8" r="1.5"/><circle cx="60.8" cy="56.8" r="2.2"/><circle cx="61.8" cy="60.8" r="2.1"/><circle cx="62.3" cy="76.8" r="1.9"/><circle cx="40.9" cy="94.5" r="1.8"/><circle cx="63.2" cy="85.1" r="2.2"/><circle cx="64.9" cy="76.9" r="1.8"/><circle cx="40.1" cy="96.5" r="1.5"/></g>
  <path d="M33.0 24 L35.0 27 L35.0 99.0 A17.0 17.0 0 0 0 69.0 99.0 L69.0 27 L71.0 24" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <text x="52" y="132" text-anchor="middle" font-weight="700" fill="#14213a">magnesium</text>
  <text x="52" y="146" text-anchor="middle" font-size="11" fill="#14213a">bubbles: very fast</text>
  <path d="M121.5 50 L152.5 50 L152.5 99.0 A15.5 15.5 0 0 1 121.5 99.0 z" fill="#dcecf3"/>
  <rect x="131" y="60" width="12" height="46" fill="#93a3b3" stroke="#14213a" stroke-width="0.8"/>
  <g fill="#ffffff" stroke="#2f6fc0" stroke-width="0.8"><circle cx="148.1" cy="81.6" r="1.3"/><circle cx="147.3" cy="83.5" r="1.6"/><circle cx="148.7" cy="55.9" r="1.3"/><circle cx="124.2" cy="65.5" r="1.7"/><circle cx="145.9" cy="62.8" r="2.0"/><circle cx="146.5" cy="70.8" r="2.0"/><circle cx="124.1" cy="83.7" r="1.3"/><circle cx="125.7" cy="66.3" r="1.6"/><circle cx="148.2" cy="59.1" r="1.9"/><circle cx="148.4" cy="64.4" r="2.1"/><circle cx="128.6" cy="86.2" r="1.4"/><circle cx="146.4" cy="88.1" r="1.2"/><circle cx="127.4" cy="90.1" r="1.8"/></g>
  <path d="M118.0 24 L120.0 27 L120.0 99.0 A17.0 17.0 0 0 0 154.0 99.0 L154.0 27 L156.0 24" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <text x="137" y="132" text-anchor="middle" font-weight="700" fill="#14213a">zinc</text>
  <text x="137" y="146" text-anchor="middle" font-size="11" fill="#14213a">bubbles: steady</text>
  <path d="M206.5 50 L237.5 50 L237.5 99.0 A15.5 15.5 0 0 1 206.5 99.0 z" fill="#dcecf3"/>
  <rect x="216" y="60" width="12" height="46" fill="#545b63" stroke="#14213a" stroke-width="0.8"/>
  <g fill="#ffffff" stroke="#2f6fc0" stroke-width="0.8"><circle cx="231.7" cy="89.8" r="1.3"/><circle cx="232.9" cy="72.7" r="1.8"/><circle cx="232.3" cy="81.6" r="1.5"/><circle cx="230.2" cy="72.4" r="1.4"/></g>
  <path d="M203.0 24 L205.0 27 L205.0 99.0 A17.0 17.0 0 0 0 239.0 99.0 L239.0 27 L241.0 24" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <text x="222" y="132" text-anchor="middle" font-weight="700" fill="#14213a">iron</text>
  <text x="222" y="146" text-anchor="middle" font-size="11" fill="#14213a">bubbles: slow</text>
  <path d="M291.5 50 L322.5 50 L322.5 99.0 A15.5 15.5 0 0 1 291.5 99.0 z" fill="#dcecf3"/>
  <rect x="301" y="60" width="12" height="46" fill="#b9673a" stroke="#14213a" stroke-width="0.8"/>
  <path d="M288.0 24 L290.0 27 L290.0 99.0 A17.0 17.0 0 0 0 324.0 99.0 L324.0 27 L326.0 24" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <text x="307" y="132" text-anchor="middle" font-weight="700" fill="#14213a">copper</text>
  <text x="307" y="146" text-anchor="middle" font-size="11" fill="#14213a">bubbles: none</text>
  <text x="8" y="14" font-weight="700" fill="#5b49b5">In dilute hydrochloric acid</text>
  <text x="352" y="14" text-anchor="end" font-size="11" fill="#14213a">gas: hydrogen</text>
  <line x1="8" y1="156" x2="352" y2="156" stroke="#b9c4cc"/>
  <text x="8" y="173" font-weight="700" fill="#5b49b5">Zinc in copper(II) sulfate solution</text>
  <path d="M20.5 196 L51.5 196 L51.5 243.0 A15.5 15.5 0 0 1 20.5 243.0 z" fill="#5b9fe2"/>
  <rect x="30" y="206" width="12" height="44" fill="#93a3b3" stroke="#14213a" stroke-width="0.8"/>
  <path d="M17.0 182 L19.0 185 L19.0 243.0 A17.0 17.0 0 0 0 53.0 243.0 L53.0 185 L55.0 182" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M66 224 L92 224 M86 219 L93 224 L86 229" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M106.5 196 L137.5 196 L137.5 243.0 A15.5 15.5 0 0 1 106.5 243.0 z" fill="#e4eff4"/>
  <rect x="116" y="206" width="12" height="44" fill="#93a3b3" stroke="#14213a" stroke-width="0.8"/>
  <g fill="#8c3a1e"><circle cx="121.7" cy="214.7" r="2.0"/><circle cx="122.1" cy="225.6" r="2.5"/><circle cx="124.8" cy="246.7" r="1.8"/><circle cx="125.3" cy="218.1" r="2.5"/><circle cx="122.6" cy="212.4" r="2.3"/><circle cx="126.7" cy="209.2" r="1.4"/><circle cx="118.7" cy="246.6" r="2.3"/><circle cx="122.2" cy="240.1" r="2.4"/><circle cx="121.1" cy="246.0" r="1.9"/><circle cx="117.1" cy="227.9" r="1.6"/><circle cx="115.8" cy="226.5" r="1.4"/><circle cx="127.4" cy="243.5" r="1.5"/><circle cx="128.1" cy="226.4" r="2.3"/><circle cx="116.3" cy="239.2" r="1.4"/><circle cx="127.0" cy="243.2" r="1.6"/><circle cx="119.1" cy="212.4" r="1.5"/><circle cx="127.5" cy="228.5" r="2.0"/><circle cx="120.7" cy="217.7" r="1.6"/><circle cx="123.5" cy="227.2" r="1.4"/><circle cx="119.7" cy="215.2" r="2.3"/><circle cx="125.6" cy="246.2" r="1.4"/><circle cx="121.8" cy="246.7" r="2.2"/><circle cx="122.2" cy="228.4" r="1.5"/><circle cx="116.4" cy="232.6" r="1.8"/><circle cx="119.5" cy="237.4" r="2.5"/><circle cx="121.1" cy="242.9" r="1.3"/><circle cx="124.9" cy="216.2" r="2.0"/><circle cx="116.1" cy="229.6" r="2.1"/><circle cx="122.5" cy="222.5" r="1.4"/><circle cx="127.0" cy="245.9" r="2.1"/><circle cx="125.4" cy="235.4" r="2.4"/><circle cx="120.9" cy="247.3" r="1.6"/><circle cx="119.0" cy="224.4" r="2.3"/><circle cx="118.4" cy="242.8" r="1.3"/><circle cx="119.7" cy="209.2" r="2.0"/><circle cx="126.8" cy="243.1" r="2.1"/><circle cx="127.7" cy="218.7" r="2.3"/><circle cx="122.4" cy="232.9" r="1.4"/><circle cx="119.6" cy="226.7" r="2.3"/><circle cx="124.8" cy="229.1" r="1.6"/><circle cx="120.6" cy="226.9" r="2.0"/><circle cx="124.1" cy="233.0" r="2.3"/><circle cx="119.9" cy="213.9" r="1.3"/><circle cx="117.0" cy="228.7" r="2.1"/><circle cx="119.2" cy="236.0" r="1.4"/><circle cx="128.5" cy="225.5" r="1.9"/></g>
  <path d="M103.0 182 L105.0 185 L105.0 243.0 A17.0 17.0 0 0 0 139.0 243.0 L139.0 185 L141.0 182" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <g fill="#14213a">
    <text x="36" y="276" text-anchor="middle" font-size="11">blue</text>
    <text x="122" y="276" text-anchor="middle" font-size="11">blue fades</text>
    <text x="160" y="196" font-weight="700" fill="#8c3a1e">copper forms on the zinc</text>
    <text x="160" y="215">Zn + Cu²⁺ → Zn²⁺ + Cu</text>
    <text x="160" y="240" font-weight="700" fill="#5b49b5">Order of reactivity</text>
    <text x="160" y="257">Mg &gt; Zn &gt; Fe &gt; (H) &gt; Cu</text>
    <text x="160" y="274" font-size="11">most reactive first</text>
  </g>
</svg>
`,"../stations/diagrams/chem-paper-chromatography.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="cpc-title cpc-desc" font-family="inherit" font-size="12">
  <title id="cpc-title">Paper chromatography and the Rf value</title>
  <desc id="cpc-desc">Left: a paper hangs from a rod in a beaker. Its bottom edge is in the solvent and the pencil start line, with four spots on it, is above the surface. Right: the finished chromatogram. The green ink has split into a blue spot 7.5 cm above the start line and a yellow spot 4.0 cm above it. The solvent front is 10.0 cm above the start line. The Rf value of the blue dye is 7.5 divided by 10.0, which is 0.75.</desc>
  <!-- 1: the paper in the beaker -->
  <path d="M27 200 L103 200 L103 233 Q103 236 100 236 L30 236 Q27 236 27 233 z" fill="#a9d3e2"/>
  <rect x="38" y="62" width="54" height="152" fill="#fffdf4" stroke="#8d8671"/>
  <rect x="38.500" y="200" width="53" height="13.500" fill="#cfe5ec"/>
  <line x1="42" y1="188" x2="88" y2="188" stroke="#5d6268" stroke-width="1.500"/>
  <g>
    <circle cx="47" cy="188" r="3.600" fill="#2f8a3c"/>
    <circle cx="59" cy="188" r="3.600" fill="#2f7fd6"/>
    <circle cx="71" cy="188" r="3.600" fill="#e8b800"/>
    <circle cx="83" cy="188" r="3.600" fill="#df3f58"/>
  </g>
  <path d="M50 62 L50 45 M80 62 L80 45" stroke="#4a515a" stroke-width="1.500"/>
  <rect x="14" y="40" width="102" height="6" rx="3" fill="#d5e4ea" stroke="#14213a"/>
  <path d="M22 47 L26 52 L26 232 Q26 237 31 237 L99 237 Q104 237 104 232 L104 52 L108 47" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <line x1="26" y1="200" x2="104" y2="200" stroke="#2b6f8a" stroke-width="1.500"/>
  <!-- 2: the chromatogram -->
  <g transform="translate(196 0)">
    <rect x="0" y="34" width="82" height="196" fill="#fffdf4" stroke="#8d8671"/>
    <line x1="4" y1="50" x2="78" y2="50" stroke="#5d6268" stroke-width="1.500"/>
    <line x1="4" y1="200" x2="78" y2="200" stroke="#5d6268" stroke-width="1.500"/>
    <g>
      <ellipse cx="13" cy="87.500" rx="5" ry="6" fill="#3f93ea"/>
      <ellipse cx="13" cy="140" rx="5" ry="5.500" fill="#f2c417"/>
      <ellipse cx="32" cy="87.500" rx="5" ry="6" fill="#3f93ea"/>
      <ellipse cx="51" cy="140" rx="5" ry="5.500" fill="#f2c417"/>
      <ellipse cx="70" cy="117.500" rx="5" ry="6" fill="#df3f58"/>
    </g>
    <g stroke="#b3261e" stroke-width="1.300" fill="#b3261e">
      <line x1="94" y1="56" x2="94" y2="194"/>
      <path d="M94 50 L90.500 58 L97.500 58 z M94 200 L90.500 192 L97.500 192 z" stroke="none"/>
    </g>
    <g stroke="#1d62b4" stroke-width="1.300" fill="#1d62b4">
      <line x1="-10" y1="93.500" x2="-10" y2="194"/>
      <path d="M-10 87.500 L-13.500 95.500 L-6.500 95.500 z M-10 200 L-13.500 192 L-6.500 192 z" stroke="none"/>
      <path d="M-14 87.500 L7 87.500 M-14 200 L3 200" stroke-dasharray="3 2.500" stroke-width="1"/>
    </g>
  </g>
  <g fill="#14213a">
    <text x="4" y="14" font-weight="700" fill="#5b49b5">1 In the beaker</text>
    <text x="172" y="14" font-weight="700" fill="#5b49b5">2 The chromatogram</text>
    <text x="110" y="174">start line,</text>
    <text x="110" y="188">in pencil</text>
    <text x="110" y="206" fill="#1f5d76" font-weight="700">solvent</text>
    <text x="110" y="220" fill="#1f5d76">below the</text>
    <text x="110" y="234" fill="#1f5d76">start line</text>
    <text x="110" y="80">paper</text>
    <text x="296" y="106" fill="#b3261e" font-weight="700">10.0 cm</text>
    <text x="296" y="42">solvent</text>
    <text x="296" y="56">front</text>
    <text x="296" y="204">start line</text>
    <text x="136" y="134" fill="#1d62b4" font-weight="700">7.5 cm</text>
    <text x="205" y="218" font-size="11">G</text>
    <text x="224" y="218" font-size="11">B</text>
    <text x="243" y="218" font-size="11">Y</text>
    <text x="262" y="218" font-size="11">R</text>
    <text x="142" y="250" font-weight="700" fill="#1d62b4">Rf of the blue dye = 7.5 ÷ 10.0 = 0.75</text>
  </g>
</svg>
`,"../stations/diagrams/chem-periodic-floor.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="cp-title cp-desc" font-family="inherit" font-size="13">
  <title id="cp-title">Lithium, sodium and potassium each have one valence electron</title>
  <desc id="cp-desc">Three shell diagrams in a row. Lithium has the electronic structure 2.1, sodium 2.8.1 and potassium 2.8.8.1. In each, the single electron in the outer shell is marked: one valence electron, so all three are in Group 1 and react in the same way with water. An arrow under them points from lithium to potassium: more reactive down the group.</desc>
  <g fill="none" stroke="#0b6f8c" stroke-width="1.5">
    <!-- lithium: 2.1 -->
    <circle cx="56" cy="92" r="16"/>
    <circle cx="56" cy="92" r="28"/>
    <!-- sodium: 2.8.1 -->
    <circle cx="170" cy="92" r="16"/>
    <circle cx="170" cy="92" r="28"/>
    <circle cx="170" cy="92" r="40"/>
    <!-- potassium: 2.8.8.1 -->
    <circle cx="298" cy="92" r="16"/>
    <circle cx="298" cy="92" r="28"/>
    <circle cx="298" cy="92" r="40"/>
    <circle cx="298" cy="92" r="52"/>
  </g>
  <g fill="#c9553d">
    <circle cx="56" cy="92" r="9"/>
    <circle cx="170" cy="92" r="9"/>
    <circle cx="298" cy="92" r="9"/>
  </g>
  <g fill="#ffffff" font-size="8" font-weight="700" text-anchor="middle">
    <text x="56" y="95">3+</text>
    <text x="170" y="95">11+</text>
    <text x="298" y="95">19+</text>
  </g>
  <!-- inner electrons -->
  <g fill="#14213a">
    <circle cx="56" cy="76" r="3"/><circle cx="56" cy="108" r="3"/>
    <circle cx="170" cy="76" r="3"/><circle cx="170" cy="108" r="3"/>
    <circle cx="170" cy="64" r="3"/><circle cx="189.800" cy="72.200" r="3"/><circle cx="198" cy="92" r="3"/><circle cx="189.800" cy="111.800" r="3"/>
    <circle cx="170" cy="120" r="3"/><circle cx="150.200" cy="111.800" r="3"/><circle cx="142" cy="92" r="3"/><circle cx="150.200" cy="72.200" r="3"/>
    <circle cx="298" cy="76" r="3"/><circle cx="298" cy="108" r="3"/>
    <circle cx="298" cy="64" r="3"/><circle cx="317.800" cy="72.200" r="3"/><circle cx="326" cy="92" r="3"/><circle cx="317.800" cy="111.800" r="3"/>
    <circle cx="298" cy="120" r="3"/><circle cx="278.200" cy="111.800" r="3"/><circle cx="270" cy="92" r="3"/><circle cx="278.200" cy="72.200" r="3"/>
    <circle cx="298" cy="52" r="3"/><circle cx="326.300" cy="63.700" r="3"/><circle cx="338" cy="92" r="3"/><circle cx="326.300" cy="120.300" r="3"/>
    <circle cx="298" cy="132" r="3"/><circle cx="269.700" cy="120.300" r="3"/><circle cx="258" cy="92" r="3"/><circle cx="269.700" cy="63.700" r="3"/>
  </g>
  <!-- the one valence electron of each -->
  <g fill="#b5451b" stroke="#b5451b" stroke-width="1">
    <circle cx="56" cy="64" r="4"/>
    <circle cx="170" cy="52" r="4"/>
    <circle cx="298" cy="40" r="4"/>
  </g>
  <g fill="#14213a" text-anchor="middle">
    <text x="56" y="164" font-weight="700">lithium</text>
    <text x="56" y="180">2.1</text>
    <text x="170" y="164" font-weight="700">sodium</text>
    <text x="170" y="180">2.8.1</text>
    <text x="298" y="164" font-weight="700">potassium</text>
    <text x="298" y="180">2.8.8.1</text>
  </g>
  <text x="180" y="20" text-anchor="middle" fill="#b5451b" font-weight="700">one valence electron each: Group 1</text>
  <line x1="40" y1="204" x2="312" y2="204" stroke="#14213a" stroke-width="2"/>
  <path d="M312 198 L324 204 L312 210 z" fill="#14213a"/>
  <text x="180" y="224" text-anchor="middle" fill="#14213a">more reactive down the group</text>
  <text x="180" y="246" text-anchor="middle" fill="#14213a" font-size="11">2Na(s) + 2H₂O(l) → 2NaOH(aq) + H₂(g)</text>
</svg>
`,"../stations/diagrams/chem-rates.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="cr-title cr-desc" font-family="inherit" font-size="11">
  <title id="cr-title">Volume of carbon dioxide against time for marble and hydrochloric acid: three model curves</title>
  <desc id="cr-desc">A graph of volume of gas in cm³ against time in s. The curve for 0.50 g of large chips rises and levels off at 120 cm³ after about 120 s. The curve for 0.50 g of powder is steeper at the start and levels off at the same 120 cm³ after about 60 s. The curve for 0.25 g of large chips levels off at 60 cm³, half the volume. The gradient of each curve shows the rate: steepest at the start and zero when the reaction is over. Below is the working: 0.50 g divided by 100 g/mol is 0.0050 mol of calcium carbonate, which gives 0.0050 mol of carbon dioxide, and 0.0050 times 24 dm³/mol is 0.12 dm³, or 120 cm³, at room temperature and pressure.</desc>
  <g stroke="#d5dbe6" stroke-width="0.8"><line x1="52" y1="158.3" x2="250" y2="158.3"/><line x1="80.3" y1="28" x2="80.3" y2="180"/><line x1="52" y1="136.6" x2="250" y2="136.6"/><line x1="108.6" y1="28" x2="108.6" y2="180"/><line x1="52" y1="114.9" x2="250" y2="114.9"/><line x1="136.9" y1="28" x2="136.9" y2="180"/><line x1="52" y1="93.1" x2="250" y2="93.1"/><line x1="165.1" y1="28" x2="165.1" y2="180"/><line x1="52" y1="71.4" x2="250" y2="71.4"/><line x1="193.4" y1="28" x2="193.4" y2="180"/><line x1="52" y1="49.7" x2="250" y2="49.7"/><line x1="221.7" y1="28" x2="221.7" y2="180"/><line x1="52" y1="28.0" x2="250" y2="28.0"/><line x1="250.0" y1="28" x2="250.0" y2="180"/></g>
  <g stroke="#14213a" stroke-width="1.5"><line x1="52" y1="28" x2="52" y2="180"/><line x1="52" y1="180" x2="250" y2="180"/></g>
  <g fill="#14213a"><text x="47" y="184.0" text-anchor="end">0</text><text x="52.0" y="194" text-anchor="middle">0</text><text x="47" y="162.3" text-anchor="end">20</text><text x="80.3" y="194" text-anchor="middle">20</text><text x="47" y="140.6" text-anchor="end">40</text><text x="108.6" y="194" text-anchor="middle">40</text><text x="47" y="118.9" text-anchor="end">60</text><text x="136.9" y="194" text-anchor="middle">60</text><text x="47" y="97.1" text-anchor="end">80</text><text x="165.1" y="194" text-anchor="middle">80</text><text x="47" y="75.4" text-anchor="end">100</text><text x="193.4" y="194" text-anchor="middle">100</text><text x="47" y="53.7" text-anchor="end">120</text><text x="221.7" y="194" text-anchor="middle">120</text><text x="47" y="32.0" text-anchor="end">140</text><text x="250.0" y="194" text-anchor="middle">140</text></g>
  <text x="18" y="16" fill="#14213a">volume of CO₂ / cm³</text>
  <text x="250" y="208" text-anchor="end" fill="#14213a">time / s</text>
  <path d="M52.0 180.0 L57.7 144.4 L63.3 118.5 L69.0 99.7 L74.6 86.1 L80.3 76.1 L85.9 68.9 L91.6 63.7 L97.3 59.9 L102.9 57.1 L108.6 55.1 L114.2 53.6 L119.9 52.5 L125.5 51.8 L131.2 51.2 L136.9 50.8 L142.5 50.5 L148.2 50.3 L153.8 50.1 L159.5 50.0 L165.1 49.9 L170.8 49.9 L176.5 49.8 L182.1 49.8 L187.8 49.8 L193.4 49.8 L199.1 49.7 L204.7 49.7 L210.4 49.7 L216.1 49.7 L221.7 49.7 L227.4 49.7 L233.0 49.7 L238.7 49.7 L244.3 49.7 L250.0 49.7" fill="none" stroke="#7a4fd0" stroke-width="2.5"/>
  <path d="M52.0 180.0 L57.7 160.8 L63.3 144.4 L69.0 130.4 L74.6 118.5 L80.3 108.4 L85.9 99.7 L91.6 92.3 L97.3 86.1 L102.9 80.7 L108.6 76.1 L114.2 72.2 L119.9 68.9 L125.5 66.1 L131.2 63.7 L136.9 61.6 L142.5 59.9 L148.2 58.4 L153.8 57.1 L159.5 56.0 L165.1 55.1 L170.8 54.3 L176.5 53.6 L182.1 53.0 L187.8 52.5 L193.4 52.1 L199.1 51.8 L204.7 51.5 L210.4 51.2 L216.1 51.0 L221.7 50.8 L227.4 50.6 L233.0 50.5 L238.7 50.4 L244.3 50.3 L250.0 50.2" fill="none" stroke="#0e7c86" stroke-width="2.5"/>
  <path d="M52.0 180.0 L57.7 170.4 L63.3 162.2 L69.0 155.2 L74.6 149.3 L80.3 144.2 L85.9 139.9 L91.6 136.2 L97.3 133.0 L102.9 130.3 L108.6 128.1 L114.2 126.1 L119.9 124.5 L125.5 123.0 L131.2 121.8 L136.9 120.8 L142.5 119.9 L148.2 119.2 L153.8 118.5 L159.5 118.0 L165.1 117.5 L170.8 117.1 L176.5 116.8 L182.1 116.5 L187.8 116.3 L193.4 116.1 L199.1 115.9 L204.7 115.7 L210.4 115.6 L216.1 115.5 L221.7 115.4 L227.4 115.3 L233.0 115.3 L238.7 115.2 L244.3 115.1 L250.0 115.1" fill="none" stroke="#c2571a" stroke-width="2.5" stroke-dasharray="6 3"/>
  <g font-weight="700">
    <text x="49.1" y="51.9" fill="#7a4fd0">powder</text>
    <text x="125.5" y="80.1" fill="#0e7c86">large chips</text>
    <text x="142.5" y="134.4" fill="#c2571a">half the marble</text>
  </g>
  <g fill="#14213a">
    <text x="258" y="39.7">same final volume:</text>
    <text x="258" y="52.7">the marble is the</text>
    <text x="258" y="65.7">limiting reactant</text>
    <text x="258" y="117.9">half the gas</text>
    <text x="258" y="160.5">steeper at the start</text>
    <text x="258" y="173.5">= higher rate</text>
  </g>
  <g fill="#14213a">
    <text x="12" y="222">0.50 g ÷ 100 g/mol = 0.0050 mol CaCO₃ → 0.0050 mol CO₂</text>
    <text x="12" y="238">0.0050 mol × 24 dm³/mol = 0.12 dm³ = 120 cm³ at r.t.p.</text>
    <text x="12" y="254" fill="#5b6478">These are model curves: the right shape, but not measured data.</text>
  </g>
</svg>
`,"../stations/diagrams/chem-separating-funnel.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="csf-title csf-desc" font-family="inherit" font-size="12">
  <title id="csf-title">Separating oil and water with a separating funnel</title>
  <desc id="csf-desc">Three pictures of a separating funnel. First, with the stopper out, oil of density 0.92 g/cm³ floats on water of density 1.00 g/cm³. Second, the tap is open and water runs into a beaker until the boundary between the layers reaches the tap, and the tap is shut. Third, the funnel is tipped and the oil is poured out of the top into a clean beaker.</desc>
  <!-- 1: two layers -->
  <g>
    <path d="M27.500 92 L88.500 92 Q86 104 63 144 L63 151 L53 151 L53 144 Q30 104 27.500 92 z" fill="#8cc6df"/>
    <path d="M27.500 92 Q25 72 36 64 L80 64 Q91 72 88.500 92 z" fill="#e2ad3c"/>
    <path d="M51 30 L51 46 Q49 54 36 63 Q24 72 27.500 92 Q30 104 53 144 L53 151 M65 30 L65 46 Q67 54 80 63 Q92 72 88.500 92 Q86 104 63 144 L63 151" fill="none" stroke="#14213a" stroke-width="1.500"/>
    <circle cx="58" cy="156" r="6.500" fill="#ffffff" stroke="#14213a" stroke-width="1.500"/>
    <rect x="46" y="153.500" width="24" height="5" fill="#2e6fd0"/>
    <path d="M55 163 L55 182 M61 163 L61 182" stroke="#14213a" stroke-width="1.500"/>
    <line x1="22" y1="92" x2="93" y2="92" stroke="#b3261e" stroke-width="1.200" stroke-dasharray="4 3"/>
  </g>
  <!-- 2: running the water off, just before the tap is shut -->
  <g transform="translate(128 0)">
    <path d="M53 140 L63 140 L63 151 L53 151 z" fill="#8cc6df"/>
    <path d="M27 88 L89 88 Q86 106 63 140 L53 140 Q30 106 27 88 z" fill="#e2ad3c"/>
    <path d="M51 30 L51 46 Q49 54 36 63 Q24 72 27.500 92 Q30 104 53 144 L53 151 M65 30 L65 46 Q67 54 80 63 Q92 72 88.500 92 Q86 104 63 144 L63 151" fill="none" stroke="#14213a" stroke-width="1.500"/>
    <circle cx="58" cy="156" r="6.500" fill="#ffffff" stroke="#14213a" stroke-width="1.500"/>
    <rect x="55.500" y="144" width="5" height="24" fill="#2e6fd0"/>
    <path d="M55 164 L55 182 M61 164 L61 182" stroke="#14213a" stroke-width="1.500"/>
    <line x1="58" y1="170" x2="58" y2="216" stroke="#5aa6c8" stroke-width="2.500"/>
    <line x1="30" y1="140" x2="88" y2="140" stroke="#b3261e" stroke-width="1.200" stroke-dasharray="4 3"/>
    <path d="M37 214 L79 214 L79 234 L37 234 z" fill="#8cc6df"/>
    <path d="M33 192 L36 196 L36 232 Q36 235 39 235 L77 235 Q80 235 80 232 L80 196" fill="none" stroke="#14213a" stroke-width="1.500"/>
  </g>
  <!-- 3: pouring the oil out of the top -->
  <clipPath id="csf-body">
    <path transform="translate(292 88) rotate(100) scale(0.62)" d="M-7 -52 L-7 -36 Q-9 -28 -22 -19 Q-34 -10 -30.500 10 Q-28 22 -5 62 L5 62 Q28 22 30.500 10 Q34 -10 22 -19 Q9 -28 7 -36 L7 -52 z"/>
  </clipPath>
  <rect x="240" y="96.500" width="90" height="24" fill="#e2ad3c" clip-path="url(#csf-body)"/>
  <g transform="translate(292 88) rotate(100) scale(0.62)" stroke="#14213a" stroke-width="2.400">
    <path d="M-7 -52 L-7 -36 Q-9 -28 -22 -19 Q-34 -10 -30.500 10 Q-28 22 -5 62 L-5 69 M7 -52 L7 -36 Q9 -28 22 -19 Q34 -10 30.500 10 Q28 22 5 62 L5 69" fill="none"/>
    <circle cx="0" cy="74" r="6.500" fill="#ffffff"/>
    <rect x="-12" y="71.500" width="24" height="5" fill="#2e6fd0" stroke="none"/>
    <path d="M-3 81 L-3 100 M3 81 L3 100"/>
  </g>
  <path d="M322.500 97.500 Q325 100 325 218" fill="none" stroke="#e2ad3c" stroke-width="2.500"/>
  <path d="M301 218 L343 218 L343 234 L301 234 z" fill="#e2ad3c"/>
  <path d="M297 192 L300 196 L300 232 Q300 235 303 235 L341 235 Q344 235 344 232 L344 196" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <line x1="8" y1="236" x2="352" y2="236" stroke="#14213a" stroke-width="2"/>
  <g fill="#14213a">
    <text x="4" y="14" font-weight="700" fill="#5b49b5">1 Stopper out</text>
    <text x="122" y="14" font-weight="700" fill="#5b49b5">2 Run off the water</text>
    <text x="252" y="14" font-weight="700" fill="#5b49b5">3 Pour out the oil</text>
    <text x="94" y="76" font-weight="700">oil</text>
    <text x="94" y="89" font-size="11">0.92 g/cm³</text>
    <text x="93" y="112" font-weight="700">water</text>
    <text x="93" y="125" font-size="11">1.00 g/cm³</text>
    <text x="8" y="200">immiscible: the</text>
    <text x="8" y="214">denser liquid is</text>
    <text x="8" y="228">at the bottom</text>
    <text x="218" y="160" fill="#b3261e" font-weight="700">shut the tap</text>
    <text x="218" y="174" fill="#b3261e">when the</text>
    <text x="218" y="188" fill="#b3261e">boundary</text>
    <text x="218" y="202" fill="#b3261e">reaches it</text>
    <text x="170" y="252">water</text>
    <text x="314" y="252">oil</text>
  </g>
</svg>
`,"../stations/diagrams/chem-simple-distillation.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="csd-title csd-desc" font-family="inherit" font-size="12">
  <title id="csd-title">Simple distillation of salt water</title>
  <desc id="csd-desc">Salt water with boiling chips boils in a round-bottomed flask over a Bunsen burner. A thermometer goes through the stopper and its bulb is beside the side arm. Steam passes through the side arm into a condenser that slopes down. Cold water enters the condenser's jacket at the lower end and leaves at the upper end. Pure water, the distillate, drips into a conical flask. The salt stays in the round flask.</desc>
  <defs>
    <marker id="csd-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#2e6fd0"/></marker>
  </defs>
  <!-- flask, stopper and thermometer -->
  <path d="M46 156 A33 33 0 0 0 110 156 z" fill="#b9ddec"/>
  <path d="M68 58 L68 116.500 A33 33 0 1 0 88 116.500 L88 82 M88 70 L88 58" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <path d="M65 48 L91 48 L88 66 L68 66 z" fill="#8c4a35" stroke="#14213a" stroke-width="1"/>
  <rect x="75.500" y="8" width="5" height="64" rx="2.500" fill="#ffffff" stroke="#14213a" stroke-width="1"/>
  <line x1="78" y1="26" x2="78" y2="72" stroke="#c4202c" stroke-width="2"/>
  <circle cx="78" cy="75" r="4.500" fill="#c4202c" stroke="#14213a" stroke-width="1"/>
  <g fill="#ffffff" stroke="#14213a" stroke-width="0.800"><circle cx="70" cy="176" r="2.500"/><circle cx="77" cy="178" r="2.500"/><circle cx="84" cy="177" r="2.500"/><circle cx="74" cy="166" r="1.800"/><circle cx="84" cy="162" r="2.200"/></g>
  <!-- side arm and condenser: slope 17 degrees -->
  <g transform="translate(88 70) rotate(17)">
    <path d="M0 0 L196 0 M3 11 L190 11" stroke="#14213a" stroke-width="1.500" fill="none"/>
    <rect x="46" y="-9" width="116" height="29" rx="8" fill="#a8d2ec" stroke="#14213a" stroke-width="1.500"/>
    <rect x="44" y="0.750" width="120" height="9.500" fill="#f6fbfd"/>
    <path d="M44 0 L166 0 M44 11 L166 11" stroke="#14213a" stroke-width="1.500"/>
    <path d="M62 -9 L62 -20 M70 -9 L70 -20 M140 20 L140 31 M148 20 L148 31" stroke="#14213a" stroke-width="1.500"/>
    <rect x="62.750" y="-20" width="6.500" height="12" fill="#a8d2ec"/>
    <rect x="140.750" y="19" width="6.500" height="12" fill="#a8d2ec"/>
    <g fill="#4d9dbf"><circle cx="112" cy="8" r="1.800"/><circle cx="130" cy="8" r="1.800"/><circle cx="150" cy="8" r="1.800"/><circle cx="174" cy="8" r="1.800"/></g>
  </g>
  <path d="M275.400 127.300 Q288 131 288 142 L288 166 M266.500 136 Q278 139 278 146 L278 166" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <circle cx="283" cy="182" r="2.200" fill="#4d9dbf"/>
  <line x1="156" y1="44" x2="164" y2="24" stroke="#2e6fd0" stroke-width="2.500" marker-end="url(#csd-blue)" transform="translate(1 22)"/>
  <line x1="207" y1="176" x2="214" y2="152" stroke="#2e6fd0" stroke-width="2.500" marker-end="url(#csd-blue)"/>
  <!-- receiver -->
  <path d="M273 156 L273 184 L254 226 Q251 234 259 234 L307 234 Q315 234 312 226 L293 184 L293 156" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <path d="M261 212 L305 212 L311 227 Q313 232.500 307 232.500 L259 232.500 Q253 232.500 255 227 z" fill="#b9ddec"/>
  <!-- tripod and burner -->
  <line x1="36" y1="184" x2="120" y2="184" stroke="#14213a" stroke-width="3"/>
  <path d="M42 184 L38 236 M114 184 L118 236" stroke="#14213a" stroke-width="2"/>
  <path d="M78 212 Q70 202 78 187 Q86 202 78 212 z" fill="#8ab4f0" stroke="#2e6fd0" stroke-width="1"/>
  <rect x="73.500" y="211" width="9" height="19" fill="#b7a26a" stroke="#14213a" stroke-width="1"/>
  <path d="M62 236 L94 236 L86 229 L70 229 z" fill="#4a525c"/>
  <line x1="16" y1="237" x2="344" y2="237" stroke="#14213a" stroke-width="2"/>
  <g fill="#14213a">
    <text x="92" y="18" font-weight="700" fill="#b3261e">bulb beside the side arm:</text>
    <text x="92" y="32" fill="#b3261e">steady 100 °C</text>
    <text x="172" y="50" fill="#1f56a8">water out, at the upper end</text>
    <text x="222" y="90" font-weight="700">condenser</text>
    <text x="140" y="190" fill="#1f56a8">cold water in,</text>
    <text x="140" y="204" fill="#1f56a8">at the lower end</text>
    <text x="4" y="112">steam</text>
    <text x="4" y="146">salt</text>
    <text x="4" y="160">water</text>
    <text x="4" y="200">boiling</text>
    <text x="4" y="214">chips</text>
    <text x="302" y="188" font-weight="700">distillate:</text>
    <text x="318" y="204">pure</text>
    <text x="318" y="218">water</text>
    <text x="16" y="253">The salt stays in the round flask. Only water boils off.</text>
  </g>
  <g stroke="#14213a" stroke-width="1"><line x1="39" y1="108" x2="72" y2="104"/><line x1="36" y1="154" x2="50" y2="160"/><line x1="45" y1="193" x2="68" y2="177"/></g>
  <line x1="103" y1="36" x2="84" y2="73" stroke="#b3261e" stroke-width="1.200"/>
</svg>
`,"../stations/diagrams/chem-sublimation.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="csu-title csu-desc" font-family="inherit" font-size="12">
  <title id="csu-title">Separating iodine and sand by sublimation</title>
  <desc id="csu-desc">An evaporating dish with a mixture of iodine and sand stands on a gauze and tripod over a small flame. A filter funnel stands upside down over the dish, with cotton wool in its stem. Violet iodine vapour rises from the dish and turns into solid crystals on the cold glass. The sand stays in the dish. Beside it: solid to gas is sublimation, gas to solid is deposition.</desc>
  <!-- the vapour -->
  <path d="M75 162 L107 97 L123 97 L155 162 z" fill="#b98be6" opacity="0.55"/>
  <g stroke="#6a2fb0" stroke-width="1.500" fill="#6a2fb0">
    <path d="M100 158 L100 138 M130 158 L130 138 M115 150 L115 122" fill="none"/>
    <path d="M100 131 L96.500 139 L103.500 139 z M130 131 L126.500 139 L133.500 139 z M115 115 L111.500 123 L118.500 123 z" stroke="none"/>
  </g>
  <!-- crystals on the glass -->
  <g fill="#35283f">
    <path d="M104 104 l5 -3 l1 5 l-4 2 z M99 113 l5 -2 l1 4 l-4 3 z M95 121 l5 -1 l0 4 l-4 2 z M91 130 l4 -2 l1 4 l-4 2 z M121 101 l5 3 l-2 4 l-4 -2 z M126 111 l5 2 l-1 4 l-4 -2 z M130 119 l5 1 l-1 5 l-4 -2 z M135 129 l4 2 l-1 4 l-4 -2 z M109 98 l5 -1 l1 4 l-4 2 z"/>
  </g>
  <!-- the funnel, upside down -->
  <path d="M69 170 L107 94 L107 38 M161 170 L123 94 L123 38" fill="none" stroke="#14213a" stroke-width="1.800"/>
  <!-- cotton wool -->
  <path d="M107.500 46 Q104 36 111 34 Q115 28 119 34 Q126 36 122.500 46 Q115 50 107.500 46 z" fill="#ffffff" stroke="#6b7480" stroke-width="1.200"/>
  <!-- the dish with sand -->
  <path d="M80 164 Q115 151 150 164 L146 170 L84 170 z" fill="#d2b06f"/>
  <path d="M72 164 Q80 188 100 189 L130 189 Q150 188 158 164 L151 164 Q115 176 79 164 z" fill="#f4f3ee" stroke="#14213a" stroke-width="1.500"/>
  <path d="M80 164 Q115 176 150 164 Q115 152 80 164 z" fill="#d2b06f"/>
  <g fill="#35283f"><path d="M96 161 l5 1 l-2 3 l-4 -1 z M114 158 l5 1 l-2 3 l-4 -1 z M130 162 l5 1 l-2 3 l-4 -1 z"/></g>
  <!-- gauze, tripod, burner -->
  <line x1="58" y1="191" x2="172" y2="191" stroke="#4a515a" stroke-width="4"/>
  <path d="M66 193 L60 240 M164 193 L170 240" stroke="#14213a" stroke-width="2.500"/>
  <path d="M115 197 Q122 208 119 214 L111 214 Q108 208 115 197 z" fill="#4f86ea"/>
  <path d="M110 214 L120 214 L120 233 L128 240 L102 240 L110 233 z" fill="#b7a26a" stroke="#14213a" stroke-width="1.200"/>
  <line x1="8" y1="241" x2="222" y2="241" stroke="#14213a" stroke-width="2"/>
  <!-- the change of state -->
  <g transform="translate(236 0)">
    <rect x="0" y="66" width="118" height="30" rx="6" fill="#e7d6f8" stroke="#6a2fb0"/>
    <rect x="0" y="176" width="118" height="30" rx="6" fill="#35283f"/>
    <g fill="#6a2fb0" stroke="#6a2fb0" stroke-width="2">
      <line x1="16" y1="172" x2="16" y2="110"/>
      <path d="M16 100 L11.500 111 L20.500 111 z" stroke="none"/>
    </g>
    <g fill="#1d62b4" stroke="#1d62b4" stroke-width="2">
      <line x1="102" y1="100" x2="102" y2="162"/>
      <path d="M102 172 L97.500 161 L106.500 161 z" stroke="none"/>
    </g>
  </g>
  <g stroke="#6b7480" stroke-width="1">
    <path d="M125 40 L138 40 M138 108 L131 111 M62 128 L88 128"/>
  </g>
  <g fill="#14213a">
    <text x="140" y="37">cotton</text>
    <text x="140" y="50">wool</text>
    <text x="140" y="80">funnel, upside</text>
    <text x="140" y="93">down</text>
    <text x="142" y="112">solid iodine</text>
    <text x="142" y="125">on cold glass</text>
    <text x="4" y="118" fill="#6a2fb0" font-weight="700">violet</text>
    <text x="4" y="132" fill="#6a2fb0">vapour</text>
    <text x="4" y="164">sand and</text>
    <text x="4" y="177">iodine</text>
    <text x="4" y="214" font-weight="700">gentle</text>
    <text x="4" y="228" font-weight="700">heat</text>
    <text x="4" y="256">Sand does not sublime. It stays in the dish.</text>
    <text x="295" y="85" text-anchor="middle" font-weight="700">iodine gas</text>
    <text x="295" y="195" text-anchor="middle" font-weight="700" fill="#ffffff">iodine solid</text>
    <text x="260" y="128" fill="#6a2fb0" font-weight="700">sublimation</text>
    <text x="331" y="152" fill="#1d62b4" font-weight="700" text-anchor="end">deposition</text>
  </g>
</svg>
`,"../stations/diagrams/chem-titration.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ct-title ct-desc" font-family="inherit" font-size="13">
  <title id="ct-title">A titration of hydrochloric acid with sodium hydroxide, and the working for the concentration</title>
  <desc id="ct-desc">On the left a burette of 0.100 mol/dm³ sodium hydroxide stands over a conical flask that holds 25.0 cm³ of hydrochloric acid with phenolphthalein. The burette is read at the bottom of the meniscus. On the right is the working: amount of sodium hydroxide equals 0.100 times 20.0 divided by 1000, which is 0.00200 mol; the acid and the alkali react one to one, so there is 0.00200 mol of hydrochloric acid; its concentration is 0.00200 divided by 0.0250, which is 0.0800 mol/dm³.</desc>
  <!-- the burette -->
  <rect x="50" y="12" width="14" height="128" rx="3" fill="#eef6fa" stroke="#14213a" stroke-width="1.5"/>
  <rect x="51.5" y="40" width="11" height="99" fill="#bcd9ea"/>
  <path d="M51.5 40 Q57 46 62.500 40" fill="none" stroke="#3c6d8c" stroke-width="1.5"/>
  <g stroke="#14213a" stroke-width="1">
    <line x1="50" y1="30" x2="56" y2="30"/>
    <line x1="50" y1="50" x2="56" y2="50"/>
    <line x1="50" y1="70" x2="56" y2="70"/>
    <line x1="50" y1="90" x2="56" y2="90"/>
    <line x1="50" y1="110" x2="56" y2="110"/>
    <line x1="50" y1="130" x2="56" y2="130"/>
  </g>
  <path d="M54 140 L60 140 L58.500 162 L55.500 162 z" fill="#eef6fa" stroke="#14213a" stroke-width="1.5"/>
  <rect x="44" y="146" width="26" height="6" rx="2" fill="#2e6fd0"/>
  <circle cx="57" cy="172" r="2.500" fill="#bcd9ea" stroke="#3c6d8c" stroke-width="1"/>
  <!-- the conical flask on a white tile -->
  <path d="M50 180 L64 180 L64 196 L92 236 Q94 242 86 242 L28 242 Q20 242 22 236 L50 196 z" fill="#f6fbfd" stroke="#14213a" stroke-width="1.5"/>
  <path d="M33 224 L81 224 L90 237 Q91 240 86 240 L28 240 Q23 240 24 237 z" fill="#ffc4dd"/>
  <rect x="10" y="243" width="94" height="6" fill="#ffffff" stroke="#14213a" stroke-width="1"/>
  <g fill="#14213a" font-size="11">
    <text x="74" y="24">burette: sodium hydroxide,</text>
    <text x="74" y="38">0.100 mol/dm³</text>
    <text x="74" y="62" fill="#b5451b" font-weight="700">read at the bottom</text>
    <text x="74" y="75" fill="#b5451b" font-weight="700">of the meniscus</text>
    <text x="78" y="153">tap</text>
    <text x="100" y="206">flask: 25.0 cm³ of</text>
    <text x="100" y="220">hydrochloric acid</text>
    <text x="100" y="234">with phenolphthalein</text>
  </g>
  <line x1="72" y1="58" x2="64" y2="43" stroke="#b5451b" stroke-width="1.5"/>
  <!-- the working -->
  <rect x="216" y="8" width="138" height="184" rx="6" fill="#ffffff" stroke="#5b49b5" stroke-width="1.5"/>
  <g fill="#14213a" font-size="11">
    <text x="224" y="26" font-weight="700" fill="#5b49b5">Titre = 20.00 cm³</text>
    <text x="224" y="44">n(NaOH) = c × V</text>
    <text x="224" y="58">= 0.100 × 20.00 ÷ 1000</text>
    <text x="224" y="72" font-weight="700">= 0.00200 mol</text>
    <text x="224" y="92">HCl(aq) + NaOH(aq) →</text>
    <text x="224" y="105">NaCl(aq) + H₂O(l)</text>
    <text x="224" y="119">mole ratio 1 : 1, so</text>
    <text x="224" y="133" font-weight="700">n(HCl) = 0.00200 mol</text>
    <text x="224" y="152">c(HCl) = n ÷ V</text>
    <text x="224" y="166">= 0.00200 ÷ 0.0250</text>
    <text x="224" y="182" font-weight="700" fill="#b5451b">= 0.0800 mol/dm³</text>
  </g>
  <text x="285" y="212" text-anchor="middle" font-size="11" fill="#14213a">end-point: the first pale pink</text>
  <text x="285" y="226" text-anchor="middle" font-size="11" fill="#14213a">that stays after swirling</text>
</svg>
`,"../stations/diagrams/chem-tlc.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ctl-title ctl-desc" font-family="inherit" font-size="12">
  <title id="ctl-title">A thin-layer plate in its closed jar and under a UV lamp</title>
  <desc id="ctl-desc">Left: a plate coated with silica gel stands in a closed jar. The solvent is below the start line and climbs through the silica gel. Right: under a UV lamp the plate glows green and each colourless medicine shows as a dark spot. The tablet has two spots. The upper one is level with the paracetamol reference and the lower one is level with the caffeine reference. The aspirin reference is higher than both.</desc>
  <!-- 1: the closed jar -->
  <path d="M19 214 L125 214 L125 231 Q125 236 120 236 L24 236 Q19 236 19 231 z" fill="#a9d3e2"/>
  <rect x="35" y="78" width="74" height="156" fill="#fbfaf4" stroke="#8d8671"/>
  <rect x="35.500" y="130" width="73" height="84" fill="#dbe6e8"/>
  <rect x="35.500" y="214" width="73" height="19.500" fill="#c4e0e9"/>
  <line x1="35" y1="130" x2="109" y2="130" stroke="#2b6f8a" stroke-width="1.500"/>
  <line x1="40" y1="202" x2="104" y2="202" stroke="#5d6268" stroke-width="1.500"/>
  <g stroke="#2b6f8a" stroke-width="1.500" fill="#2b6f8a">
    <path d="M52 194 L52 166 M92 194 L92 166"/>
    <path d="M52 158 L48.500 166 L55.500 166 z M92 158 L88.500 166 L95.500 166 z" stroke="none"/>
  </g>
  <path d="M18 54 L18 231 Q18 237 24 237 L120 237 Q126 237 126 231 L126 54" fill="none" stroke="#14213a" stroke-width="1.500"/>
  <rect x="12" y="47" width="120" height="7" rx="2" fill="#d5e4ea" stroke="#14213a"/>
  <path d="M68 47 L68 41 L64 41 L64 36 L80 36 L80 41 L76 41 L76 47 z" fill="#3f4a55"/>
  <!-- 2: under the lamp -->
  <rect x="214" y="22" width="104" height="13" rx="3" fill="#2b3038"/>
  <rect x="222" y="35" width="88" height="4" fill="#9a7cf0"/>
  <path d="M224 40 L308 40 L318 224 L214 224 z" fill="#9a7cf0" opacity="0.16"/>
  <rect x="222" y="52" width="88" height="166" fill="#8bee92" stroke="#5d6268"/>
  <line x1="227" y1="66" x2="305" y2="66" stroke="#5d6268" stroke-width="1.500"/>
  <line x1="227" y1="196" x2="305" y2="196" stroke="#5d6268" stroke-width="1.500"/>
  <g fill="#1f3d3a">
    <circle cx="235" cy="163.500" r="5"/>
    <circle cx="235" cy="183" r="5"/>
    <circle cx="256" cy="163.500" r="5"/>
    <circle cx="277" cy="137.500" r="5"/>
    <circle cx="298" cy="183" r="5"/>
  </g>
  <g stroke="#5b2fb0" stroke-width="1.200" stroke-dasharray="3 2.500">
    <path d="M241 163.500 L250 163.500 M241 183 L292 183"/>
  </g>
  <g fill="#14213a">
    <text x="4" y="14" font-weight="700" fill="#5b49b5">1 In the closed jar</text>
    <text x="196" y="14" font-weight="700" fill="#5b49b5">2 Under the UV lamp</text>
    <text x="137" y="54">lid</text>
    <text x="137" y="84">vapour of</text>
    <text x="137" y="98">the solvent</text>
    <text x="137" y="124" fill="#2b6f8a" font-weight="700">solvent</text>
    <text x="137" y="138" fill="#2b6f8a">climbs</text>
    <text x="137" y="166">silica gel</text>
    <text x="137" y="180">stays put</text>
    <text x="137" y="206">start line</text>
    <text x="137" y="230">solvent</text>
    <text x="235" y="211" text-anchor="middle" font-size="11">T</text>
    <text x="256" y="211" text-anchor="middle" font-size="11">P</text>
    <text x="277" y="211" text-anchor="middle" font-size="11">A</text>
    <text x="298" y="211" text-anchor="middle" font-size="11">C</text>
    <text x="108" y="250">T tablet, P paracetamol, A aspirin, C caffeine</text>
  </g>
</svg>
`,"../stations/diagrams/fair-bomb.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 282" role="img" aria-labelledby="gbbom-title gbbom-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="gbbom-title">A bomb calorimeter, cut open</title>
  <desc id="gbbom-desc">A closed steel vessel, the bomb, stands in water in an insulated tank. In it a dried sample lies in a small cup in oxygen at about 30 atmospheres, with two wires for the spark. A thermometer and a stirrer dip into the water. Energy from one gram: 10.0 kJ/°C × 1.44 °C = 14.4 kJ.</desc>
  <rect x="22" y="64" width="190" height="184" fill="#cfd6de" stroke="#14213a" stroke-width="1.8" rx="10"/>
  <rect x="36" y="64" width="162" height="170" fill="#ffffff" stroke="#14213a" stroke-width="1.2" rx="6"/>
  <rect x="38" y="92" width="158" height="140" fill="#cfe8f5"/>
  <path d="M38 92 Q58 88 78 92 T118 92 T158 92 T196 92" fill="none" stroke="#5fa9cc" stroke-width="1.5"/>
  <rect x="16" y="54" width="202" height="12" fill="#8fa0b5" stroke="#14213a" stroke-width="1.5" rx="3"/>
  <rect x="76" y="124" width="82" height="92" fill="#7f8b99" stroke="#14213a" stroke-width="1.8" rx="10"/>
  <rect x="86" y="136" width="62" height="70" fill="#fff6dd" stroke="#14213a" stroke-width="1.2" rx="6"/>
  <rect x="70" y="116" width="94" height="14" fill="#5f6b79" stroke="#14213a" stroke-width="1.5" rx="3"/>
  <path d="M102 176 L132 176 L128 188 L106 188 z" fill="#c9d1da" stroke="#14213a" stroke-width="1.3"/>
  <path d="M106 176 Q117 164 128 176 z" fill="#8a4a22" stroke="#14213a" stroke-width="1.2"/>
  <path d="M98 30 L98 162 Q98 168 110 168" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M136 30 L136 162 Q136 168 124 168" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M110 168 l3 -4 l3 8 l3 -8 l3 8 l2 -4" fill="none" stroke="#b5451b" stroke-width="1.6"/>
  <path d="M117 160 l-5 -9 M122 159 l4 -9 M127 163 l9 -5" fill="none" stroke="#e8a13a" stroke-width="1.8"/>
  <circle cx="92" cy="146" r="2.2" fill="#0b6f8c"/><circle cx="96" cy="146" r="2.2" fill="#0b6f8c"/>
  <circle cx="92" cy="190" r="2.2" fill="#0b6f8c"/><circle cx="96" cy="190" r="2.2" fill="#0b6f8c"/>
  <circle cx="138" cy="146" r="2.2" fill="#0b6f8c"/><circle cx="142" cy="146" r="2.2" fill="#0b6f8c"/>
  <circle cx="139" cy="186" r="2.2" fill="#0b6f8c"/><circle cx="143" cy="186" r="2.2" fill="#0b6f8c"/>
  <circle cx="106" cy="146" r="2.2" fill="#0b6f8c"/><circle cx="110" cy="146" r="2.2" fill="#0b6f8c"/>
  <circle cx="125" cy="143" r="2.2" fill="#0b6f8c"/><circle cx="129" cy="143" r="2.2" fill="#0b6f8c"/>
  <circle cx="90" cy="170" r="2.2" fill="#0b6f8c"/><circle cx="94" cy="170" r="2.2" fill="#0b6f8c"/>
  <circle cx="140" cy="168" r="2.2" fill="#0b6f8c"/><circle cx="144" cy="168" r="2.2" fill="#0b6f8c"/>
  <circle cx="132" cy="198" r="2.2" fill="#0b6f8c"/><circle cx="136" cy="198" r="2.2" fill="#0b6f8c"/>
  <circle cx="98" cy="201" r="2.2" fill="#0b6f8c"/><circle cx="102" cy="201" r="2.2" fill="#0b6f8c"/>
  <circle cx="115" cy="199" r="2.2" fill="#0b6f8c"/><circle cx="119" cy="199" r="2.2" fill="#0b6f8c"/>
  <rect x="176" y="20" width="7" height="112" fill="#ffffff" stroke="#14213a" stroke-width="1.3" rx="3.5"/>
  <rect x="178.5" y="70" width="2" height="62" fill="#c0392b"/>
  <circle cx="179.5" cy="133" r="5" fill="#c0392b" stroke="#14213a" stroke-width="1"/>
  <path d="M54 26 L54 196" fill="none" stroke="#14213a" stroke-width="2"/>
  <path d="M42 196 Q48 190 54 196 Q60 202 66 196" fill="none" stroke="#14213a" stroke-width="2.5"/>
  <path d="M46 32 A8 4 0 1 0 60 28" fill="none" stroke="#5b6577" stroke-width="1.5"/>
  <circle cx="98" cy="28" r="3.5" fill="#c0241b"/>
  <circle cx="136" cy="28" r="3.5" fill="#14213a"/>
  <text x="228" y="30">thermometer</text>
  <path d="M225 26 L183 34" fill="none" stroke="#5b6577" stroke-width="1"/>
  <text x="228" y="60">lid and thick wall:</text>
  <path d="M225 56 L214 68" fill="none" stroke="#5b6577" stroke-width="1"/>
  <text x="228" y="74">keep the heat in</text>
  <text x="228" y="104">water, warmed by</text>
  <path d="M225 100 L192 108" fill="none" stroke="#5b6577" stroke-width="1"/>
  <text x="228" y="118">the burning</text>
  <text x="228" y="146">bomb: steel vessel</text>
  <path d="M225 142 L156 150" fill="none" stroke="#5b6577" stroke-width="1"/>
  <text x="228" y="160">that stays closed</text>
  <text x="228" y="186">oxygen at about</text>
  <path d="M225 182 L143 186" fill="none" stroke="#5b6577" stroke-width="1"/>
  <text x="228" y="200">30 atmospheres</text>
  <text x="228" y="226">dried sample</text>
  <path d="M225 222 L120 182" fill="none" stroke="#5b6577" stroke-width="1"/>
  <text x="54" y="16" text-anchor="middle">stirrer</text>
  <text x="117" y="16" text-anchor="middle">spark wires</text>
  <text x="180" y="274" fill="#0b6f8c" font-weight="700" text-anchor="middle">energy from 1 g  =  10.0 kJ/°C  ×  1.44 °C  =  14.4 kJ</text>
</svg>
`,"../stations/diagrams/fair-bottle.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 266" role="img" aria-labelledby="gbbot-title gbbot-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="gbbot-title">What changes the pressure of a gas</title>
  <desc id="gbbot-desc">Four cylinders of gas with pistons. As it is: 20 °C and 370 kPa. Half the volume: 740 kPa. Twice the gas: 740 kPa. Warmed to 40 °C: 395 kPa. Below them the equation pV = nRT with the unit of each quantity.</desc>
  <text x="45" y="16" font-weight="700" text-anchor="middle" font-size="11">as it is</text>
  <rect x="12" y="48" width="66" height="88" fill="#eaf5fb"/>
  <path d="M12 34 L12 136 L78 136 L78 34" fill="none" stroke="#14213a" stroke-width="2"/>
  <rect x="13" y="40" width="64" height="8" fill="#8fa0b5" stroke="#14213a" stroke-width="1.2"/>
  <path d="M45 40 L45 26" fill="none" stroke="#14213a" stroke-width="4"/>
  <circle cx="43.6" cy="104" r="3" fill="#0b6f8c"/>
  <circle cx="54" cy="64.8" r="3" fill="#0b6f8c"/>
  <circle cx="18.6" cy="82.5" r="3" fill="#0b6f8c"/>
  <circle cx="32.8" cy="115.6" r="3" fill="#0b6f8c"/>
  <circle cx="55.3" cy="99.7" r="3" fill="#0b6f8c"/>
  <circle cx="25.8" cy="87.4" r="3" fill="#0b6f8c"/>
  <circle cx="26.8" cy="122.9" r="3" fill="#0b6f8c"/>
  <circle cx="21.2" cy="116.2" r="3" fill="#0b6f8c"/>
  <circle cx="22" cy="106.2" r="3" fill="#0b6f8c"/>
  <circle cx="36.2" cy="84.8" r="3" fill="#0b6f8c"/>
  <circle cx="63.5" cy="55.4" r="3" fill="#0b6f8c"/>
  <circle cx="45.5" cy="60.9" r="3" fill="#0b6f8c"/>
  <circle cx="71.3" cy="126" r="3" fill="#0b6f8c"/>
  <circle cx="25.3" cy="77.8" r="3" fill="#0b6f8c"/>
  <text x="45" y="154" fill="#5b6577" text-anchor="middle">20 °C</text>
  <text x="45" y="171" fill="#14213a" font-weight="700" text-anchor="middle" font-size="14">370 kPa</text>
  <text x="135" y="16" font-weight="700" text-anchor="middle" font-size="11">half the volume</text>
  <rect x="102" y="92" width="66" height="44" fill="#eaf5fb"/>
  <path d="M102 34 L102 136 L168 136 L168 34" fill="none" stroke="#14213a" stroke-width="2"/>
  <rect x="103" y="84" width="64" height="8" fill="#8fa0b5" stroke="#14213a" stroke-width="1.2"/>
  <path d="M135 84 L135 26" fill="none" stroke="#14213a" stroke-width="4"/>
  <circle cx="141.6" cy="103.2" r="3" fill="#0b6f8c"/>
  <circle cx="117.2" cy="124.1" r="3" fill="#0b6f8c"/>
  <circle cx="129.6" cy="111.4" r="3" fill="#0b6f8c"/>
  <circle cx="140.2" cy="113.3" r="3" fill="#0b6f8c"/>
  <circle cx="128.8" cy="99" r="3" fill="#0b6f8c"/>
  <circle cx="147.2" cy="129" r="3" fill="#0b6f8c"/>
  <circle cx="160.7" cy="119.2" r="3" fill="#0b6f8c"/>
  <circle cx="114.1" cy="105.5" r="3" fill="#0b6f8c"/>
  <circle cx="151.7" cy="114" r="3" fill="#0b6f8c"/>
  <circle cx="120" cy="111.7" r="3" fill="#0b6f8c"/>
  <circle cx="129" cy="122.7" r="3" fill="#0b6f8c"/>
  <circle cx="110.2" cy="117.8" r="3" fill="#0b6f8c"/>
  <circle cx="161.1" cy="130" r="3" fill="#0b6f8c"/>
  <circle cx="156.3" cy="103.2" r="3" fill="#0b6f8c"/>
  <text x="135" y="154" fill="#5b6577" text-anchor="middle">20 °C</text>
  <text x="135" y="171" fill="#b5451b" font-weight="700" text-anchor="middle" font-size="14">740 kPa</text>
  <text x="225" y="16" font-weight="700" text-anchor="middle" font-size="11">twice the gas</text>
  <rect x="192" y="48" width="66" height="88" fill="#eaf5fb"/>
  <path d="M192 34 L192 136 L258 136 L258 34" fill="none" stroke="#14213a" stroke-width="2"/>
  <rect x="193" y="40" width="64" height="8" fill="#8fa0b5" stroke="#14213a" stroke-width="1.2"/>
  <path d="M225 40 L225 26" fill="none" stroke="#14213a" stroke-width="4"/>
  <circle cx="213.7" cy="120.4" r="3" fill="#0b6f8c"/>
  <circle cx="225.8" cy="106.9" r="3" fill="#0b6f8c"/>
  <circle cx="236.1" cy="70.3" r="3" fill="#0b6f8c"/>
  <circle cx="213.4" cy="73.4" r="3" fill="#0b6f8c"/>
  <circle cx="234.9" cy="106.8" r="3" fill="#0b6f8c"/>
  <circle cx="205.1" cy="121.4" r="3" fill="#0b6f8c"/>
  <circle cx="221.5" cy="128.4" r="3" fill="#0b6f8c"/>
  <circle cx="247.7" cy="127.1" r="3" fill="#0b6f8c"/>
  <circle cx="239.1" cy="85.7" r="3" fill="#0b6f8c"/>
  <circle cx="229.8" cy="122.5" r="3" fill="#0b6f8c"/>
  <circle cx="240.6" cy="98.1" r="3" fill="#0b6f8c"/>
  <circle cx="216.8" cy="82" r="3" fill="#0b6f8c"/>
  <circle cx="198.9" cy="108" r="3" fill="#0b6f8c"/>
  <circle cx="246.8" cy="114.6" r="3" fill="#0b6f8c"/>
  <circle cx="218.5" cy="61.5" r="3" fill="#0b6f8c"/>
  <circle cx="248.4" cy="106.4" r="3" fill="#0b6f8c"/>
  <circle cx="204.7" cy="94.6" r="3" fill="#0b6f8c"/>
  <circle cx="215.5" cy="106.1" r="3" fill="#0b6f8c"/>
  <circle cx="205.7" cy="60.9" r="3" fill="#0b6f8c"/>
  <circle cx="248.5" cy="81.8" r="3" fill="#0b6f8c"/>
  <circle cx="249" cy="54.6" r="3" fill="#0b6f8c"/>
  <circle cx="208.9" cy="86.9" r="3" fill="#0b6f8c"/>
  <circle cx="250.5" cy="96.1" r="3" fill="#0b6f8c"/>
  <circle cx="225" cy="81.4" r="3" fill="#0b6f8c"/>
  <circle cx="199.3" cy="77.4" r="3" fill="#0b6f8c"/>
  <circle cx="198.7" cy="67" r="3" fill="#0b6f8c"/>
  <circle cx="220.4" cy="93.3" r="3" fill="#0b6f8c"/>
  <circle cx="243.3" cy="63.8" r="3" fill="#0b6f8c"/>
  <text x="225" y="154" fill="#5b6577" text-anchor="middle">20 °C</text>
  <text x="225" y="171" fill="#b5451b" font-weight="700" text-anchor="middle" font-size="14">740 kPa</text>
  <text x="315" y="16" font-weight="700" text-anchor="middle" font-size="11">20 °C warmer</text>
  <rect x="282" y="48" width="66" height="88" fill="#fdeee2"/>
  <path d="M282 34 L282 136 L348 136 L348 34" fill="none" stroke="#14213a" stroke-width="2"/>
  <rect x="283" y="40" width="64" height="8" fill="#8fa0b5" stroke="#14213a" stroke-width="1.2"/>
  <path d="M315 40 L315 26" fill="none" stroke="#14213a" stroke-width="4"/>
  <path d="M291.4 62.2 L285.5 69.1" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="291.4" cy="62.2" r="3" fill="#0b6f8c"/>
  <path d="M288.5 73 L297.4 72.1" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="288.5" cy="73" r="3" fill="#0b6f8c"/>
  <path d="M294.1 106.1 L291 97.6" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="294.1" cy="106.1" r="3" fill="#0b6f8c"/>
  <path d="M321.3 127.4 L330 129.4" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="321.3" cy="127.4" r="3" fill="#0b6f8c"/>
  <path d="M339.9 110.8 L338.8 101.8" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="339.9" cy="110.8" r="3" fill="#0b6f8c"/>
  <path d="M339.3 56.1 L330.7 58.8" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="339.3" cy="56.1" r="3" fill="#0b6f8c"/>
  <path d="M300.3 124.4 L300.4 115.4" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="300.3" cy="124.4" r="3" fill="#0b6f8c"/>
  <path d="M313.7 69.7 L321.5 65.3" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="313.7" cy="69.7" r="3" fill="#0b6f8c"/>
  <path d="M328.9 86.2 L321.7 80.8" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="328.9" cy="86.2" r="3" fill="#0b6f8c"/>
  <path d="M317.3 78 L318.1 87" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="317.3" cy="78" r="3" fill="#0b6f8c"/>
  <path d="M301.1 60.6 L307.1 67.2" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="301.1" cy="60.6" r="3" fill="#0b6f8c"/>
  <path d="M338.4 81.5 L334.2 73.6" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="338.4" cy="81.5" r="3" fill="#0b6f8c"/>
  <path d="M320.4 104.9 L329 107.5" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="320.4" cy="104.9" r="3" fill="#0b6f8c"/>
  <path d="M306.3 83 L313.8 88.1" fill="none" stroke="#e0915a" stroke-width="1.6"/>
  <circle cx="306.3" cy="83" r="3" fill="#0b6f8c"/>
  <text x="315" y="154" fill="#5b6577" text-anchor="middle">40 °C</text>
  <text x="315" y="171" fill="#b5451b" font-weight="700" text-anchor="middle" font-size="14">395 kPa</text>
  <rect x="4" y="184" width="352" height="78" fill="#f4f8fb" stroke="#c9d3de" stroke-width="1" rx="8"/>
  <text x="38" y="214" text-anchor="middle" font-size="22" font-weight="700" font-style="italic" fill="#0b6f8c">p</text>
  <text x="38" y="234" text-anchor="middle">pressure</text>
  <text x="38" y="250" fill="#5b6577" text-anchor="middle" font-size="11">pascal</text>
  <text x="104" y="214" text-anchor="middle" font-size="22" font-weight="700" font-style="italic" fill="#0b6f8c">V</text>
  <text x="104" y="234" text-anchor="middle">volume</text>
  <text x="104" y="250" fill="#5b6577" text-anchor="middle" font-size="11">m³</text>
  <text x="178" y="214" text-anchor="middle" font-size="22" font-weight="700" font-style="italic" fill="#0b6f8c">n</text>
  <text x="178" y="234" text-anchor="middle">amount</text>
  <text x="178" y="250" fill="#5b6577" text-anchor="middle" font-size="11">mole</text>
  <text x="244" y="214" text-anchor="middle" font-size="22" font-weight="700" font-style="italic" fill="#0b6f8c">R</text>
  <text x="244" y="234" text-anchor="middle">constant</text>
  <text x="244" y="250" fill="#5b6577" text-anchor="middle" font-size="11">8.31 J/(mol K)</text>
  <text x="318" y="214" text-anchor="middle" font-size="22" font-weight="700" font-style="italic" fill="#0b6f8c">T</text>
  <text x="318" y="234" text-anchor="middle">temperature</text>
  <text x="318" y="250" fill="#5b6577" text-anchor="middle" font-size="11">kelvin</text>
  <text x="141" y="213" font-weight="700" text-anchor="middle" font-size="20">=</text>
</svg>
`,"../stations/diagrams/fair-burger.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 278" role="img" aria-labelledby="gbbur-title gbbur-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="gbbur-title">Moles of each substance when propane burns</title>
  <desc id="gbbur-desc">A bar chart in moles for C₃H₈ + 5O₂ → 3CO₂ + 4H₂O. The 0.50 mol of propane, 22 g, is used up: it is the limiting reactant. Of 3.0 mol of oxygen, 96 g, 2.5 mol is used and 0.5 mol is left in excess. 1.5 mol of carbon dioxide, 66 g, and 2.0 mol of water, 36 g, are made.</desc>
  <pattern id="gbu-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#ffffff"/><rect width="2.500" height="6" fill="#9fb3c8"/></pattern>
  <text x="52" y="20" font-weight="700" text-anchor="middle" font-size="16">C₃H₈</text>
  <text x="52" y="36" fill="#5b6577" text-anchor="middle" font-size="11">propane</text>
  <text x="142" y="20" font-weight="700" text-anchor="middle" font-size="16">5O₂</text>
  <text x="142" y="36" fill="#5b6577" text-anchor="middle" font-size="11">oxygen</text>
  <text x="236" y="20" font-weight="700" text-anchor="middle" font-size="16">3CO₂</text>
  <text x="236" y="36" fill="#5b6577" text-anchor="middle" font-size="11">carbon dioxide</text>
  <text x="322" y="20" font-weight="700" text-anchor="middle" font-size="16">4H₂O</text>
  <text x="322" y="36" fill="#5b6577" text-anchor="middle" font-size="11">water</text>
  <text x="97" y="20" font-weight="700" text-anchor="middle" font-size="16">+</text>
  <text x="189" y="20" font-weight="700" text-anchor="middle" font-size="16">→</text>
  <text x="281" y="20" font-weight="700" text-anchor="middle" font-size="16">+</text>
  <path d="M22 176 L356 176" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="17" y="180" text-anchor="end" font-size="11">0</text>
  <path d="M22 146 L356 146" fill="none" stroke="#dfe6ee" stroke-width="1"/>
  <text x="17" y="150" text-anchor="end" font-size="11">1</text>
  <path d="M22 116 L356 116" fill="none" stroke="#dfe6ee" stroke-width="1"/>
  <text x="17" y="120" text-anchor="end" font-size="11">2</text>
  <path d="M22 86 L356 86" fill="none" stroke="#dfe6ee" stroke-width="1"/>
  <text x="17" y="90" text-anchor="end" font-size="11">3</text>
  <text x="2" y="70" fill="#5b6577" font-size="11">mol</text>
  <rect x="30" y="161" width="44" height="15" fill="url(#gbu-h)" stroke="#14213a" stroke-width="1.2"/>
  <rect x="120" y="101" width="44" height="75" fill="url(#gbu-h)" stroke="#14213a" stroke-width="1.2"/>
  <rect x="120" y="86" width="44" height="15" fill="#2f9e6b" stroke="#14213a" stroke-width="1.2"/>
  <rect x="214" y="131" width="44" height="45" fill="#f0a35e" stroke="#14213a" stroke-width="1.2"/>
  <rect x="300" y="116" width="44" height="60" fill="#7cc0dc" stroke="#14213a" stroke-width="1.2"/>
  <text x="52" y="140" fill="#b5451b" font-weight="700" text-anchor="middle" font-size="11">0.50 used up:</text>
  <text x="52" y="154" fill="#b5451b" font-weight="700" text-anchor="middle" font-size="11">limiting</text>
  <rect x="127" y="127" width="30" height="30" fill="#ffffff" rx="4"/>
  <text x="142" y="140" font-weight="700" text-anchor="middle" font-size="11">2.5</text>
  <text x="142" y="152" font-weight="700" text-anchor="middle" font-size="11">used</text>
  <text x="170" y="93" fill="#1d8a4f" font-weight="700" font-size="11">0.5 left:</text>
  <text x="170" y="106" fill="#1d8a4f" font-weight="700" font-size="11">in excess</text>
  <text x="236" y="157" font-weight="700" text-anchor="middle">1.5</text>
  <text x="322" y="149" font-weight="700" text-anchor="middle">2.0</text>
  <text x="52" y="194" text-anchor="middle">22 g</text>
  <text x="142" y="194" text-anchor="middle">96 g</text>
  <text x="236" y="194" text-anchor="middle">66 g</text>
  <text x="322" y="194" text-anchor="middle">36 g</text>
  <text x="6" y="220">For each mole of propane: 5 of oxygen used, 3 of carbon</text>
  <text x="6" y="235">dioxide and 4 of water made. The ratio counts moles.</text>
  <text x="6" y="256" fill="#5b6577">Mass check: 22 + 96 = 118 g before,</text>
  <text x="6" y="271" fill="#5b6577">66 + 36 + 16 g of oxygen left = 118 g after.</text>
</svg>
`,"../stations/diagrams/fair-drop-timer.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="drop-t drop-d" font-family="inherit" font-size="13">
  <title id="drop-t">Two balls of different mass in free fall, and a feather and a coin with and without air</title>
  <desc id="drop-d">On the left, a 2.0 kg steel ball and a 0.2 kg wooden ball fall side by side from 5.0 m. Both have the same acceleration, g = 10 metres per second squared, downwards, so after 1.0 s both land at 10 m/s. On the right are two tubes. In the tube with air, the coin has landed while the feather is still drifting down: air resistance acts upwards on the feather and balances its weight. In the tube with the air pumped out, the feather and the coin fall side by side.</desc>
  <defs>
    <marker id="drop-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="drop-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c2410c"/></marker>
    <marker id="drop-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5b6577"/></marker>
  </defs>

  <!-- the two balls: where they start, and part of the way down, side by side -->
  <text x="8" y="16" fill="#14213a" font-weight="700">Free fall</text>
  <path d="M22 30H150" stroke="#5b6577" stroke-width="1" stroke-dasharray="3 3"/>
  <circle cx="62" cy="30" r="9" fill="none" stroke="#8d9499" stroke-width="1.2" stroke-dasharray="3 2"/>
  <circle cx="112" cy="30" r="9" fill="none" stroke="#c68f4f" stroke-width="1.2" stroke-dasharray="3 2"/>
  <circle cx="62" cy="120" r="9" fill="#aab3bd" stroke="#14213a" stroke-width="1.4"/>
  <circle cx="112" cy="120" r="9" fill="#c68f4f" stroke="#14213a" stroke-width="1.4"/>
  <text x="62" y="104" text-anchor="middle" fill="#14213a" font-size="11">2.0 kg</text>
  <text x="112" y="104" text-anchor="middle" fill="#14213a" font-size="11">0.2 kg</text>
  <!-- acceleration: the same for both, downwards -->
  <path d="M62 132V168" stroke="#0b6f8c" stroke-width="2.4" marker-end="url(#drop-a)"/>
  <path d="M112 132V168" stroke="#0b6f8c" stroke-width="2.4" marker-end="url(#drop-a)"/>
  <text x="87" y="188" text-anchor="middle" fill="#0b6f8c" font-size="11.5" font-weight="700">a = g = 10 m/s²</text>
  <text x="87" y="202" text-anchor="middle" fill="#0b6f8c" font-size="11">for both</text>
  <!-- the landing plates and the height -->
  <path d="M40 226H136" stroke="#14213a" stroke-width="3"/>
  <path d="M30 34V222" stroke="#5b6577" stroke-width="1.3" marker-start="url(#drop-c)" marker-end="url(#drop-c)"/>
  <text x="0" y="66" fill="#14213a" font-size="11">5.0 m</text>
  <text x="87" y="244" text-anchor="middle" fill="#14213a" font-size="11.5">both land after 1.0 s,</text>
  <text x="87" y="257" text-anchor="middle" fill="#14213a" font-size="11.5">at v = gt = 10 m/s</text>

  <!-- the tube with air -->
  <text x="188" y="16" fill="#14213a" font-weight="700">Air in</text>
  <rect x="196" y="26" width="44" height="200" rx="6" fill="#eaf3f6" stroke="#5b6577" stroke-width="1.4"/>
  <ellipse cx="208" cy="219" rx="8" ry="3" fill="#e2b33a" stroke="#14213a" stroke-width="1"/>
  <path d="M228 84c-6 6-6 18 0 26c6-8 6-20 0-26z" fill="#ffffff" stroke="#14213a" stroke-width="1.1"/>
  <path d="M228 84V114" stroke="#14213a" stroke-width="0.8"/>
  <!-- forces on the feather: weight down, air resistance up, equal -->
  <path d="M228 112V138" stroke="#0b6f8c" stroke-width="2.2" marker-end="url(#drop-a)"/>
  <path d="M228 82V56" stroke="#c2410c" stroke-width="2.2" marker-end="url(#drop-b)"/>
  <text x="246" y="60" fill="#c2410c" font-size="11">air resistance</text>
  <text x="246" y="140" fill="#0b6f8c" font-size="11">weight</text>
  <text x="246" y="98" fill="#14213a" font-size="11">steady speed:</text>
  <text x="246" y="111" fill="#14213a" font-size="11">forces balanced</text>
  <text x="246" y="222" fill="#14213a" font-size="11">coin landed</text>

  <!-- the tube with the air pumped out -->
  <text x="188" y="244" fill="#14213a" font-size="11.5" font-weight="700">Air pumped out:</text>
  <text x="188" y="257" fill="#14213a" font-size="11.5">feather and coin fall together</text>
  <rect x="318" y="150" width="34" height="76" rx="6" fill="#ffffff" stroke="#5b6577" stroke-width="1.4" stroke-dasharray="4 3"/>
  <ellipse cx="327" cy="190" rx="6" ry="2.4" fill="#e2b33a" stroke="#14213a" stroke-width="1"/>
  <path d="M342 180c-4 4-4 12 0 18c4-6 4-14 0-18z" fill="#ffffff" stroke="#14213a" stroke-width="1"/>
  <!-- the same acceleration for both: two equal arrows -->
  <path d="M327 200V216" stroke="#0b6f8c" stroke-width="1.8" marker-end="url(#drop-a)"/>
  <path d="M342 200V216" stroke="#0b6f8c" stroke-width="1.8" marker-end="url(#drop-a)"/>
  <text x="335" y="145" text-anchor="middle" fill="#0b6f8c" font-size="11">a = g</text>
</svg>
`,"../stations/diagrams/fair-fizz.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 252" role="img" aria-labelledby="gffiz-title gffiz-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="gffiz-title">Why cola fizzes</title>
  <desc id="gffiz-desc">Three pictures. In a sealed bottle as many molecules of carbon dioxide leave the cola as go back into it: an equilibrium. In a bottle that has just been opened more leave than go back. Beside a rough grain a pocket of gas in a crack grows into bubbles, so the gas leaves faster.</desc>
  <text x="52" y="18" font-weight="700" text-anchor="middle">Sealed</text>
  <text x="174" y="18" font-weight="700" text-anchor="middle">Just opened</text>
  <text x="302" y="18" font-weight="700" text-anchor="middle">At a rough grain</text>
  <rect x="20" y="104" width="64" height="78" fill="#8a4a22"/>
  <path d="M40 44 L40 62 Q40 76 28 84 Q20 90 20 100 L20 176 Q20 184 28 184 L76 184 Q84 184 84 176 L84 100 Q84 90 76 84 Q64 76 64 62 L64 44" fill="none" stroke="#14213a" stroke-width="1.8"/>
  <rect x="37" y="34" width="30" height="12" fill="#b3261e" stroke="#14213a" stroke-width="1.2" rx="2"/>
  <circle cx="46.4" cy="59.3" r="2.4" fill="#0b6f8c"/>
  <circle cx="74.6" cy="89.6" r="2.4" fill="#0b6f8c"/>
  <circle cx="54" cy="65" r="2.4" fill="#0b6f8c"/>
  <circle cx="36.6" cy="95.6" r="2.4" fill="#0b6f8c"/>
  <circle cx="58.9" cy="86.4" r="2.4" fill="#0b6f8c"/>
  <circle cx="55.9" cy="93.5" r="2.4" fill="#0b6f8c"/>
  <circle cx="47.4" cy="80.1" r="2.4" fill="#0b6f8c"/>
  <circle cx="50.4" cy="68.1" r="2.4" fill="#0b6f8c"/>
  <circle cx="73.4" cy="96.9" r="2.4" fill="#0b6f8c"/>
  <circle cx="64.7" cy="97.1" r="2.4" fill="#0b6f8c"/>
  <circle cx="47.2" cy="96.3" r="2.4" fill="#0b6f8c"/>
  <circle cx="34.2" cy="88.8" r="2.4" fill="#0b6f8c"/>
  <circle cx="51.9" cy="53.5" r="2.4" fill="#0b6f8c"/>
  <circle cx="27.8" cy="95.6" r="2.4" fill="#0b6f8c"/>
  <circle cx="67.7" cy="87" r="2.4" fill="#0b6f8c"/>
  <circle cx="57.1" cy="75" r="2.4" fill="#0b6f8c"/>
  <circle cx="35" cy="90.8" r="2.4" fill="#0b6f8c"/>
  <circle cx="44.6" cy="87" r="2.4" fill="#0b6f8c"/>
  <circle cx="74.7" cy="93.4" r="2.4" fill="#0b6f8c"/>
  <circle cx="47" cy="75.5" r="2.4" fill="#0b6f8c"/>
  <circle cx="25.8" cy="117.2" r="2.4" fill="#ffe9c9"/>
  <circle cx="40.8" cy="120.2" r="2.4" fill="#ffe9c9"/>
  <circle cx="57" cy="118" r="2.4" fill="#ffe9c9"/>
  <circle cx="79.4" cy="115.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="26.3" cy="135.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="40.2" cy="134.3" r="2.4" fill="#ffe9c9"/>
  <circle cx="61.2" cy="134.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="78.4" cy="132.9" r="2.4" fill="#ffe9c9"/>
  <circle cx="24.4" cy="149.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="43" cy="154.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="60.5" cy="153.6" r="2.4" fill="#ffe9c9"/>
  <circle cx="76.3" cy="153.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="23.6" cy="167.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="44" cy="170.4" r="2.4" fill="#ffe9c9"/>
  <circle cx="59.5" cy="166.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="75.6" cy="167.3" r="2.4" fill="#ffe9c9"/>
  <path d="M40 116 L40 101" fill="none" stroke="#ffffff" stroke-width="5"/><path d="M40 90 L46 101 L34 101 z" fill="#ffffff"/>
  <path d="M40 116 L40 99" fill="none" stroke="#1d8a4f" stroke-width="3"/><path d="M40 90 L45 99 L35 99 z" fill="#1d8a4f"/>
  <path d="M64 90 L64 105" fill="none" stroke="#ffffff" stroke-width="5"/><path d="M64 116 L58 105 L70 105 z" fill="#ffffff"/>
  <path d="M64 90 L64 107" fill="none" stroke="#1d8a4f" stroke-width="3"/><path d="M64 116 L59 107 L69 107 z" fill="#1d8a4f"/>
  <rect x="142" y="104" width="64" height="78" fill="#8a4a22"/>
  <path d="M162 44 L162 62 Q162 76 150 84 Q142 90 142 100 L142 176 Q142 184 150 184 L198 184 Q206 184 206 176 L206 100 Q206 90 198 84 Q186 76 186 62 L186 44" fill="none" stroke="#14213a" stroke-width="1.8"/>
  <circle cx="168.4" cy="59.3" r="2.4" fill="#0b6f8c"/>
  <circle cx="196.6" cy="89.6" r="2.4" fill="#0b6f8c"/>
  <circle cx="176" cy="65" r="2.4" fill="#0b6f8c"/>
  <circle cx="158.6" cy="95.6" r="2.4" fill="#0b6f8c"/>
  <circle cx="180.9" cy="86.4" r="2.4" fill="#0b6f8c"/>
  <circle cx="147.8" cy="117.2" r="2.4" fill="#ffe9c9"/>
  <circle cx="162.8" cy="120.2" r="2.4" fill="#ffe9c9"/>
  <circle cx="179" cy="118" r="2.4" fill="#ffe9c9"/>
  <circle cx="201.4" cy="115.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="148.3" cy="135.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="162.2" cy="134.3" r="2.4" fill="#ffe9c9"/>
  <circle cx="183.2" cy="134.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="200.4" cy="132.9" r="2.4" fill="#ffe9c9"/>
  <circle cx="146.4" cy="149.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="165" cy="154.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="182.5" cy="153.6" r="2.4" fill="#ffe9c9"/>
  <circle cx="198.3" cy="153.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="145.6" cy="167.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="166" cy="170.4" r="2.4" fill="#ffe9c9"/>
  <circle cx="181.5" cy="166.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="197.6" cy="167.3" r="2.4" fill="#ffe9c9"/>
  <path d="M162 122 L162 94" fill="none" stroke="#ffffff" stroke-width="8"/><path d="M162 78 L170.8 94 L153.2 94 z" fill="#ffffff"/>
  <path d="M162 122 L162 92" fill="none" stroke="#1d8a4f" stroke-width="6"/><path d="M162 78 L169.7 92 L154.3 92 z" fill="#1d8a4f"/>
  <path d="M188 92 L188 103" fill="none" stroke="#ffffff" stroke-width="4"/><path d="M188 112 L183.1 103 L192.9 103 z" fill="#ffffff"/>
  <path d="M188 92 L188 105" fill="none" stroke="#1d8a4f" stroke-width="2"/><path d="M188 112 L184.2 105 L191.8 105 z" fill="#1d8a4f"/>
  <circle cx="170" cy="38" r="2.4" fill="#0b6f8c"/>
  <circle cx="176" cy="26" r="2.4" fill="#0b6f8c"/>
  <circle cx="165" cy="29" r="2.4" fill="#0b6f8c"/>
  <circle cx="182" cy="36" r="2.4" fill="#0b6f8c"/>
  <clipPath id="gfz-c"><circle cx="302" cy="108" r="54"/></clipPath>
  <g clip-path="url(#gfz-c)">
  <rect x="246" y="50" width="112" height="116" fill="#a0602f"/>
  <path d="M246 166 L246 132 L268 126 L284 130 L294 152 L304 128 L322 122 L338 132 L360 128 L360 166 z" fill="#f4f8fb" stroke="#14213a" stroke-width="1.5"/>
  <path d="M289.500 142 Q296 136 299.500 139 L294 152 z" fill="#d3eef7" stroke="#0b6f8c" stroke-width="1"/>
  <circle cx="294" cy="124" r="8" fill="#d3eef7" stroke="#0b6f8c" stroke-width="1.2"/>
  <circle cx="297" cy="98" r="13" fill="#d3eef7" stroke="#0b6f8c" stroke-width="1.2"/>
  <circle cx="291" cy="68" r="15" fill="#d3eef7" stroke="#0b6f8c" stroke-width="1.2"/>
  <circle cx="275.8" cy="90.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="314.6" cy="61.9" r="2.4" fill="#ffe9c9"/>
  <circle cx="253.3" cy="108.2" r="2.4" fill="#ffe9c9"/>
  <circle cx="351.6" cy="86.2" r="2.4" fill="#ffe9c9"/>
  <circle cx="335.6" cy="86.6" r="2.4" fill="#ffe9c9"/>
  <circle cx="315.9" cy="67" r="2.4" fill="#ffe9c9"/>
  <circle cx="315.5" cy="110.1" r="2.4" fill="#ffe9c9"/>
  <circle cx="319.1" cy="61.8" r="2.4" fill="#ffe9c9"/>
  <circle cx="327.8" cy="93.5" r="2.4" fill="#ffe9c9"/>
  <circle cx="338.6" cy="86.4" r="2.4" fill="#ffe9c9"/>
  <circle cx="323.9" cy="110.7" r="2.4" fill="#ffe9c9"/>
  <circle cx="323.4" cy="113.3" r="2.4" fill="#ffe9c9"/>
  <path d="M326 106 L319.5 103.3" fill="none" stroke="#ffffff" stroke-width="1.6"/><path d="M314 101 L320.8 100.3 L318.3 106.4 z" fill="#ffffff"/>
  <path d="M272 104 L275.3 102.9" fill="none" stroke="#ffffff" stroke-width="1.6"/><path d="M281 101 L276.4 106 L274.3 99.8 z" fill="#ffffff"/>
  </g>
  <circle cx="302" cy="108" r="54" fill="none" stroke="#14213a" stroke-width="1.8"/>
  <text x="52" y="202" text-anchor="middle" font-size="11">as many molecules</text>
  <text x="52" y="216" text-anchor="middle" font-size="11">leave as go back</text>
  <text x="174" y="202" text-anchor="middle" font-size="11">less gas presses on</text>
  <text x="174" y="216" text-anchor="middle" font-size="11">it, so more leave</text>
  <text x="302" y="202" text-anchor="middle" font-size="11">gas in a crack grows,</text>
  <text x="302" y="216" text-anchor="middle" font-size="11">and bubbles rise</text>
  <path d="M4 226 L356 226" fill="none" stroke="#c9d3de" stroke-width="1"/>
  <text x="52" y="243" fill="#1d8a4f" font-weight="700" text-anchor="middle" font-size="11">equilibrium</text>
  <text x="174" y="243" fill="#1d8a4f" font-weight="700" text-anchor="middle" font-size="11">the position shifts</text>
  <text x="302" y="243" fill="#1d8a4f" font-weight="700" text-anchor="middle" font-size="11">the gas leaves faster</text>
</svg>
`,"../stations/diagrams/fair-high-striker.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="strike-t strike-d" font-family="inherit" font-size="13">
  <title id="strike-t">Energy stores of the puck on a high striker</title>
  <desc id="strike-d">A puck slides up a tall rail towards a bell 5.0 m above it. At the bottom, just after the hit, the energy is in the puck's kinetic store: 100 J for the 2.0 kg puck, which leaves at 10 m/s. At the top the puck is at rest for a moment and the energy is in its gravitational potential store: mgh = 2.0 times 10 times 5.0 = 100 J. On the right, the same 100 J lifts a 4.0 kg puck only 2.5 m, half as high.</desc>
  <defs>
    <marker id="strike-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="strike-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5b6577"/></marker>
  </defs>

  <!-- the 2.0 kg puck: 5.0 m is 190 units, from y = 232 up to y = 42 -->
  <path d="M60 30V240" stroke="#8d9499" stroke-width="4"/>
  <path d="M44 28a16 14 0 0 1 32 0z" fill="#e2b33a" stroke="#14213a" stroke-width="1.3"/>
  <rect x="48" y="226" width="24" height="12" rx="3" fill="#d9412f" stroke="#14213a" stroke-width="1.3"/>
  <rect x="48" y="36" width="24" height="12" rx="3" fill="none" stroke="#d9412f" stroke-width="1.3" stroke-dasharray="3 2"/>
  <path d="M84 222V190" stroke="#0b6f8c" stroke-width="2.4" marker-end="url(#strike-a)"/>
  <path d="M26 228V46" stroke="#5b6577" stroke-width="1.3" marker-start="url(#strike-c)" marker-end="url(#strike-c)"/>
  <text x="20" y="140" text-anchor="middle" fill="#14213a" font-size="11" transform="rotate(-90 20 140)">h = 5.0 m</text>
  <text x="92" y="22" fill="#14213a" font-weight="700">2.0 kg puck</text>
  <text x="92" y="42" fill="#14213a" font-size="11.5">At the top: at rest for a moment.</text>
  <text x="92" y="57" fill="#14213a" font-size="11.5">Gravitational potential store:</text>
  <text x="92" y="72" fill="#14213a" font-size="11.5">mgh = 2.0 × 10 × 5.0 = 100 J</text>
  <text x="92" y="212" fill="#14213a" font-size="11.5">Just after the hit: kinetic store</text>
  <text x="92" y="227" fill="#14213a" font-size="11.5">½mv² = ½ × 2.0 × 10² = 100 J</text>
  <text x="92" y="242" fill="#0b6f8c" font-size="11.5">leaves at 10 m/s</text>
  <text x="92" y="142" fill="#5b6577" font-size="11.5">on the way up, energy is</text>
  <text x="92" y="156" fill="#5b6577" font-size="11.5">transferred from the</text>
  <text x="92" y="170" fill="#5b6577" font-size="11.5">kinetic store to the</text>
  <text x="92" y="184" fill="#5b6577" font-size="11.5">gravitational potential store</text>

  <!-- the 4.0 kg puck with the same 100 J: 2.5 m is 95 units -->
  <path d="M316 30V240" stroke="#8d9499" stroke-width="4"/>
  <path d="M300 28a16 14 0 0 1 32 0z" fill="#e2b33a" stroke="#14213a" stroke-width="1.3"/>
  <rect x="301" y="224" width="30" height="14" rx="3" fill="#5a1c66" stroke="#14213a" stroke-width="1.3"/>
  <rect x="301" y="129" width="30" height="14" rx="3" fill="none" stroke="#5a1c66" stroke-width="1.3" stroke-dasharray="3 2"/>
  <path d="M344 228V139" stroke="#5b6577" stroke-width="1.3" marker-start="url(#strike-c)" marker-end="url(#strike-c)"/>
  <text x="292" y="92" text-anchor="end" fill="#14213a" font-weight="700">4.0 kg puck,</text>
  <text x="292" y="107" text-anchor="end" fill="#14213a" font-weight="700">same 100 J:</text>
  <text x="292" y="122" text-anchor="end" fill="#14213a" font-size="11.5">h = 100 ÷ (4.0 × 10)</text>
  <text x="292" y="137" text-anchor="end" fill="#14213a" font-size="11.5">= 2.5 m</text>
</svg>
`,"../stations/diagrams/fair-ice.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 328" role="img" aria-labelledby="giice-title giice-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="giice-title">Why ice is less dense than water</title>
  <desc id="giice-desc">Left: six water molecules in ice, held in a ring by hydrogen bonds, with empty space in the middle. Right: molecules of cold water, packed closer, with fewer hydrogen bonds. Below: a graph of the volume of one gram of water from 0 to 10 °C, smallest at 4 °C.</desc>
  <rect x="2" y="2" width="174" height="170" fill="#eaf5fb" stroke="#a9d3e6" stroke-width="1" rx="8"/>
  <rect x="184" y="2" width="174" height="170" fill="#d9ecf6" stroke="#a9d3e6" stroke-width="1" rx="8"/>
  <text x="89" y="20" font-weight="700" text-anchor="middle">Ice: an open framework</text>
  <text x="271" y="20" font-weight="700" text-anchor="middle">Cold water: packed closer</text>
  <path d="M102.9 65 L118.4 74" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M89 41 L89 30" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M126.2 94.5 L126.2 112.5" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M140.1 70.5 L149.6 65" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M112.4 129.5 L96.8 138.5" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M140.1 129.5 L149.6 135" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M75.1 135 L59.6 126" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M89 159 L89 170" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M51.8 105.5 L51.8 87.5" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M37.9 129.5 L28.4 135" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M65.6 70.5 L81.2 61.5" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M37.9 70.5 L28.4 65" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <circle cx="89" cy="47" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="97.7" cy="62" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="89" cy="57" r="8" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="134.9" cy="73.5" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="126.2" cy="88.5" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="126.2" cy="78.5" r="8" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="134.9" cy="126.5" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="117.6" cy="126.5" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="126.2" cy="121.5" r="8" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="89" cy="153" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="80.3" cy="138" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="89" cy="143" r="8" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="43.1" cy="126.5" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="51.8" cy="111.5" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="51.8" cy="121.5" r="8" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="43.1" cy="73.5" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="60.4" cy="73.5" r="5" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="51.8" cy="78.5" r="8" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <text x="89" y="98" fill="#5b6577" text-anchor="middle">empty</text>
  <text x="89" y="112" fill="#5b6577" text-anchor="middle">space</text>
  <path d="M214.8 46.3 L229.2 43.7" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M224.9 78.9 L241.1 77.1" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M295 82.5 L313 83.5" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M207.6 122.2 L214.4 137.8" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M277 114.5 L294 115.5" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M260.9 147 L278.1 149" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <path d="M309.2 50.4 L318.8 75.6" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <circle cx="214.9" cy="51.2" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="200.6" cy="55.8" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="206" cy="48" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="242.8" cy="50.2" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="228.8" cy="44.5" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="238" cy="42" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="263.8" cy="54.8" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="269.5" cy="40.8" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="272" cy="50" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="307.6" cy="51.4" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="296.5" cy="41.3" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="306" cy="42" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="331.9" cy="59.3" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="332.5" cy="44.3" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="338" cy="52" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="214.4" cy="89.4" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="207.4" cy="76.1" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="216" cy="80" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="258.9" cy="72.8" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="250.9" cy="85.5" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="250" cy="76" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="294.2" cy="86.8" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="279.3" cy="88.8" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="286" cy="82" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="313.1" cy="87.2" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="321.1" cy="74.5" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="322" cy="84" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="212.2" cy="109.2" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="206.5" cy="123.2" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="204" cy="114" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="243.3" cy="116.1" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="228.3" cy="115.5" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="236" cy="110" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="266.4" cy="123.4" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="259.4" cy="110.1" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="268" cy="114" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="310.3" cy="109.9" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="307.1" cy="124.6" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="303" cy="116" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="340.2" cy="126.9" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="327.5" cy="118.9" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="337" cy="118" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="208.6" cy="144.4" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="221.9" cy="137.4" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="218" cy="146" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="256.8" cy="137.8" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="258.8" cy="152.7" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="252" cy="146" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="278.8" cy="145.2" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="293.7" cy="143.2" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="287" cy="150" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <circle cx="320.4" cy="140.6" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="331.5" cy="150.7" r="4.8" fill="#ffffff" stroke="#14213a" stroke-width="1"/><circle cx="322" cy="150" r="7.6" fill="#c8452a" stroke="#14213a" stroke-width="1"/>
  <path d="M8 186 L28 186" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="2 3"/>
  <text x="34" y="190" fill="#1565c0">hydrogen bond, between two molecules</text>
  <path d="M58 214 L58 294 L242 294" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="58" y="308" text-anchor="middle">0</text>
  <text x="93" y="308" text-anchor="middle">2</text>
  <text x="128" y="308" text-anchor="middle">4</text>
  <text x="163" y="308" text-anchor="middle">6</text>
  <text x="198" y="308" text-anchor="middle">8</text>
  <text x="233" y="308" text-anchor="middle">10</text>
  <path d="M58 294 L58 298" fill="none" stroke="#14213a" stroke-width="1"/>
  <path d="M93 294 L93 298" fill="none" stroke="#14213a" stroke-width="1"/>
  <path d="M128 294 L128 298" fill="none" stroke="#14213a" stroke-width="1"/>
  <path d="M163 294 L163 298" fill="none" stroke="#14213a" stroke-width="1"/>
  <path d="M198 294 L198 298" fill="none" stroke="#14213a" stroke-width="1"/>
  <path d="M233 294 L233 298" fill="none" stroke="#14213a" stroke-width="1"/>
  <text x="52" y="292" text-anchor="end" font-size="11">1.0000</text>
  <path d="M54 288 L58 288" fill="none" stroke="#14213a" stroke-width="1"/>
  <text x="52" y="269.3" text-anchor="end" font-size="11">1.0001</text>
  <path d="M54 265.3 L58 265.3" fill="none" stroke="#14213a" stroke-width="1"/>
  <text x="52" y="246.7" text-anchor="end" font-size="11">1.0002</text>
  <path d="M54 242.7 L58 242.7" fill="none" stroke="#14213a" stroke-width="1"/>
  <text x="52" y="224" text-anchor="end" font-size="11">1.0003</text>
  <path d="M54 220 L58 220" fill="none" stroke="#14213a" stroke-width="1"/>
  <path d="M58 251.7 C60.9 254 69.7 261.6 75.5 265.3 C81.3 269.1 87.2 272.1 93 274.4 C98.8 276.7 104.7 277.8 110.5 278.9 C116.3 280.1 122.2 281.2 128 281.2 C133.8 281.2 139.7 280.1 145.5 278.9 C151.3 277.8 157.2 276.7 163 274.4 C168.8 272.1 174.7 268.7 180.5 265.3 C186.3 261.9 192.2 258.5 198 254 C203.8 249.5 209.7 243.8 215.5 238.1 C221.3 232.5 230.1 223 233 220" fill="none" stroke="#0b6f8c" stroke-width="2.5"/>
  <circle cx="128" cy="281.2" r="4" fill="#b5451b"/>
  <text x="6" y="208">cm³ for 1 g of water</text>
  <text x="150" y="322" text-anchor="middle">temperature in °C</text>
  <text x="252" y="232" fill="#b5451b" font-weight="700">smallest volume</text>
  <text x="252" y="247" fill="#b5451b" font-weight="700">at 4 °C</text>
  <text x="252" y="268" fill="#5b6577">1 g of ice takes</text>
  <text x="252" y="282" fill="#5b6577">1.09 cm³, off the</text>
  <text x="252" y="296" fill="#5b6577">top of this graph</text>
</svg>
`,"../stations/diagrams/fair-stopping-track.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="stop-t stop-d" font-family="inherit" font-size="13">
  <title id="stop-t">Braking distance of a kart at two speeds</title>
  <desc id="stop-d">Two runs of the same 50 kg kart with the same 100 N braking force, which acts against the motion. At 2.0 m/s the kart has 100 J in its kinetic store and stops in 1.0 m. At 4.0 m/s it has 400 J and stops in 4.0 m. Below, a graph of braking distance against speed curves upwards through the points 2 m/s and 1.0 m, 3 m/s and 2.25 m, 4 m/s and 4.0 m, 5 m/s and 6.25 m.</desc>
  <defs>
    <marker id="stop-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="stop-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c2410c"/></marker>
    <marker id="stop-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5b6577"/></marker>
  </defs>

  <!-- run 1: 2.0 m/s, stops in 1.0 m (1 m is 40 units) -->
  <text x="8" y="15" fill="#14213a" font-weight="700">2.0 m/s: ½ × 50 × 2.0² = 100 J</text>
  <path d="M8 58H352" stroke="#14213a" stroke-width="2"/>
  <path d="M70 26V58" stroke="#d9412f" stroke-width="2" stroke-dasharray="4 3"/>
  <rect x="44" y="40" width="26" height="12" rx="3" fill="#1f8f95" stroke="#14213a" stroke-width="1.2"/>
  <circle cx="50" cy="54" r="4" fill="#14213a"/><circle cx="64" cy="54" r="4" fill="#14213a"/>
  <path d="M38 34H62" stroke="#0b6f8c" stroke-width="2.2" marker-end="url(#stop-a)"/>
  <text x="28" y="38" fill="#0b6f8c" font-size="11" font-style="italic">v</text>
  <path d="M100 46H78" stroke="#c2410c" stroke-width="2.2" marker-end="url(#stop-b)"/>
  <text x="104" y="50" fill="#c2410c" font-size="11">braking force 100 N</text>
  <path d="M72 70H108" stroke="#5b6577" stroke-width="1.3" marker-start="url(#stop-c)" marker-end="url(#stop-c)"/>
  <text x="116" y="74" fill="#14213a" font-size="11.5">stops in 100 J ÷ 100 N = 1.0 m</text>

  <!-- run 2: 4.0 m/s, stops in 4.0 m -->
  <text x="8" y="97" fill="#14213a" font-weight="700">4.0 m/s: ½ × 50 × 4.0² = 400 J</text>
  <path d="M8 140H352" stroke="#14213a" stroke-width="2"/>
  <path d="M70 108V140" stroke="#d9412f" stroke-width="2" stroke-dasharray="4 3"/>
  <rect x="44" y="122" width="26" height="12" rx="3" fill="#1f8f95" stroke="#14213a" stroke-width="1.2"/>
  <circle cx="50" cy="136" r="4" fill="#14213a"/><circle cx="64" cy="136" r="4" fill="#14213a"/>
  <path d="M14 116H62" stroke="#0b6f8c" stroke-width="2.2" marker-end="url(#stop-a)"/>
  <text x="34" y="111" fill="#0b6f8c" font-size="11" font-style="italic">v</text>
  <path d="M100 128H78" stroke="#c2410c" stroke-width="2.2" marker-end="url(#stop-b)"/>
  <text x="104" y="132" fill="#c2410c" font-size="11">the same 100 N</text>
  <path d="M72 152H228" stroke="#5b6577" stroke-width="1.3" marker-start="url(#stop-c)" marker-end="url(#stop-c)"/>
  <text x="236" y="156" fill="#14213a" font-size="11.5">4.0 m: four times</text>

  <!-- the graph: speed 0 to 6 m/s is 150 units from x = 40; distance 0 to 7 m is 70 units up from y = 250 -->
  <path d="M40 176V250H196" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <!-- d = v²/4: a parabola from the origin through all four points, drawn to 5.4 m/s (7.29 m) -->
  <path d="M40 250Q107.5 250 175 177.1" fill="none" stroke="#0b6f8c" stroke-width="2"/>
  <circle cx="90" cy="240" r="3.4" fill="#d9412f"/>
  <circle cx="115" cy="227.5" r="3.4" fill="#d9412f"/>
  <circle cx="140" cy="210" r="3.4" fill="#d9412f"/>
  <circle cx="165" cy="187.5" r="3.4" fill="#d9412f"/>
  <text x="200" y="254" fill="#5b6577" font-size="10.5">speed / m/s</text>
  <text x="44" y="172" fill="#5b6577" font-size="10.5">braking distance / m</text>
  <text x="206" y="196" fill="#14213a" font-size="11.5">F × d = ½mv²</text>
  <text x="206" y="212" fill="#14213a" font-size="11.5">Braking distance goes</text>
  <text x="206" y="226" fill="#14213a" font-size="11.5">as the speed squared:</text>
  <text x="206" y="240" fill="#14213a" font-size="11.5">the graph curves upwards.</text>
</svg>
`,"../stations/diagrams/fair-wheel.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 356" role="img" aria-labelledby="fwwhe-title fwwhe-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="fwwhe-title">Relative frequency and the binomial distribution</title>
  <desc id="fwwhe-desc">Above, the share of wins against the number of spins from 1 to 1000. It jumps at first and settles near a quarter. Below, a bar chart of the probability of 0 to 10 wins in ten spins: 0.06, 0.19, 0.28, 0.25, 0.15, 0.06 and 0.02 for 0 to 6 wins, and hardly anything above that.</desc>
  <text x="4" y="14" font-weight="700">Many spins: the share of wins settles near ¼</text>
  <path d="M34 142 L350 142" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="29" y="146" text-anchor="end" font-size="11">0</text>
  <path d="M34 94.5 L350 94.5" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="29" y="98.5" text-anchor="end" font-size="11">0.25</text>
  <path d="M34 47 L350 47" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="29" y="51" text-anchor="end" font-size="11">0.5</text>
  <path d="M34 28 L34 142 L350 142" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M34 94.5 L350 94.5" fill="none" stroke="#b5451b" stroke-width="1.8" stroke-dasharray="6 4"/>
  <text x="34" y="156" text-anchor="middle" font-size="11">1</text>
  <text x="139.3" y="156" text-anchor="middle" font-size="11">10</text>
  <text x="244.7" y="156" text-anchor="middle" font-size="11">100</text>
  <text x="350" y="156" text-anchor="end" font-size="11">1000</text>
  <text x="192" y="170" text-anchor="middle">number of spins</text>
  <path d="M34 142 L65.7 142 L84.3 142 L97.4 142 L107.6 142 L116 142 L123 114.9 L129.1 118.2 L134.5 120.9 L139.3 123 L143.7 107.5 L147.7 110.3 L151.3 98.2 L154.7 101.3 L157.9 104 L160.8 94.5 L163.6 97.3 L166.2 99.8 L168.7 102 L171 104 L173.3 96.8 L175.4 90.2 L177.4 92.4 L179.4 86.6 L181.2 81.2 L183 76.2 L184.8 71.6 L186.4 74.1 L188 76.5 L189.6 78.7 L191.1 80.7 L192.5 82.6 L194 84.4 L195.3 86.1 L196.6 87.7 L197.9 89.2 L199.2 90.6 L200.4 92 L201.6 93.3 L202.8 94.5 L213 96.4 L221.3 94.5 L228.4 85 L234.5 82.6 L239.8 85 L244.7 83.1 L249 85 L253 83.4 L256.7 83.5 L260.1 82.3 L263.2 82.5 L266.2 81.4 L268.9 83.9 L271.6 87.1 L274 89 L276.4 88.8 L278.6 88.6 L280.7 90.2 L282.8 91.6 L284.7 92.1 L286.6 91.8 L288.4 89.4 L290.1 89.2 L291.8 90.4 L293.4 90.9 L294.9 92 L296.4 93 L297.9 92.1 L299.3 92.5 L300.6 92.8 L302 93.1 L303.3 94 L304.5 94.2 L305.7 94 L306.9 93.3 L308.1 93.1 L309.2 93.8 L310.3 93.1 L311.4 93 L312.4 91.9 L313.5 91.3 L314.5 91.6 L315.5 91.1 L316.4 92.1 L317.4 93.1 L318.3 93.4 L319.2 93.9 L320.1 93.8 L321 94.3 L321.8 93.8 L322.7 94.3 L323.5 93.8 L324.3 93.7 L325.1 94.2 L325.9 94 L326.6 94.2 L327.4 94.3 L328.1 93.9 L328.9 94 L329.6 93.9 L330.3 94.4 L331 93.9 L331.7 93.8 L332.4 94.5 L333 94.6 L333.7 94.8 L334.3 94.6 L335 94.2 L335.6 94.9 L336.2 95.5 L336.8 95.6 L337.4 95.2 L338 94.4 L338.6 94.3 L339.2 94.4 L339.8 94.5 L340.4 94.6 L340.9 94.7 L341.5 94.8 L342 94.7 L342.6 94.8 L343.1 94.9 L343.6 95 L344.2 95.4 L344.7 95 L345.2 94.5 L345.7 94.8 L346.2 94.9 L346.7 95 L347.2 94.7 L347.7 94.8 L348.1 95.1 L348.6 94.6 L349.1 94.9 L349.5 94.8 L350 94.9" fill="none" stroke="#1d8a4f" stroke-width="2.2"/>
  <text x="352" y="110.5" fill="#b5451b" font-weight="700" text-anchor="end">probability ¼</text>
  <text x="4" y="196" font-weight="700">Rounds of ten spins: X ~ B(10, ¼)</text>
  <path d="M34 322 L350 322" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="29" y="326" text-anchor="end" font-size="11">0</text>
  <path d="M34 285.3 L350 285.3" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="29" y="289.3" text-anchor="end" font-size="11">0.1</text>
  <path d="M34 248.7 L350 248.7" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="29" y="252.7" text-anchor="end" font-size="11">0.2</text>
  <path d="M34 212 L350 212" fill="none" stroke="#d5dbe2" stroke-width="1"/>
  <text x="29" y="216" text-anchor="end" font-size="11">0.3</text>
  <rect x="37.4" y="301.4" width="21.8" height="20.6" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="48.4" y="297.4" text-anchor="middle" font-size="10">0.06</text>
  <text x="48.4" y="336" text-anchor="middle" font-size="11">0</text>
  <rect x="66.2" y="253.2" width="21.8" height="68.8" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="77.1" y="249.2" text-anchor="middle" font-size="10">0.19</text>
  <text x="77.1" y="336" text-anchor="middle" font-size="11">1</text>
  <rect x="94.9" y="218.8" width="21.8" height="103.2" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="105.8" y="214.8" text-anchor="middle" font-size="10">0.28</text>
  <text x="105.8" y="336" text-anchor="middle" font-size="11">2</text>
  <rect x="123.6" y="230.2" width="21.8" height="91.8" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="134.5" y="226.2" text-anchor="middle" font-size="10">0.25</text>
  <text x="134.5" y="336" text-anchor="middle" font-size="11">3</text>
  <rect x="152.4" y="268.5" width="21.8" height="53.5" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="163.3" y="264.5" text-anchor="middle" font-size="10">0.15</text>
  <text x="163.3" y="336" text-anchor="middle" font-size="11">4</text>
  <rect x="181.1" y="300.6" width="21.8" height="21.4" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="192" y="296.6" text-anchor="middle" font-size="10">0.06</text>
  <text x="192" y="336" text-anchor="middle" font-size="11">5</text>
  <rect x="209.8" y="316.1" width="21.8" height="5.9" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="220.7" y="312.1" text-anchor="middle" font-size="10">0.02</text>
  <text x="220.7" y="336" text-anchor="middle" font-size="11">6</text>
  <rect x="238.5" y="320.9" width="21.8" height="1.1" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="249.5" y="336" text-anchor="middle" font-size="11">7</text>
  <rect x="267.3" y="321.9" width="21.8" height="0.1" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="278.2" y="336" text-anchor="middle" font-size="11">8</text>
  <rect x="296" y="322" width="21.8" height="0" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="306.9" y="336" text-anchor="middle" font-size="11">9</text>
  <rect x="324.7" y="322" width="21.8" height="0" fill="#8fbfe8" stroke="#1565c0" stroke-width="1"/>
  <text x="335.6" y="336" text-anchor="middle" font-size="11">10</text>
  <path d="M34 212 L34 322 L350 322" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="192" y="350" text-anchor="middle">number of wins in ten spins</text>
  <text x="352" y="232" font-weight="700" text-anchor="end">mean 2.5 wins</text>
  <text x="352" y="248" text-anchor="end">none at all: 0.06</text>
</svg>
`,"../stations/diagrams/hotel-bed.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340" role="img" aria-labelledby="hb-t hb-d" font-family="Hanken Grotesk, sans-serif" font-size="16">
  <title id="hb-t">The same sleeper on a hard board, a medium and a very soft mattress</title>
  <desc id="hb-d">The hard board touches 0.12 square metres and the mean pressure is 5000 pascals. The medium mattress touches 0.30 square metres and the pressure is 2000 pascals. The very soft one touches 0.40 square metres and the pressure is 1500 pascals, but the spine sags.</desc>
  <rect width="640" height="340" rx="12" fill="#f7f3ea"/>
  <g font-weight="700" fill="#2a2030"><text x="24" y="34">Hard board</text><text x="24" y="138">Medium</text><text x="24" y="242">Very soft</text></g>
  <!-- the beds -->
  <rect x="24" y="78" width="390" height="16" fill="#b98a5c" stroke="#2a2030" stroke-width="2"/>
  <path d="M24 182 Q60 182 74 187 Q150 191 235 193 Q330 189 372 186 Q390 182 414 182 V206 H24 Z" fill="#c9d6e8" stroke="#2a2030" stroke-width="2"/>
  <path d="M24 284 Q54 284 70 292 Q130 298 170 304 Q230 320 270 308 Q340 298 376 290 Q392 284 414 284 V326 H24 Z" fill="#ddcbe6" stroke="#2a2030" stroke-width="2"/>
  <!-- the sleepers -->
  <g fill="#7f9fc6" stroke="#2a2030" stroke-width="2">
    <path d="M96 76 Q100 54 140 53 Q190 56 215 58 Q240 54 262 62 Q330 62 372 68 L380 52 Q386 50 386 58 L382 77 Q300 72 236 77 Q196 68 150 77 Q110 78 96 76 Z"/>
    <circle cx="78" cy="65" r="12" fill="#d9a873"/>
    <path d="M96 188 Q100 164 140 163 Q190 166 215 168 Q240 164 262 172 Q330 174 372 176 L380 160 Q386 158 386 166 L382 186 Q300 188 236 193 Q196 190 150 191 Q110 191 96 188 Z"/>
    <circle cx="78" cy="176" r="12" fill="#d9a873"/>
    <path d="M96 296 Q102 270 140 274 Q180 284 212 292 Q240 290 262 294 Q330 282 372 280 L380 263 Q386 261 386 269 L382 290 Q310 298 236 317 Q190 310 150 300 Q112 298 96 296 Z"/>
    <circle cx="78" cy="280" r="12" fill="#d9a873"/>
  </g>
  <!-- the spine -->
  <g fill="none" stroke-width="5" stroke-linecap="round">
    <path d="M102 68 Q150 72 190 65 Q215 65 236 70" stroke="#1d9a56"/>
    <path d="M102 180 Q150 185 190 181 Q215 183 236 187" stroke="#1d9a56"/>
    <path d="M102 287 Q150 292 190 301 Q215 308 236 311" stroke="#d6282e"/>
  </g>
  <g fill="#2a2030">
    <text x="434" y="64" font-weight="700">600 N ÷ 0.12 m²</text><text x="434" y="88">= 5000 Pa</text>
    <text x="434" y="170" font-weight="700">600 N ÷ 0.30 m²</text><text x="434" y="194">= 2000 Pa</text>
    <text x="434" y="276" font-weight="700">600 N ÷ 0.40 m²</text><text x="434" y="300">= 1500 Pa</text>
  </g>
  <g font-weight="700"><text x="536" y="88" fill="#1d6b43">in line</text><text x="536" y="194" fill="#1d6b43">in line</text><text x="536" y="300" fill="#b0202a">spine sags</text></g>
</svg>
`,"../stations/diagrams/hotel-fridge.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 370" role="img" aria-labelledby="hfr-t hfr-d" font-family="Hanken Grotesk, sans-serif" font-size="16">
  <title id="hfr-t">The circuit of a fridge and the energy that it moves each second</title>
  <desc id="hfr-d">The refrigerant goes round from the cold coils inside the fridge to the pump, to the hot coils at the back, and through a narrow tube to the cold coils again. Each second 250 joules go into the cold coils from the inside, the pump does 100 joules of work, and 350 joules leave the hot coils for the kitchen.</desc>
  <rect width="640" height="370" rx="12" fill="#f7f3ea"/>
  <!-- the fridge, cut open -->
  <rect x="60" y="56" width="230" height="250" rx="10" fill="#d9574a"/>
  <rect x="74" y="70" width="202" height="222" rx="4" fill="#eef5f9"/>
  <rect x="74" y="172" width="202" height="5" fill="#a9c6d6"/>
  <text x="175" y="44" text-anchor="middle" font-weight="700" fill="#2a2030">inside the fridge</text>
  <text x="470" y="44" text-anchor="middle" font-weight="700" fill="#2a2030">kitchen</text>
  <!-- cold side -->
  <g fill="none" stroke="#1f74e8" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
    <path d="M300 92 H112 V112 H250 V132 H112 V152 H318 V270 H398"/>
  </g>
  <!-- hot side -->
  <g fill="none" stroke="#d8321f" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
    <path d="M462 270 H536 V92 H396 V114 H512 V136 H396 V158 H512 V180 H396"/>
  </g>
  <!-- the narrow tube -->
  <path d="M396 180 H350 V92 H300" fill="none" stroke="#8a5a2a" stroke-width="3"/>
  <!-- the pump -->
  <circle cx="430" cy="270" r="32" fill="#4a5266" stroke="#2a2030" stroke-width="2"/>
  <text x="430" y="275" text-anchor="middle" fill="#ffffff" font-weight="700">pump</text>
  <!-- which way round -->
  <g fill="#ffffff" stroke="none">
    <path d="M190 88 L182 92 L190 96 Z"/><path d="M314 205 L318 213 L322 205 Z"/><path d="M350 266 L358 270 L350 274 Z"/>
    <path d="M500 266 L508 270 L500 274 Z"/><path d="M532 200 L536 192 L540 200 Z"/><path d="M470 88 L462 92 L470 96 Z"/>
  </g>
  <!-- the energy: widths go with the joules -->
  <g>
    <path d="M162 262 V206 H150 L175 178 L200 206 H188 V262 Z" fill="#1f74e8"/>
    <text x="175" y="283" text-anchor="middle" fill="#2a2030"><tspan font-weight="700">250 J</tspan> taken in</text>
    <path d="M424.8 350 V322 H418 L430 306 L442 322 H435.2 V350 Z" fill="#d99a10"/>
    <text x="450" y="340" fill="#2a2030"><tspan font-weight="700">100 J</tspan> of work</text>
    <path d="M556 111.8 H584 V99 L614 130 L584 161 V148.2 H556 Z" fill="#d8321f"/>
    <text x="622" y="188" text-anchor="end" fill="#2a2030" font-weight="700">350 J</text>
    <text x="622" y="207" text-anchor="end" fill="#2a2030">given out</text>
  </g>
  <!-- names -->
  <text x="460" y="80" text-anchor="middle" fill="#a8240f" font-weight="700">hot coils: gas to liquid</text>
  <text x="366" y="222" fill="#7a4c1e" font-weight="700">narrow tube</text>
  <path d="M362 217 L352 186" stroke="#7a4c1e" stroke-width="1.5"/>
  <text x="60" y="332" fill="#1a55ac" font-weight="700">cold coils: liquid to gas</text>
  <path d="M96 318 C 84 260 84 190 106 156" fill="none" stroke="#1a55ac" stroke-width="1.5"/>
  <text x="60" y="356" fill="#2a2030">each second: 250 J + 100 J = 350 J</text>
</svg>
`,"../stations/diagrams/hotel-hilbert.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 330" role="img" aria-labelledby="hh-t hh-d" font-family="Hanken Grotesk, sans-serif" font-size="16">
  <title id="hh-t">Two ways to make room in a full hotel with endless rooms</title>
  <desc id="hh-d">Top: every guest moves from room n to room n plus 1, so room 1 is free. Bottom: every guest moves from room n to room 2n, so rooms 1, 3, 5 and 7 are free.</desc>
  <defs>
    <marker id="hh-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#6f4b8b"/></marker>
  </defs>
  <rect width="640" height="330" rx="12" fill="#f7f3ea"/>
  <g fill="#2a2030" font-weight="700">
    <text x="20" y="30">One more guest: room n → room n + 1</text>
    <text x="20" y="180">An endless coach: room n → room 2n</text>
  </g>
  <g stroke="#6f4b8b" stroke-width="2.5" fill="none" marker-end="url(#hh-a)">
    <path d="M56 58 Q92 34 126 57"/><path d="M130 58 Q166 34 200 57"/><path d="M204 58 Q240 34 274 57"/><path d="M278 58 Q314 34 348 57"/><path d="M352 58 Q388 34 422 57"/><path d="M426 58 Q462 34 496 57"/><path d="M500 58 Q536 34 570 57"/>
    <path d="M56 212 Q92 190 126 211"/><path d="M130 212 Q204 178 274 211"/><path d="M204 212 Q314 172 422 211"/><path d="M278 212 Q424 166 570 211"/>
  </g>
  <g stroke="#2a2030" stroke-width="2">
    <g fill="#ffcf7a"><rect x="98" y="62" width="64" height="58"/><rect x="172" y="62" width="64" height="58"/><rect x="246" y="62" width="64" height="58"/><rect x="320" y="62" width="64" height="58"/><rect x="394" y="62" width="64" height="58"/><rect x="468" y="62" width="64" height="58"/><rect x="542" y="62" width="64" height="58"/></g>
    <rect x="24" y="62" width="64" height="58" fill="#9fe3bd"/>
    <g fill="#ffcf7a"><rect x="98" y="216" width="64" height="58"/><rect x="246" y="216" width="64" height="58"/><rect x="394" y="216" width="64" height="58"/><rect x="542" y="216" width="64" height="58"/></g>
    <g fill="#9fe3bd"><rect x="24" y="216" width="64" height="58"/><rect x="172" y="216" width="64" height="58"/><rect x="320" y="216" width="64" height="58"/><rect x="468" y="216" width="64" height="58"/></g>
  </g>
  <g fill="#2a2030" text-anchor="middle" font-size="26" font-weight="800">
    <text x="56" y="100">1</text><text x="130" y="100">2</text><text x="204" y="100">3</text><text x="278" y="100">4</text><text x="352" y="100">5</text><text x="426" y="100">6</text><text x="500" y="100">7</text><text x="574" y="100">8</text>
    <text x="56" y="254">1</text><text x="130" y="254">2</text><text x="204" y="254">3</text><text x="278" y="254">4</text><text x="352" y="254">5</text><text x="426" y="254">6</text><text x="500" y="254">7</text><text x="574" y="254">8</text>
    <text x="622" y="100">…</text><text x="622" y="254">…</text>
  </g>
  <g fill="#1d6b43" text-anchor="middle" font-weight="700"><text x="56" y="140">free</text><text x="56" y="294">free</text><text x="204" y="294">free</text><text x="352" y="294">free</text><text x="500" y="294">free</text></g>
  <text x="130" y="140" fill="#2a2030">rooms 2, 3, 4 … hold the old guests 1, 2, 3 …</text>
  <text x="24" y="318" fill="#2a2030">New guest k gets room 2k − 1: the odd rooms 1, 3, 5, 7 …</text>
</svg>
`,"../stations/diagrams/hotel-tv.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 380" role="img" aria-labelledby="htv-t htv-d" font-family="Hanken Grotesk, sans-serif" font-size="16">
  <title id="htv-t">The lamps in a yellow part of the screen, how red, green and blue light mix, and where infrared lies</title>
  <desc id="htv-d">Enlarged pixels of the yellow sun have their red and green lamps lit and their blue lamps off. Red and green light make yellow, red and blue make magenta, green and blue make cyan, and all three make white. Infrared lies next to red light in the electromagnetic spectrum, at a longer wavelength.</desc>
  <defs>
    <clipPath id="htv-cr"><circle cx="478" cy="104" r="62"/></clipPath>
    <clipPath id="htv-cg"><circle cx="440" cy="168" r="62"/></clipPath>
    <clipPath id="htv-lens"><circle cx="196" cy="140" r="84"/></clipPath>
    <linearGradient id="htv-vis"><stop offset="0" stop-color="#e02020"/><stop offset="0.2" stop-color="#f08a1c"/><stop offset="0.35" stop-color="#f2dc2a"/><stop offset="0.52" stop-color="#2fb84a"/><stop offset="0.75" stop-color="#2a6be0"/><stop offset="1" stop-color="#7a3bc8"/></linearGradient>
  </defs>
  <rect width="640" height="380" rx="12" fill="#f7f3ea"/>
  <!-- the screen and the lens -->
  <text x="20" y="34" font-weight="700" fill="#2a2030">The yellow sun, enlarged</text>
  <rect x="20" y="102" width="96" height="66" rx="6" fill="#17181f"/>
  <rect x="26" y="108" width="84" height="54" fill="#0a3a99"/>
  <circle cx="52" cy="130" r="13" fill="#fff000"/>
  <path d="M52 117 L176 58 M52 143 L172 220" stroke="#2a2030" stroke-width="1.5" stroke-dasharray="5 4" fill="none"/>
  <g clip-path="url(#htv-lens)">
    <rect x="110" y="54" width="172" height="172" fill="#101118"/>
    <g id="htv-px">
      <g fill="#ff3322"><rect x="113" y="60" width="13" height="48" rx="3"/><rect x="169" y="60" width="13" height="48" rx="3"/><rect x="225" y="60" width="13" height="48" rx="3"/><rect x="113" y="116" width="13" height="48" rx="3"/><rect x="169" y="116" width="13" height="48" rx="3"/><rect x="225" y="116" width="13" height="48" rx="3"/><rect x="113" y="172" width="13" height="48" rx="3"/><rect x="169" y="172" width="13" height="48" rx="3"/><rect x="225" y="172" width="13" height="48" rx="3"/></g>
      <g fill="#22d94a"><rect x="131" y="60" width="13" height="48" rx="3"/><rect x="187" y="60" width="13" height="48" rx="3"/><rect x="243" y="60" width="13" height="48" rx="3"/><rect x="131" y="116" width="13" height="48" rx="3"/><rect x="187" y="116" width="13" height="48" rx="3"/><rect x="243" y="116" width="13" height="48" rx="3"/><rect x="131" y="172" width="13" height="48" rx="3"/><rect x="187" y="172" width="13" height="48" rx="3"/><rect x="243" y="172" width="13" height="48" rx="3"/></g>
      <g fill="#1c2342" stroke="#3b4a86" stroke-width="1"><rect x="149" y="60" width="13" height="48" rx="3"/><rect x="205" y="60" width="13" height="48" rx="3"/><rect x="261" y="60" width="13" height="48" rx="3"/><rect x="149" y="116" width="13" height="48" rx="3"/><rect x="205" y="116" width="13" height="48" rx="3"/><rect x="261" y="116" width="13" height="48" rx="3"/><rect x="149" y="172" width="13" height="48" rx="3"/><rect x="205" y="172" width="13" height="48" rx="3"/><rect x="261" y="172" width="13" height="48" rx="3"/></g>
    </g>
  </g>
  <circle cx="196" cy="140" r="84" fill="none" stroke="#b98a2f" stroke-width="8"/>
  <text x="196" y="252" text-anchor="middle" fill="#2a2030">red on, green on, blue off</text>
  <!-- light that adds up -->
  <text x="378" y="34" font-weight="700" fill="#2a2030">Light adds up</text>
  <circle cx="478" cy="104" r="62" fill="#ff2a1f"/>
  <circle cx="440" cy="168" r="62" fill="#22d94a"/>
  <circle cx="516" cy="168" r="62" fill="#2a55ff"/>
  <g clip-path="url(#htv-cr)"><circle cx="440" cy="168" r="62" fill="#ffe81f"/><circle cx="516" cy="168" r="62" fill="#ff3cf0"/></g>
  <g clip-path="url(#htv-cg)"><circle cx="516" cy="168" r="62" fill="#29e6ee"/><g clip-path="url(#htv-cr)"><circle cx="516" cy="168" r="62" fill="#ffffff"/></g></g>
  <g font-weight="700" fill="#2a2030"><text x="546" y="84">red</text><text x="372" y="222" text-anchor="middle">green</text><text x="590" y="222" text-anchor="middle">blue</text></g>
  <g fill="#2a2030"><text x="366" y="118" text-anchor="middle">yellow</text><text x="592" y="122" text-anchor="middle">magenta</text><text x="478" y="252" text-anchor="middle">cyan</text></g>
  <g stroke="#2a2030" stroke-width="1.5"><path d="M392 116 L444 126"/><path d="M558 120 L512 128"/><path d="M478 238 L478 200"/></g>
  <!-- the spectrum -->
  <text x="20" y="292" font-weight="700" fill="#2a2030">Beside red light, but unseen</text>
  <rect x="20" y="304" width="270" height="30" fill="#8c2b2b"/>
  <rect x="290" y="304" width="200" height="30" fill="url(#htv-vis)"/>
  <rect x="490" y="304" width="130" height="30" fill="#5b2a78"/>
  <g fill="#ffffff" font-weight="700" text-anchor="middle"><text x="110" y="325">infrared</text><text x="555" y="325">ultraviolet</text></g>
  <text x="390" y="325" text-anchor="middle" font-weight="700" fill="#101118">visible light</text>
  <path d="M214 300 V338" stroke="#ffd34d" stroke-width="4"/>
  <text x="214" y="358" text-anchor="middle" fill="#2a2030">remote, about 940 nm</text>
  <text x="620" y="358" text-anchor="end" fill="#2a2030">shorter wavelength →</text>
</svg>
`,"../stations/diagrams/hotel-washing-machine.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 370" role="img" aria-labelledby="hwm-t hwm-d" font-family="Hanken Grotesk, sans-serif" font-size="16">
  <title id="hwm-t">What detergent does to grease, and how water leaves a spinning drum</title>
  <desc id="hwm-d">On the left, detergent molecules surround a drop of grease with their tails in the grease and their heads in the water, and the drop lifts off the fibre. Extra molecules form a small ball, a micelle. On the right, a drum turns anticlockwise. Its wall pushes the towels towards the centre, and drops of water leave through the holes in straight lines along the tangent.</desc>
  <rect width="640" height="370" rx="12" fill="#f7f3ea"/>
  <text x="20" y="32" font-weight="700" fill="#2a2030">On the towel, enlarged</text>
  <rect x="20" y="44" width="292" height="190" rx="8" fill="#cfe9f5"/>
  <g fill="#c98a1f" stroke="#7d5210" stroke-width="1.5"><circle cx="92" cy="196" r="26"/><circle cx="214" cy="124" r="26"/></g>
  <g fill="none" stroke="#7a3b12" stroke-width="2.4" stroke-linejoin="round"><polyline points="62.8,189.3 67.2,187.9 70.0,193.4 75.0,189.7 77.8,195.2 82.8,191.4"/><polyline points="68.5,177.3 73.2,177.9 73.3,184.2 79.4,182.9 79.6,189.1 85.7,187.9"/><polyline points="79.0,169.0 82.9,171.5 80.3,177.2 86.4,178.7 83.8,184.4 89.8,185.9"/><polyline points="92.0,166.0 94.4,170.0 89.6,174.0 94.4,178.0 89.6,182.0 94.4,186.0"/><polyline points="105.0,169.0 105.4,173.6 99.4,175.1 102.0,180.8 95.9,182.3 98.5,188.0"/><polyline points="115.5,177.3 113.8,181.7 107.7,180.4 107.6,186.7 101.4,185.4 101.3,191.6"/><polyline points="121.2,189.3 117.9,192.6 112.9,188.8 110.1,194.3 105.1,190.5 102.3,196.1"/><polyline points="242.8,132.5 238.3,133.6 235.8,127.9 230.6,131.4 228.1,125.6 222.9,129.1"/><polyline points="233.6,146.7 229.2,145.2 230.2,139.1 224.0,139.2 225.0,133.0 218.7,133.1"/><polyline points="218.3,153.7 215.3,150.1 219.5,145.4 214.2,142.2 218.4,137.5 213.0,134.2"/><polyline points="201.5,151.3 201.0,146.7 207.0,145.0 204.3,139.4 210.4,137.7 207.7,132.1"/><polyline points="188.8,140.2 190.8,136.0 196.8,137.9 197.6,131.7 203.5,133.6 204.3,127.4"/><polyline points="184.0,124.0 188.0,121.6 192.0,126.4 196.0,121.6 200.0,126.4 204.0,121.6"/><polyline points="188.8,107.8 193.4,107.9 194.2,114.1 200.2,112.2 200.9,118.5 206.9,116.6"/><polyline points="201.5,96.7 205.4,99.4 202.7,105.0 208.7,106.6 206.0,112.3 212.0,113.9"/><polyline points="218.3,94.3 220.1,98.6 214.8,101.9 218.9,106.5 213.6,109.8 217.8,114.4"/><polyline points="233.6,101.3 232.8,105.9 226.6,105.8 227.6,112.0 221.4,111.8 222.4,118.0"/><polyline points="242.8,115.5 239.6,119.0 234.4,115.5 231.9,121.2 226.8,117.8 224.3,123.5"/><polyline points="278.6,78.9 274.0,79.6 272.2,73.6 266.6,76.5 264.8,70.5 259.2,73.5"/><polyline points="268.9,88.6 265.1,85.9 268.0,80.3 262.1,78.5 265.0,72.9 259.0,71.1"/><polyline points="255.1,88.6 254.4,84.0 260.4,82.2 257.5,76.6 263.5,74.8 260.5,69.2"/><polyline points="245.4,78.9 248.1,75.1 253.7,78.0 255.5,72.1 261.1,75.0 262.9,69.0"/><polyline points="245.4,65.1 250.0,64.4 251.8,70.4 257.4,67.5 259.2,73.5 264.8,70.5"/><polyline points="255.1,55.4 258.9,58.1 256.0,63.7 261.9,65.5 259.0,71.1 265.0,72.9"/><polyline points="268.9,55.4 269.6,60.0 263.6,61.8 266.5,67.4 260.5,69.2 263.5,74.8"/><polyline points="278.6,65.1 275.9,68.9 270.3,66.0 268.5,71.9 262.9,69.0 261.1,75.0"/></g>
  <g fill="#e83a86" stroke="#5c1236" stroke-width="1"><circle cx="58.9" cy="188.4" r="5.5"/><circle cx="65.4" cy="174.8" r="5.5"/><circle cx="77.2" cy="165.4" r="5.5"/><circle cx="92.0" cy="162.0" r="5.5"/><circle cx="106.8" cy="165.4" r="5.5"/><circle cx="118.6" cy="174.8" r="5.5"/><circle cx="125.1" cy="188.4" r="5.5"/><circle cx="246.6" cy="133.6" r="5.5"/><circle cx="236.3" cy="149.7" r="5.5"/><circle cx="218.8" cy="157.7" r="5.5"/><circle cx="199.9" cy="154.9" r="5.5"/><circle cx="185.4" cy="142.4" r="5.5"/><circle cx="180.0" cy="124.0" r="5.5"/><circle cx="185.4" cy="105.6" r="5.5"/><circle cx="199.9" cy="93.1" r="5.5"/><circle cx="218.8" cy="90.3" r="5.5"/><circle cx="236.3" cy="98.3" r="5.5"/><circle cx="246.6" cy="114.4" r="5.5"/><circle cx="282.3" cy="80.4" r="5.5"/><circle cx="270.4" cy="92.3" r="5.5"/><circle cx="253.6" cy="92.3" r="5.5"/><circle cx="241.7" cy="80.4" r="5.5"/><circle cx="241.7" cy="63.6" r="5.5"/><circle cx="253.6" cy="51.7" r="5.5"/><circle cx="270.4" cy="51.7" r="5.5"/><circle cx="282.3" cy="63.6" r="5.5"/></g>
  <path d="M20 200 H312 V226 A8 8 0 0 1 304 234 H28 A8 8 0 0 1 20 226 Z" fill="#efe2c6"/>
  <path d="M20 200 H312" stroke="#8f7a4e" stroke-width="2"/>
  <path d="M112 160 C 128 138 146 130 166 128" fill="none" stroke="#2a2030" stroke-width="2"/>
  <path d="M174 127 L162 122 L163 134 Z" fill="#2a2030"/>
  <g fill="#2a2030">
    <text x="166" y="222" text-anchor="middle" fill="#4a3a1a">fibre of the towel</text>
    <text x="30" y="70">grease lifts off</text>
    <text x="238" y="66" text-anchor="end">micelle</text>
  </g>
  <!-- key -->
  <g fill="none" stroke="#7a3b12" stroke-width="2.4" stroke-linejoin="round"><polyline points="40,262 46,258 52,266 58,258 64,266 70,258"/></g>
  <circle cx="33" cy="262" r="7" fill="#e83a86" stroke="#5c1236"/>
  <text x="84" y="267" fill="#2a2030">head: attracted to water</text>
  <text x="84" y="289" fill="#2a2030">tail: attracted to grease</text>
  <!-- the drum -->
  <text x="340" y="32" font-weight="700" fill="#2a2030">In the spin</text>
  <circle cx="478" cy="158" r="110" fill="#e6edf2" stroke="#59637a" stroke-width="4"/>
  <circle cx="478" cy="158" r="82" fill="#ffffff"/>
  <g fill="none" stroke="#59637a" stroke-width="7"><path d="M559.9 153.5 A82 82 0 0 0 555.4 130.8"/><path d="M551.9 122.5 A82 82 0 0 0 539.1 103.3"/><path d="M532.7 96.9 A82 82 0 0 0 513.5 84.1"/><path d="M505.2 80.6 A82 82 0 0 0 482.5 76.1"/><path d="M473.5 76.1 A82 82 0 0 0 450.8 80.6"/><path d="M442.5 84.1 A82 82 0 0 0 423.3 96.9"/><path d="M416.9 103.3 A82 82 0 0 0 404.1 122.5"/><path d="M400.6 130.8 A82 82 0 0 0 396.1 153.5"/><path d="M396.1 162.5 A82 82 0 0 0 400.6 185.2"/><path d="M404.1 193.5 A82 82 0 0 0 416.9 212.7"/><path d="M423.3 219.1 A82 82 0 0 0 442.5 231.9"/><path d="M450.8 235.4 A82 82 0 0 0 473.5 239.9"/><path d="M482.5 239.9 A82 82 0 0 0 505.2 235.4"/><path d="M513.5 231.9 A82 82 0 0 0 532.7 219.1"/><path d="M539.1 212.7 A82 82 0 0 0 551.9 193.5"/><path d="M555.4 185.2 A82 82 0 0 0 559.9 162.5"/></g>
  <g fill="#7d4f9e"><rect x="530.9" y="111.4" width="18" height="42" rx="8" transform="rotate(-22.5 539.9 132.4)"/><rect x="407.1" y="111.4" width="18" height="42" rx="8" transform="rotate(-157.5 416.1 132.4)"/><rect x="443.4" y="198.9" width="18" height="42" rx="8" transform="rotate(-247.5 452.4 219.9)"/><rect x="516.4" y="184.4" width="18" height="42" rx="8" transform="rotate(-315 525.4 205.4)"/></g>
  <g stroke="#1f74e8" stroke-width="2" stroke-dasharray="4 4"><path d="M478.0 76.0 L412.7 76.0"/><path d="M396.0 158.0 L396.0 223.3"/><path d="M478.0 240.0 L543.3 240.0"/><path d="M560.0 158.0 L560.0 92.7"/></g>
  <g fill="#1f74e8"><circle cx="454.0" cy="76.0" r="5"/><circle cx="396.0" cy="182.0" r="5"/><circle cx="502.0" cy="240.0" r="5"/><circle cx="560.0" cy="134.0" r="5"/></g>
  <path d="M517.6 197.6 L486.5 166.5" stroke="#0d86a8" stroke-width="5"/><path d="M0 0 L-16 -8 L-16 8 Z" fill="#0d86a8" transform="translate(482.2 162.2) rotate(-135.0)"/>
  <path d="M508 124 A45 45 0 0 0 448 124" fill="none" stroke="#2a2030" stroke-width="2.5"/>
  <path d="M441 132 L445 117 L456 127 Z" fill="#2a2030"/>
  <text x="340" y="296" fill="#0b6c88"><tspan font-weight="700">The wall pushes</tspan> the towels inwards.</text>
  <text x="340" y="318" fill="#1a55ac"><tspan font-weight="700">Water at a hole</tspan> goes straight on.</text>
  <text x="20" y="350" fill="#2a2030">1200 revolutions per minute, radius 0.25 m: ω²r = 3948 m/s², about 395 times g</text>
</svg>
`,"../stations/diagrams/light-fibre.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="lf-t lf-d" font-family="inherit" font-size="13">
  <title id="lf-t">The critical angle, total internal reflection and an optical fibre</title>
  <desc id="lf-d">Three diagrams of a ray inside glass meeting the surface with air, each with the normal drawn. First, the angle of incidence is 30 degrees, less than the critical angle: a refracted ray leaves the glass, bent away from the normal at 48.6 degrees, and a weak ray is reflected. Second, the angle of incidence equals the critical angle, 41.8 degrees: the refracted ray runs along the surface, at 90 degrees to the normal. Third, the angle of incidence is 60 degrees, greater than the critical angle: there is no refracted ray and all the light is reflected, with the angle of reflection equal to the angle of incidence. Below, a ray zigzags along an optical fibre, totally internally reflected at each wall.</desc>
  <defs>
    <marker id="lf-a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker>
  </defs>

  <text x="8" y="16" fill="#14213a" font-weight="700">Out of glass: away from the normal</text>
  <!-- glass below each surface, air above -->
  <g fill="#d6ecf3">
    <rect x="10" y="80" width="100" height="56"/>
    <rect x="130" y="80" width="100" height="56"/>
    <rect x="250" y="80" width="100" height="56"/>
  </g>
  <g stroke="#14213a" stroke-width="2.2">
    <path d="M10 80H110"/><path d="M130 80H230"/><path d="M250 80H350"/>
  </g>
  <g stroke="#14213a" stroke-width="1.3" stroke-dasharray="5 4">
    <path d="M60 30V132"/><path d="M180 30V132"/><path d="M300 30V132"/>
  </g>
  <g fill="#14213a" font-size="11">
    <text x="14" y="74">air</text><text x="14" y="94">glass</text>
    <text x="64" y="38">normal</text>
  </g>

  <!-- 1: less than the critical angle -->
  <g stroke="#c0392b" stroke-width="2.2" fill="none">
    <path d="M32.5 127.6L60 80"/>
    <path d="M32.5 127.6L49 99" marker-end="url(#lf-a)"/>
    <path d="M60 80L93.8 50.2"/>
    <path d="M60 80L81 61.5" marker-end="url(#lf-a)"/>
  </g>
  <path d="M60 80L82.5 119" stroke="#c0392b" stroke-width="1.2" stroke-dasharray="3 3" fill="none" opacity="0.7"/>
  <path d="M60 108A28 28 0 0 1 46 104.2" fill="none" stroke="#b8860b" stroke-width="2"/>
  <path d="M60 56A24 24 0 0 1 78 64.1" fill="none" stroke="#1b7fa3" stroke-width="2"/>
  <text x="50" y="122" text-anchor="middle" fill="#8a6408" font-weight="700" font-size="12">i</text>
  <text x="74" y="52" text-anchor="middle" fill="#14607c" font-weight="700" font-size="12">r</text>

  <!-- 2: at the critical angle -->
  <g stroke="#c0392b" stroke-width="2.2" fill="none">
    <path d="M143.3 121L180 80"/>
    <path d="M143.3 121L165 96.8" marker-end="url(#lf-a)"/>
  </g>
  <g stroke="#c0392b" stroke-width="1.6" fill="none">
    <path d="M180 77.6H228"/>
    <path d="M180 77.6H212" marker-end="url(#lf-a)"/>
    <path d="M180 80L210 113.5"/>
  </g>
  <path d="M180 108A28 28 0 0 1 161.3 100.9" fill="none" stroke="#b8860b" stroke-width="2"/>
  <text x="169" y="122" text-anchor="middle" fill="#8a6408" font-weight="700" font-size="12">c</text>

  <!-- 3: greater than the critical angle -->
  <g stroke="#c0392b" stroke-width="2.2" fill="none">
    <path d="M252.4 107.5L300 80"/>
    <path d="M252.4 107.5L281 91" marker-end="url(#lf-a)"/>
    <path d="M300 80L347.6 107.5"/>
    <path d="M300 80L328 96.2" marker-end="url(#lf-a)"/>
  </g>
  <path d="M300 108A28 28 0 0 1 275.8 94" fill="none" stroke="#b8860b" stroke-width="2"/>
  <path d="M300 108A28 28 0 0 0 324.2 94" fill="none" stroke="#b8860b" stroke-width="2"/>
  <text x="288" y="122" text-anchor="middle" fill="#8a6408" font-weight="700" font-size="12">i</text>
  <text x="312" y="122" text-anchor="middle" fill="#8a6408" font-weight="700" font-size="12">i</text>

  <g fill="#14213a" font-size="10.5" text-anchor="middle">
    <text x="60" y="150">i = 30°, less than c:</text>
    <text x="60" y="163">refracted at r = 48.6°</text>
    <text x="180" y="150">i = c = 41.8°:</text>
    <text x="180" y="163">r = 90°</text>
    <text x="300" y="150">i = 60°, greater than c:</text>
    <text x="300" y="163">total internal reflection</text>
  </g>

  <!-- the fibre -->
  <rect x="20" y="190" width="320" height="30" fill="#d6ecf3" stroke="#14213a" stroke-width="1.6"/>
  <g stroke="#c0392b" stroke-width="2" fill="none">
    <path d="M20 205L45 190L95 220L145 190L195 220L245 190L295 220L340 193"/>
    <path d="M45 190L72 206.2" marker-end="url(#lf-a)"/>
    <path d="M145 190L172 206.2" marker-end="url(#lf-a)"/>
    <path d="M245 190L272 206.2" marker-end="url(#lf-a)"/>
  </g>
  <text x="20" y="184" fill="#14213a" font-size="11">optical fibre: i is greater than c at every bounce</text>
  <text x="20" y="238" fill="#14213a" font-size="11">so all the light is reflected back into the glass</text>
  <text x="20" y="254" fill="#14213a" font-weight="700" font-size="12">sin c = 1 ÷ n = 1 ÷ 1.50 = 0.667, c = 41.8°</text>
</svg>
`,"../stations/diagrams/light-lens.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ll-t ll-d" font-family="inherit" font-size="13">
  <title id="ll-t">Ray diagram for a thin converging lens</title>
  <desc id="ll-d">An object stands on the principal axis beyond 2F, 30 cm from a converging lens of focal length 10 cm. Three rays leave the top of the object. The ray parallel to the principal axis is refracted through the focal point F. The ray through the optical centre is not deviated. The ray through F on the near side is refracted parallel to the principal axis. The three rays meet 15 cm beyond the lens, where the image is real, inverted and diminished. Below the diagram, a list gives the image for each position of the object.</desc>
  <defs>
    <marker id="ll-r" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker>
    <marker id="ll-b" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1f5fb0"/></marker>
    <marker id="ll-g" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1c7a3e"/></marker>
    <marker id="ll-o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="ll-i" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#8a6408"/></marker>
  </defs>

  <text x="180" y="15" text-anchor="middle" fill="#14213a" font-weight="700">Three rays from the top of the object</text>
  <!-- principal axis, lens and the points F and 2F: 5 units to the centimetre, f = 10 cm -->
  <path d="M14 110H346" stroke="#14213a" stroke-width="1.2"/>
  <ellipse cx="200" cy="110" rx="7" ry="62" fill="#cfeeff" stroke="#14213a" stroke-width="1.4"/>
  <circle cx="200" cy="110" r="2.6" fill="#14213a"/>
  <path d="M200 181V119" stroke="#14213a" stroke-width="0.9" marker-end="url(#ll-o)"/>
  <g fill="#14213a">
    <circle cx="100" cy="110" r="2.4"/><circle cx="150" cy="110" r="2.4"/><circle cx="250" cy="110" r="2.4"/><circle cx="300" cy="110" r="2.4"/>
  </g>
  <g fill="#14213a" font-size="11" text-anchor="middle">
    <text x="100" y="125">2F</text><text x="150" y="125">F</text><text x="250" y="103">F</text><text x="300" y="103">2F</text>
  </g>
  <!-- object 30 cm from the lens, image 15 cm from it and half as tall -->
  <path d="M50 110V81" stroke="#14213a" stroke-width="2.4" marker-end="url(#ll-o)"/>
  <text x="50" y="73" text-anchor="middle" fill="#14213a" font-size="12">object</text>
  <path d="M275 110V124" stroke="#8a6408" stroke-width="2.4" marker-end="url(#ll-i)"/>
  <text x="268" y="143" text-anchor="end" fill="#8a6408" font-size="12" font-weight="700">image</text>
  <!-- ray parallel to the axis, refracted through F -->
  <g stroke="#c0392b" stroke-width="1.7" fill="none">
    <path d="M50 80H200L330 158"/><path d="M50 80H125" marker-end="url(#ll-r)"/><path d="M200 80L230 98" marker-end="url(#ll-r)"/>
  </g>
  <!-- ray through the optical centre, not deviated -->
  <g stroke="#1f5fb0" stroke-width="1.7" fill="none">
    <path d="M50 80L330 136"/><path d="M50 80L125 95" marker-end="url(#ll-b)"/><path d="M200 110L240 118" marker-end="url(#ll-b)"/>
  </g>
  <!-- ray through F, refracted parallel to the axis -->
  <g stroke="#1c7a3e" stroke-width="1.7" fill="none">
    <path d="M50 80L200 125H330"/><path d="M50 80L110 98" marker-end="url(#ll-g)"/><path d="M200 125H240" marker-end="url(#ll-g)"/>
  </g>
  <text x="200" y="38" text-anchor="middle" fill="#14213a" font-size="11">converging lens</text>
  <text x="200" y="193" text-anchor="middle" fill="#14213a" font-size="11">optical centre</text>
  <text x="20" y="104" fill="#14213a" font-size="10">principal axis</text>

  <g fill="#14213a" font-size="11.5">
    <text x="14" y="211">Object beyond 2F: real, inverted, diminished (camera)</text>
    <text x="14" y="227">Object between F and 2F: real, inverted, magnified (projector)</text>
    <text x="14" y="243">Object closer than F: virtual, upright, magnified (magnifying glass)</text>
  </g>
</svg>
`,"../stations/diagrams/light-mirrors.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="lm-t lm-d" font-family="inherit" font-size="13">
  <title id="lm-t">Reflection at a plane mirror</title>
  <desc id="lm-d">Left: a ray strikes a plane mirror. The normal is drawn at right angles to the mirror where the ray strikes it. The angle of incidence, between the incident ray and the normal, is 40 degrees, and the angle of reflection, between the reflected ray and the normal, is also 40 degrees. Right: a ray that makes 25 degrees with the surface of the mirror makes 65 degrees with the normal, so its angle of incidence is 65 degrees.</desc>
  <defs>
    <marker id="lm-a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker>
    <pattern id="lm-h" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#5d6b7a" stroke-width="1.4"/></pattern>
  </defs>

  <!-- the law of reflection -->
  <text x="8" y="16" fill="#14213a" font-weight="700">Angles are measured from the normal</text>
  <rect x="24" y="200" width="172" height="9" fill="url(#lm-h)"/>
  <path d="M24 200H196" stroke="#14213a" stroke-width="2.2"/>
  <path d="M110 200V72" stroke="#14213a" stroke-width="1.4" stroke-dasharray="6 4"/>
  <text x="110" y="64" text-anchor="middle" fill="#14213a" font-size="12">normal</text>
  <g stroke="#c0392b" stroke-width="2.2" fill="none">
    <path d="M13.6 85.1L110 200" marker-mid="url(#lm-a)"/>
    <path d="M13.6 85.1L61.8 142.5" marker-end="url(#lm-a)"/>
    <path d="M110 200L206.4 85.1"/>
    <path d="M110 200L163 136.8" marker-end="url(#lm-a)"/>
  </g>
  <path d="M110 164A36 36 0 0 0 86.9 172.4" fill="none" stroke="#b8860b" stroke-width="2"/>
  <path d="M110 164A36 36 0 0 1 133.1 172.4" fill="none" stroke="#1b7fa3" stroke-width="2"/>
  <text x="93" y="158" text-anchor="middle" fill="#8a6408" font-weight="700">i</text>
  <text x="127" y="158" text-anchor="middle" fill="#14607c" font-weight="700">r</text>
  <text x="6" y="188" fill="#14213a" font-size="12">incident ray</text>
  <text x="214" y="188" text-anchor="end" fill="#14213a" font-size="12">reflected ray</text>
  <text x="110" y="228" text-anchor="middle" fill="#14213a" font-size="12">plane mirror</text>
  <text x="110" y="248" text-anchor="middle" fill="#14213a" font-weight="700">i = r (here 40° and 40°)</text>

  <!-- an angle given to the surface -->
  <text x="290" y="96" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">25° to the mirror</text>
  <rect x="226" y="200" width="128" height="9" fill="url(#lm-h)"/>
  <path d="M226 200H354" stroke="#14213a" stroke-width="2.2"/>
  <path d="M290 200V112" stroke="#14213a" stroke-width="1.4" stroke-dasharray="6 4"/>
  <g stroke="#c0392b" stroke-width="2.2" fill="none">
    <path d="M226.6 170.4L290 200"/>
    <path d="M226.6 170.4L262 186.9" marker-end="url(#lm-a)"/>
    <path d="M290 200L353.4 170.4"/>
    <path d="M290 200L325 183.7" marker-end="url(#lm-a)"/>
  </g>
  <path d="M260 200A30 30 0 0 1 262.8 187.3" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <text x="243" y="197" text-anchor="middle" fill="#14213a" font-size="11">25°</text>
  <path d="M290 152A48 48 0 0 0 246.5 179.7" fill="none" stroke="#b8860b" stroke-width="2"/>
  <text x="263" y="152" text-anchor="middle" fill="#8a6408" font-weight="700" font-size="12">65°</text>
  <text x="290" y="228" text-anchor="middle" fill="#14213a" font-size="12">90° − 25° = 65°</text>
  <text x="290" y="248" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">i = 65°, so r = 65°</text>
</svg>
`,"../stations/diagrams/light-prism.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 270" role="img" aria-labelledby="prism-t prism-d" font-family="inherit" font-size="12.5">
  <title id="prism-t">A prism spreads white light into colours, and a second prism puts them together</title>
  <desc id="prism-d">Above: a narrow beam of white light enters a triangular glass prism and is bent towards its base at both faces. The colours spread out and fall on a screen in the order red, orange, yellow, green, blue, indigo, violet. Red is bent the least and violet the most. Below: a second prism, the other way round, bends the colours back, and white light leaves along a line parallel to the beam that came in. The spread of the colours is drawn larger than it is.</desc>
  <polygon points="140,19.3 84,116.3 196,116.3" fill="#dff1f8" stroke="#14213a" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M13.9 106.3L109.1 72.9" stroke="#8a94a3" stroke-width="5" fill="none"/><path d="M13.9 106.3L109.1 72.9" stroke="#ffffff" stroke-width="2.4" fill="none"/>
  <path d="M109.1 72.9L170.5 72.2L286 107.5" stroke="#d9281e" stroke-width="1.9" fill="none"/>
  <path d="M109.1 72.9L170.8 72.6L286 111.2" stroke="#e8740c" stroke-width="1.9" fill="none"/>
  <path d="M109.1 72.9L170.9 72.8L286 113.2" stroke="#c9a400" stroke-width="1.9" fill="none"/>
  <path d="M109.1 72.9L171.1 73.2L286 116.5" stroke="#1f9d3f" stroke-width="1.9" fill="none"/>
  <path d="M109.1 72.9L171.4 73.8L286 122.3" stroke="#1f6fe0" stroke-width="1.9" fill="none"/>
  <path d="M109.1 72.9L171.7 74.2L286 127" stroke="#3d2fb0" stroke-width="1.9" fill="none"/>
  <path d="M109.1 72.9L172 74.7L286 133.3" stroke="#7a2fb5" stroke-width="1.9" fill="none"/>
  <path d="M109.1 72.9L288.4 9.9" stroke="#5b6675" stroke-width="1.2" stroke-dasharray="4 4" fill="none"/>
  <path d="M286 85.5V153.3" stroke="#14213a" stroke-width="3.5"/>
  <polygon points="120,165.5 78,238.2 162,238.2" fill="#dff1f8" stroke="#14213a" stroke-width="1.8" stroke-linejoin="round"/>
  <polygon points="168.1,234.7 210.1,162 126.1,162" fill="#dff1f8" stroke="#14213a" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M25.4 230.7L96.8 205.6" stroke="#8a94a3" stroke-width="5" fill="none"/><path d="M25.4 230.7L96.8 205.6" stroke="#ffffff" stroke-width="2.4" fill="none"/>
  <path d="M96.8 205.6L142.9 205.1L152.7 208.1L183.6 207.8" stroke="#d9281e" stroke-width="1.5" fill="none"/>
  <path d="M96.8 205.6L143.1 205.5L153.1 208.8L183.1 208.7" stroke="#e8740c" stroke-width="1.5" fill="none"/>
  <path d="M96.8 205.6L143.2 205.6L153.3 209.2L182.8 209.2" stroke="#c9a400" stroke-width="1.5" fill="none"/>
  <path d="M96.8 205.6L143.3 205.9L153.7 209.8L182.4 209.9" stroke="#1f9d3f" stroke-width="1.5" fill="none"/>
  <path d="M96.8 205.6L143.6 206.3L154.3 210.9L181.6 211.3" stroke="#1f6fe0" stroke-width="1.5" fill="none"/>
  <path d="M96.8 205.6L143.8 206.6L154.8 211.7L181 212.3" stroke="#3d2fb0" stroke-width="1.5" fill="none"/>
  <path d="M96.8 205.6L144 207L155.5 212.9L180.2 213.7" stroke="#7a2fb5" stroke-width="1.5" fill="none"/>
  <path d="M182.1 210.4L268.9 179.9" stroke="#8a94a3" stroke-width="7" fill="none"/><path d="M182.1 210.4L268.9 179.9" stroke="#ffffff" stroke-width="4.2" fill="none"/>
  <text x="8" y="92.3" fill="#14213a" font-weight="700">white light</text>
  <text x="294" y="108.5" fill="#c0241b" font-weight="700">red</text>
  <text x="294" y="122.5" fill="#14213a">bent least</text>
  <text x="294" y="136.3" fill="#7a2fb5" font-weight="700">violet</text>
  <text x="294" y="150.3" fill="#14213a">bent most</text>
  <text x="286" y="77.5" text-anchor="middle" fill="#14213a">screen</text>
  <text x="8" y="246.7" fill="#14213a" font-weight="700">white light</text>
  <text x="274.9" y="183.9" fill="#14213a" font-weight="700">white again</text>
  <text x="252" y="250" text-anchor="middle" fill="#14213a">second prism, the other way round</text>
</svg>
`,"../stations/diagrams/light-refraction.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="lr-t lr-d" font-family="inherit" font-size="13">
  <title id="lr-t">Refraction of light from air into glass</title>
  <desc id="lr-d">Left: a ray in air strikes a glass surface at an angle of incidence of 45 degrees, measured from the normal. In the glass the refracted ray is on the other side of the normal and closer to it: the angle of refraction is 28.1 degrees. A weak ray is reflected at the surface. Right: a table of readings. For glass, angles of incidence of 30, 45 and 60 degrees give angles of refraction of 19.5, 28.1 and 35.3 degrees, and sine i divided by sine r is 1.50 each time. For the liquid, 60 degrees gives 40.6 degrees and 1.33, so the liquid is water.</desc>
  <defs>
    <marker id="lr-a" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker>
  </defs>

  <!-- the ray diagram: air above, glass below -->
  <text x="8" y="16" fill="#14213a" font-weight="700">Into glass: towards the normal</text>
  <rect x="10" y="130" width="180" height="104" fill="#d6ecf3"/>
  <path d="M10 130H190" stroke="#14213a" stroke-width="2.2"/>
  <path d="M100 34V230" stroke="#14213a" stroke-width="1.4" stroke-dasharray="6 4"/>
  <text x="104" y="44" fill="#14213a" font-size="12">normal</text>
  <text x="16" y="122" fill="#14213a" font-size="12">air</text>
  <text x="16" y="148" fill="#14213a" font-size="12">glass</text>
  <g stroke="#c0392b" stroke-width="2.2" fill="none">
    <path d="M29.3 59.3L100 130"/>
    <path d="M29.3 59.3L68 98" marker-end="url(#lr-a)"/>
    <path d="M100 130L147.1 218.2"/>
    <path d="M100 130L126 178.7" marker-end="url(#lr-a)"/>
  </g>
  <!-- the weak reflected ray -->
  <path d="M100 130L149.5 80.5" stroke="#c0392b" stroke-width="1.2" stroke-dasharray="3 3" fill="none" opacity="0.7"/>
  <text x="152" y="78" fill="#14213a" font-size="11">weak reflected ray</text>
  <path d="M100 96A34 34 0 0 0 75.96 105.96" fill="none" stroke="#b8860b" stroke-width="2"/>
  <path d="M100 164A34 34 0 0 0 116 160" fill="none" stroke="#1b7fa3" stroke-width="2"/>
  <text x="84" y="90" text-anchor="middle" fill="#8a6408" font-weight="700">i</text>
  <text x="111" y="178" text-anchor="middle" fill="#14607c" font-weight="700">r</text>
  <text x="8" y="56" fill="#14213a" font-size="12">incident ray</text>
  <text x="150" y="206" fill="#14213a" font-size="12">refracted</text>
  <text x="150" y="220" fill="#14213a" font-size="12">ray</text>
  <text x="100" y="252" text-anchor="middle" fill="#14213a" font-weight="700">i = 45°, r = 28.1°</text>

  <!-- the readings -->
  <text x="206" y="104" fill="#14213a" font-weight="700" font-size="12">Glass</text>
  <g fill="#14213a" font-size="12">
    <text x="206" y="122">i</text><text x="250" y="122">r</text><text x="300" y="122">sin i ÷ sin r</text>
    <path d="M204 127H356" stroke="#14213a" stroke-width="1"/>
    <text x="206" y="142">30°</text><text x="250" y="142">19.5°</text><text x="300" y="142">1.50</text>
    <text x="206" y="158">45°</text><text x="250" y="158">28.1°</text><text x="300" y="158">1.50</text>
    <text x="206" y="174">60°</text><text x="250" y="174">35.3°</text><text x="300" y="174">1.50</text>
  </g>
  <text x="206" y="196" fill="#14213a" font-weight="700" font-size="12">Liquid</text>
  <g fill="#14213a" font-size="12">
    <text x="206" y="212">60°</text><text x="250" y="212">40.6°</text><text x="300" y="212">1.33</text>
  </g>
  <text x="206" y="232" fill="#14607c" font-weight="700" font-size="12">1.33 is water</text>
  <text x="206" y="252" fill="#14213a" font-weight="700" font-size="12">n = sin i ÷ sin r</text>
</svg>
`,"../stations/diagrams/light-ripple.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 276" role="img" aria-labelledby="ripple-t ripple-d" font-family="inherit" font-size="12.5">
  <title id="ripple-t">Water waves going from deep into shallow water, seen from above</title>
  <desc id="ripple-d">Above: straight crests travel from left to right. In deep water they are far apart. Past the edge of the shallow part they are closer together: the wavelength is shorter. Below: the edge is slanted. The crests turn as they cross it. The direction of the waves makes an angle i with the normal in deep water and a smaller angle r in shallow water, so the waves turn towards the normal.</desc>
  <rect x="14" y="30" width="176" height="56" fill="#bcd9ee"/><rect x="190" y="30" width="176" height="56" fill="#dcf1ea"/>
  <path d="M180 30V86M150 30V86M120 30V86M90 30V86M60 30V86M30 30V86" stroke="#1f5fae" stroke-width="3"/>
  <path d="M202 30V86M220 30V86M238 30V86M256 30V86M274 30V86M292 30V86M310 30V86M328 30V86M346 30V86" stroke="#1f5fae" stroke-width="3"/>
  <rect x="14" y="30" width="352" height="56" fill="none" stroke="#14213a" stroke-width="1.6"/><path d="M190 24V92" stroke="#1f7a5c" stroke-width="2" stroke-dasharray="5 3"/>
  <path d="M90 93V103M120 93V103M90 98H120" stroke="#c0241b" stroke-width="1.8" fill="none"/>
  <path d="M256 93V103M274 93V103M256 98H274" stroke="#c0241b" stroke-width="1.8" fill="none"/>
  <path d="M14 138H238.7L141.3 254H14Z" fill="#bcd9ee"/><path d="M238.7 138H366V254H141.3Z" fill="#dcf1ea"/>
  <path d="M40 138V254M70 138V254M100 138V254M130 138V254M160 138V231.8M160 231.8L153.1 253.9M190 138V196M190 196L171.9 254M220 138V160.2M220 160.2L190.8 253.8M245.8 138.1L209.7 253.9M264.6 138.1L228.5 253.9M283.4 138.2L247.4 254M302.4 138L266.2 254M321.2 138.1L285.1 253.8M340 138.1L303.9 253.9M358.9 138.1L322.8 253.9M366 175.9L341.6 254M366 236.3L360.5 253.8" stroke="#1f5fae" stroke-width="3"/>
  <rect x="14" y="138" width="352" height="116" fill="none" stroke="#14213a" stroke-width="1.6"/><path d="M238.7 138L141.3 254" stroke="#1f7a5c" stroke-width="2" stroke-dasharray="5 3"/>
  <path d="M142.5 156.1L243.6 241" stroke="#14213a" stroke-width="1.4" stroke-dasharray="6 4"/>
  <path d="M104 196L178 196" stroke="#d97706" stroke-width="2.8"/><path d="M189 196L178 201L178 191Z" fill="#d97706"/>
  <path d="M190 196L267.3 220.1" stroke="#c0241b" stroke-width="2.8"/><path d="M277.8 223.4L265.8 224.9L268.8 215.3Z" fill="#c0241b"/>
  <rect x="139" y="174" width="20" height="15" rx="4" fill="#fff" opacity=".9"/><text x="149" y="185" text-anchor="middle" fill="#14213a" font-weight="700" font-style="italic">i</text>
  <rect x="229" y="216" width="20" height="15" rx="4" fill="#fff" opacity=".9"/><text x="239" y="227" text-anchor="middle" fill="#14213a" font-weight="700" font-style="italic">r</text>
  <text x="100" y="20" text-anchor="middle" fill="#14213a" font-weight="700">deep: faster</text>
  <text x="280" y="20" text-anchor="middle" fill="#14213a" font-weight="700">shallow: slower</text>
  <text x="105" y="118" text-anchor="middle" fill="#c0241b">longer wavelength</text>
  <text x="265" y="118" text-anchor="middle" fill="#c0241b">shorter wavelength</text>
  <text x="190" y="270" text-anchor="middle" fill="#14213a">At an angle, the waves turn towards the normal (dashed).</text>
</svg>
`,"../stations/diagrams/light-sound-scope.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ls-t ls-d" font-family="inherit" font-size="13">
  <title id="ls-t">Loudness and amplitude, pitch and frequency on an oscilloscope</title>
  <desc id="ls-d">Four oscilloscope traces, each like a displacement–time graph. Top row: a soft note and a loud note of the same pitch. Both have two and a half waves on the screen, with a period of 4.0 milliseconds, but the loud note has the larger amplitude. Bottom row: a low note and a high note of the same loudness. Both have the same amplitude, but the high note has five waves on the screen, with a period of 2.0 milliseconds, twice the frequency of the low note. Frequency is one divided by period.</desc>

  <text x="8" y="16" fill="#14213a" font-weight="700">Louder: larger amplitude, same period</text>
  <!-- four screens, each 160 wide (10 divisions of 16) and 80 high -->
  <g fill="#06150f">
    <rect x="10" y="24" width="160" height="80" rx="4"/>
    <rect x="190" y="24" width="160" height="80" rx="4"/>
    <rect x="10" y="146" width="160" height="80" rx="4"/>
    <rect x="190" y="146" width="160" height="80" rx="4"/>
  </g>
  <g stroke="#2c6b4a" stroke-width="1">
    <path d="M10 64h160M190 64h160M10 186h160M190 186h160"/>
  </g>

  <!-- soft: 250 Hz, period 4 divisions = 64, amplitude 10 -->
  <path d="M10 64 q16 -20 32 0 t32 0 t32 0 t32 0 t32 0" fill="none" stroke="#8dffbf" stroke-width="2"/>
  <!-- loud: the same period, amplitude 30 -->
  <path d="M190 64 q16 -60 32 0 t32 0 t32 0 t32 0 t32 0" fill="none" stroke="#8dffbf" stroke-width="2"/>
  <!-- the amplitude of the loud note -->
  <path d="M334 34v30" stroke="#ffd166" stroke-width="1.5"/>
  <path d="M330 34h8M330 64h8" stroke="#ffd166" stroke-width="1.5"/>
  <text x="325" y="44" text-anchor="end" fill="#ffd166" font-size="10">amplitude</text>
  <text x="90" y="120" text-anchor="middle" fill="#14213a">soft note</text>
  <text x="270" y="120" text-anchor="middle" fill="#14213a">loud note, same pitch</text>

  <text x="8" y="140" fill="#14213a" font-weight="700">Higher pitch: higher frequency, shorter period</text>
  <!-- low: 250 Hz, period 64, amplitude 20 -->
  <path d="M10 186 q16 -40 32 0 t32 0 t32 0 t32 0 t32 0" fill="none" stroke="#8dffbf" stroke-width="2"/>
  <!-- high: 500 Hz, period 2 divisions = 32, the same amplitude -->
  <path d="M190 186 q8 -40 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="#8dffbf" stroke-width="2"/>
  <!-- one period on each -->
  <g stroke="#ffd166" stroke-width="1.5">
    <path d="M10 218h64M10 214v8M74 214v8"/>
    <path d="M190 218h32M190 214v8M222 214v8"/>
  </g>
  <text x="42" y="212" text-anchor="middle" fill="#ffd166" font-size="11">T = 4.0 ms</text>
  <text x="252" y="222" fill="#ffd166" font-size="11">T = 2.0 ms</text>
  <text x="90" y="242" text-anchor="middle" fill="#14213a">low note: 250 Hz</text>
  <text x="270" y="242" text-anchor="middle" fill="#14213a">high note: 500 Hz</text>
  <text x="180" y="257" text-anchor="middle" fill="#14213a" font-size="12">Each screen shows 10 ms. Frequency f = 1 ÷ T, with T in seconds.</text>
</svg>
`,"../stations/diagrams/light-spectrum.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ls-t ls-d" font-family="inherit" font-size="11">
  <title id="ls-t">The seven parts of the electromagnetic spectrum in order</title>
  <desc id="ls-d">A chart of seven boxes from left to right: radio waves, microwaves, infrared, visible light, ultraviolet, X-rays and gamma rays, each with a use. An arrow above the boxes points right: frequency increases. A second arrow points left: wavelength increases. Lines join the visible light box to a band of colours below it, red at the left and violet at the right. Past the red end a thermometer reads highest, where infrared arrives. Past the violet end a fluorescent card glows, where ultraviolet arrives. All seven travel at 3.0 times 10 to the power 8 metres per second in a vacuum.</desc>
  <defs>
    <marker id="ls-f" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
    <marker id="ls-w" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <linearGradient id="ls-b"><stop offset="0" stop-color="#d32f2f"/><stop offset="0.18" stop-color="#f57c00"/><stop offset="0.34" stop-color="#fbc02d"/><stop offset="0.52" stop-color="#388e3c"/><stop offset="0.7" stop-color="#1976d2"/><stop offset="0.86" stop-color="#303f9f"/><stop offset="1" stop-color="#7b1fa2"/></linearGradient>
  </defs>

  <path d="M8 24H350" stroke="#b5451b" stroke-width="2" marker-end="url(#ls-f)"/>
  <text x="180" y="17" text-anchor="middle" fill="#b5451b" font-weight="700" font-size="12">frequency increases</text>
  <path d="M352 48H10" stroke="#0b6f8c" stroke-width="2" marker-end="url(#ls-w)"/>
  <text x="180" y="41" text-anchor="middle" fill="#0b6f8c" font-weight="700" font-size="12">wavelength increases</text>

  <!-- the seven parts -->
  <g stroke="#14213a" stroke-width="1.1">
    <rect x="5" y="58" width="50" height="62" fill="#e8edf5"/><rect x="55" y="58" width="50" height="62" fill="#f7f4ea"/><rect x="105" y="58" width="50" height="62" fill="#e8edf5"/>
    <rect x="155" y="58" width="50" height="62" fill="#fffef8"/><rect x="205" y="58" width="50" height="62" fill="#e8edf5"/><rect x="255" y="58" width="50" height="62" fill="#f7f4ea"/><rect x="305" y="58" width="50" height="62" fill="#e8edf5"/>
  </g>
  <rect x="157" y="60" width="46" height="6" fill="url(#ls-b)"/>
  <g fill="#14213a" text-anchor="middle" font-size="9" font-weight="700">
    <text x="30" y="76">radio</text><text x="30" y="86">waves</text>
    <text x="80" y="81">microwaves</text>
    <text x="130" y="81">infrared</text>
    <text x="180" y="76">visible</text><text x="180" y="86">light</text>
    <text x="230" y="81">ultraviolet</text>
    <text x="280" y="81">X-rays</text>
    <text x="330" y="76">gamma</text><text x="330" y="86">rays</text>
  </g>
  <g fill="#5b6577" text-anchor="middle" font-size="8.5">
    <text x="30" y="102">radio and</text><text x="30" y="112">TV</text>
    <text x="80" y="102">ovens,</text><text x="80" y="112">phones</text>
    <text x="130" y="102">remote</text><text x="130" y="112">controls</text>
    <text x="180" y="102">optical</text><text x="180" y="112">fibres</text>
    <text x="230" y="102">sunbeds,</text><text x="230" y="112">sterilising</text>
    <text x="280" y="102">pictures</text><text x="280" y="112">of bones</text>
    <text x="330" y="102">treating</text><text x="330" y="112">cancer</text>
  </g>

  <!-- visible light opened out into the band on the screen -->
  <path d="M155 120L112 142M205 120L248 142" fill="none" stroke="#5b6577" stroke-width="1" stroke-dasharray="3 3"/>
  <rect x="40" y="142" width="280" height="40" fill="#2a2f3a"/>
  <rect x="112" y="142" width="136" height="40" fill="url(#ls-b)"/>
  <!-- the thermometer, just past the red -->
  <rect x="92" y="132" width="6" height="46" rx="3" fill="#ffffff" stroke="#14213a" stroke-width="1"/>
  <path d="M95 142V176" stroke="#c0392b" stroke-width="2"/>
  <circle cx="95" cy="178" r="6" fill="#111"/>
  <!-- the card, just past the violet -->
  <rect x="258" y="146" width="22" height="32" fill="#8dffa8" stroke="#eafff0" stroke-width="1.5"/>
  <g font-size="10.5" text-anchor="middle">
    <text x="82" y="198" fill="#b5451b" font-weight="700">infrared</text>
    <text x="82" y="211" fill="#14213a">highest reading</text>
    <text x="180" y="198" fill="#14213a" font-weight="700">visible light</text>
    <text x="180" y="211" fill="#14213a">red to violet</text>
    <text x="276" y="198" fill="#7b1fa2" font-weight="700">ultraviolet</text>
    <text x="276" y="211" fill="#14213a">the card glows</text>
  </g>

  <line x1="10" y1="221" x2="350" y2="221" stroke="#c9ced8" stroke-width="1"/>
  <text x="180" y="237" text-anchor="middle" fill="#14213a">All travel at 3.0 × 10⁸ m/s in a vacuum.</text>
  <text x="180" y="252" text-anchor="middle" fill="#14213a">v = f × λ: the higher the frequency, the shorter the wavelength.</text>
</svg>
`,"../stations/diagrams/light-string.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 250" role="img" aria-labelledby="string-t string-d" font-family="inherit" font-size="12.5">
  <title id="string-t">A stretched string moving in one loop</title>
  <desc id="string-d">A string runs from a fixed bridge over a sliding bridge, over a pulley and down to a hanger with discs. Between the bridges it swings up and down in one loop, with a node at each bridge and an antinode in the middle. The distance between the bridges is the length L. The weight of the discs is the tension T. Below, three things that change the note: more tension makes it higher, a thicker string makes it lower, and a shorter string makes it higher.</desc>
  <path d="M44 74L52 71.3L60 68.7L68 66.1L76 63.6L84 61.2L92 59L100 57L108 55.2L116 53.7L124 52.4L132 51.3L140 50.6L148 50.2L156 50L164 50.2L172 50.6L180 51.3L188 52.4L196 53.7L204 55.2L212 57L220 59L228 61.2L236 63.6L244 66.1L252 68.7L260 71.3L268 74" fill="none" stroke="#1f6fe0" stroke-width="2.2"/>
  <path d="M44 74L52 76.7L60 79.3L68 81.9L76 84.4L84 86.8L92 89L100 91L108 92.8L116 94.3L124 95.6L132 96.7L140 97.4L148 97.8L156 98L164 97.8L172 97.4L180 96.7L188 95.6L196 94.3L204 92.8L212 91L220 89L228 86.8L236 84.4L244 81.9L252 79.3L260 76.7L268 74" fill="none" stroke="#1f6fe0" stroke-width="2.2" stroke-dasharray="6 4"/>
  <path d="M26 88L44 74M268 74H314a10 10 0 0 1 10 10V112" fill="none" stroke="#14213a" stroke-width="2"/>
  <circle cx="314" cy="84" r="9" fill="#e3e8ee" stroke="#14213a" stroke-width="1.6"/><circle cx="314" cy="84" r="1.8" fill="#14213a"/>
  <path d="M44 74L36 106H52ZM268 74L260 106H276Z" fill="#8d5f33" stroke="#14213a" stroke-width="1.2"/>
  <rect x="16" y="106" width="284" height="12" fill="#d9b98c" stroke="#14213a" stroke-width="1.2"/>
  <path d="M324 112V146" stroke="#14213a" stroke-width="2"/>
  <rect x="308" y="124" width="32" height="10" fill="#5b6675"/><rect x="308" y="136" width="32" height="10" fill="#5b6675"/>
  <path d="M352 118V152" stroke="#c0241b" stroke-width="2.6"/><path d="M352 160l-5.5-11h11z" fill="#c0241b"/>
  <path d="M51 136H261" stroke="#14213a" stroke-width="1.4"/><path d="M44 136l9-4v8zM268 136l-9-4v8z" fill="#14213a"/>
  <path d="M44 122V142M268 122V142" stroke="#5b6675" stroke-width="1"/>
  <text x="156.0" y="153" text-anchor="middle" fill="#14213a">length L</text>
  <text x="44" y="62" text-anchor="middle" fill="#14213a">node</text>
  <text x="268" y="62" text-anchor="middle" fill="#14213a">node</text>
  <text x="156.0" y="42" text-anchor="middle" fill="#14213a">antinode</text>
  <text x="372" y="112" text-anchor="end" fill="#c0241b" font-weight="700">pull T</text>
  <text x="190" y="22" text-anchor="middle" fill="#14213a" font-weight="700">f = (1 ÷ 2L) √(T ÷ μ)</text>
  <g fill="#14213a"><text x="68" y="196" text-anchor="middle">tighter string</text><text x="190" y="196" text-anchor="middle">thicker string</text><text x="312" y="196" text-anchor="middle">shorter string</text></g>
  <g stroke-width="2.6"><path d="M68 226V212" stroke="#1f8a4c"/><path d="M190 206V220" stroke="#c0241b"/><path d="M312 226V212" stroke="#1f8a4c"/></g>
  <path d="M68 204l-5 10h10zM312 204l-5 10h10z" fill="#1f8a4c"/><path d="M190 228l-5-10h10z" fill="#c0241b"/>
  <g font-weight="700" text-anchor="middle"><text x="68" y="243" fill="#1f7a44">higher note</text><text x="190" y="243" fill="#c0241b">lower note</text><text x="312" y="243" fill="#1f7a44">higher note</text></g>
</svg>
`,"../stations/diagrams/light-waves.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="lw-t lw-d" font-family="inherit" font-size="13">
  <title id="lw-t">Transverse and longitudinal waves on a spring</title>
  <desc id="lw-d">Top: a transverse wave on a spring, seen from above. The hand moves from side to side, at right angles to the direction in which the wave travels. Crests and troughs are marked. The wavelength is the distance from one crest to the next, and the amplitude is the greatest distance of a coil from its rest place. Bottom: a longitudinal wave. The hand moves to and fro, parallel to the direction in which the wave travels. Compressions, where the coils are closest together, and rarefactions, where they are furthest apart, are marked. The wavelength is the distance from one compression to the next. Below: speed equals frequency times wavelength.</desc>
  <defs>
    <marker id="lw-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="lw-o" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#96690a"/></marker>
    <marker id="lw-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#1f4fd6"/></marker>
  </defs>

  <!-- transverse -->
  <text x="14" y="16" fill="#14213a" font-weight="700">Transverse wave</text>
  <text x="346" y="16" text-anchor="end" fill="#14213a" font-size="11">wave travels</text>
  <path d="M276 24H344" stroke="#14213a" stroke-width="1.6" marker-end="url(#lw-a)"/>
  <path d="M40 72H346" stroke="#14213a" stroke-width="0.8" stroke-dasharray="4 3"/>
  <!-- two wavelengths of 120 units, amplitude 26 -->
  <path d="M40 72C60 20 80 20 100 72S140 124 160 72S200 20 220 72S260 124 280 72S320 20 340 72" fill="none" stroke="#5a6572" stroke-width="2.6"/>
  <path d="M28 54V90" stroke="#96690a" stroke-width="2" marker-start="url(#lw-o)" marker-end="url(#lw-o)"/>
  <text x="6" y="106" fill="#96690a" font-size="11">hand</text>
  <text x="70" y="27" text-anchor="middle" fill="#14213a" font-size="11">crest</text>
  <text x="130" y="126" text-anchor="middle" fill="#14213a" font-size="11">trough</text>
  <path d="M70 40H190" stroke="#1f4fd6" stroke-width="1.6" marker-start="url(#lw-b)" marker-end="url(#lw-b)"/>
  <text x="130" y="36" text-anchor="middle" fill="#1f4fd6" font-size="11" font-weight="700">wavelength</text>
  <path d="M190 72V35" stroke="#1f4fd6" stroke-width="1.6" marker-end="url(#lw-b)"/>
  <text x="228" y="52" fill="#1f4fd6" font-size="11" font-weight="700">amplitude</text>

  <!-- longitudinal: coils drawn as upright strokes, close together in the compressions -->
  <text x="14" y="143" fill="#14213a" font-weight="700">Longitudinal wave</text>
  <path d="M14 178H34" stroke="#96690a" stroke-width="2" marker-start="url(#lw-o)" marker-end="url(#lw-o)"/>
  <text x="10" y="200" fill="#96690a" font-size="11">hand</text>
  <g stroke="#5a6572" stroke-width="2.2">
    <path d="M46 162V194M50 162V194M54 162V194M59 162V194M66 162V194M76 162V194M88 162V194M100 162V194M112 162V194M124 162V194M136 162V194M146 162V194M153 162V194M158 162V194M162 162V194M166 162V194M170 162V194M174 162V194M179 162V194M186 162V194M196 162V194M208 162V194M220 162V194M232 162V194M244 162V194M256 162V194M266 162V194M273 162V194M278 162V194M282 162V194M286 162V194M290 162V194M294 162V194M299 162V194M306 162V194M316 162V194M328 162V194M340 162V194"/>
  </g>
  <text x="188" y="158" text-anchor="end" fill="#14213a" font-size="11">compression</text>
  <text x="200" y="158" fill="#14213a" font-size="11">rarefaction</text>
  <path d="M166 204H286" stroke="#1f4fd6" stroke-width="1.6" marker-start="url(#lw-b)" marker-end="url(#lw-b)"/>
  <text x="226" y="218" text-anchor="middle" fill="#1f4fd6" font-size="11" font-weight="700">wavelength</text>

  <text x="180" y="246" text-anchor="middle" fill="#14213a" font-weight="700">speed = frequency × wavelength</text>
</svg>
`,"../stations/diagrams/main-pendulum.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="mpen-t mpen-d" font-family="inherit" font-size="13">
  <title id="mpen-t">One complete swing of a pendulum, and the periods for three lengths of string</title>
  <desc id="mpen-d">A ball hangs from a clamp on a string. The length l is measured from the clamp to the middle of the ball. One complete swing is from one end, position 1, through the middle to the other end, position 2, and back to position 1. A table gives the period: 1.99 s for a string of 1.00 m, 2.98 s for 2.25 m and 3.97 s for 4.00 m.</desc>
  <defs>
    <marker id="mpen-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="mpen-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#5b6577"/></marker>
  </defs>

  <!-- the clamp -->
  <path d="M70 22H150" stroke="#3c4a5a" stroke-width="7" stroke-linecap="round"/>
  <path d="M104 26H116L112 34H108Z" fill="#3c4a5a"/>
  <text x="156" y="27" fill="#14213a">clamp</text>

  <!-- the string at rest and at both ends: 150 units long, drawn wider than 10 degrees so that it is clear -->
  <path d="M110 34V184" stroke="#8d9499" stroke-width="1.6" stroke-dasharray="5 4"/>
  <path d="M110 34L62.3 176.2" stroke="#8d9499" stroke-width="2"/>
  <path d="M110 34L157.7 176.2" stroke="#8d9499" stroke-width="2" stroke-dasharray="5 4"/>
  <circle cx="110" cy="184" r="13" fill="#e2742f" fill-opacity="0.28" stroke="#14213a" stroke-width="1" stroke-dasharray="3 3"/>
  <circle cx="157.7" cy="176.2" r="13" fill="#e2742f" fill-opacity="0.45" stroke="#14213a" stroke-width="1.2"/>
  <circle cx="62.3" cy="176.2" r="13" fill="#e2742f" stroke="#14213a" stroke-width="1.4"/>
  <text x="62.3" y="181" text-anchor="middle" fill="#ffffff" font-weight="700">1</text>
  <text x="157.7" y="181" text-anchor="middle" fill="#14213a" font-weight="700">2</text>

  <!-- there and back -->
  <path d="M66 206Q110 219 154 206" fill="none" stroke="#0b6f8c" stroke-width="2" marker-end="url(#mpen-a)"/>
  <path d="M154 219Q110 232 66 219" fill="none" stroke="#0b6f8c" stroke-width="2" marker-end="url(#mpen-a)"/>
  <text x="110" y="250" text-anchor="middle" fill="#14213a">one swing: 1 to 2 and back to 1</text>

  <!-- the length, beside the string at the left -->
  <path d="M95.8 29.2L48.1 171.4" stroke="#5b6577" stroke-width="1.3" marker-start="url(#mpen-b)" marker-end="url(#mpen-b)"/>
  <text x="56" y="94" text-anchor="end" fill="#14213a" font-weight="700">l</text>
  <text x="6" y="112" fill="#5b6577" font-size="11">to the middle</text>
  <text x="6" y="125" fill="#5b6577" font-size="11">of the ball</text>

  <!-- the table -->
  <rect x="206" y="58" width="146" height="126" rx="8" fill="#f1f4f8" stroke="#c3ccd8"/>
  <text x="246" y="80" text-anchor="middle" fill="#5b6577" font-size="12">length</text>
  <text x="314" y="80" text-anchor="middle" fill="#5b6577" font-size="12">period</text>
  <path d="M214 88H344" stroke="#c3ccd8"/>
  <text x="246" y="112" text-anchor="middle" fill="#14213a">1.00 m</text>
  <text x="314" y="112" text-anchor="middle" fill="#14213a" font-weight="700">1.99 s</text>
  <text x="246" y="142" text-anchor="middle" fill="#14213a">2.25 m</text>
  <text x="314" y="142" text-anchor="middle" fill="#14213a" font-weight="700">2.98 s</text>
  <text x="246" y="172" text-anchor="middle" fill="#14213a">4.00 m</text>
  <text x="314" y="172" text-anchor="middle" fill="#14213a" font-weight="700">3.97 s</text>
  <text x="279" y="204" text-anchor="middle" fill="#14213a" font-size="12">The same for a ball of</text>
  <text x="279" y="220" text-anchor="middle" fill="#14213a" font-size="12">5 kg, 10 kg or 20 kg</text>
</svg>
`,"../stations/diagrams/mangrove-breathing-roots.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 292" role="img" aria-labelledby="mbr-t mbr-d" font-family="inherit" font-size="12">
  <title id="mbr-t">How oxygen reaches mangrove roots in mud</title>
  <desc id="mbr-d">Top: a pencil root of an api-api tree stands up out of black mud. Oxygen from the air, which is 21 percent oxygen, diffuses in through pores called lenticels and down through the air spaces inside the root to the cable root in the mud. The mud has almost no oxygen. Beside it, a graph: with the pores open the air in the root holds 17 percent oxygen, and after the pores are covered it falls in a straight line to 2 percent in two days. Bottom: three kinds of roots that stand in the air. Pencil roots of api-api, knee roots of tumu, and arching prop roots of bakau.</desc>
  <defs>
    <marker id="mbr-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker>
  </defs>
  <!-- the root in the mud -->
  <rect x="8" y="8" width="172" height="164" rx="6" fill="#eaf4f8"/>
  <path d="M8 98H180V166a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#3a332d"/>
  <rect x="8" y="98" width="172" height="5" fill="#7a5f41"/>
  <path d="M82 148V52q0-11 9-11t9 11v96z" fill="#a98560" stroke="#6b4c30" stroke-width="2"/>
  <path d="M10 133q40-3 80 2t88 0v22q-44 3-88 0t-80 0z" fill="#a98560" stroke="#6b4c30" stroke-width="2"/>
  <path d="M88 136V56q0-6 3-6t3 6v80z" fill="#f3e6cd"/>
  <path d="M14 141q38-2 76 2t84 0v8q-44 2-84 0t-76 0z" fill="#f3e6cd"/>
  <g fill="#f7e2a8" stroke="#6b4c30" stroke-width="1"><ellipse cx="82" cy="60" rx="3" ry="4.5"/><ellipse cx="100" cy="60" rx="3" ry="4.5"/><ellipse cx="82" cy="80" rx="3" ry="4.5"/><ellipse cx="100" cy="80" rx="3" ry="4.5"/></g>
  <g stroke="#1565c0" stroke-width="2.2" fill="none" marker-end="url(#mbr-a)"><path d="M54 60H76"/><path d="M128 60H106"/><path d="M54 80H76"/><path d="M128 80H106"/><path d="M91 84V128"/><path d="M80 146H42"/><path d="M102 146H140"/></g>
  <text x="14" y="24" fill="#14213a" font-weight="700" font-size="12">Air: 21% oxygen</text>
  <text x="132" y="58" fill="#14213a" font-size="11">oxygen</text>
  <text x="132" y="71" fill="#14213a" font-size="11">enters</text>
  <text x="14" y="50" fill="#14213a" font-size="11">pores</text>
  <text x="112" y="118" fill="#ffffff" font-size="11">almost no</text>
  <text x="112" y="130" fill="#ffffff" font-size="11">oxygen</text>
  <text x="14" y="118" fill="#ffffff" font-size="11">black mud</text>
  <text x="14" y="168" fill="#ffffff" font-size="11">air spaces inside the root</text>
  <!-- the graph -->
  <text x="194" y="20" fill="#14213a" font-weight="700" font-size="12">Oxygen inside the root</text>
  <g stroke="#cfd6e2" stroke-width="1"><path d="M222 40H350"/><path d="M222 90H350"/></g>
  <path d="M222 32V140H352" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <text x="217" y="58" text-anchor="end" fill="#14213a" font-size="11">17%</text>
  <text x="217" y="133" text-anchor="end" fill="#14213a" font-size="11">2%</text>
  <path d="M222 54H270" stroke="#2b8a4b" stroke-width="3.4" fill="none"/>
  <path d="M270 54L330 129H350" stroke="#c0392b" stroke-width="3.4" fill="none"/>
  <path d="M270 46V140" stroke="#5b6577" stroke-width="1.2" stroke-dasharray="4 3"/>
  <text x="246" y="47" text-anchor="middle" fill="#2b8a4b" font-weight="700" font-size="11">open</text>
  <text x="306" y="76" fill="#c0392b" font-weight="700" font-size="11">covered</text>
  <text x="270" y="153" text-anchor="middle" fill="#14213a" font-size="11">0</text>
  <text x="300" y="153" text-anchor="middle" fill="#14213a" font-size="11">1</text>
  <text x="330" y="153" text-anchor="middle" fill="#14213a" font-size="11">2</text>
  <text x="300" y="168" text-anchor="middle" fill="#5b6577" font-size="11">days covered</text>
  <!-- the three kinds -->
  <g>
    <rect x="8" y="182" width="344" height="102" rx="6" fill="#eaf4f8"/>
    <rect x="8" y="240" width="344" height="16" fill="#4a4038"/>
    <rect x="8" y="256" width="344" height="28" rx="6" fill="#ffffff"/>
    <g stroke="#7b5c3e" fill="none" stroke-linecap="round">
      <path d="M64 188V246" stroke-width="8"/><path d="M20 247H108" stroke-width="4"/>
      <path d="M24 246V226M34 246V222M44 246V227M84 246V224M94 246V228M104 246V222" stroke-width="3"/>
      <path d="M180 188V246" stroke-width="8"/>
      <path d="M180 246Q170 250 164 248Q156 224 148 246Q142 252 136 246Q130 226 124 246M180 246Q190 250 196 248Q204 224 212 246Q218 252 224 246Q230 226 236 246" stroke-width="4"/>
      <path d="M296 188V232" stroke-width="8"/>
      <path d="M296 226Q284 224 282 246M296 218Q270 214 266 246M296 208Q256 204 250 246M296 226Q308 224 310 246M296 218Q322 214 326 246M296 208Q336 204 342 246" stroke-width="4"/>
    </g>
    <g text-anchor="middle" fill="#14213a"><text x="64" y="268" font-weight="700" font-size="11">Pencil roots</text><text x="180" y="268" font-weight="700" font-size="11">Knee roots</text><text x="296" y="268" font-weight="700" font-size="11">Prop roots</text></g>
    <g text-anchor="middle" fill="#5b6577" font-size="11"><text x="64" y="280">api-api</text><text x="180" y="280">tumu</text><text x="296" y="280">bakau</text></g>
  </g>
</svg>
`,"../stations/diagrams/mangrove-carbon.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 278" role="img" aria-labelledby="mca-t mca-d" font-family="inherit" font-size="12">
  <title id="mca-t">The carbon cycle in a mangrove</title>
  <desc id="mca-d">Four stores of carbon joined by arrows. Carbon dioxide in the air is at the top. An arrow labelled photosynthesis points from the air down to the trees. Arrows labelled respiration and combustion point from the trees up to the air. An arrow labelled feeding points from the trees to the animals. An arrow labelled respiration points from the animals up to the air. Arrows labelled death and waste point from the trees and from the animals down to the dead matter and waste on the mud. An arrow labelled decomposition points from the mud up to the air. Some carbon is buried in the waterlogged mud and stays stored there.</desc>
  <defs>
    <marker id="mca-g" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f7d3a"/></marker>
    <marker id="mca-b" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2c66a6"/></marker>
    <marker id="mca-r" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b3261e"/></marker>
    <marker id="mca-o" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c26f14"/></marker>
    <marker id="mca-n" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#6b4c2f"/></marker>
    <marker id="mca-p" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#6d4691"/></marker>
  </defs>

  <!-- the four stores -->
  <rect x="10" y="8" width="322" height="28" rx="6" fill="#d3e7f4" stroke="#26324a"/>
  <rect x="10" y="126" width="124" height="34" rx="6" fill="#cfe3c2" stroke="#26324a"/>
  <rect x="210" y="126" width="110" height="34" rx="6" fill="#f3dcbd" stroke="#26324a"/>
  <rect x="56" y="216" width="248" height="54" rx="6" fill="#c9ad8c" stroke="#26324a"/>
  <path d="M57 244H303V264a5 5 0 0 1-5 5H62a5 5 0 0 1-5-5z" fill="#86694c"/>
  <g fill="#14213a" text-anchor="middle">
    <text x="171" y="26" font-weight="700">carbon dioxide in the air</text>
    <text x="72" y="141" font-weight="700">trees</text>
    <text x="72" y="154" font-size="10.5">(producers)</text>
    <text x="265" y="141" font-weight="700">animals</text>
    <text x="265" y="154" font-size="10.5">(consumers)</text>
    <text x="180" y="234" font-weight="700">dead matter and waste on the mud</text>
    <text x="180" y="260" font-size="10.5" fill="#ffffff">buried in waterlogged mud: carbon stays stored</text>
  </g>

  <!-- air to trees: photosynthesis -->
  <path d="M30 36V124" fill="none" stroke="#2f7d3a" stroke-width="2.4" marker-end="url(#mca-g)"/>
  <text transform="translate(22 80) rotate(-90)" text-anchor="middle" fill="#2f7d3a" font-weight="700" font-size="11">photosynthesis</text>
  <!-- trees to air: respiration and combustion -->
  <path d="M72 126V38" fill="none" stroke="#2c66a6" stroke-width="2.4" marker-end="url(#mca-b)"/>
  <text transform="translate(64 82) rotate(-90)" text-anchor="middle" fill="#2c66a6" font-weight="700" font-size="11">respiration</text>
  <path d="M114 126V38" fill="none" stroke="#b3261e" stroke-width="2.4" marker-end="url(#mca-r)"/>
  <text transform="translate(106 82) rotate(-90)" text-anchor="middle" fill="#b3261e" font-weight="700" font-size="11">combustion</text>
  <!-- trees to animals: feeding -->
  <path d="M134 143H208" fill="none" stroke="#c26f14" stroke-width="2.4" marker-end="url(#mca-o)"/>
  <text x="171" y="136" text-anchor="middle" fill="#c26f14" font-weight="700" font-size="11">feeding</text>
  <!-- animals to air: respiration -->
  <path d="M265 126V38" fill="none" stroke="#2c66a6" stroke-width="2.4" marker-end="url(#mca-b)"/>
  <text transform="translate(257 82) rotate(-90)" text-anchor="middle" fill="#2c66a6" font-weight="700" font-size="11">respiration</text>
  <!-- trees and animals to the mud: death and waste -->
  <path d="M90 160V214" fill="none" stroke="#6b4c2f" stroke-width="2.4" marker-end="url(#mca-n)"/>
  <path d="M265 160V214" fill="none" stroke="#6b4c2f" stroke-width="2.4" marker-end="url(#mca-n)"/>
  <g fill="#6b4c2f" font-weight="700" font-size="11">
    <text x="97" y="184">death and</text>
    <text x="97" y="196">waste</text>
    <text x="258" y="184" text-anchor="end">death and</text>
    <text x="258" y="196" text-anchor="end">waste</text>
  </g>
  <!-- the mud to the air: decomposition -->
  <path d="M304 232H348V22H334" fill="none" stroke="#6d4691" stroke-width="2.4" marker-end="url(#mca-p)"/>
  <text transform="translate(340 80) rotate(-90)" text-anchor="middle" fill="#6d4691" font-weight="700" font-size="11">decomposition</text>
  <text transform="translate(340 180) rotate(-90)" text-anchor="middle" fill="#6d4691" font-size="9.5">(respiration)</text>
</svg>
`,"../stations/diagrams/mangrove-filter.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 278" role="img" aria-labelledby="mfi-t mfi-d" font-family="inherit" font-size="12">
  <title id="mfi-t">Filtering muddy water through sand and gravel, and what filtering does not remove</title>
  <desc id="mfi-d">A filter column. From the top down it holds fine sand, coarse sand and gravel, resting on a grid. Muddy water is poured in at the top. The mud particles are too big to pass through the gaps between the grains of fine sand, so they stay behind as the residue. The water that passes through and collects in the beaker underneath is the filtrate. Dissolved salt and harmful microorganisms pass through with the water, so the filtrate of salty water is still salty, and chlorine is added to kill the microorganisms. Beside it, the three steps of a water works: large particles settle in a tank, the water is filtered through sand and gravel beds, and chlorine is added to kill harmful microorganisms.</desc>
  <defs>
    <marker id="mfi-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker>
    <marker id="mfi-l" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4"><circle cx="5" cy="5" r="4" fill="#5b6577"/></marker>
  </defs>

  <!-- the column -->
  <rect x="40" y="52" width="72" height="26" fill="#a07a4f"/>
  <rect x="40" y="74" width="72" height="5" fill="#4a3520"/>
  <rect x="40" y="79" width="72" height="26" fill="#e9d9ab"/>
  <rect x="40" y="105" width="72" height="26" fill="#c7a064"/>
  <rect x="40" y="131" width="72" height="26" fill="#8c8b84"/>
  <g fill="#77766f"><circle cx="52" cy="140" r="5"/><circle cx="68" cy="148" r="5"/><circle cx="84" cy="140" r="5"/><circle cx="100" cy="149" r="5"/><circle cx="60" cy="151" r="3.5"/><circle cx="92" cy="151" r="3.5"/></g>
  <path d="M40 30V157H112V30" fill="none" stroke="#14213a" stroke-width="2"/>
  <path d="M40 157H112" stroke="#14213a" stroke-width="2" stroke-dasharray="5 4"/>
  <path d="M40 159L72 176V186M112 159L80 176V186" fill="none" stroke="#14213a" stroke-width="2"/>
  <!-- the beaker -->
  <rect x="48" y="222" width="56" height="28" fill="#cfe9f4"/>
  <path d="M46 200V250H106V200" fill="none" stroke="#14213a" stroke-width="2"/>
  <!-- the water's way -->
  <g fill="none" stroke="#1565c0" stroke-width="2.4" marker-end="url(#mfi-a)">
    <path d="M76 8V46"/>
    <path d="M76 188V216"/>
  </g>
  <text x="84" y="20" fill="#14213a" font-weight="700">muddy water</text>

  <!-- labels -->
  <g fill="none" stroke="#5b6577" stroke-width="1" marker-end="url(#mfi-l)">
    <path d="M142 76H100"/><path d="M142 92H104"/><path d="M142 118H104"/><path d="M142 144H104"/><path d="M142 164L112 158"/><path d="M142 236H98"/>
  </g>
  <g fill="#14213a">
    <text x="146" y="66" font-weight="700">residue</text>
    <text x="146" y="79" font-size="11">the mud that stays behind</text>
    <text x="146" y="96">fine sand</text>
    <text x="146" y="122">coarse sand</text>
    <text x="146" y="148">gravel</text>
    <text x="146" y="168">grid</text>
    <text x="146" y="232" font-weight="700">filtrate</text>
    <text x="146" y="245" font-size="11">clear water, with anything</text>
    <text x="146" y="257" font-size="11">dissolved still in it</text>
  </g>

  <!-- the water works -->
  <rect x="232" y="88" width="122" height="118" rx="6" fill="#eef4ee" stroke="#c9ced8"/>
  <g fill="#14213a" font-size="11">
    <text x="240" y="104" font-weight="700" font-size="12">In a water works</text>
    <text x="240" y="122" font-weight="700">1 Settle</text>
    <text x="240" y="134">large particles sink</text>
    <text x="240" y="152" font-weight="700">2 Filter</text>
    <text x="240" y="164">sand and gravel beds</text>
    <text x="240" y="182" font-weight="700">3 Chlorinate</text>
    <text x="240" y="194">kills microorganisms</text>
  </g>
  <text x="180" y="272" text-anchor="middle" fill="#b3261e" font-size="11.5">Filtration does not remove dissolved substances such as salt.</text>
</svg>
`,"../stations/diagrams/mangrove-food-web.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 290" role="img" aria-labelledby="mfw-t mfw-d" font-family="inherit" font-size="12">
  <title id="mfw-t">A simplified mangrove food web, and what happens when the tree-climbing crabs are removed</title>
  <desc id="mfw-d">A food web of eight organisms. Each arrow points from the organism that is eaten to the organism that eats it and shows the direction of energy flow. The producers are mangrove trees and algae. Tree-climbing crabs eat mangrove leaves. Prawns and mudskippers eat algae. Small fish eat prawns. Kingfishers eat crabs and small fish. Herons eat crabs, mudskippers, small fish and prawns. When the crabs are removed, more mangrove leaves are left uneaten, the kingfishers decrease, the herons decrease slightly because they have three other food sources, and the small fish decrease slightly because they are eaten more.</desc>
  <defs>
    <marker id="mfw-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="mfw-r" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b3261e"/></marker>
  </defs>

  <text x="180" y="14" text-anchor="middle" fill="#14213a" font-weight="700" font-size="13">Each arrow: from the eaten to the eater (energy flow)</text>

  <!-- feeding links that do not involve the crabs -->
  <g fill="none" stroke="#14213a" stroke-width="1.6" marker-end="url(#mfw-a)">
    <path d="M236 192L204 150"/>
    <path d="M264 192L294 150"/>
    <path d="M180 126L146 100"/>
    <path d="M118 76L82 50"/>
    <path d="M164 80L238 48"/>
    <path d="M206 126L262 50"/>
    <path d="M300 126L284 50"/>
  </g>
  <!-- the crabs' links: the ones that go when the crabs are removed -->
  <g fill="none" stroke="#b3261e" stroke-width="1.6" stroke-dasharray="5 3" marker-end="url(#mfw-r)">
    <path d="M62 192L62 150"/>
    <path d="M52 126L52 50"/>
    <path d="M120 140L252 50"/>
  </g>

  <!-- consumers -->
  <g fill="#fff7e6" stroke="#14213a" stroke-width="1.2">
    <rect x="22" y="26" width="80" height="24" rx="6"/>
    <rect x="236" y="26" width="64" height="24" rx="6"/>
    <rect x="96" y="76" width="74" height="24" rx="6"/>
    <rect x="160" y="126" width="56" height="24" rx="6"/>
    <rect x="258" y="126" width="84" height="24" rx="6"/>
  </g>
  <rect x="8" y="126" width="112" height="24" rx="6" fill="#fde7e4" stroke="#b3261e" stroke-width="1.2"/>
  <!-- producers -->
  <g fill="#e2f2d5" stroke="#14213a" stroke-width="1.2">
    <rect x="14" y="192" width="96" height="24" rx="6"/>
    <rect x="218" y="192" width="64" height="24" rx="6"/>
  </g>
  <g fill="#14213a" text-anchor="middle">
    <text x="62" y="42">Kingfisher</text>
    <text x="268" y="42">Heron</text>
    <text x="133" y="92">Small fish</text>
    <text x="188" y="142">Prawn</text>
    <text x="300" y="142">Mudskipper</text>
    <text x="64" y="142">Tree-climbing crab</text>
    <text x="62" y="208">Mangrove tree</text>
    <text x="250" y="208">Algae</text>
  </g>
  <text x="152" y="208" text-anchor="middle" fill="#2f6b2a" font-size="11">producers</text>
  <text x="338" y="92" text-anchor="end" fill="#5b6577" font-size="11">consumers</text>

  <!-- what happens with no crabs -->
  <line x1="10" y1="226" x2="350" y2="226" stroke="#c9ced8" stroke-width="1"/>
  <text x="10" y="242" fill="#b3261e" font-weight="700">With the crabs removed (model):</text>
  <g fill="#14213a" font-size="11.5">
    <text x="10" y="257">Mangrove leaves: more are left uneaten.</text>
    <text x="10" y="271">Kingfishers: fewer. 1 of their 2 food sources is lost.</text>
    <text x="10" y="285">Herons: slightly fewer. Only 1 of 4 is lost. Small fish: eaten more.</text>
  </g>
</svg>
`,"../stations/diagrams/mangrove-mudskipper.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 300" role="img" aria-labelledby="mm-t mm-d" font-family="inherit" font-size="12">
  <title id="mm-t">How a mudskipper is adapted to life on land</title>
  <desc id="mm-d">A mudskipper seen from the side on the mud. Labels: eyes on top of the head, arm-like front fins that push the body forward, a closed gill chamber that holds water, and wet skin that oxygen diffuses through. Beside it, its burrow goes down into the mud and up again to an egg chamber with a pocket of air, and a parent carries air down. Below, three boxes. Structure: front fins, eyes on top, gill chambers. Behaviour: rolls in puddles, carries air to its eggs. Body process: takes in oxygen through wet skin and the lining of the mouth.</desc>
  <defs>
    <marker id="mm-b" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker>
  </defs>
  <rect x="8" y="8" width="344" height="180" rx="6" fill="#eaf4f8"/>
  <path d="M8 118H352V182a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#6b563d"/>
  <!-- the fish -->
  <path d="M20 108q-10-8-8-22q10 4 18 12q30-14 78-18q34-6 58 6q14 8 12 18q-4 10-24 12h-84q-34 0-50-8z" fill="#8f8160" stroke="#3a3427" stroke-width="1.6"/>
  <path d="M34 103q50-8 96-6l44 1" stroke="#2b2620" stroke-width="5" fill="none"/>
  <path d="M96 81l10-20q12 6 18 17z" fill="#c9d4da" stroke="#23262e" stroke-width="1.4"/>
  <path d="M44 93q10-14 34-9l-2 0z" fill="#b7c6cf" stroke="#23262e" stroke-width="1.2"/>
  <circle cx="156" cy="74" r="8" fill="#b7a873" stroke="#3a3427" stroke-width="1.6"/><circle cx="158" cy="73" r="4.200" fill="#0b0b0b"/>
  <path d="M128 90q-9 10 1 22q9-3 10-11q0-8-11-11z" fill="#6fc0ea" stroke="#3a3427" stroke-width="1.6"/>
  <path d="M118 104l-9 12l-14 6q8 5 20 3l12-15z" fill="#7d7052" stroke="#3a3427" stroke-width="1.6"/>
  <!-- oxygen through the skin -->
  <g stroke="#1565c0" stroke-width="2.2" fill="none" marker-end="url(#mm-b)"><path d="M62 58V82"/><path d="M80 54V79"/></g>
  <text x="16" y="38" fill="#14213a" font-size="11">oxygen diffuses</text>
  <text x="16" y="50" fill="#14213a" font-size="11">in through wet skin</text>
  <g stroke="#5b6577" stroke-width="1.1" fill="none"><path d="M158 64V46"/><path d="M139 92L186 66"/><path d="M106 124L112 138"/></g>
  <text x="128" y="41" fill="#14213a" font-size="11">eyes on top</text>
  <text x="188" y="61" fill="#14213a" font-size="11">gill chamber</text>
  <text x="188" y="74" fill="#14213a" font-size="11">holds water</text>
  <text x="60" y="150" fill="#ffffff" font-size="11">front fins push back</text>
  <text x="60" y="163" fill="#ffffff" font-size="11">and the body goes forward</text>
  <!-- the burrow -->
  <path d="M236 118V146q0 26 28 26h20q22 0 26-18" stroke="#58a9cf" stroke-width="15" fill="none"/>
  <ellipse cx="312" cy="146" rx="24" ry="19" fill="#58a9cf"/>
  <path d="M288.600 143a24 19 0 0 1 46.800 0z" fill="#f2fbff"/>
  <g fill="#f2c14e"><circle cx="295" cy="137" r="2.500"/><circle cx="301" cy="132" r="2.500"/><circle cx="308" cy="130" r="2.500"/><circle cx="316" cy="130" r="2.500"/><circle cx="323" cy="132" r="2.500"/><circle cx="329" cy="137" r="2.500"/></g>
  <path d="M236 92V140" stroke="#1565c0" stroke-width="2.2" fill="none" marker-end="url(#mm-b)"/>
  <text x="246" y="104" fill="#14213a" font-size="11">mouthfuls of air</text>
  <text x="295" y="184" fill="#ffffff" font-size="11">eggs in air</text>
  <!-- the three kinds -->
  <g fill="#ffffff" stroke="#c9d3e0" stroke-width="1.2"><rect x="8" y="196" width="112" height="96" rx="6"/><rect x="124" y="196" width="112" height="96" rx="6"/><rect x="240" y="196" width="112" height="96" rx="6"/></g>
  <g fill="#14213a" font-weight="700" font-size="12"><text x="16" y="213">Structure</text><text x="132" y="213">Behaviour</text><text x="248" y="213">Body process</text></g>
  <g fill="#5b6577" font-size="11"><text x="16" y="227">a part of its body</text><text x="132" y="227">something it does</text><text x="248" y="227">inside its body</text></g>
  <g fill="#14213a" font-size="11"><text x="16" y="246">front fins</text><text x="16" y="262">eyes on top</text><text x="16" y="278">gill chambers</text><text x="132" y="246">rolls in puddles</text><text x="132" y="262">carries air to</text><text x="132" y="275">its eggs</text><text x="248" y="246">takes in oxygen</text><text x="248" y="259">through wet skin</text><text x="248" y="272">and the lining of</text><text x="248" y="285">the mouth</text></g>
</svg>
`,"../stations/diagrams/mangrove-roots.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 278" role="img" aria-labelledby="mro-t mro-d" font-family="inherit" font-size="12">
  <title id="mro-t">Osmosis in a potato cell in distilled water and in seawater</title>
  <desc id="mro-d">Two plant cells. On the left, a cell in distilled water. The water outside has a higher water potential than the cell sap, so the net movement of water molecules is into the cell through the partially permeable cell membrane. The vacuole is large and the cytoplasm is pressed against the cell wall: the cell is turgid. On the right, a cell in seawater. The seawater has a lower water potential than the cell sap, so the net movement of water molecules is out of the cell. The vacuole and cytoplasm have shrunk and the cell membrane has pulled away from the cell wall: the cell is plasmolysed. Below, the model results for a potato strip of 100 millimetres and 10.0 grams: in distilled water 104 millimetres and 10.8 grams, in a dilute sugar solution with the same water potential as the cell sap no change, in seawater 92 millimetres and 8.4 grams.</desc>
  <defs>
    <marker id="mro-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker>
    <marker id="mro-l" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4"><circle cx="5" cy="5" r="4" fill="#5b6577"/></marker>
  </defs>

  <text x="90" y="14" text-anchor="middle" fill="#14213a" font-weight="700" font-size="13">In distilled water</text>
  <text x="270" y="14" text-anchor="middle" fill="#14213a" font-weight="700" font-size="13">In seawater</text>
  <text x="90" y="29" text-anchor="middle" fill="#5b6577" font-size="11">higher water potential outside</text>
  <text x="270" y="29" text-anchor="middle" fill="#5b6577" font-size="11">lower water potential outside</text>

  <!-- turgid cell -->
  <rect x="40" y="44" width="100" height="92" rx="8" fill="#eef6f8" stroke="#3d6b2c" stroke-width="4"/>
  <rect x="45" y="49" width="90" height="82" rx="7" fill="#b5dc93" stroke="#4d8f37" stroke-width="1.6"/>
  <rect x="53" y="57" width="74" height="66" rx="7" fill="#cfdcf6"/>
  <circle cx="51" cy="55" r="3.4" fill="#3f7a37"/>
  <!-- plasmolysed cell -->
  <rect x="220" y="44" width="100" height="92" rx="8" fill="#dcebf0" stroke="#3d6b2c" stroke-width="4"/>
  <rect x="240" y="60" width="60" height="60" rx="24" fill="#b5dc93" stroke="#4d8f37" stroke-width="1.6"/>
  <rect x="254" y="74" width="32" height="32" rx="14" fill="#cfdcf6"/>
  <circle cx="249" cy="72" r="3.4" fill="#3f7a37"/>

  <!-- net movement of water molecules -->
  <g fill="none" stroke="#1565c0" stroke-width="2.6" marker-end="url(#mro-a)">
    <path d="M8 74H58"/><path d="M8 106H58"/><path d="M172 74H122"/><path d="M172 106H122"/>
    <path d="M262 82H200"/><path d="M262 98H200"/><path d="M278 82H340"/><path d="M278 98H340"/>
  </g>

  <!-- labels -->
  <g fill="none" stroke="#5b6577" stroke-width="1" marker-end="url(#mro-l)">
    <path d="M166 150L138 132"/>
    <path d="M196 150L224 132"/>
    <path d="M180 178L132 128"/>
    <path d="M180 178L247 113"/>
    <path d="M90 150V112"/>
    <path d="M270 150V121"/>
  </g>
  <g fill="#14213a" text-anchor="middle" font-size="11.5">
    <text x="181" y="160">cell wall</text>
    <text x="180" y="189">cell membrane (partially permeable)</text>
    <text x="90" y="162">vacuole swollen:</text>
    <text x="90" y="175" font-weight="700">turgid</text>
    <text x="278" y="162">membrane pulled from wall:</text>
    <text x="278" y="175" font-weight="700">plasmolysed</text>
  </g>
  <text x="180" y="203" text-anchor="middle" fill="#1565c0" font-size="11.5">blue arrows: net movement of water molecules</text>

  <!-- model results -->
  <line x1="10" y1="208" x2="350" y2="208" stroke="#c9ced8" stroke-width="1"/>
  <g fill="#14213a" font-size="11.5">
    <text x="10" y="224" font-weight="700">Potato strip, 100 mm and 10.0 g at the start (model values)</text>
    <text x="10" y="240">Distilled water: 104 mm, 10.8 g (+8%), firm</text>
    <text x="10" y="255">Sugar solution, same water potential as cell sap: 100 mm, 10.0 g</text>
    <text x="10" y="270">Seawater: 92 mm, 8.4 g (−16%), limp</text>
  </g>
</svg>
`,"../stations/diagrams/mangrove-salt.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 292" role="img" aria-labelledby="ms-t ms-d" font-family="inherit" font-size="12">
  <title id="ms-t">Three ways mangrove trees live in salt water</title>
  <desc id="ms-d">Left: water goes in through the root, and most of the salt stays outside. Seawater has 35 grams of salt in each cubic decimetre. Api-api sap has 3.5 grams, so 90 percent is kept out. Bakau sap has 0.7 grams, so 98 percent is kept out. Right: an api-api leaf cut through, where a salt gland pushes salt up and out onto the leaf and crystals are left, and a bakau leaf cut through, with a thick waxy cuticle, cells that store water and a stoma sunk into the lower side. Bottom: bakau seedlings that drop at low tide and stand in the mud or lie flat, and at high tide float away.</desc>
  <defs>
    <marker id="ms-b" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker>
    <marker id="ms-r" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c0392b"/></marker>
  </defs>
  <!-- the root -->
  <rect x="8" y="8" width="160" height="166" rx="6" fill="#eaf4f8"/>
  <text x="16" y="24" fill="#14213a" font-weight="700" font-size="12">1. Roots keep salt out</text>
  <rect x="76" y="36" width="34" height="84" fill="#d9b98c" stroke="#6b4c30" stroke-width="2"/>
  <rect x="86" y="36" width="14" height="84" fill="#cfe6f7"/>
  <g fill="#c0392b"><circle cx="24" cy="50" r="3"/><circle cx="40" cy="62" r="3"/><circle cx="22" cy="76" r="3"/><circle cx="42" cy="92" r="3"/><circle cx="26" cy="108" r="3"/><circle cx="62" cy="48" r="3"/><circle cx="64" cy="108" r="3"/><circle cx="66" cy="64" r="3"/><circle cx="122" cy="50" r="3"/><circle cx="138" cy="66" r="3"/><circle cx="124" cy="92" r="3"/><circle cx="150" cy="86" r="3"/><circle cx="142" cy="108" r="3"/><circle cx="154" cy="52" r="3"/><circle cx="93" cy="72" r="2.4"/></g>
  <g stroke="#1565c0" stroke-width="2.4" fill="none" marker-end="url(#ms-b)"><path d="M48 80H88"/><path d="M138 80H98"/><path d="M93 62V32"/></g>
  <text x="16" y="134" fill="#14213a" font-size="11">Seawater: 35 g/dm³ of salt</text>
  <text x="16" y="149" fill="#14213a" font-size="11">Api-api sap: 3.5 (90% out)</text>
  <text x="16" y="164" fill="#14213a" font-size="11">Bakau sap: 0.7 (98% out)</text>
  <!-- the leaves -->
  <rect x="174" y="8" width="178" height="166" rx="6" fill="#f3f7ee"/>
  <text x="182" y="24" fill="#14213a" font-weight="700" font-size="12">2. Leaves</text>
  <text x="182" y="42" fill="#14213a" font-weight="700" font-size="11">Api-api</text>
  <g>
    <rect x="182" y="66" width="76" height="4" fill="#e0b83c"/>
    <rect x="182" y="70" width="76" height="9" fill="#d6e8c0" stroke="#6f9a55"/>
    <rect x="182" y="79" width="76" height="22" fill="#8fbf6e"/>
    <rect x="182" y="101" width="76" height="8" fill="#d6e8c0" stroke="#6f9a55"/>
    <path d="M184 110l3 6M192 110l-3 6M200 110l3 6M208 110l-3 6M216 110l3 6M224 110l-3 6M232 110l3 6M240 110l-3 6M248 110l3 6M256 110l-3 6" stroke="#8a8f7a" stroke-width="1.3"/>
    <rect x="210" y="63" width="20" height="16" rx="5" fill="#f0a35e" stroke="#9a5a1f"/>
    <path d="M220 96V68" stroke="#c0392b" stroke-width="2.4" marker-end="url(#ms-r)"/>
    <g fill="#ffffff" stroke="#33475b" stroke-width="1"><rect x="209" y="55" width="6" height="6"/><rect x="217" y="53" width="7" height="7"/><rect x="226" y="55" width="6" height="6"/></g>
  </g>
  <text x="262" y="60" fill="#14213a" font-size="11">salt crystals</text>
  <text x="262" y="76" fill="#14213a" font-size="11">salt gland</text>
  <text x="262" y="118" fill="#5b6577" font-size="11">hairs</text>
  <text x="182" y="132" fill="#14213a" font-weight="700" font-size="11">Bakau</text>
  <g>
    <rect x="222" y="122" width="50" height="8" fill="#e0b83c"/>
    <rect x="222" y="130" width="50" height="5" fill="#d6e8c0" stroke="#6f9a55"/>
    <rect x="222" y="135" width="50" height="11" fill="#cfe3f3" stroke="#7fa6c4"/>
    <rect x="222" y="146" width="50" height="12" fill="#8fbf6e"/>
    <rect x="222" y="158" width="50" height="6" fill="#d6e8c0" stroke="#6f9a55"/>
    <rect x="222" y="164" width="50" height="4" fill="#e0b83c"/>
    <path d="M241 169V157h12v12z" fill="#f3f7ee"/>
    <ellipse cx="243.500" cy="157" rx="2.600" ry="4" fill="#3d6d28"/><ellipse cx="250.500" cy="157" rx="2.600" ry="4" fill="#3d6d28"/>
  </g>
  <text x="277" y="130" fill="#14213a" font-size="11">thick wax</text>
  <text x="277" y="146" fill="#14213a" font-size="11">water store</text>
  <text x="277" y="167" fill="#14213a" font-size="11">sunken stoma</text>
  <!-- the seedlings -->
  <rect x="8" y="182" width="344" height="102" rx="6" fill="#eaf4f8"/>
  <text x="16" y="198" fill="#14213a" font-weight="700" font-size="12">3. Seeds that start to grow on the tree</text>
  <rect x="8" y="254" width="344" height="14" fill="#5d4730"/>
  <rect x="190" y="232" width="162" height="22" fill="#9fd2ee"/>
  <path d="M180 204V268" stroke="#5b6577" stroke-dasharray="4 3"/>
  <g stroke="#5f8a34" stroke-width="5" stroke-linecap="round"><path d="M46 260V218"/><path d="M96 251H138"/><path d="M236 232H278"/></g>
  <g fill="#a9562f"><path d="M43 215h6l-3-8z"/><path d="M93 248v6l-8-3z"/><path d="M233 229v6l-8-3z"/></g>
  <path d="M290 232H324" stroke="#1565c0" stroke-width="2.4" fill="none" marker-end="url(#ms-b)"/>
  <rect x="8" y="268" width="344" height="16" fill="#ffffff"/>
  <text x="90" y="280" text-anchor="middle" fill="#14213a" font-size="11">low tide: stands or lies flat</text>
  <text x="270" y="280" text-anchor="middle" fill="#14213a" font-size="11">high tide: floats away</text>
</svg>
`,"../stations/diagrams/mangrove-still.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 278" role="img" aria-labelledby="mst-t mst-d" font-family="inherit" font-size="12">
  <title id="mst-t">Simple distillation of seawater</title>
  <desc id="mst-d">A distillation flask of seawater is heated from below. A thermometer passes through the bung in the neck of the flask, with its bulb level with the side arm. The side arm leads into a condenser that slopes down to a beaker. The condenser has a water jacket: cold water goes in at the lower end and comes out at the upper end. Water vapour from the boiling seawater condenses in the condenser and drips into the beaker as the distillate, which is pure water. The salt stays behind in the flask.</desc>
  <defs>
    <marker id="mst-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1565c0"/></marker>
    <marker id="mst-h" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b3261e"/></marker>
    <marker id="mst-l" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4"><circle cx="5" cy="5" r="4" fill="#5b6577"/></marker>
    <clipPath id="mst-c"><circle cx="100" cy="190" r="32.5"/></clipPath>
  </defs>

  <!-- the condenser: the inner tube from the side arm, and the water jacket round it -->
  <g transform="translate(110 118) rotate(19.06)" stroke="#26324a" stroke-width="1.5">
    <rect x="52" y="-13" width="113" height="26" rx="3" fill="#cfe4f6"/>
    <rect x="60" y="-24" width="8" height="11" fill="#cfe4f6"/>
    <rect x="149" y="13" width="8" height="11" fill="#cfe4f6"/>
    <rect x="-2" y="-4" width="207" height="8" fill="#ffffff"/>
  </g>

  <!-- the flask, its neck and bung, and the seawater in it -->
  <rect x="90" y="98" width="20" height="64" fill="#ffffff" stroke="#26324a" stroke-width="1.5"/>
  <circle cx="100" cy="190" r="34" fill="#ffffff" stroke="#26324a" stroke-width="1.5"/>
  <rect x="91" y="156" width="18" height="10" fill="#ffffff"/>
  <rect x="109.2" y="113.5" width="4" height="8.4" fill="#ffffff"/>
  <rect x="60" y="188" width="80" height="40" fill="#a9d3e2" clip-path="url(#mst-c)"/>
  <rect x="88" y="90" width="24" height="10" rx="2" fill="#a5512b" stroke="#26324a" stroke-width="1.2"/>
  <!-- the thermometer: its bulb is level with the side arm -->
  <rect x="98" y="48" width="4" height="68" rx="2" fill="#ffffff" stroke="#26324a" stroke-width="1.2"/>
  <path d="M100 116V84" stroke="#c8372d" stroke-width="1.6"/>
  <circle cx="100" cy="118" r="4" fill="#c8372d" stroke="#26324a" stroke-width="1"/>
  <!-- the tripod's gauze -->
  <path d="M62 226H138" stroke="#5b6577" stroke-width="2.4"/>

  <!-- the beaker and the distillate -->
  <rect x="290" y="226" width="48" height="24" fill="#d6edf6"/>
  <path d="M290 198V250H338V198" fill="none" stroke="#26324a" stroke-width="1.5"/>
  <g fill="#7fb8d6"><ellipse cx="305" cy="198" rx="2" ry="3.2"/><ellipse cx="305" cy="213" rx="2" ry="3.2"/></g>

  <!-- the cooling water: in at the lower end, out at the upper end -->
  <g fill="none" stroke="#1565c0" stroke-width="2.4" marker-end="url(#mst-a)">
    <path d="M237.7 217.2L245.8 193.5"/>
    <path d="M179.6 112.4L186.8 91.6"/>
  </g>
  <!-- heat -->
  <path d="M100 266V233" fill="none" stroke="#b3261e" stroke-width="2.6" marker-end="url(#mst-h)"/>

  <!-- labels -->
  <g fill="none" stroke="#5b6577" stroke-width="1" marker-end="url(#mst-l)">
    <path d="M124 56H103"/><path d="M128 76L105 114"/><path d="M52 180L72 186"/><path d="M44 238L84 212"/><path d="M236 124L222 141"/><path d="M300 262L312 240"/>
  </g>
  <g fill="#14213a">
    <text x="128" y="60" font-weight="700">thermometer</text>
    <text x="131" y="74" font-size="11">bulb level with the side arm</text>
    <text x="2" y="172" font-weight="700">distillation</text>
    <text x="2" y="185" font-weight="700">flask</text>
    <text x="2" y="250">seawater</text>
    <text x="240" y="122" font-weight="700">condenser</text>
    <text x="192" y="88" fill="#1565c0" font-weight="700">water out</text>
    <text x="178" y="234" fill="#1565c0" font-weight="700">water in</text>
    <text x="178" y="246" font-size="11" fill="#1565c0">(cold)</text>
    <text x="262" y="274" font-weight="700">distillate</text>
    <text x="108" y="262" fill="#b3261e" font-weight="700">heat</text>
  </g>
  <text x="4" y="16" fill="#14213a" font-weight="700" font-size="13">Simple distillation</text>
  <text x="4" y="31" fill="#b3261e" font-size="11.5">The salt does not vaporise: it stays in the flask.</text>
</svg>
`,"../stations/diagrams/ocean-ballast.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 290" role="img" aria-labelledby="bl-t bl-d" font-family="inherit" font-size="12">
  <title id="bl-t">The forces on a submarine that sinks, hovers and rises</title>
  <desc id="bl-d">Three drawings of the same small submarine under water. In each, the upward force of the water is 41 kilonewtons. On the left the ballast tanks hold 1500 kg of water and the weight is 46 kilonewtons: the weight is greater, the resultant force is 5 kilonewtons downwards and the submarine sinks. In the middle the tanks hold 1000 kg of water and the weight is 41 kilonewtons: the forces are balanced, the resultant force is zero and the submarine hovers. On the right the tanks hold 500 kg of water and the weight is 36 kilonewtons: the weight is less, the resultant force is 5 kilonewtons upwards and the submarine rises. A note says each drawing shows the submarine starting from rest, and that once it moves the water also resists its motion.</desc>
  <defs>
    <linearGradient id="bl-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d3eef7"/>
      <stop offset="1" stop-color="#8cc5e3"/>
    </linearGradient>
    <!-- a submarine cut open: the hull and the two ballast tanks, empty of water -->
    <g id="bl-sub">
      <rect x="-13" y="-27" width="18" height="12" rx="2" fill="#f2c21c" stroke="#14213a" stroke-width="1.2"/>
      <ellipse cx="0" cy="0" rx="46" ry="18" fill="#f2c21c" stroke="#14213a" stroke-width="1.4"/>
      <rect x="-36" y="-10" width="18" height="20" fill="#ffffff" stroke="#14213a" stroke-width="1.2"/>
      <rect x="18" y="-10" width="18" height="20" fill="#ffffff" stroke="#14213a" stroke-width="1.2"/>
    </g>
  </defs>

  <rect x="4" y="26" width="352" height="172" rx="6" fill="url(#bl-sea)"/>
  <path d="M121 30V194M239 30V194" stroke="#14213a" stroke-width="1" stroke-dasharray="3 4" opacity="0.5"/>
  <g fill="#14213a" font-weight="700" font-size="14" text-anchor="middle">
    <text x="62" y="18">Sinks</text>
    <text x="180" y="18">Hovers</text>
    <text x="298" y="18">Rises</text>
  </g>
  <g fill="#14213a" font-size="10.5" text-anchor="middle">
    <text x="62" y="42">1500 kg of water</text>
    <text x="180" y="42">1000 kg of water</text>
    <text x="298" y="42">500 kg of water</text>
  </g>

  <!-- sinks: tanks three-quarters full; weight 46 kN, upward force 41 kN (1.3 units for each kN) -->
  <g transform="translate(62 116)">
    <use href="#bl-sub"/>
    <rect x="-36" y="-5" width="18" height="15" fill="#2f7fe0"/>
    <rect x="18" y="-5" width="18" height="15" fill="#2f7fe0"/>
    <path d="M0 0V-43" stroke="#0b6f8c" stroke-width="4"/>
    <path d="M-8 -41H8L0 -53z" fill="#0b6f8c"/>
    <path d="M0 0V50" stroke="#b5451b" stroke-width="4"/>
    <path d="M-8 48H8L0 60z" fill="#b5451b"/>
    <circle r="2.6" fill="#14213a"/>
  </g>
  <!-- hovers: tanks half full; weight 41 kN, upward force 41 kN -->
  <g transform="translate(180 116)">
    <use href="#bl-sub"/>
    <rect x="-36" y="0" width="18" height="10" fill="#2f7fe0"/>
    <rect x="18" y="0" width="18" height="10" fill="#2f7fe0"/>
    <path d="M0 0V-43" stroke="#0b6f8c" stroke-width="4"/>
    <path d="M-8 -41H8L0 -53z" fill="#0b6f8c"/>
    <path d="M0 0V43" stroke="#b5451b" stroke-width="4"/>
    <path d="M-8 41H8L0 53z" fill="#b5451b"/>
    <circle r="2.6" fill="#14213a"/>
  </g>
  <!-- rises: tanks a quarter full; weight 36 kN, upward force 41 kN -->
  <g transform="translate(298 116)">
    <use href="#bl-sub"/>
    <rect x="-36" y="5" width="18" height="5" fill="#2f7fe0"/>
    <rect x="18" y="5" width="18" height="5" fill="#2f7fe0"/>
    <path d="M0 0V-43" stroke="#0b6f8c" stroke-width="4"/>
    <path d="M-8 -41H8L0 -53z" fill="#0b6f8c"/>
    <path d="M0 0V37" stroke="#b5451b" stroke-width="4"/>
    <path d="M-8 35H8L0 47z" fill="#b5451b"/>
    <circle r="2.6" fill="#14213a"/>
  </g>

  <g font-size="10.5" font-weight="700">
    <text x="72" y="70" fill="#0b6f8c">upward</text>
    <text x="72" y="82" fill="#0b6f8c">41 kN</text>
    <text x="190" y="70" fill="#0b6f8c">upward</text>
    <text x="190" y="82" fill="#0b6f8c">41 kN</text>
    <text x="308" y="70" fill="#0b6f8c">upward</text>
    <text x="308" y="82" fill="#0b6f8c">41 kN</text>
    <text x="72" y="160" fill="#b5451b">weight</text>
    <text x="72" y="172" fill="#b5451b">46 kN</text>
    <text x="190" y="160" fill="#b5451b">weight</text>
    <text x="190" y="172" fill="#b5451b">41 kN</text>
    <text x="308" y="160" fill="#b5451b">weight</text>
    <text x="308" y="172" fill="#b5451b">36 kN</text>
  </g>

  <g fill="#14213a" font-size="11.5" text-anchor="middle">
    <text x="62" y="214" font-weight="700">Weight is greater</text>
    <text x="62" y="229">resultant force</text>
    <text x="62" y="244">5 kN downwards</text>
    <text x="180" y="214" font-weight="700">Forces balanced</text>
    <text x="180" y="229">resultant force</text>
    <text x="180" y="244">zero</text>
    <text x="298" y="214" font-weight="700">Weight is less</text>
    <text x="298" y="229">resultant force</text>
    <text x="298" y="244">5 kN upwards</text>
  </g>
  <text x="180" y="268" fill="#3d4a63" font-size="10.5" text-anchor="middle">Each drawing shows the submarine starting from rest.</text>
  <text x="180" y="281" fill="#3d4a63" font-size="10.5" text-anchor="middle">Once it moves, the water also resists its motion.</text>
</svg>
`,"../stations/diagrams/ocean-coral.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="oc-title oc-desc" font-family="inherit" font-size="13">
  <title id="oc-title">A healthy coral and a bleached coral</title>
  <desc id="oc-desc">On the left, a coloured coral with algae in its tissues: the algae photosynthesise and pass food to the coral. On the right, a white coral in water that stayed too warm: it has expelled its algae and has little food. An arrow from right to left shows that the algae return if the water cools in time.</desc>
  <text x="90" y="22" text-anchor="middle" font-weight="700" fill="#1d8a4f">Healthy coral</text>
  <text x="270" y="22" text-anchor="middle" font-weight="700" fill="#b5451b">Bleached coral</text>
  <g stroke="#b5451b" stroke-width="12" stroke-linecap="round" fill="none">
    <path d="M90 170 L90 110"/>
    <path d="M90 150 L60 100"/>
    <path d="M90 150 L120 100"/>
    <path d="M90 128 L72 80"/>
    <path d="M90 128 L108 80"/>
  </g>
  <g fill="#1d8a4f">
    <circle cx="90" cy="122" r="3"/><circle cx="66" cy="110" r="3"/><circle cx="114" cy="110" r="3"/>
    <circle cx="76" cy="90" r="3"/><circle cx="104" cy="90" r="3"/><circle cx="90" cy="150" r="3"/>
    <circle cx="80" cy="134" r="3"/><circle cx="100" cy="134" r="3"/>
  </g>
  <g stroke="#5b6577" stroke-width="12" stroke-linecap="round" fill="none">
    <path d="M270 170 L270 110"/>
    <path d="M270 150 L240 100"/>
    <path d="M270 150 L300 100"/>
    <path d="M270 128 L252 80"/>
    <path d="M270 128 L288 80"/>
  </g>
  <g stroke="#ffffff" stroke-width="8" stroke-linecap="round" fill="none">
    <path d="M270 170 L270 110"/>
    <path d="M270 150 L240 100"/>
    <path d="M270 150 L300 100"/>
    <path d="M270 128 L252 80"/>
    <path d="M270 128 L288 80"/>
  </g>
  <rect x="40" y="170" width="100" height="10" rx="3" fill="#5b6577"/>
  <rect x="220" y="170" width="100" height="10" rx="3" fill="#5b6577"/>
  <g fill="#14213a" text-anchor="middle" font-size="12">
    <text x="90" y="200">Algae in its tissues</text>
    <text x="90" y="216">photosynthesise and</text>
    <text x="90" y="232">pass food to the coral</text>
    <text x="270" y="200">Water too warm for weeks:</text>
    <text x="270" y="216">the algae are expelled,</text>
    <text x="270" y="232">so there is little food</text>
  </g>
  <defs>
    <marker id="oc-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#0b6f8c"/></marker>
  </defs>
  <path d="M222 58 Q180 34 138 58" fill="none" stroke="#0b6f8c" stroke-width="2" marker-end="url(#oc-arrow)"/>
  <text x="180" y="40" text-anchor="middle" font-size="11" fill="#0b6f8c">cooled in time:</text>
  <text x="180" y="66" text-anchor="middle" font-size="11" fill="#0b6f8c">the algae return</text>
  <circle cx="14" cy="252" r="3" fill="#1d8a4f"/>
  <text x="22" y="256" font-size="11" fill="#5b6577">algae</text>
</svg>
`,"../stations/diagrams/ocean-depth-gauge.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="dg-t dg-d" font-family="inherit" font-size="12">
  <title id="dg-t">Liquid pressure and total pressure at depth in the sea</title>
  <desc id="dg-d">A pressure probe hangs 10 m below the surface of the sea, with a column of seawater of height h above it. Liquid pressure equals h times the density of the liquid times g: 10 m times 1025 kilograms per cubic metre times 10 newtons per kilogram is 102 500 pascals, which is 102.5 kilopascals. The air presses down on the surface with atmospheric pressure, 101 kilopascals. Total pressure is atmospheric pressure plus liquid pressure: 203.5 kilopascals at 10 m, 306.0 kilopascals at 20 m and 408.5 kilopascals at 30 m.</desc>
  <defs>
    <linearGradient id="dg-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#bfe6f3"/>
      <stop offset="1" stop-color="#3f8fc4"/>
    </linearGradient>
  </defs>

  <!-- the air pressing on the surface -->
  <text x="62" y="14" text-anchor="middle" fill="#14213a" font-weight="700">Air: 101 kPa</text>
  <g stroke="#b5451b" stroke-width="3">
    <path d="M22 22V44"/>
    <path d="M42 22V44"/>
    <path d="M84 22V44"/>
    <path d="M104 22V44"/>
  </g>
  <g fill="#b5451b">
    <path d="M15 42H29L22 54z"/>
    <path d="M35 42H49L42 54z"/>
    <path d="M77 42H91L84 54z"/>
    <path d="M97 42H111L104 54z"/>
  </g>

  <!-- the sea, with a depth scale: 56 units for every 10 m -->
  <rect x="10" y="58" width="104" height="194" rx="4" fill="url(#dg-sea)"/>
  <path d="M10 60C20 54 30 54 40 58S60 62 70 58S90 54 100 58S110 61 114 58" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <g stroke="#14213a" stroke-width="1.4">
    <path d="M114 58H122"/>
    <path d="M114 114H122"/>
    <path d="M114 170H122"/>
    <path d="M114 226H122"/>
  </g>
  <g fill="#14213a" font-size="11">
    <text x="125" y="62">0 m</text>
    <text x="125" y="118">10 m</text>
    <text x="125" y="174">20 m</text>
    <text x="125" y="230">30 m</text>
  </g>

  <!-- the probe on its cable at 10 m, and the column of water above it -->
  <rect x="44" y="58" width="36" height="50" fill="#0b6f8c" opacity="0.28"/>
  <path d="M62 20V104" stroke="#14213a" stroke-width="1.4"/>
  <rect x="52" y="104" width="20" height="20" rx="3" fill="#f2c21c" stroke="#14213a" stroke-width="1.4"/>
  <path d="M30 58V114" stroke="#14213a" stroke-width="1.4"/>
  <path d="M25 58H35M25 114H35" stroke="#14213a" stroke-width="1.4"/>
  <text x="20" y="90" text-anchor="middle" fill="#14213a" font-weight="700" font-style="italic" font-size="14">h</text>
  <text x="62" y="142" text-anchor="middle" fill="#14213a" font-size="11">probe</text>
  <text x="62" y="84" text-anchor="middle" fill="#14213a" font-size="10.5">water</text>
  <text x="62" y="96" text-anchor="middle" fill="#14213a" font-size="10.5">column</text>

  <!-- the working -->
  <text x="160" y="16" fill="#14213a" font-weight="700" font-size="14">Liquid pressure = hρg</text>
  <g fill="#14213a" font-size="11.5">
    <text x="160" y="34">h: height of the liquid column</text>
    <text x="160" y="48">ρ: density of the liquid</text>
    <text x="160" y="62">g: gravitational field strength</text>
  </g>
  <text x="160" y="86" fill="#14213a" font-weight="700">At 10 m in seawater:</text>
  <text x="160" y="102" fill="#14213a">10 m × 1025 kg/m³ × 10 N/kg</text>
  <text x="160" y="118" fill="#0b6f8c" font-weight="700">= 102 500 Pa = 102.5 kPa</text>

  <!-- liquid pressure and total pressure, depth by depth -->
  <rect x="158" y="130" width="196" height="84" rx="5" fill="#eef4f7" stroke="#14213a" stroke-width="1"/>
  <g fill="#14213a" font-size="11" font-weight="700">
    <text x="166" y="145">Depth</text>
    <text x="268" y="145" text-anchor="end">Liquid</text>
    <text x="346" y="145" text-anchor="end">Total</text>
  </g>
  <path d="M158 151H354" stroke="#14213a" stroke-width="1"/>
  <g fill="#14213a" font-size="11.5">
    <text x="166" y="165">0 m</text>
    <text x="166" y="180">10 m</text>
    <text x="166" y="195">20 m</text>
    <text x="166" y="210">30 m</text>
  </g>
  <g fill="#0b6f8c" font-size="11.5" text-anchor="end">
    <text x="268" y="165">0 kPa</text>
    <text x="268" y="180">102.5 kPa</text>
    <text x="268" y="195">205.0 kPa</text>
    <text x="268" y="210">307.5 kPa</text>
  </g>
  <g fill="#14213a" font-size="11.5" font-weight="700" text-anchor="end">
    <text x="346" y="165">101.0 kPa</text>
    <text x="346" y="180">203.5 kPa</text>
    <text x="346" y="195">306.0 kPa</text>
    <text x="346" y="210">408.5 kPa</text>
  </g>
  <text x="160" y="230" fill="#14213a" font-weight="700">Total pressure</text>
  <text x="160" y="243" fill="#14213a" font-size="11.5">= atmospheric pressure</text>
  <text x="160" y="256" fill="#14213a" font-size="11.5">+ liquid pressure</text>
</svg>
`,"../stations/diagrams/ocean-detect.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 262" role="img" aria-labelledby="dt-t dt-d" font-family="inherit" font-size="12">
  <title id="dt-t">How a sonar finds which way, how far and what</title>
  <desc id="dt-d">Seen from above, a sonar head sends a narrow beam of sound out on a bearing of 318 degrees, counted clockwise from north. A wreck reflects the sound and an echo comes back the same way. Range equals speed times time divided by 2: an echo after 1.20 seconds at 1500 metres per second means 900 metres. Below, three signals: a hard surface gives a strong echo, a shoal of fish gives a weaker echo that is spread out, and something that swims gives an echo at another time at the next ping.</desc>
  <defs>
    <marker id="dt-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="dt-b" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="4.5" markerHeight="4.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
    <marker id="dt-n" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>

  <!-- the sea from above -->
  <rect x="4" y="6" width="190" height="172" rx="6" fill="#cfe9f4"/>
  <path d="M150 146L48.9 55.0A136 136 0 0 1 70.1 36.0Z" fill="#5fd3ee" fill-opacity="0.45"/>
  <path d="M150 146V30" stroke="#14213a" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#dt-n)"/>
  <text x="158" y="34" font-weight="700" fill="#14213a">north</text>
  <path d="M150 122A24 24 0 1 1 133.9 128.2" fill="none" stroke="#14213a" stroke-width="1.3" marker-end="url(#dt-n)"/>
  <path d="M126.3 125.6L78.1 72.1" stroke="#0b6f8c" stroke-width="3" marker-end="url(#dt-a)"/>
  <path d="M84.1 66.8L132.9 121.0" stroke="#b5451b" stroke-width="3" marker-end="url(#dt-b)"/>
  <!-- the wreck -->
  <g transform="translate(69.7 56.8) rotate(38)"><path d="M-26 0Q-18 -8 0 -8H16Q24 -8 28 0Q24 8 16 8H0Q-18 8 -26 0Z" fill="#7b4a34" stroke="#14213a" stroke-width="1.3"/><path d="M-6 -4H6V4H-6Z" fill="#a8674a" stroke="#14213a" stroke-width="1"/></g>
  <circle cx="150" cy="146" r="6" fill="#d9ab52" stroke="#14213a" stroke-width="1.3"/>
  <text x="12" y="25" fill="#14213a" font-weight="700">wreck</text>
  <text x="72" y="118" text-anchor="end" fill="#0b6f8c" font-weight="700">pulse</text>
  <text x="126" y="66" fill="#b5451b" font-weight="700" text-anchor="middle">echo</text>
  <text x="112" y="152" text-anchor="end" fill="#14213a" font-size="11">bearing 318°,</text>
  <text x="112" y="166" text-anchor="end" fill="#14213a" font-size="11">clockwise from north</text>

  <g fill="#14213a">
    <text x="206" y="24" font-weight="700" font-size="13">Which way?</text>
    <text x="206" y="40" font-size="11.5">Where the head points</text>
    <text x="206" y="55" font-size="11.5">when the echo comes back.</text>
    <text x="206" y="79" font-weight="700" font-size="13">How far?</text>
    <rect x="202" y="87" width="154" height="24" rx="6" fill="#eef4f8" stroke="#14213a"/>
    <text x="279" y="103" text-anchor="middle" font-weight="700" font-size="11">range = speed × time ÷ 2</text>
    <text x="206" y="130" font-size="11.5">Echo after 1.20 s:</text>
    <text x="206" y="147" font-size="11.5" font-weight="700">1500 m/s × 1.20 s ÷ 2</text>
    <text x="206" y="164" font-size="11.5" font-weight="700" fill="#1d8a4f">= 900 m</text>
  </g>

  <!-- what might it be? the signal against time -->
  <g fill="#fffaf0" stroke="#14213a"><rect x="4" y="186" width="112" height="72" rx="6"/><rect x="124" y="186" width="112" height="72" rx="6"/><rect x="244" y="186" width="112" height="72" rx="6"/></g>
  <g fill="none" stroke-width="1.6" stroke-linejoin="round">
    <path d="M12 208.0L13 204.7L14 205.5L15 215.2L16 217.6L17 201.2L18 192.5L19 208.4L20 220.2L21 211.7L22 203.3L23 205.5L24 208.8L25 208.7L26 208.0L27 208.0L28 208.0L29 208.0L30 208.0L31 208.0L32 208.0L33 208.0L34 208.0L35 208.0L36 208.0L37 208.0L38 208.0L39 208.0L40 208.0L41 208.0L42 208.0L43 208.0L44 208.0L45 208.0L46 208.0L47 208.0L48 208.0L49 208.0L50 208.0L51 208.0L52 208.0L53 208.0L54 208.0L55 208.0L56 208.0L57 208.0L58 208.0L59 208.0L60 208.0L61 208.0L62 208.0L63 208.0L64 208.0L65 208.0L66 208.0L67 208.0L68 208.0L69 208.0L70 208.0L71 208.1L72 208.2L73 207.6L74 206.6L75 208.7L76 213.5L77 209.8L78 197.4L79 199.4L80 217.6L81 220.5L82 205.1L83 199.5L84 207.0L85 210.9L86 208.9L87 207.5L88 207.8L89 208.0L90 208.0L91 208.0L92 208.0L93 208.0L94 208.0L95 208.0L96 208.0L97 208.0L98 208.0L99 208.0L100 208.0L101 208.0L102 208.0L103 208.0L104 208.0L105 208.0L106 208.0L107 208.0L108 208.0" stroke="#14213a"/>
    <path d="M132 208.0L133 204.7L134 205.5L135 215.2L136 217.6L137 201.2L138 192.5L139 208.4L140 220.2L141 211.7L142 203.3L143 205.5L144 208.8L145 208.7L146 208.0L147 208.0L148 208.0L149 208.0L150 208.0L151 208.0L152 208.0L153 208.0L154 208.0L155 208.0L156 208.0L157 208.0L158 208.0L159 208.0L160 208.0L161 208.0L162 208.0L163 208.0L164 208.0L165 208.0L166 208.0L167 208.0L168 208.0L169 208.0L170 207.9L171 208.0L172 208.0L173 208.0L174 208.0L175 208.0L176 208.0L177 208.2L178 208.2L179 207.5L180 207.6L181 208.0L182 208.8L183 208.7L184 207.2L185 207.7L186 208.3L187 208.2L188 207.8L189 206.9L190 206.1L191 211.8L192 212.2L193 203.3L194 205.4L195 209.2L196 208.8L197 208.4L198 207.5L199 206.8L200 210.2L201 211.2L202 205.2L203 205.2L204 206.9L205 210.0L206 210.4L207 207.0L208 207.4L209 208.2L210 208.3L211 208.0L212 207.5L213 207.0L214 208.7L215 209.3L216 207.5L217 207.6L218 208.1L219 208.1L220 208.0L221 208.0L222 207.9L223 208.0L224 208.1L225 208.0L226 208.0L227 208.0L228 208.0" stroke="#14213a"/>
    <path d="M252 199.0L253 197.2L254 197.6L255 203.0L256 204.4L257 195.2L258 190.3L259 199.2L260 205.9L261 201.1L262 196.3L263 197.6L264 199.4L265 199.4L266 199.0L267 199.0L268 199.0L269 199.0L270 199.0L271 199.0L272 199.0L273 199.0L274 199.0L275 199.0L276 199.0L277 199.0L278 199.0L279 199.0L280 199.0L281 199.0L282 199.0L283 199.0L284 199.0L285 199.0L286 199.0L287 199.0L288 199.0L289 199.0L290 199.0L291 199.0L292 199.1L293 199.3L294 198.9L295 197.3L296 198.2L297 203.0L298 203.2L299 194.6L300 191.6L301 200.3L302 205.2L303 200.2L304 196.4L305 197.9L306 199.5L307 199.3L308 199.0L309 198.9L310 199.0L311 199.0L312 199.0L313 199.0L314 199.0L315 199.0L316 199.0L317 199.0L318 199.0L319 199.0L320 199.0L321 199.0L322 199.0L323 199.0L324 199.0L325 199.0L326 199.0L327 199.0L328 199.0L329 199.0L330 199.0L331 199.0L332 199.0L333 199.0L334 199.0L335 199.0L336 199.0L337 199.0L338 199.0L339 199.0L340 199.0L341 199.0L342 199.0L343 199.0L344 199.0L345 199.0L346 199.0L347 199.0L348 199.0" stroke="#14213a"/>
    <path d="M252 218.0L253 216.2L254 216.6L255 222.0L256 223.4L257 214.2L258 209.3L259 218.2L260 224.9L261 220.1L262 215.3L263 216.6L264 218.4L265 218.4L266 218.0L267 218.0L268 218.0L269 218.0L270 218.0L271 218.0L272 218.0L273 218.0L274 218.0L275 218.0L276 218.0L277 218.0L278 218.0L279 218.0L280 218.0L281 218.0L282 218.0L283 218.0L284 218.0L285 218.0L286 218.0L287 218.0L288 218.0L289 218.0L290 218.0L291 218.0L292 218.0L293 218.0L294 218.0L295 218.0L296 218.0L297 218.0L298 218.0L299 218.0L300 218.0L301 218.0L302 218.0L303 218.0L304 218.0L305 218.0L306 218.0L307 218.0L308 218.0L309 218.0L310 218.0L311 218.0L312 218.0L313 218.0L314 218.0L315 218.0L316 218.0L317 218.0L318 217.9L319 217.8L320 218.5L321 219.5L322 217.3L323 213.4L324 216.8L325 224.9L326 222.7L327 213.0L328 212.5L329 219.2L330 220.9L331 218.3L332 217.2L333 217.8L334 218.1L335 218.0L336 218.0L337 218.0L338 218.0L339 218.0L340 218.0L341 218.0L342 218.0L343 218.0L344 218.0L345 218.0L346 218.0L347 218.0L348 218.0" stroke="#14213a"/>
  </g>
  <g fill="#14213a" font-size="10.5" text-anchor="middle">
    <text x="60" y="238" font-weight="700">strong echo:</text><text x="60" y="251">steel, rock</text>
    <text x="180" y="238" font-weight="700">weaker, spread out:</text><text x="180" y="251">shoal of fish</text>
    <text x="300" y="238" font-weight="700">moved by next ping:</text><text x="300" y="251">something that swims</text>
  </g>
</svg>
`,"../stations/diagrams/ocean-divers-air.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 272" role="img" aria-labelledby="da-t da-d" font-family="inherit" font-size="12">
  <title id="da-t">The air in a diver's lungs expands as the diver rises</title>
  <desc id="da-d">A column of sea with the same breath of air shown at three depths. At 30 m the total pressure is 408.5 kilopascals and the air takes up 4.0 litres. At 10 m the pressure is 203.5 kilopascals and the same air takes up 8.0 litres. At the surface the pressure is 101 kilopascals and it takes up 16.2 litres. The particles of air are the same in number, spread through a bigger volume. Pressure times volume stays the same, 1634, which is enrichment. Breathing out on the way up lets the extra air escape.</desc>
  <defs>
    <linearGradient id="da-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#bfe6f3"/>
      <stop offset="1" stop-color="#3f8fc4"/>
    </linearGradient>
  </defs>
  <text x="8" y="14" fill="#14213a" font-weight="700">The same breath of air, held, at three depths</text>
  <rect x="8" y="24" width="150" height="228" rx="4" fill="url(#da-sea)"/>
  <path d="M8 27C20 21 32 21 44 25S68 29 80 25S104 21 116 25S146 29 158 25" fill="none" stroke="#14213a" stroke-width="1.6"/>

  <!-- the air at the surface: 16.2 L (the circles' areas follow the volumes) -->
  <circle cx="72" cy="70" r="40" fill="#ffd9e0" stroke="#b5451b" stroke-width="2"/>
  <g fill="#b5451b">
    <circle cx="48" cy="56" r="2.6"/><circle cx="70" cy="44" r="2.6"/><circle cx="96" cy="58" r="2.6"/><circle cx="58" cy="78" r="2.6"/>
    <circle cx="84" cy="74" r="2.6"/><circle cx="44" cy="80" r="2.6"/><circle cx="72" cy="96" r="2.6"/><circle cx="100" cy="84" r="2.6"/>
    <circle cx="62" cy="62" r="2.6"/><circle cx="88" cy="98" r="2.6"/><circle cx="54" cy="98" r="2.6"/><circle cx="80" cy="56" r="2.6"/>
  </g>
  <!-- at 10 m: 8.0 L -->
  <circle cx="72" cy="150" r="28" fill="#ffd9e0" stroke="#b5451b" stroke-width="2"/>
  <g fill="#b5451b">
    <circle cx="56" cy="140" r="2.6"/><circle cx="72" cy="132" r="2.6"/><circle cx="88" cy="142" r="2.6"/><circle cx="62" cy="154" r="2.6"/>
    <circle cx="80" cy="152" r="2.6"/><circle cx="54" cy="160" r="2.6"/><circle cx="72" cy="168" r="2.6"/><circle cx="90" cy="160" r="2.6"/>
    <circle cx="66" cy="144" r="2.6"/><circle cx="82" cy="166" r="2.6"/><circle cx="60" cy="168" r="2.6"/><circle cx="78" cy="140" r="2.6"/>
  </g>
  <!-- at 30 m: 4.0 L -->
  <circle cx="72" cy="220" r="20" fill="#ffd9e0" stroke="#b5451b" stroke-width="2"/>
  <g fill="#b5451b">
    <circle cx="62" cy="212" r="2.6"/><circle cx="72" cy="206" r="2.6"/><circle cx="82" cy="213" r="2.6"/><circle cx="66" cy="222" r="2.6"/>
    <circle cx="78" cy="221" r="2.6"/><circle cx="60" cy="226" r="2.6"/><circle cx="72" cy="233" r="2.6"/><circle cx="84" cy="227" r="2.6"/>
    <circle cx="68" cy="215" r="2.6"/><circle cx="79" cy="231" r="2.6"/><circle cx="64" cy="232" r="2.6"/><circle cx="76" cy="212" r="2.6"/>
  </g>
  <g fill="#14213a" font-size="11" font-weight="700">
    <text x="120" y="48">0 m</text>
    <text x="120" y="154">10 m</text>
    <text x="120" y="224">30 m</text>
  </g>

  <!-- the figures -->
  <g fill="#14213a">
    <text x="170" y="42" font-weight="700">Depth</text>
    <text x="218" y="42" font-weight="700">Pressure</text>
    <text x="300" y="42" font-weight="700">Volume</text>
    <path d="M170 48H352" stroke="#5b6577" stroke-width="1"/>
    <text x="170" y="66">0 m</text><text x="218" y="66">101 kPa</text><text x="300" y="66" fill="#b5451b" font-weight="700">16.2 L</text>
    <text x="170" y="86">10 m</text><text x="218" y="86">203.5 kPa</text><text x="300" y="86" fill="#b5451b" font-weight="700">8.0 L</text>
    <text x="170" y="106">30 m</text><text x="218" y="106">408.5 kPa</text><text x="300" y="106" fill="#b5451b" font-weight="700">4.0 L</text>
  </g>
  <g fill="#14213a" font-size="11">
    <text x="170" y="132">Total pressure = 101 kPa + hρg</text>
    <text x="170" y="154" fill="#0b6f8c" font-weight="700">Same particles, bigger volume:</text>
    <text x="170" y="169" fill="#0b6f8c">they hit the walls less often,</text>
    <text x="170" y="184" fill="#0b6f8c">so the gas pressure is lower.</text>
    <text x="170" y="208" fill="#5b6577">Enrichment: pressure × volume</text>
    <text x="170" y="221" fill="#5b6577">stays the same:</text>
    <text x="170" y="234" fill="#5b6577">408.5 kPa × 4.0 L = 1634 kPa L</text>
    <text x="170" y="256" fill="#1d8a4f" font-weight="700">Breathe out: the extra air escapes.</text>
  </g>
</svg>
`,"../stations/diagrams/ocean-fading-light.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="fl-t fl-d" font-family="inherit" font-size="13">
  <title id="fl-t">How deep each colour of sunlight reaches in the sea</title>
  <desc id="fl-d">Six arrows, one for each colour of sunlight, point down from the surface of the sea. The red arrow is the shortest: water absorbs red light within about 10 m. Orange, yellow, green and violet light reach deeper in turn. The blue arrow is the longest: blue light reaches about 200 m. Below about 200 m little sunlight is left, and by 1000 m almost none. A red object below 10 m looks grey because no red light reaches it. The depths are not drawn to scale.</desc>
  <defs>
    <linearGradient id="fl-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#bfe6f3"/>
      <stop offset="0.35" stop-color="#4f9fd0"/>
      <stop offset="0.72" stop-color="#15487e"/>
      <stop offset="1" stop-color="#0a1c36"/>
    </linearGradient>
  </defs>

  <text x="124" y="16" text-anchor="middle" fill="#14213a" font-weight="700">Sunlight: all the colours together</text>
  <rect x="8" y="32" width="344" height="222" rx="6" fill="url(#fl-sea)"/>
  <path d="M8 38C22 28 36 28 50 34S78 40 92 34S120 28 134 34S162 40 176 34S204 28 218 34S246 40 260 34S288 28 302 34S330 40 352 32" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <text x="346" y="50" text-anchor="end" fill="#14213a" font-size="12">surface</text>

  <!-- one arrow for each colour: the further down it goes, the deeper that colour reaches -->
  <g stroke-width="7" stroke-linecap="butt">
    <path d="M34 22V62" stroke="#e03a2c"/>
    <path d="M66 22V78" stroke="#f08a24"/>
    <path d="M98 22V108" stroke="#f2d43a"/>
    <path d="M130 22V140" stroke="#3fb65a"/>
    <path d="M162 22V158" stroke="#8a5bd0"/>
    <path d="M194 22V190" stroke="#2f7fe0"/>
  </g>
  <path d="M24 60H44L34 74z" fill="#e03a2c"/>
  <path d="M56 76H76L66 90z" fill="#f08a24"/>
  <path d="M88 106H108L98 120z" fill="#f2d43a"/>
  <path d="M120 138H140L130 152z" fill="#3fb65a"/>
  <path d="M152 156H172L162 170z" fill="#8a5bd0"/>
  <path d="M184 188H204L194 202z" fill="#2f7fe0"/>

  <text x="34" y="88" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">Red</text>
  <text x="34" y="102" text-anchor="middle" fill="#14213a" font-size="11.5">gone by</text>
  <text x="34" y="115" text-anchor="middle" fill="#14213a" font-size="11.5">about 10 m</text>
  <text x="178" y="186" text-anchor="end" fill="#ffffff" font-weight="700" font-size="12">Blue reaches deepest:</text>
  <text x="178" y="200" text-anchor="end" fill="#ffffff" font-size="11.5">about 200 m</text>

  <!-- a red object below 10 m -->
  <path d="M262 96C276 84 300 84 314 96C300 108 276 108 262 96zM314 96L328 86V106z" fill="#7c8088" stroke="#14213a" stroke-width="1.2"/>
  <text x="346" y="124" text-anchor="end" fill="#ffffff" font-weight="700" font-size="12">A red fish at 30 m</text>
  <text x="346" y="138" text-anchor="end" fill="#ffffff" font-size="11">looks grey: no red</text>
  <text x="346" y="151" text-anchor="end" fill="#ffffff" font-size="11">light reaches it</text>
  <text x="346" y="164" text-anchor="end" fill="#ffffff" font-size="11">to be reflected</text>

  <text x="346" y="212" text-anchor="end" fill="#ffffff" font-size="11.5">Below about 200 m:</text>
  <text x="346" y="225" text-anchor="end" fill="#ffffff" font-size="11.5">little sunlight left.</text>
  <text x="346" y="242" text-anchor="end" fill="#ffffff" font-size="11.5">By 1000 m: almost none.</text>
  <text x="14" y="246" fill="#bcd9f5" font-size="11">Depths not to scale</text>
</svg>
`,"../stations/diagrams/ocean-food-chain.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="fc-t fc-d" font-family="inherit" font-size="12">
  <title id="fc-t">A deep sea food chain and its energy pyramid</title>
  <desc id="fc-d">A food chain with arrows that show the way the energy goes, from the one eaten, or its remains, to the one that feeds on it: phytoplankton in the sunlit surface water, then zooplankton, then marine snow, which is dead plankton and droppings that sink, then amphipods on the dark sea floor, then rattail fish. Below it an energy pyramid, as an illustration with about a tenth of the energy passed on at each step: phytoplankton 10 000 units, zooplankton 1000, amphipods 100, rattail fish 10. Enrichment: at a hot vent, bacteria make food using chemicals, snails graze on the bacteria and crabs eat the snails.</desc>
  <defs>
    <linearGradient id="fc-sea" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#bfe6f3"/>
      <stop offset="1" stop-color="#27466e"/>
    </linearGradient>
  </defs>
  <text x="8" y="14" fill="#14213a" font-weight="700">Energy passes along the arrows</text>
  <rect x="6" y="22" width="348" height="62" rx="6" fill="url(#fc-sea)"/>
  <g fill="#ffffff" stroke="#14213a" stroke-width="1.2">
    <rect x="11" y="30" width="60" height="30" rx="4"/>
    <rect x="80" y="30" width="60" height="30" rx="4"/>
    <rect x="149" y="30" width="60" height="30" rx="4"/>
    <rect x="218" y="30" width="60" height="30" rx="4"/>
    <rect x="287" y="30" width="62" height="30" rx="4"/>
  </g>
  <g fill="#14213a" font-size="8.6" font-weight="700" text-anchor="middle">
    <text x="41" y="43">Phyto-</text><text x="41" y="54">plankton</text>
    <text x="110" y="43">Zoo-</text><text x="110" y="54">plankton</text>
    <text x="179" y="43">Marine</text><text x="179" y="54">snow</text>
    <text x="248" y="49">Amphipod</text>
    <text x="318" y="43">Rattail</text><text x="318" y="54">fish</text>
  </g>
  <g fill="#b5451b">
    <path d="M71 44h4v-3l5 4-5 4v-3h-4z"/>
    <path d="M140 44h4v-3l5 4-5 4v-3h-4z"/>
    <path d="M209 44h4v-3l5 4-5 4v-3h-4z"/>
    <path d="M278 44h4v-3l5 4-5 4v-3h-4z"/>
  </g>
  <g font-size="10" font-weight="700">
    <text x="12" y="77" fill="#14213a">sunlit surface water</text>
    <text x="179" y="77" fill="#ffffff" text-anchor="middle">sinks</text>
    <text x="348" y="77" fill="#ffffff" text-anchor="end">dark sea floor</text>
  </g>

  <!-- the energy pyramid -->
  <g>
    <rect x="20" y="172" width="170" height="20" fill="#1d8a4f"/>
    <rect x="42" y="150" width="126" height="20" fill="#0b6f8c"/>
    <rect x="64" y="128" width="82" height="20" fill="#c97a1e"/>
    <rect x="84" y="106" width="42" height="20" fill="#b5451b"/>
  </g>
  <g fill="#ffffff" font-weight="700" text-anchor="middle" font-size="11">
    <text x="105" y="186">10 000</text>
    <text x="105" y="164">1000</text>
    <text x="105" y="142">100</text>
    <text x="105" y="120">10</text>
  </g>
  <g fill="#14213a" font-size="10.5">
    <text x="198" y="120">Rattail fish</text>
    <text x="198" y="142">Amphipods</text>
    <text x="198" y="164">Zooplankton</text>
    <text x="198" y="186">Phytoplankton (producers)</text>
    <text x="198" y="100" fill="#5b6577" font-weight="700">units of energy</text>
  </g>
  <text x="8" y="208" fill="#5b6577" font-size="10.5">Illustration: about a tenth is passed on at each step. The rest is</text>
  <text x="8" y="221" fill="#5b6577" font-size="10.5">lost as heat from respiration and in waste and uneaten parts.</text>
  <text x="8" y="240" fill="#b5451b" font-size="10.5" font-weight="700">Enrichment, at a hot vent: bacteria → snail → crab.</text>
  <text x="8" y="253" fill="#14213a" font-size="10.5">The bacteria make food using chemicals, not light.</text>
</svg>
`,"../stations/diagrams/ocean-hull.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 264" role="img" aria-labelledby="hu-t hu-d" font-family="inherit" font-size="12">
  <title id="hu-t">The pressure of the water on a box hull and on a round hull</title>
  <desc id="hu-d">Two hulls under water at the same depth. Arrows of the same length show the pressure of the water: it acts at right angles to every surface. On the left, the flat sides of a box hull bend inwards. On the right, a round hull spreads the load evenly and keeps its shape. Below: at 1000 metres, a pressure of 10 250 000 pascals on a porthole of area 0.03 square metres gives a force of 307 500 newtons, which is about 300 000 newtons.</desc>
  <defs>
    <marker id="hu-a" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 0L10 5L0 10z" fill="#7a3fd0"/>
    </marker>
  </defs>

  <rect x="4" y="26" width="352" height="166" rx="6" fill="#d9f0f8"/>
  <g fill="#14213a" font-weight="700" font-size="14" text-anchor="middle">
    <text x="85" y="18">Box hull</text>
    <text x="265" y="18">Round hull</text>
  </g>

  <!-- the box hull: its flat sides bend inwards (dashed) -->
  <rect x="40" y="60" width="90" height="90" fill="#eef1f4" stroke="#14213a" stroke-width="2"/>
  <g fill="none" stroke="#b5451b" stroke-width="1.6" stroke-dasharray="4 3">
    <path d="M40 60Q54 105 40 150"/>
    <path d="M130 60Q116 105 130 150"/>
    <path d="M40 60Q85 74 130 60"/>
    <path d="M40 150Q85 136 130 150"/>
  </g>
  <g stroke="#7a3fd0" stroke-width="3" marker-end="url(#hu-a)">
    <path d="M12 85H38"/>
    <path d="M12 125H38"/>
    <path d="M158 85H132"/>
    <path d="M158 125H132"/>
    <path d="M65 32V58"/>
    <path d="M105 32V58"/>
    <path d="M65 178V152"/>
    <path d="M105 178V152"/>
  </g>
  <text x="85" y="109" text-anchor="middle" fill="#5b6577" font-size="11">air inside</text>

  <!-- the round hull: every arrow points to the centre -->
  <circle cx="265" cy="105" r="45" fill="#eef1f4" stroke="#14213a" stroke-width="2"/>
  <g stroke="#7a3fd0" stroke-width="3" marker-end="url(#hu-a)">
    <path d="M338 105H312"/>
    <path d="M316.6 156.6L298.2 138.2"/>
    <path d="M265 178V152"/>
    <path d="M213.4 156.6L231.8 138.2"/>
    <path d="M192 105H218"/>
    <path d="M213.4 53.4L231.8 71.8"/>
    <path d="M265 32V58"/>
    <path d="M316.6 53.4L298.2 71.8"/>
  </g>
  <text x="265" y="109" text-anchor="middle" fill="#5b6577" font-size="11">air inside</text>

  <g text-anchor="middle" font-size="11.5">
    <text x="85" y="206" fill="#b5451b" font-weight="700">Flat sides bend inwards</text>
    <text x="265" y="206" fill="#1d8a4f" font-weight="700">The load is spread evenly</text>
  </g>
  <text x="180" y="226" text-anchor="middle" fill="#14213a" font-size="11.5">The pressure of the water acts at right angles to every surface.</text>
  <text x="180" y="243" text-anchor="middle" fill="#14213a" font-size="11.5" font-weight="700">At 1000 m: F = p × A = 10 250 000 Pa × 0.03 m²</text>
  <text x="180" y="257" text-anchor="middle" fill="#14213a" font-size="11.5" font-weight="700">= 307 500 N (about 300 000 N)</text>
</svg>
`,"../stations/diagrams/ocean-seagrass.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="sg-t sg-d" font-family="inherit" font-size="12">
  <title id="sg-t">Rate of photosynthesis against light intensity for seagrass at different depths</title>
  <desc id="sg-d">A graph of the bubbles of oxygen counted in ten seconds against light intensity, as a percentage of the light at the surface. From 0 to 40 per cent the line rises in a straight line from 0 to 30 bubbles: light is the limiting factor. From 40 to 100 per cent the line is level at 30 bubbles: another factor, such as carbon dioxide concentration or temperature, limits the rate. Points: at the surface, 100 per cent light, 30 bubbles; at 10 m, 44.3 per cent, 30 bubbles; at 20 m, 28.6 per cent, 21 bubbles; at 30 m, 19.6 per cent, 15 bubbles; at 40 m, 13.9 per cent, 10 bubbles. Deeper water has less light, so photosynthesis is slower.</desc>
  <text x="8" y="14" fill="#14213a" font-weight="700">Deeper water, less light, slower photosynthesis</text>

  <!-- axes: 2.6 units for each 1% of light, 5 units for each bubble -->
  <g stroke="#d5dbe5" stroke-width="1">
    <path d="M60 160H320M60 110H320M60 60H320"/>
    <path d="M112 30V210M164 30V210M216 30V210M268 30V210M320 30V210"/>
  </g>
  <path d="M60 30V210H324" fill="none" stroke="#14213a" stroke-width="2"/>
  <g fill="#14213a" font-size="11">
    <text x="54" y="214" text-anchor="end">0</text>
    <text x="54" y="164" text-anchor="end">10</text>
    <text x="54" y="114" text-anchor="end">20</text>
    <text x="54" y="64" text-anchor="end">30</text>
    <text x="60" y="224" text-anchor="middle">0</text>
    <text x="112" y="224" text-anchor="middle">20</text>
    <text x="164" y="224" text-anchor="middle">40</text>
    <text x="216" y="224" text-anchor="middle">60</text>
    <text x="268" y="224" text-anchor="middle">80</text>
    <text x="320" y="224" text-anchor="middle">100</text>
    <text x="190" y="242" text-anchor="middle" font-weight="700">light intensity (% of the light at the surface)</text>
    <text transform="translate(18 120) rotate(-90)" text-anchor="middle" font-weight="700">bubbles of oxygen in 10 s</text>
  </g>

  <!-- the line: proportional to the light up to 40%, then level -->
  <path d="M60 210L164 60H320" fill="none" stroke="#1d8a4f" stroke-width="3"/>
  <g fill="#b5451b" stroke="#ffffff" stroke-width="1.5">
    <circle cx="320" cy="60" r="5"/>
    <circle cx="175.2" cy="60" r="5"/>
    <circle cx="134.4" cy="105" r="5"/>
    <circle cx="111" cy="135" r="5"/>
    <circle cx="96.1" cy="160" r="5"/>
  </g>
  <g fill="#b5451b" font-size="10" font-weight="700">
    <text x="316" y="50" text-anchor="end">0 m</text>
    <text x="182" y="50">10 m</text>
    <text x="144" y="109">20 m</text>
    <text x="121" y="139">30 m</text>
    <text x="105" y="164">40 m</text>
  </g>
  <g font-size="11" font-weight="700">
    <text x="196" y="84" fill="#0b6f8c">another factor limits the rate</text>
    <text x="196" y="98" fill="#5b6577" font-weight="400">(carbon dioxide or temperature)</text>
    <text x="150" y="184" fill="#0b6f8c">light is the limiting factor:</text>
    <text x="150" y="198" fill="#5b6577" font-weight="400">half the light, half the bubbles</text>
  </g>
</svg>
`,"../stations/diagrams/ocean-shells.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="os-title os-desc" font-family="inherit" font-size="13">
  <title id="os-title">More carbon dioxide lowers the pH of seawater, and acids react with carbonates</title>
  <desc id="os-desc">A chain of three boxes: more carbon dioxide dissolves in seawater; a weak acid, carbonic acid, forms and the pH falls; the acid reacts with carbonate, so calcium carbonate shells are harder to build and can dissolve. Below, a pH scale from 6 to 9 marks neutral at pH 7 and the open sea at about pH 8.1, which is alkaline. At the bottom is the equation for calcium carbonate and hydrochloric acid.</desc>
  <defs>
    <marker id="os-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#14213a"/></marker>
    <linearGradient id="os-scale" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#e3c02c"/>
      <stop offset="0.333" stop-color="#3fa757"/>
      <stop offset="1" stop-color="#2f6fb5"/>
    </linearGradient>
  </defs>
  <g fill="#ffffff" stroke="#0b6f8c" stroke-width="1.5">
    <rect x="8" y="10" width="100" height="66" rx="6"/>
    <rect x="130" y="10" width="100" height="66" rx="6"/>
    <rect x="252" y="10" width="100" height="66" rx="6"/>
  </g>
  <g fill="#14213a" text-anchor="middle" font-size="11">
    <text x="58" y="32">More carbon</text>
    <text x="58" y="47">dioxide dissolves</text>
    <text x="58" y="62">in seawater</text>
    <text x="180" y="32">A weak acid,</text>
    <text x="180" y="47">carbonic acid, forms:</text>
    <text x="180" y="62" font-weight="700" fill="#b5451b">the pH falls</text>
    <text x="302" y="27">The acid reacts</text>
    <text x="302" y="41">with carbonate:</text>
    <text x="302" y="55" font-weight="700" fill="#b5451b">shells are harder</text>
    <text x="302" y="69" font-weight="700" fill="#b5451b">to build</text>
  </g>
  <g stroke="#14213a" stroke-width="1.5" marker-end="url(#os-arrow)">
    <line x1="110" y1="43" x2="127" y2="43"/>
    <line x1="232" y1="43" x2="249" y2="43"/>
  </g>
  <rect x="40" y="122" width="280" height="20" fill="url(#os-scale)"/>
  <g fill="#5b6577" font-size="11" text-anchor="middle">
    <text x="40" y="158">6</text>
    <text x="133" y="158">7</text>
    <text x="227" y="158">8</text>
    <text x="320" y="158">9</text>
  </g>
  <g stroke="#14213a" stroke-width="2">
    <line x1="133.3" y1="116" x2="133.3" y2="146"/>
    <line x1="236" y1="106" x2="236" y2="142"/>
  </g>
  <text x="133" y="110" text-anchor="middle" font-size="11" fill="#14213a">neutral</text>
  <text x="236" y="100" text-anchor="middle" font-size="11" font-weight="700" fill="#14213a">open sea: about pH 8.1</text>
  <text x="40" y="176" font-size="11" fill="#5b6577">acidic</text>
  <text x="320" y="176" text-anchor="end" font-size="11" fill="#5b6577">alkaline</text>
  <text x="180" y="176" text-anchor="middle" font-size="11" fill="#5b6577">pH</text>
  <text x="180" y="210" text-anchor="middle" font-size="12" fill="#14213a">acid + carbonate → salt + water + carbon dioxide</text>
  <text x="180" y="224" text-anchor="middle" font-size="10.5" fill="#5b6577">Example, with hydrochloric acid:</text>
  <text x="180" y="240" text-anchor="middle" font-size="12" font-weight="700" fill="#14213a">CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O(l) + CO₂(g)</text>
</svg>
`,"../stations/diagrams/ocean-sonar.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" role="img" aria-labelledby="sn-t sn-d" font-family="inherit" font-size="12">
  <title id="sn-t">How sonar finds the distance to the seabed</title>
  <desc id="sn-d">A submarine in the sea with the seabed far below it. A pulse of sound travels straight down from the submarine to the seabed, and its echo travels back up. The sound covers the distance twice, so distance equals speed times time divided by 2. An echo after 4.0 seconds at 1500 metres per second means the seabed is 3000 metres away.</desc>
  <defs>
    <linearGradient id="sn-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d3eef7"/>
      <stop offset="1" stop-color="#7fb6dc"/>
    </linearGradient>
    <marker id="sn-down" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 0L10 5L0 10z" fill="#0b6f8c"/>
    </marker>
    <marker id="sn-up" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 0L10 5L0 10z" fill="#b5451b"/>
    </marker>
    <marker id="sn-m" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10z" fill="#14213a"/>
    </marker>
  </defs>

  <rect x="4" y="6" width="176" height="238" rx="6" fill="url(#sn-sea)"/>
  <!-- the seabed -->
  <path d="M4 214Q50 204 92 212T180 208V238Q180 244 174 244H10Q4 244 4 238z" fill="#8a7a5c"/>
  <text x="92" y="234" text-anchor="middle" fill="#ffffff" font-weight="700">seabed</text>

  <!-- the submarine -->
  <g transform="translate(92 34)">
    <rect x="-10" y="-20" width="16" height="10" rx="2" fill="#f2c21c" stroke="#14213a" stroke-width="1.2"/>
    <ellipse cx="0" cy="0" rx="40" ry="13" fill="#f2c21c" stroke="#14213a" stroke-width="1.4"/>
  </g>

  <!-- the pulse on its way down, and the echo on its way back -->
  <path d="M78 50V206" stroke="#0b6f8c" stroke-width="3.5" marker-end="url(#sn-down)"/>
  <g fill="none" stroke="#0b6f8c" stroke-width="2">
    <path d="M66 96Q78 104 90 96"/>
    <path d="M62 108Q78 119 94 108"/>
    <path d="M58 120Q78 134 98 120"/>
  </g>
  <path d="M108 208V52" stroke="#b5451b" stroke-width="3.5" marker-end="url(#sn-up)"/>
  <g fill="none" stroke="#b5451b" stroke-width="2">
    <path d="M96 168Q108 160 120 168"/>
    <path d="M92 156Q108 145 124 156"/>
  </g>
  <text x="52" y="150" text-anchor="end" fill="#0b6f8c" font-weight="700">pulse</text>
  <text x="130" y="184" fill="#b5451b" font-weight="700">echo</text>

  <!-- the distance to the seabed -->
  <path d="M158 50V208" stroke="#14213a" stroke-width="1.4" marker-start="url(#sn-m)" marker-end="url(#sn-m)"/>
  <text x="164" y="132" fill="#14213a" font-size="11" transform="rotate(-90 164 132)" text-anchor="middle">distance</text>

  <g fill="#14213a">
    <text x="192" y="30" font-weight="700" font-size="13">The sound goes down</text>
    <text x="192" y="47" font-weight="700" font-size="13">and comes back:</text>
    <text x="192" y="66" font-size="11.5">it travels the distance twice.</text>
    <rect x="188" y="80" width="166" height="44" rx="6" fill="#eef4f8" stroke="#14213a" stroke-width="1"/>
    <text x="271" y="99" text-anchor="middle" font-weight="700" font-size="12">distance =</text>
    <text x="271" y="115" text-anchor="middle" font-weight="700" font-size="12">speed × time ÷ 2</text>
    <text x="192" y="148" font-size="11.5">Speed of sound in seawater:</text>
    <text x="192" y="164" font-size="11.5">about 1500 m/s</text>
    <text x="192" y="190" font-size="11.5">Echo after 4.0 s:</text>
    <text x="192" y="207" font-size="11.5" font-weight="700">1500 m/s × 4.0 s ÷ 2</text>
    <text x="192" y="224" font-size="11.5" font-weight="700" fill="#1d8a4f">= 3000 m</text>
  </g>
</svg>
`,"../stations/diagrams/ocean-vent.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" role="img" aria-labelledby="vt-t vt-d" font-family="inherit" font-size="12">
  <title id="vt-t">The convection current above a hydrothermal vent</title>
  <desc id="vt-d">A tank of water with a heater, standing for the hot rock of a vent, under its left end. The water above the heater is hot: it has expanded, is less dense and rises. It moves along the top, away from the heater. At the far end the colder, denser water sinks, and it moves back along the bottom to replace the water that rose. The four arrows make a loop: a convection current.</desc>
  <defs>
    <linearGradient id="vt-water" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffe3cf"/>
      <stop offset="0.45" stop-color="#e3f1f8"/>
      <stop offset="1" stop-color="#cfe6f5"/>
    </linearGradient>
    <marker id="vt-hot" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 0L10 5L0 10z" fill="#b5451b"/>
    </marker>
    <marker id="vt-cold" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
      <path d="M0 0L10 5L0 10z" fill="#0b6f8c"/>
    </marker>
  </defs>

  <!-- the tank and its water -->
  <rect x="30" y="28" width="300" height="150" fill="url(#vt-water)" stroke="#14213a" stroke-width="2"/>
  <!-- the hot rock under the vent's end, and the model vent -->
  <rect x="30" y="178" width="80" height="14" fill="#b5451b" stroke="#14213a" stroke-width="1.5"/>
  <rect x="110" y="178" width="220" height="14" fill="#5b6577" stroke="#14213a" stroke-width="1.5"/>
  <path d="M52 178L57 156H65L70 178z" fill="#3a3331"/>
  <text x="70" y="207" text-anchor="middle" fill="#b5451b" font-weight="700" font-size="11">hot rock</text>

  <!-- the loop: up above the vent, along the top, down at the cold end, back along the bottom -->
  <path d="M61 150V52" stroke="#b5451b" stroke-width="4" marker-end="url(#vt-hot)"/>
  <path d="M92 44H262" stroke="#b5451b" stroke-width="4" marker-end="url(#vt-hot)"/>
  <path d="M306 56V150" stroke="#0b6f8c" stroke-width="4" marker-end="url(#vt-cold)"/>
  <path d="M276 166H100" stroke="#0b6f8c" stroke-width="4" marker-end="url(#vt-cold)"/>

  <g font-size="11.5">
    <text x="74" y="92" fill="#b5451b" font-weight="700">Heated water</text>
    <text x="74" y="107" fill="#b5451b">expands, is less</text>
    <text x="74" y="122" fill="#b5451b">dense and rises</text>
    <text x="296" y="92" text-anchor="end" fill="#0b6f8c" font-weight="700">Colder water</text>
    <text x="296" y="107" text-anchor="end" fill="#0b6f8c">is denser</text>
    <text x="296" y="122" text-anchor="end" fill="#0b6f8c">and sinks</text>
    <text x="180" y="150" text-anchor="middle" fill="#0b6f8c">It moves in to replace the water that rose</text>
    <text x="180" y="66" text-anchor="middle" fill="#b5451b">It moves away along the top, and cools</text>
  </g>

  <text x="180" y="226" text-anchor="middle" fill="#14213a" font-weight="700" font-size="13">This loop of moving water is a convection current.</text>
  <text x="180" y="243" text-anchor="middle" fill="#5b6577" font-size="11">The particles do not get bigger: heated, they move further apart.</text>
</svg>
`,"../stations/diagrams/ocean-warming.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ow-title ow-desc" font-family="inherit" font-size="13">
  <title id="ow-title">The same energy raises the temperature of water much less than rock</title>
  <desc id="ow-desc">Two bars compare the rise in temperature when 8400 J is transferred to 1 kg of water and to 1 kg of granite. The water rises 2.0 °C and the granite 10.5 °C.</desc>
  <text x="180" y="20" text-anchor="middle" font-weight="700" fill="#14213a">8400 J transferred to 1 kg of each</text>
  <line x1="60" y1="210" x2="330" y2="210" stroke="#14213a" stroke-width="2"/>
  <line x1="60" y1="40" x2="60" y2="210" stroke="#14213a" stroke-width="2"/>
  <g fill="#5b6577" font-size="11" text-anchor="end">
    <text x="54" y="214">0</text>
    <text x="54" y="186">2</text>
    <text x="54" y="158">4</text>
    <text x="54" y="130">6</text>
    <text x="54" y="102">8</text>
    <text x="54" y="74">10</text>
    <text x="54" y="46">12</text>
  </g>
  <g stroke="#5b6577" stroke-width="1" opacity="0.35">
    <line x1="60" y1="182" x2="330" y2="182"/>
    <line x1="60" y1="154" x2="330" y2="154"/>
    <line x1="60" y1="126" x2="330" y2="126"/>
    <line x1="60" y1="98" x2="330" y2="98"/>
    <line x1="60" y1="70" x2="330" y2="70"/>
    <line x1="60" y1="42" x2="330" y2="42"/>
  </g>
  <text x="18" y="125" text-anchor="middle" fill="#14213a" transform="rotate(-90 18 125)">Rise in temperature / °C</text>
  <rect x="100" y="182" width="70" height="28" fill="#0b6f8c"/>
  <text x="135" y="174" text-anchor="middle" font-weight="700" fill="#0b6f8c">2.0 °C</text>
  <text x="135" y="228" text-anchor="middle" fill="#14213a">Water</text>
  <text x="135" y="244" text-anchor="middle" font-size="11" fill="#5b6577">c = 4200 J/(kg °C)</text>
  <rect x="225" y="63" width="70" height="147" fill="#b5451b"/>
  <text x="260" y="55" text-anchor="middle" font-weight="700" fill="#b5451b">10.5 °C</text>
  <text x="260" y="228" text-anchor="middle" fill="#14213a">Granite</text>
  <text x="260" y="244" text-anchor="middle" font-size="11" fill="#5b6577">c = 800 J/(kg °C)</text>
</svg>
`,"../stations/diagrams/plane-alloy.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">Layers of atoms in a pure metal and in an alloy</title>
  <desc id="d">On the left, a pure metal: atoms of one size in regular layers, and a force makes the upper layers slide over the lower ones. On the right, an alloy: atoms of other elements, of different sizes, disrupt the regular arrangement, so the layers cannot slide over each other easily.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <text x="90" y="24" text-anchor="middle" font-size="13" font-weight="700" fill="#14213a">Pure metal</text>
  <text x="270" y="24" text-anchor="middle" font-size="13" font-weight="700" fill="#14213a">Alloy</text>
  <!-- pure metal: the lower two layers, and the upper two slid one place to the right -->
  <g fill="#c9d2da" stroke="#5b6577" stroke-width="1.2">
    <circle cx="38" cy="168" r="13"/><circle cx="64" cy="168" r="13"/><circle cx="90" cy="168" r="13"/><circle cx="116" cy="168" r="13"/><circle cx="142" cy="168" r="13"/>
    <circle cx="51" cy="145.5" r="13"/><circle cx="77" cy="145.5" r="13"/><circle cx="103" cy="145.5" r="13"/><circle cx="129" cy="145.5" r="13"/>
    <circle cx="64" cy="123" r="13"/><circle cx="90" cy="123" r="13"/><circle cx="116" cy="123" r="13"/><circle cx="142" cy="123" r="13"/>
    <circle cx="77" cy="100.5" r="13"/><circle cx="103" cy="100.5" r="13"/><circle cx="129" cy="100.5" r="13"/><circle cx="155" cy="100.5" r="13"/>
  </g>
  <line x1="14" y1="112" x2="42" y2="112" stroke="#0b6f8c" stroke-width="4"/>
  <polygon points="52,112 38,104 38,120" fill="#0b6f8c"/>
  <text x="14" y="92" font-size="11" fill="#0b6f8c">force</text>
  <text x="90" y="202" text-anchor="middle" font-size="11" fill="#14213a">Atoms of one size, in regular</text>
  <text x="90" y="215" text-anchor="middle" font-size="11" fill="#14213a">layers: the layers slide over</text>
  <text x="90" y="228" text-anchor="middle" font-size="11" fill="#14213a">each other easily.</text>
  <text x="90" y="246" text-anchor="middle" font-size="11" font-weight="700" fill="#b5451b">Soft</text>
  <!-- alloy: atoms of other sizes among the aluminium atoms -->
  <g fill="#c9d2da" stroke="#5b6577" stroke-width="1.2">
    <circle cx="218" cy="168" r="13"/><circle cx="244" cy="168" r="13"/><circle cx="270" cy="169" r="13"/><circle cx="322" cy="168" r="13"/>
    <circle cx="230" cy="145" r="13"/><circle cx="283" cy="144" r="13"/><circle cx="309" cy="145.5" r="13"/>
    <circle cx="216" cy="121" r="13"/><circle cx="262" cy="117" r="13"/><circle cx="289" cy="119" r="13"/><circle cx="321" cy="123" r="13"/>
    <circle cx="229" cy="98" r="13"/><circle cx="255" cy="94" r="13"/><circle cx="335" cy="100.5" r="13"/>
  </g>
  <g stroke="#14213a" stroke-width="1.2">
    <circle cx="296" cy="169" r="10" fill="#c77a3a"/>
    <circle cx="256" cy="142" r="16.5" fill="#3d6f7d"/>
    <circle cx="240" cy="121" r="10" fill="#c77a3a"/>
    <circle cx="306" cy="97" r="16.5" fill="#3d6f7d"/>
    <circle cx="281" cy="95" r="10" fill="#c77a3a"/>
  </g>
  <line x1="186" y1="110" x2="198" y2="110" stroke="#0b6f8c" stroke-width="4"/>
  <polygon points="208,110 194,102 194,118" fill="#0b6f8c"/>
  <text x="186" y="90" font-size="11" fill="#0b6f8c">force</text>
  <text x="270" y="202" text-anchor="middle" font-size="11" fill="#14213a">Atoms of different sizes</text>
  <text x="270" y="215" text-anchor="middle" font-size="11" fill="#14213a">disrupt the layers: they</text>
  <text x="270" y="228" text-anchor="middle" font-size="11" fill="#14213a">cannot slide easily.</text>
  <text x="270" y="246" text-anchor="middle" font-size="11" font-weight="700" fill="#1e8a4c">Harder and stronger</text>
  <line x1="180" y1="40" x2="180" y2="244" stroke="#d5dae2" stroke-width="1"/>
  <!-- key -->
  <circle cx="200" cy="50" r="5" fill="#c9d2da" stroke="#5b6577" stroke-width="1"/>
  <text x="209" y="53.5" font-size="9.5" fill="#5b6577">aluminium atoms</text>
  <circle cx="200" cy="66" r="4" fill="#c77a3a" stroke="#14213a" stroke-width="1"/>
  <circle cx="211" cy="66" r="6" fill="#3d6f7d" stroke="#14213a" stroke-width="1"/>
  <text x="221" y="69.5" font-size="9.5" fill="#5b6577">atoms of other elements</text>
  <text x="221" y="80" font-size="9.5" fill="#5b6577">(not to scale)</text>
</svg>
`,"../stations/diagrams/plane-foggy-windows.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">Why the bleed hole keeps the window clear</title>
  <desc id="d">Two sections of a window. On the left the hole is blocked: moist air is trapped in the gap and water vapour condenses on the cold outer pane. On the right the hole is open: the air in the gap exchanges with the cabin air, so the gap stays dry and clear.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <text x="90" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#14213a">Hole blocked</text>
  <text x="270" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#14213a">Hole open</text>
  <g>
    <rect x="14" y="40" width="40" height="150" fill="#dcebf7"/>
    <rect x="68" y="40" width="50" height="150" fill="#eef2f6"/>
    <rect x="128" y="40" width="40" height="150" fill="#f6eedc"/>
    <rect x="54" y="40" width="14" height="150" fill="#9fd3e0" stroke="#14213a" stroke-width="1.5"/>
    <rect x="118" y="40" width="10" height="150" fill="#9fd3e0" stroke="#14213a" stroke-width="1.5"/>
    <text x="34" y="56" text-anchor="middle" font-size="10.5" fill="#14213a">outside</text>
    <text x="34" y="70" text-anchor="middle" font-size="11" fill="#0b6f8c">−50 °C</text>
    <text x="148" y="56" text-anchor="middle" font-size="10.5" fill="#14213a">cabin</text>
    <g fill="#0b6f8c">
      <circle cx="72" cy="66" r="3"/><circle cx="72" cy="82" r="3"/><circle cx="72" cy="97" r="3"/><circle cx="72" cy="113" r="3"/><circle cx="72" cy="128" r="3"/><circle cx="72" cy="144" r="3"/><circle cx="72" cy="160" r="3"/><circle cx="72" cy="175" r="3"/>
      <circle cx="94" cy="88" r="2.4"/><circle cx="104" cy="126" r="2.4"/><circle cx="90" cy="158" r="2.4"/>
    </g>
    <text x="96" y="208" text-anchor="middle" font-size="10.5" fill="#b5451b">moist air is trapped:</text>
    <text x="96" y="221" text-anchor="middle" font-size="10.5" fill="#b5451b">water vapour condenses</text>
    <text x="96" y="234" text-anchor="middle" font-size="10.5" fill="#b5451b">on the cold outer pane</text>
  </g>
  <g>
    <rect x="194" y="40" width="40" height="150" fill="#dcebf7"/>
    <rect x="248" y="40" width="50" height="150" fill="#eef2f6"/>
    <rect x="308" y="40" width="40" height="150" fill="#f6eedc"/>
    <rect x="234" y="40" width="14" height="150" fill="#9fd3e0" stroke="#14213a" stroke-width="1.5"/>
    <rect x="298" y="40" width="10" height="122" fill="#9fd3e0" stroke="#14213a" stroke-width="1.5"/>
    <rect x="298" y="174" width="10" height="16" fill="#9fd3e0" stroke="#14213a" stroke-width="1.5"/>
    <text x="214" y="56" text-anchor="middle" font-size="10.5" fill="#14213a">outside</text>
    <text x="214" y="70" text-anchor="middle" font-size="11" fill="#0b6f8c">−50 °C</text>
    <text x="328" y="56" text-anchor="middle" font-size="10.5" fill="#14213a">cabin</text>
    <path d="M282 168 L326 168" stroke="#0b6f8c" stroke-width="2" fill="none"/>
    <polygon points="332,168 322,163 322,173" fill="#0b6f8c"/>
    <polygon points="276,168 286,163 286,173" fill="#0b6f8c"/>
    <text x="276" y="208" text-anchor="middle" font-size="10.5" fill="#0b6f8c">air exchanges through</text>
    <text x="276" y="221" text-anchor="middle" font-size="10.5" fill="#0b6f8c">the hole: the gap stays</text>
    <text x="276" y="234" text-anchor="middle" font-size="10.5" fill="#0b6f8c">dry and clear</text>
  </g>
  <text x="180" y="253" text-anchor="middle" font-size="10" fill="#5b6577">condensation: gas to liquid, as particles lose energy to the cold pane</text>
</svg>
`,"../stations/diagrams/plane-jet-engine.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">The forces on a jet at cruise</title>
  <desc id="d">The engine pushes air backwards and the air pushes the engine forwards with an equal force: this forward force is the thrust. At cruise the thrust of 40 kN balances the drag of 40 kN, so the resultant force is zero and the velocity is constant.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <text x="180" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#14213a">At cruise: constant velocity</text>
  <!-- the jet, nose to the right -->
  <path d="M70 100 Q60 88 84 86 L250 84 Q286 88 296 100 Q286 110 250 112 L92 112 Q76 110 70 100 Z" fill="#eef2f6" stroke="#14213a" stroke-width="1.5"/>
  <path d="M92 86 L74 52 L96 52 L124 86 Z" fill="#1c7f9c" stroke="#14213a" stroke-width="1.5"/>
  <path d="M206 108 L150 146 L176 146 L236 108 Z" fill="#dfe4ea" stroke="#14213a" stroke-width="1.5"/>
  <rect x="176" y="126" width="46" height="18" rx="8" fill="#cfd6de" stroke="#14213a" stroke-width="1.5"/>
  <!-- thrust and drag on the plane -->
  <line x1="222" y1="135" x2="302" y2="135" stroke="#0b6f8c" stroke-width="5"/>
  <polygon points="314,135 298,126 298,144" fill="#0b6f8c"/>
  <text x="276" y="160" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0b6f8c">thrust 40 kN</text>
  <text x="276" y="174" text-anchor="middle" font-size="10" fill="#0b6f8c">air pushes engine</text>
  <line x1="150" y1="70" x2="70" y2="70" stroke="#b5451b" stroke-width="5"/>
  <polygon points="58,70 74,61 74,79" fill="#b5451b"/>
  <text x="150" y="60" text-anchor="middle" font-size="11.5" font-weight="700" fill="#b5451b">drag 40 kN</text>
  <!-- the third-law partner, on the air -->
  <line x1="176" y1="135" x2="96" y2="135" stroke="#5b6577" stroke-width="5" stroke-dasharray="7 4"/>
  <polygon points="84,135 100,126 100,144" fill="#5b6577"/>
  <text x="92" y="160" text-anchor="middle" font-size="11.5" font-weight="700" fill="#5b6577">40 kN on the air</text>
  <text x="92" y="174" text-anchor="middle" font-size="10" fill="#5b6577">engine pushes air</text>
  <text x="180" y="204" text-anchor="middle" font-size="10.4" fill="#14213a">Newton’s third law: the two forces at the engine are equal and opposite,</text>
  <text x="180" y="218" text-anchor="middle" font-size="11" fill="#14213a">one on the air and one on the engine.</text>
  <text x="180" y="240" text-anchor="middle" font-size="10.4" fill="#14213a">On the plane: thrust − drag = 40 kN − 40 kN = 0, so the speed is steady.</text>
</svg>
`,"../stations/diagrams/plane-jet-fuel.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">Complete and incomplete combustion of jet fuel</title>
  <desc id="d">Two burners side by side. On the left the air hole is open: with plenty of oxygen the flame is clean and blue, combustion is complete and the products are carbon dioxide and water. On the right the air hole is closed: with too little oxygen the flame is yellow and smoky, combustion is incomplete and gives carbon monoxide and soot, as well as water. Below is the balanced equation 2 C12H26 + 37 O2 gives 24 CO2 + 26 H2O, with 24 carbon, 52 hydrogen and 74 oxygen atoms on each side.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <text x="92" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#14213a">Plenty of oxygen</text>
  <text x="268" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#14213a">Not enough oxygen</text>
  <!-- left burner: air hole open, blue flame -->
  <rect x="62" y="150" width="60" height="8" rx="2" fill="#5b6577"/>
  <rect x="85" y="92" width="14" height="58" fill="#aab4be" stroke="#5b6577" stroke-width="1"/>
  <rect x="88" y="132" width="8" height="10" fill="#14213a"/>
  <path d="M92 40 C104 62 106 78 99 92 L85 92 C78 78 80 62 92 40 Z" fill="#2f6dff"/>
  <path d="M92 62 C98 74 98 84 96 92 L88 92 C86 84 86 74 92 62 Z" fill="#a8ecff"/>
  <line x1="46" y1="137" x2="78" y2="137" stroke="#0b6f8c" stroke-width="2.5"/>
  <polygon points="86,137 76,131.5 76,142.5" fill="#0b6f8c"/>
  <text x="44" y="128" text-anchor="middle" font-size="10.5" fill="#0b6f8c">air in</text>
  <text x="92" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="#0b6f8c">Complete combustion</text>
  <text x="92" y="190" text-anchor="middle" font-size="11" fill="#14213a">carbon dioxide + water</text>
  <!-- right burner: air hole closed, yellow smoky flame -->
  <rect x="238" y="150" width="60" height="8" rx="2" fill="#5b6577"/>
  <rect x="261" y="92" width="14" height="58" fill="#aab4be" stroke="#5b6577" stroke-width="1"/>
  <rect x="259" y="130" width="18" height="14" fill="#d9a441" stroke="#8a6410" stroke-width="1"/>
  <path d="M268 30 C286 56 288 78 277 92 L259 92 C250 78 254 58 268 30 Z" fill="#ff8a1c"/>
  <path d="M268 56 C276 70 277 82 273 92 L263 92 C260 82 261 70 268 56 Z" fill="#ffe680"/>
  <g fill="#3a3632">
    <circle cx="256" cy="34" r="4"/><circle cx="282" cy="28" r="5"/><circle cx="270" cy="18" r="3.5"/><circle cx="290" cy="42" r="3"/><circle cx="248" cy="48" r="3"/>
  </g>
  <text x="316" y="34" text-anchor="middle" font-size="10.5" fill="#3a3632">soot</text>
  <text x="222" y="128" text-anchor="middle" font-size="10.5" fill="#8a6410">air hole</text>
  <text x="222" y="140" text-anchor="middle" font-size="10.5" fill="#8a6410">closed</text>
  <text x="268" y="176" text-anchor="middle" font-size="11" font-weight="700" fill="#b5451b">Incomplete combustion</text>
  <text x="268" y="190" text-anchor="middle" font-size="11" fill="#14213a">carbon monoxide + soot + water</text>
  <line x1="180" y1="30" x2="180" y2="194" stroke="#d5dae2" stroke-width="1"/>
  <!-- the balanced equation -->
  <rect x="14" y="204" width="332" height="46" rx="6" fill="#eef4f7"/>
  <text x="180" y="224" text-anchor="middle" font-size="13" font-weight="700" fill="#14213a">2C<tspan baseline-shift="sub" font-size="9">12</tspan>H<tspan baseline-shift="sub" font-size="9">26</tspan> + 37O<tspan baseline-shift="sub" font-size="9">2</tspan> → 24CO<tspan baseline-shift="sub" font-size="9">2</tspan> + 26H<tspan baseline-shift="sub" font-size="9">2</tspan>O</text>
  <text x="180" y="242" text-anchor="middle" font-size="10.5" fill="#14213a">each side: 24 carbon, 52 hydrogen and 74 oxygen atoms</text>
</svg>
`,"../stations/diagrams/plane-oxygen-masks.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 274" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">One breath of air at three pressures</title>
  <desc id="d">Three boxes of the same size, each holding one breath of air drawn as dots. On the ground at 101 kPa there are 101 dots and 21 are oxygen. In the cabin at cruising height, at 75 kPa, there are 75 dots and 16 are oxygen. After the cabin loses its pressure, at 23 kPa, there are 23 dots and 5 are oxygen. The air is 21% oxygen each time.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <text x="180" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#14213a">One breath: the same volume, three pressures</text>

  <g font-size="10.5" text-anchor="middle" fill="#14213a">
    <text x="62" y="42" font-weight="700">On the ground</text>
    <text x="180" y="42" font-weight="700">Cabin at cruise</text>
    <text x="298" y="42" font-weight="700">Pressure lost</text>
    <text x="62" y="56" fill="#0b6f8c" font-weight="700">101 kPa</text>
    <text x="180" y="56" fill="#0b6f8c" font-weight="700">75 kPa</text>
    <text x="298" y="56" fill="#0b6f8c" font-weight="700">23 kPa</text>
  </g>
  <g fill="#eef3f6" stroke="#5b6577" stroke-width="1.2">
    <rect x="12" y="64" width="100" height="100" rx="4"/>
    <rect x="130" y="64" width="100" height="100" rx="4"/>
    <rect x="248" y="64" width="100" height="100" rx="4"/>
  </g>

  <!-- 101 kPa: 101 dots, 21 of them oxygen -->
  <g fill="#7f9fc4">
    <circle cx="20" cy="71" r="2.6"/><circle cx="27" cy="72" r="2.6"/><circle cx="37" cy="72" r="2.6"/><circle cx="45" cy="72" r="2.6"/><circle cx="61" cy="73" r="2.6"/><circle cx="79" cy="73" r="2.6"/><circle cx="87" cy="72" r="2.6"/><circle cx="105" cy="71" r="2.6"/><circle cx="21" cy="80" r="2.6"/><circle cx="36" cy="82" r="2.6"/><circle cx="45" cy="80" r="2.6"/><circle cx="55" cy="82" r="2.6"/><circle cx="70" cy="82" r="2.6"/><circle cx="78" cy="82" r="2.6"/><circle cx="96" cy="82" r="2.6"/><circle cx="104" cy="80" r="2.6"/><circle cx="20" cy="90" r="2.6"/><circle cx="29" cy="92" r="2.6"/><circle cx="38" cy="91" r="2.6"/><circle cx="46" cy="90" r="2.6"/><circle cx="61" cy="91" r="2.6"/><circle cx="78" cy="92" r="2.6"/><circle cx="87" cy="91" r="2.6"/><circle cx="97" cy="90" r="2.6"/><circle cx="20" cy="100" r="2.6"/><circle cx="38" cy="100" r="2.6"/><circle cx="45" cy="101" r="2.6"/><circle cx="54" cy="100" r="2.6"/><circle cx="61" cy="99" r="2.6"/><circle cx="69" cy="99" r="2.6"/><circle cx="79" cy="99" r="2.6"/><circle cx="96" cy="99" r="2.6"/><circle cx="104" cy="101" r="2.6"/><circle cx="21" cy="108" r="2.6"/><circle cx="53" cy="110" r="2.6"/><circle cx="61" cy="109" r="2.6"/><circle cx="80" cy="108" r="2.6"/><circle cx="87" cy="108" r="2.6"/><circle cx="96" cy="110" r="2.6"/><circle cx="104" cy="108" r="2.6"/><circle cx="21" cy="119" r="2.6"/><circle cx="28" cy="119" r="2.6"/><circle cx="38" cy="118" r="2.6"/><circle cx="46" cy="118" r="2.6"/><circle cx="61" cy="118" r="2.6"/><circle cx="80" cy="118" r="2.6"/><circle cx="88" cy="120" r="2.6"/><circle cx="96" cy="120" r="2.6"/><circle cx="104" cy="118" r="2.6"/><circle cx="21" cy="129" r="2.6"/><circle cx="27" cy="127" r="2.6"/><circle cx="44" cy="129" r="2.6"/><circle cx="55" cy="127" r="2.6"/><circle cx="63" cy="129" r="2.6"/><circle cx="69" cy="128" r="2.6"/><circle cx="95" cy="128" r="2.6"/><circle cx="105" cy="127" r="2.6"/><circle cx="21" cy="137" r="2.6"/><circle cx="28" cy="138" r="2.6"/><circle cx="37" cy="136" r="2.6"/><circle cx="54" cy="137" r="2.6"/><circle cx="63" cy="138" r="2.6"/><circle cx="105" cy="138" r="2.6"/><circle cx="19" cy="147" r="2.6"/><circle cx="27" cy="148" r="2.6"/><circle cx="36" cy="146" r="2.6"/><circle cx="44" cy="146" r="2.6"/><circle cx="71" cy="146" r="2.6"/><circle cx="79" cy="148" r="2.6"/><circle cx="88" cy="148" r="2.6"/><circle cx="97" cy="147" r="2.6"/><circle cx="103" cy="148" r="2.6"/><circle cx="19" cy="155" r="2.6"/><circle cx="27" cy="156" r="2.6"/><circle cx="36" cy="155" r="2.6"/><circle cx="46" cy="156" r="2.6"/><circle cx="61" cy="156" r="2.6"/><circle cx="70" cy="157" r="2.6"/><circle cx="80" cy="157" r="2.6"/><circle cx="104" cy="157" r="2.6"/>
  </g>
  <g fill="#d3382c">
    <circle cx="53" cy="71" r="2.9"/><circle cx="61" cy="82" r="2.9"/><circle cx="55" cy="90" r="2.9"/><circle cx="71" cy="90" r="2.9"/><circle cx="103" cy="91" r="2.9"/><circle cx="27" cy="101" r="2.9"/><circle cx="28" cy="110" r="2.9"/><circle cx="45" cy="110" r="2.9"/><circle cx="53" cy="118" r="2.9"/><circle cx="71" cy="119" r="2.9"/><circle cx="78" cy="127" r="2.9"/><circle cx="86" cy="128" r="2.9"/><circle cx="44" cy="138" r="2.9"/><circle cx="80" cy="137" r="2.9"/><circle cx="88" cy="136" r="2.9"/><circle cx="97" cy="136" r="2.9"/><circle cx="54" cy="148" r="2.9"/><circle cx="63" cy="146" r="2.9"/><circle cx="55" cy="155" r="2.9"/><circle cx="88" cy="155" r="2.9"/><circle cx="97" cy="156" r="2.9"/>
  </g>

  <!-- 75 kPa: 75 dots, 16 of them oxygen -->
  <g fill="#7f9fc4">
    <circle cx="138" cy="71" r="2.6"/><circle cx="146" cy="71" r="2.6"/><circle cx="158" cy="72" r="2.6"/><circle cx="167" cy="73" r="2.6"/><circle cx="194" cy="71" r="2.6"/><circle cx="203" cy="71" r="2.6"/><circle cx="212" cy="72" r="2.6"/><circle cx="222" cy="71" r="2.6"/><circle cx="138" cy="82" r="2.6"/><circle cx="147" cy="84" r="2.6"/><circle cx="157" cy="82" r="2.6"/><circle cx="165" cy="82" r="2.6"/><circle cx="174" cy="82" r="2.6"/><circle cx="193" cy="82" r="2.6"/><circle cx="213" cy="82" r="2.6"/><circle cx="221" cy="82" r="2.6"/><circle cx="138" cy="94" r="2.6"/><circle cx="148" cy="92" r="2.6"/><circle cx="156" cy="94" r="2.6"/><circle cx="165" cy="92" r="2.6"/><circle cx="175" cy="92" r="2.6"/><circle cx="213" cy="92" r="2.6"/><circle cx="156" cy="104" r="2.6"/><circle cx="176" cy="102" r="2.6"/><circle cx="186" cy="104" r="2.6"/><circle cx="195" cy="104" r="2.6"/><circle cx="203" cy="104" r="2.6"/><circle cx="213" cy="102" r="2.6"/><circle cx="148" cy="115" r="2.6"/><circle cx="156" cy="113" r="2.6"/><circle cx="176" cy="114" r="2.6"/><circle cx="186" cy="115" r="2.6"/><circle cx="195" cy="113" r="2.6"/><circle cx="223" cy="115" r="2.6"/><circle cx="158" cy="126" r="2.6"/><circle cx="184" cy="124" r="2.6"/><circle cx="212" cy="126" r="2.6"/><circle cx="222" cy="124" r="2.6"/><circle cx="138" cy="135" r="2.6"/><circle cx="158" cy="134" r="2.6"/><circle cx="186" cy="136" r="2.6"/><circle cx="204" cy="134" r="2.6"/><circle cx="137" cy="146" r="2.6"/><circle cx="156" cy="146" r="2.6"/><circle cx="167" cy="146" r="2.6"/><circle cx="174" cy="146" r="2.6"/><circle cx="186" cy="144" r="2.6"/><circle cx="212" cy="146" r="2.6"/><circle cx="221" cy="146" r="2.6"/><circle cx="137" cy="155" r="2.6"/><circle cx="148" cy="157" r="2.6"/><circle cx="157" cy="156" r="2.6"/><circle cx="166" cy="155" r="2.6"/><circle cx="175" cy="157" r="2.6"/><circle cx="185" cy="155" r="2.6"/><circle cx="195" cy="157" r="2.6"/><circle cx="204" cy="155" r="2.6"/><circle cx="212" cy="157" r="2.6"/><circle cx="221" cy="156" r="2.6"/>
  </g>
  <g fill="#d3382c">
    <circle cx="175" cy="73" r="2.9"/><circle cx="184" cy="73" r="2.9"/><circle cx="193" cy="93" r="2.9"/><circle cx="204" cy="92" r="2.9"/><circle cx="222" cy="93" r="2.9"/><circle cx="139" cy="102" r="2.9"/><circle cx="222" cy="104" r="2.9"/><circle cx="167" cy="115" r="2.9"/><circle cx="204" cy="115" r="2.9"/><circle cx="214" cy="113" r="2.9"/><circle cx="148" cy="126" r="2.9"/><circle cx="174" cy="124" r="2.9"/><circle cx="167" cy="134" r="2.9"/><circle cx="222" cy="135" r="2.9"/><circle cx="195" cy="146" r="2.9"/><circle cx="203" cy="146" r="2.9"/>
  </g>

  <!-- 23 kPa: 23 dots, 5 of them oxygen -->
  <g fill="#7f9fc4">
    <circle cx="324" cy="72" r="2.6"/><circle cx="340" cy="72" r="2.6"/><circle cx="274" cy="88" r="2.6"/><circle cx="306" cy="89" r="2.6"/><circle cx="323" cy="89" r="2.6"/><circle cx="339" cy="89" r="2.6"/><circle cx="273" cy="106" r="2.6"/><circle cx="289" cy="105" r="2.6"/><circle cx="341" cy="105" r="2.6"/><circle cx="257" cy="122" r="2.6"/><circle cx="256" cy="140" r="2.6"/><circle cx="272" cy="139" r="2.6"/><circle cx="290" cy="139" r="2.6"/><circle cx="322" cy="139" r="2.6"/><circle cx="339" cy="138" r="2.6"/><circle cx="274" cy="156" r="2.6"/><circle cx="291" cy="155" r="2.6"/><circle cx="340" cy="157" r="2.6"/>
  </g>
  <g fill="#d3382c">
    <circle cx="289" cy="72" r="2.9"/><circle cx="255" cy="106" r="2.9"/><circle cx="290" cy="122" r="2.9"/><circle cx="339" cy="122" r="2.9"/><circle cx="322" cy="156" r="2.9"/>
  </g>

  <g font-size="10.5" text-anchor="middle" fill="#14213a">
    <text x="62" y="180">101 dots</text>
    <text x="180" y="180">75 dots</text>
    <text x="298" y="180">23 dots</text>
    <text x="62" y="195" fill="#b5451b" font-weight="700">21 oxygen</text>
    <text x="180" y="195" fill="#b5451b" font-weight="700">16 oxygen</text>
    <text x="298" y="195" fill="#b5451b" font-weight="700">5 oxygen</text>
  </g>
  <circle cx="74" cy="216" r="2.9" fill="#d3382c"/>
  <text x="81" y="220" font-size="10" fill="#14213a">oxygen</text>
  <circle cx="134" cy="216" r="2.6" fill="#7f9fc4"/>
  <text x="141" y="220" font-size="10" fill="#14213a">nitrogen and other gases</text>
  <text x="180" y="238" text-anchor="middle" font-size="10.5" fill="#5b6577">The air is 21% oxygen every time.</text>
  <text x="180" y="251" text-anchor="middle" font-size="10.5" fill="#5b6577">Lower pressure: fewer molecules in each breath.</text>
  <text x="180" y="266" text-anchor="middle" font-size="10.5" fill="#5b6577">One dot for each kilopascal of pressure.</text>
</svg>
`,"../stations/diagrams/plane-popping-ears.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">The eardrum after a climb and after a descent</title>
  <desc id="d">Two sections of an ear. After a climb the ear canal is at 75 kPa and the middle ear is still at 101 kPa, so the eardrum is pushed outwards. After a descent the ear canal is at 101 kPa and the middle ear is still at 75 kPa, so the eardrum is pushed inwards. A tube joins the middle ear to the throat; swallowing opens it and the pressures become equal.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>

  <!-- after the climb -->
  <text x="92" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#14213a">After the climb</text>
  <rect x="10" y="30" width="164" height="150" rx="6" fill="#eebfaa"/>
  <rect x="10" y="84" width="72" height="42" fill="#f3ead9" stroke="#8c5a48" stroke-width="1.2"/>
  <rect x="82" y="66" width="62" height="78" rx="9" fill="#e7e1f3" stroke="#8c5a48" stroke-width="1.2"/>
  <path d="M132 144 L160 172" stroke="#8c5a48" stroke-width="9" stroke-linecap="round"/>
  <path d="M132 144 L160 172" stroke="#f0e3e2" stroke-width="6" stroke-linecap="round"/>
  <!-- eardrum bulging outwards, towards the ear canal -->
  <path d="M82 84 Q66 105 82 126" fill="none" stroke="#b5451b" stroke-width="3.5"/>
  <text x="44" y="100" text-anchor="middle" font-size="10" fill="#14213a">ear canal</text>
  <text x="44" y="114" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0b6f8c">75 kPa</text>
  <text x="115" y="84" text-anchor="middle" font-size="10" fill="#14213a">middle ear</text>
  <text x="115" y="98" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0b6f8c">101 kPa</text>
  <line x1="112" y1="118" x2="92" y2="118" stroke="#6a3fc0" stroke-width="4"/>
  <polygon points="84,118 94,112 94,124" fill="#6a3fc0"/>
  <text x="118" y="134" text-anchor="middle" font-size="9" fill="#6a3fc0">resultant force</text>
  <text x="68" y="48" text-anchor="middle" font-size="10" fill="#b5451b">eardrum pushed outwards</text>
  <line x1="72" y1="52" x2="76" y2="88" stroke="#b5451b" stroke-width="1"/>
  <text x="118" y="168" text-anchor="middle" font-size="9.5" fill="#5a2d1e">tube to the throat</text>

  <!-- after the descent -->
  <text x="268" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#14213a">After the descent</text>
  <rect x="186" y="30" width="164" height="150" rx="6" fill="#eebfaa"/>
  <rect x="186" y="84" width="72" height="42" fill="#f3ead9" stroke="#8c5a48" stroke-width="1.2"/>
  <rect x="258" y="66" width="62" height="78" rx="9" fill="#e7e1f3" stroke="#8c5a48" stroke-width="1.2"/>
  <path d="M308 144 L336 172" stroke="#8c5a48" stroke-width="9" stroke-linecap="round"/>
  <path d="M308 144 L336 172" stroke="#f0e3e2" stroke-width="6" stroke-linecap="round"/>
  <!-- eardrum bulging inwards, towards the middle ear -->
  <path d="M258 84 Q274 105 258 126" fill="none" stroke="#b5451b" stroke-width="3.5"/>
  <text x="220" y="100" text-anchor="middle" font-size="10" fill="#14213a">ear canal</text>
  <text x="220" y="114" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0b6f8c">101 kPa</text>
  <text x="293" y="84" text-anchor="middle" font-size="10" fill="#14213a">middle ear</text>
  <text x="293" y="98" text-anchor="middle" font-size="11.5" font-weight="700" fill="#0b6f8c">75 kPa</text>
  <line x1="228" y1="134" x2="250" y2="134" stroke="#6a3fc0" stroke-width="4"/>
  <polygon points="258,134 248,128 248,140" fill="#6a3fc0"/>
  <text x="222" y="150" text-anchor="middle" font-size="9" fill="#6a3fc0">resultant force</text>
  <text x="262" y="48" text-anchor="middle" font-size="10" fill="#b5451b">eardrum pushed inwards</text>
  <line x1="262" y1="52" x2="263" y2="88" stroke="#b5451b" stroke-width="1"/>
  <text x="294" y="168" text-anchor="middle" font-size="9.5" fill="#5a2d1e">tube to the throat</text>

  <text x="180" y="204" text-anchor="middle" font-size="11" fill="#14213a">Swallowing opens the tube. Air moves from the higher pressure to</text>
  <text x="180" y="219" text-anchor="middle" font-size="11" fill="#14213a">the lower pressure until they are equal, and the eardrum goes flat.</text>
  <text x="180" y="244" text-anchor="middle" font-size="10.5" fill="#5b6577">resultant force of the air on the eardrum = pressure difference × area</text>
</svg>
`,"../stations/diagrams/plane-seatbelt.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">A passenger while the plane brakes, with and without a seatbelt</title>
  <desc id="d">Two side views of a passenger in a seat, moving to the right while the seat slows down. With the belt undone no resultant force acts on the passenger, who keeps moving at the same velocity and slides forward off the seat. With the belt fastened, the belt pulls backwards on the passenger with a force equal to mass times deceleration, so the passenger slows down with the seat.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <defs>
    <marker id="a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#5b6577"/></marker>
    <marker id="b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- belt undone -->
  <text x="90" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#14213a">Belt undone</text>
  <line x1="12" y1="150" x2="170" y2="150" stroke="#5b6577" stroke-width="2"/>
  <!-- seat -->
  <rect x="30" y="64" width="9" height="62" rx="3" fill="#235f86"/>
  <rect x="30" y="118" width="44" height="9" rx="3" fill="#235f86"/>
  <rect x="46" y="127" width="10" height="23" fill="#6b7682"/>
  <!-- passenger, slid forward -->
  <rect x="74" y="74" width="24" height="44" rx="8" fill="#ee8f2d"/>
  <circle cx="87" cy="60" r="11" fill="#d97f22"/>
  <rect x="82" y="108" width="40" height="12" rx="5" fill="#ee8f2d"/>
  <rect x="112" y="112" width="11" height="34" rx="5" fill="#ee8f2d"/>
  <line x1="42" y1="96" x2="70" y2="96" stroke="#b5451b" stroke-width="1.2" stroke-dasharray="3 3"/>
  <text x="56" y="90" text-anchor="middle" font-size="9" fill="#b5451b">gap</text>
  <!-- velocities -->
  <line x1="92" y1="40" x2="138" y2="40" stroke="#5b6577" stroke-width="2.5" marker-end="url(#a)"/>
  <text x="116" y="34" text-anchor="middle" font-size="9.5" fill="#5b6577">velocity of passenger: unchanged</text>
  <line x1="30" y1="164" x2="52" y2="164" stroke="#5b6577" stroke-width="2.5" marker-end="url(#a)"/>
  <text x="58" y="168" font-size="9.5" fill="#5b6577">velocity of seat: decreasing</text>
  <text x="90" y="190" text-anchor="middle" font-size="10.5" fill="#14213a">No resultant force on the</text>
  <text x="90" y="204" text-anchor="middle" font-size="10.5" fill="#14213a">passenger, so they keep moving</text>
  <text x="90" y="218" text-anchor="middle" font-size="10.5" fill="#14213a">at the same velocity (inertia).</text>

  <!-- belt fastened -->
  <text x="270" y="20" text-anchor="middle" font-size="12.5" font-weight="700" fill="#14213a">Belt fastened</text>
  <line x1="192" y1="150" x2="350" y2="150" stroke="#5b6577" stroke-width="2"/>
  <rect x="250" y="64" width="9" height="62" rx="3" fill="#235f86"/>
  <rect x="250" y="118" width="44" height="9" rx="3" fill="#235f86"/>
  <rect x="266" y="127" width="10" height="23" fill="#6b7682"/>
  <rect x="260" y="74" width="24" height="44" rx="8" fill="#ee8f2d" transform="rotate(8 272 118)"/>
  <circle cx="279" cy="59" r="11" fill="#d97f22"/>
  <rect x="266" y="108" width="40" height="12" rx="5" fill="#ee8f2d"/>
  <rect x="296" y="112" width="11" height="34" rx="5" fill="#ee8f2d"/>
  <!-- the belt across the lap -->
  <line x1="262" y1="118" x2="286" y2="104" stroke="#14213a" stroke-width="4" stroke-linecap="round"/>
  <!-- force from the belt on the passenger, backwards -->
  <line x1="268" y1="100" x2="214" y2="100" stroke="#0b6f8c" stroke-width="4" marker-end="url(#b)"/>
  <text x="228" y="88" text-anchor="middle" font-size="10" font-weight="700" fill="#0b6f8c">force from</text>
  <text x="228" y="118" text-anchor="middle" font-size="10" font-weight="700" fill="#0b6f8c">the belt</text>
  <line x1="286" y1="40" x2="308" y2="40" stroke="#5b6577" stroke-width="2.5" marker-end="url(#a)"/>
  <text x="297" y="34" text-anchor="middle" font-size="9.5" fill="#5b6577">velocity: decreasing</text>
  <line x1="250" y1="164" x2="272" y2="164" stroke="#5b6577" stroke-width="2.5" marker-end="url(#a)"/>
  <text x="278" y="163" font-size="9.5" fill="#5b6577">velocity of seat:</text>
  <text x="278" y="174" font-size="9.5" fill="#5b6577">decreasing</text>
  <text x="270" y="190" text-anchor="middle" font-size="10.5" fill="#14213a">The belt provides the</text>
  <text x="270" y="204" text-anchor="middle" font-size="10.5" fill="#14213a">resultant force that slows</text>
  <text x="270" y="218" text-anchor="middle" font-size="10.5" fill="#14213a">the passenger with the seat.</text>

  <text x="180" y="246" text-anchor="middle" font-size="11.5" font-weight="700" fill="#14213a">F = ma: for example, 40 kg × 2 m/s² = 80 N, backwards</text>
</svg>
`,"../stations/diagrams/plane-window-hole.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">A cabin window in section: three panes and the bleed hole</title>
  <desc id="d">Outside air at 23 kPa is on the left and the cabin at 75 kPa is on the right. The bleed hole in the middle pane keeps the air gap at 75 kPa, so the pressure difference of 52 kPa acts on the outer pane only.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <rect x="14" y="40" width="106" height="170" fill="#dcebf7"/>
  <rect x="134" y="40" width="72" height="170" fill="#eef2f6"/>
  <rect x="218" y="40" width="128" height="170" fill="#f6eedc"/>
  <!-- outer pane -->
  <rect x="120" y="40" width="14" height="170" fill="#9fd3e0" stroke="#14213a" stroke-width="1.5"/>
  <!-- middle pane with the bleed hole -->
  <rect x="206" y="40" width="12" height="140" fill="#9fd3e0" stroke="#14213a" stroke-width="1.5"/>
  <rect x="206" y="192" width="12" height="18" fill="#9fd3e0" stroke="#14213a" stroke-width="1.5"/>
  <!-- inner pane -->
  <rect x="252" y="58" width="5" height="134" fill="#c5e4ec" stroke="#14213a" stroke-width="1"/>
  <text x="67" y="58" text-anchor="middle" font-size="12" font-weight="700" fill="#14213a">Outside air</text>
  <text x="67" y="76" text-anchor="middle" font-size="13" fill="#0b6f8c">23 kPa</text>
  <text x="170" y="58" text-anchor="middle" font-size="12" font-weight="700" fill="#14213a">Air gap</text>
  <text x="170" y="76" text-anchor="middle" font-size="13" fill="#0b6f8c">75 kPa</text>
  <text x="304" y="58" text-anchor="middle" font-size="12" font-weight="700" fill="#14213a">Cabin</text>
  <text x="304" y="76" text-anchor="middle" font-size="13" fill="#0b6f8c">75 kPa</text>
  <!-- resultant force on the outer pane -->
  <line x1="120" y1="125" x2="52" y2="125" stroke="#b5451b" stroke-width="5"/>
  <polygon points="40,125 56,116 56,134" fill="#b5451b"/>
  <text x="67" y="148" text-anchor="middle" font-size="11" fill="#b5451b">resultant force</text>
  <text x="67" y="162" text-anchor="middle" font-size="11" fill="#b5451b">52 kPa × area</text>
  <!-- air through the hole -->
  <path d="M236 186 L190 186" stroke="#0b6f8c" stroke-width="2" fill="none"/>
  <polygon points="184,186 194,181 194,191" fill="#0b6f8c"/>
  <text x="262" y="204" font-size="11" fill="#0b6f8c">bleed hole</text>
  <text x="170" y="128" text-anchor="middle" font-size="10.5" fill="#5b6577">same pressure</text>
  <text x="170" y="141" text-anchor="middle" font-size="10.5" fill="#5b6577">both sides of the</text>
  <text x="170" y="154" text-anchor="middle" font-size="10.5" fill="#5b6577">middle pane</text>
  <text x="127" y="228" text-anchor="middle" font-size="10.5" fill="#14213a">outer</text>
  <text x="212" y="228" text-anchor="middle" font-size="10.5" fill="#14213a">middle</text>
  <text x="256" y="228" text-anchor="middle" font-size="10.5" fill="#14213a">inner</text>
  <text x="180" y="22" text-anchor="middle" font-size="13" font-weight="700" fill="#14213a">At 11 000 m, with the hole open</text>
  <text x="180" y="250" text-anchor="middle" font-size="10.5" fill="#5b6577">F = pressure difference × area</text>
</svg>
`,"../stations/diagrams/plane-wing-fuel.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">Moments about the root of a wing in flight</title>
  <desc id="d">One wing seen from the front. The wing root is the pivot. Lift of 350 kN acts upwards 6.0 m from the root. The weight of the wing, 50 kN, acts downwards 4.0 m from the root and the weight of the fuel in the wing, 120 kN, acts downwards 5.0 m from the root. The resultant moment at the root is 2100 minus 200 minus 600, which is 1300 kN m.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <!-- the body of the plane, nose on -->
  <circle cx="52" cy="128" r="36" fill="#eef2f6" stroke="#14213a" stroke-width="1.5"/>
  <text x="52" y="124" text-anchor="middle" font-size="10.5" fill="#14213a">body</text>
  <!-- the wing: 20 px for each metre, root at x = 88 -->
  <path d="M88 134 L328 126 L328 132 L88 148 Z" fill="#f6f7f9" stroke="#14213a" stroke-width="1.5"/>
  <!-- the fuel tank inside the wing, 1.0 m to 9.0 m from the root -->
  <path d="M108 135.5 L268 130 L268 136 L108 145.5 Z" fill="#e0a422" stroke="#8a6410" stroke-width="1"/>
  <text x="150" y="160" text-anchor="middle" font-size="10" fill="#8a6410">fuel tank</text>
  <!-- the pivot -->
  <circle cx="88" cy="141" r="4.5" fill="#b5451b"/>
  <text x="84" y="178" text-anchor="middle" font-size="11" font-weight="700" fill="#b5451b">wing root</text>
  <text x="84" y="191" text-anchor="middle" font-size="10.5" fill="#b5451b">(pivot)</text>
  <!-- lift, 6.0 m from the root -->
  <line x1="208" y1="130" x2="208" y2="52" stroke="#1e8a4c" stroke-width="5"/>
  <polygon points="208,38 199,56 217,56" fill="#1e8a4c"/>
  <text x="208" y="30" text-anchor="middle" font-size="12" font-weight="700" fill="#1e8a4c">lift 350 kN</text>
  <!-- weight of the wing, 4.0 m from the root -->
  <line x1="168" y1="144" x2="168" y2="176" stroke="#a36a00" stroke-width="4"/>
  <polygon points="168,188 160,172 176,172" fill="#a36a00"/>
  <text x="166" y="202" text-anchor="end" font-size="11" fill="#a36a00">weight of</text>
  <text x="166" y="215" text-anchor="end" font-size="11" fill="#a36a00">wing 50 kN</text>
  <!-- weight of the fuel, 5.0 m from the root -->
  <line x1="188" y1="143" x2="188" y2="196" stroke="#a36a00" stroke-width="4"/>
  <polygon points="188,208 180,192 196,192" fill="#a36a00"/>
  <text x="194" y="222" text-anchor="start" font-size="11" fill="#a36a00">weight of fuel 120 kN</text>
  <!-- the distances from the pivot -->
  <g stroke="#5b6577" stroke-width="1" fill="none">
    <line x1="88" y1="92" x2="208" y2="92"/>
    <line x1="88" y1="86" x2="88" y2="98"/>
    <line x1="208" y1="86" x2="208" y2="98"/>
    <line x1="88" y1="108" x2="188" y2="108"/>
    <line x1="88" y1="103" x2="88" y2="113"/>
    <line x1="188" y1="103" x2="188" y2="113"/>
    <line x1="88" y1="121" x2="168" y2="121"/>
    <line x1="88" y1="117" x2="88" y2="125"/>
    <line x1="168" y1="117" x2="168" y2="125"/>
  </g>
  <text x="148" y="88" text-anchor="middle" font-size="10.5" fill="#5b6577">6.0 m</text>
  <text x="138" y="105" text-anchor="middle" font-size="10.5" fill="#5b6577">5.0 m</text>
  <text x="128" y="119" text-anchor="middle" font-size="10.5" fill="#5b6577">4.0 m</text>
  <text x="352" y="72" text-anchor="end" font-size="9.5" fill="#5b6577">Arrows not to scale</text>
  <!-- the working -->
  <text x="180" y="244" text-anchor="middle" font-size="11" fill="#14213a">Moment at the root = 350 × 6.0 − 50 × 4.0 − 120 × 5.0 = 1300 kN m</text>
</svg>
`,"../stations/diagrams/power-circuit-wall.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="cw-t cw-d" font-family="inherit" font-size="11">
  <title id="cw-t">Two lamps in series and two lamps in parallel</title>
  <desc id="cw-d">Left: a 6.0 volt battery with two 3.0 ohm lamps in series. The ammeter reads 1.0 ampere and the voltmeter across one lamp reads 3.0 volts. Right: the same battery with the two lamps in parallel. Each branch carries 2.0 amperes, the ammeter beside the battery reads 4.0 amperes and there is 6.0 volts across each lamp. Conventional current flows from the positive terminal round to the negative terminal; electrons move the other way.</desc>

  <!-- in series -->
  <text x="90" y="14" text-anchor="middle" fill="#14213a" font-weight="800" font-size="13">In series</text>
  <g fill="none" stroke="#14213a" stroke-width="1.8">
    <path d="M24 98V64H61M79 64H106M124 64H156V150H99M81 150H24V112"/>
    <!-- the battery: the long thin line is the positive terminal -->
    <path d="M12 98H36"/>
    <path d="M18 105H30" stroke-width="4"/>
    <path d="M24 105V112"/>
    <!-- two lamps -->
    <circle cx="70" cy="64" r="9" fill="#fff6d8"/>
    <path d="M63.6 57.6L76.4 70.4M76.4 57.6L63.6 70.4"/>
    <circle cx="115" cy="64" r="9" fill="#fff6d8"/>
    <path d="M108.6 57.6L121.4 70.4M121.4 57.6L108.6 70.4"/>
    <!-- ammeter in series -->
    <circle cx="90" cy="150" r="9" fill="#e4eef6"/>
    <!-- voltmeter in parallel with one lamp -->
    <path d="M100 64V38H106M124 38H130V64" stroke="#7d3fc0"/>
    <circle cx="115" cy="38" r="9" fill="#f0e6fa" stroke="#7d3fc0"/>
  </g>
  <circle cx="100" cy="64" r="2.2" fill="#14213a"/>
  <circle cx="130" cy="64" r="2.2" fill="#14213a"/>
  <text x="90" y="154" text-anchor="middle" fill="#14213a" font-weight="800">A</text>
  <text x="115" y="42" text-anchor="middle" fill="#7d3fc0" font-weight="800">V</text>
  <text x="40" y="98" fill="#c0392b" font-weight="800">+</text>
  <text x="40" y="115" fill="#14213a" font-weight="800">−</text>
  <text x="46" y="108" fill="#14213a" font-size="10">6.0 V</text>
  <text x="137" y="41" fill="#7d3fc0" font-weight="700">3.0 V</text>
  <text x="90" y="138" text-anchor="middle" fill="#14213a" font-weight="700">1.0 A</text>
  <!-- conventional current leaves the positive terminal -->
  <path d="M34 56H50M50 56l-5 -3.4M50 56l-5 3.4" fill="none" stroke="#c98a00" stroke-width="1.8"/>
  <text x="90" y="182" text-anchor="middle" fill="#14213a">R = 3.0 + 3.0 = 6.0 Ω</text>
  <text x="90" y="197" text-anchor="middle" fill="#14213a">I = 6.0 ÷ 6.0 = 1.0 A</text>
  <text x="90" y="212" text-anchor="middle" fill="#14213a">same current everywhere</text>

  <!-- in parallel -->
  <text x="270" y="14" text-anchor="middle" fill="#14213a" font-weight="800" font-size="13">In parallel</text>
  <g fill="none" stroke="#14213a" stroke-width="1.8">
    <path d="M204 98V64H240M240 64H253M271 64H291M309 64H336V150H279M261 150H204V112"/>
    <path d="M240 64V104H291M309 104H336"/>
    <path d="M192 98H216"/>
    <path d="M198 105H210" stroke-width="4"/>
    <path d="M204 105V112"/>
    <!-- ammeter in one branch, and a lamp in each branch -->
    <circle cx="262" cy="64" r="9" fill="#e4eef6"/>
    <circle cx="300" cy="64" r="9" fill="#fff6d8"/>
    <path d="M293.6 57.6L306.4 70.4M306.4 57.6L293.6 70.4"/>
    <circle cx="300" cy="104" r="9" fill="#fff6d8"/>
    <path d="M293.6 97.6L306.4 110.4M306.4 97.6L293.6 110.4"/>
    <!-- ammeter beside the battery -->
    <circle cx="270" cy="150" r="9" fill="#e4eef6"/>
  </g>
  <circle cx="240" cy="64" r="2.2" fill="#14213a"/>
  <circle cx="336" cy="104" r="2.2" fill="#14213a"/>
  <text x="262" y="68" text-anchor="middle" fill="#14213a" font-weight="800">A</text>
  <text x="270" y="154" text-anchor="middle" fill="#14213a" font-weight="800">A</text>
  <text x="220" y="98" fill="#c0392b" font-weight="800">+</text>
  <text x="220" y="115" fill="#14213a" font-weight="800">−</text>
  <text x="262" y="49" text-anchor="middle" fill="#14213a" font-weight="700">2.0 A</text>
  <text x="270" y="138" text-anchor="middle" fill="#14213a" font-weight="700">4.0 A</text>
  <text x="300" y="87" text-anchor="middle" fill="#7d3fc0" font-weight="700" font-size="10">6.0 V each</text>
  <text x="270" y="182" text-anchor="middle" fill="#14213a">1/R = 1/3.0 + 1/3.0, R = 1.5 Ω</text>
  <text x="270" y="197" text-anchor="middle" fill="#14213a">I = 6.0 ÷ 1.5 = 4.0 A</text>
  <text x="270" y="212" text-anchor="middle" fill="#14213a">2.0 A + 2.0 A = 4.0 A</text>

  <text x="180" y="236" text-anchor="middle" fill="#8a5a00" font-weight="700">Conventional current flows from + round to −.</text>
  <text x="180" y="251" text-anchor="middle" fill="#14213a">The electrons in the wires move the other way.</text>
</svg>
`,"../stations/diagrams/power-electromagnet.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="em-t em-d" font-family="inherit" font-size="11">
  <title id="em-t">The field of an electromagnet, and soft iron compared with steel</title>
  <desc id="em-d">Left: an upright coil on a core. The battery's positive terminal is joined to the lower end of the coil, so conventional current crosses the front of the coil from left to right. By the right-hand grip rule the north pole is at the top and the south pole at the bottom. Outside the coil the field lines run from the north pole round to the south pole. Right: with 40 turns and 1.0 ampere, a soft-iron core holds 8 clips with the current on and none with it off; a steel core holds 4 with the current on and 2 with it off.</desc>
  <defs>
    <marker id="em-f" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7d3fc0"/></marker>
    <marker id="em-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.4" markerHeight="5.4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>

  <!-- field lines outside the coil: north to south, each in two halves so that the arrow sits in the middle -->
  <g fill="none" stroke="#7d3fc0" stroke-width="1.4">
    <path d="M102 42C117 26 136 59 136 108" marker-end="url(#em-f)"/>
    <path d="M136 108C136 157 117 190 102 174"/>
    <path d="M94 42C79 26 60 59 60 108" marker-end="url(#em-f)"/>
    <path d="M60 108C60 157 79 190 94 174"/>
    <path d="M102 42C136 8 174 55 174 108" marker-end="url(#em-f)"/>
    <path d="M174 108C174 161 136 208 102 174"/>
    <path d="M94 42C60 8 22 55 22 108" marker-end="url(#em-f)"/>
    <path d="M22 108C22 161 60 208 94 174"/>
  </g>
  <!-- the leads: positive terminal to the lower end of the coil, upper end back to the negative terminal -->
  <g fill="none" stroke="#14213a" stroke-width="1.6">
    <path d="M76 154H48V224H92"/>
    <path d="M120 64H148V224H101"/>
    <path d="M92 212V236"/>
    <path d="M100 218V230" stroke-width="4"/>
  </g>
  <text x="82" y="217" text-anchor="middle" fill="#c0392b" font-weight="800">+</text>
  <text x="112" y="217" text-anchor="middle" fill="#14213a" font-weight="800">−</text>
  <!-- the core and the front of each turn -->
  <rect x="86" y="38" width="24" height="140" rx="2" fill="#4d535b"/>
  <g stroke="#c9773a" stroke-width="6" stroke-linecap="round">
    <path d="M78 154L118 144"/>
    <path d="M78 144L118 134"/>
    <path d="M78 134L118 124"/>
    <path d="M78 124L118 114"/>
    <path d="M78 114L118 104"/>
    <path d="M78 104L118 94"/>
    <path d="M78 94L118 84"/>
    <path d="M78 84L118 74"/>
    <path d="M78 74L118 64"/>
  </g>
  <!-- conventional current: up the left-hand lead, and across the front of the coil from left to right -->
  <g stroke="#14213a" stroke-width="1.8" fill="none" marker-end="url(#em-c)">
    <path d="M80 133.5L114 125"/>
    <path d="M80 93.5L114 85"/>
    <path d="M48 212V194"/>
  </g>
  <text x="98" y="54" text-anchor="middle" fill="#fff" font-weight="800" font-size="13">N</text>
  <text x="98" y="174" text-anchor="middle" fill="#fff" font-weight="800" font-size="13">S</text>
  <text x="98" y="12" text-anchor="middle" fill="#7d3fc0" font-weight="700">field: N to S</text>
  <text x="42" y="210" text-anchor="end" fill="#14213a" font-weight="700">current</text>

  <!-- soft iron and steel, with the current on and off -->
  <text x="284" y="12" text-anchor="middle" fill="#14213a" font-weight="700">40 turns, 1.0 A</text>
  <text x="250" y="28" text-anchor="middle" fill="#14213a">current on</text>
  <text x="320" y="28" text-anchor="middle" fill="#14213a">current off</text>
  <text x="284" y="126" text-anchor="middle" fill="#14213a">Soft iron loses its magnetism.</text>
  <rect x="241" y="36" width="18" height="34" rx="2" fill="#4d535b" stroke="#14213a" stroke-width="1"/>
  <g fill="none" stroke="#14213a" stroke-width="1.3">
    <rect x="236.9" y="72" width="5.2" height="11" rx="2.6"/><rect x="243.9" y="72" width="5.2" height="11" rx="2.6"/><rect x="250.9" y="72" width="5.2" height="11" rx="2.6"/><rect x="257.9" y="72" width="5.2" height="11" rx="2.6"/><rect x="236.9" y="84" width="5.2" height="11" rx="2.6"/><rect x="243.9" y="84" width="5.2" height="11" rx="2.6"/><rect x="250.9" y="84" width="5.2" height="11" rx="2.6"/><rect x="257.9" y="84" width="5.2" height="11" rx="2.6"/>
  </g>
  <text x="250" y="110" text-anchor="middle" fill="#14213a" font-weight="700">8 clips</text>
  <rect x="311" y="36" width="18" height="34" rx="2" fill="#4d535b" stroke="#14213a" stroke-width="1"/>
  <text x="320" y="110" text-anchor="middle" fill="#14213a" font-weight="700">0 clips</text>
  <path d="M200 134H356" stroke="#c9c2b0" stroke-width="1"/>
  <rect x="241" y="142" width="18" height="34" rx="2" fill="#c9d3dc" stroke="#14213a" stroke-width="1"/>
  <g fill="none" stroke="#14213a" stroke-width="1.3">
    <rect x="236.9" y="178" width="5.2" height="11" rx="2.6"/><rect x="243.9" y="178" width="5.2" height="11" rx="2.6"/><rect x="250.9" y="178" width="5.2" height="11" rx="2.6"/><rect x="257.9" y="178" width="5.2" height="11" rx="2.6"/>
  </g>
  <text x="250" y="216" text-anchor="middle" fill="#14213a" font-weight="700">4 clips</text>
  <rect x="311" y="142" width="18" height="34" rx="2" fill="#c9d3dc" stroke="#14213a" stroke-width="1"/>
  <g fill="none" stroke="#14213a" stroke-width="1.3">
    <rect x="313.9" y="178" width="5.2" height="11" rx="2.6"/><rect x="320.9" y="178" width="5.2" height="11" rx="2.6"/>
  </g>
  <text x="320" y="216" text-anchor="middle" fill="#14213a" font-weight="700">2 clips</text>
  <text x="284" y="232" text-anchor="middle" fill="#14213a">Steel keeps some of it.</text>
  <text x="180" y="253" text-anchor="middle" fill="#8a5a00" font-weight="700" font-size="10">Right hand: curl your fingers with the current, and your thumb points to N.</text>
</svg>
`,"../stations/diagrams/power-greenhouse.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 300" role="img" aria-labelledby="gh-t gh-d" font-family="inherit" font-size="12">
  <title id="gh-t">The energy balance of the ground with and without greenhouse gases</title>
  <desc id="gh-d">Left: with no greenhouse gases, sunlight reaches the ground and all the infrared from the ground goes out to space. Energy in equals energy out and the ground is at minus 18 degrees Celsius. Right: with greenhouse gases the same sunlight reaches the ground, the gases take in much of the infrared, and part of it comes back down. Energy in equals energy out again, with the ground at 15 degrees Celsius.</desc>
  <defs>
    <marker id="gh-s" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b57a00"/></marker>
    <marker id="gh-r" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c4361c"/></marker>
  </defs>
  <g font-weight="800" text-anchor="middle" fill="#14213a">
    <text x="88" y="14">No greenhouse gases</text>
    <text x="272" y="14">With greenhouse gases</text>
  </g>
  <rect x="6" y="22" width="164" height="190" rx="6" fill="#dbeaf6"/>
  <rect x="190" y="22" width="164" height="190" rx="6" fill="#dbeaf6"/>
  <path d="M6 28a6 6 0 0 1 6-6h152a6 6 0 0 1 6 6v24H6z" fill="#14213a"/>
  <path d="M190 28a6 6 0 0 1 6-6h152a6 6 0 0 1 6 6v24H190z" fill="#14213a"/>
  <text x="162" y="42" text-anchor="end" fill="#ffffff">space</text>
  <text x="346" y="42" text-anchor="end" fill="#ffffff">space</text>
  <path d="M6 186q82-14 164 0v20a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6z" fill="#cfdbe4"/>
  <path d="M190 186q82-14 164 0v20a6 6 0 0 1-6 6H196a6 6 0 0 1-6-6z" fill="#6f9a58"/>
  <!-- sunlight -->
  <g fill="none" stroke="#b57a00" stroke-width="5">
    <path d="M22 34L48 172" marker-end="url(#gh-s)"/>
    <path d="M206 34L232 172" marker-end="url(#gh-s)"/>
  </g>
  <g fill="#7a5200" font-weight="700"><text x="44" y="104">sunlight</text></g>
  <!-- infrared -->
  <g fill="none" stroke="#c4361c">
    <path d="M118 176V36" stroke-width="5" marker-end="url(#gh-r)"/>
    <path d="M272 176V128" stroke-width="7.5" marker-end="url(#gh-r)"/>
    <path d="M258 88V36" stroke-width="3" marker-end="url(#gh-r)"/>
    <path d="M306 176V36" stroke-width="2.2" marker-end="url(#gh-r)"/>
    <path d="M334 116V166" stroke-width="3" marker-end="url(#gh-r)"/>
  </g>
  <text x="124" y="126" fill="#8f2412" font-weight="700">infra-</text>
  <text x="124" y="140" fill="#8f2412" font-weight="700">red</text>
  <!-- molecules -->
  <g stroke="#14213a" stroke-width="2">
    <g id="gh-m"><path d="M232 104h36"/><circle cx="232" cy="104" r="6.5" fill="#c8281e" stroke="none"/><circle cx="250" cy="104" r="7.5" fill="#2b2f36" stroke="none"/><circle cx="268" cy="104" r="6.5" fill="#c8281e" stroke="none"/></g>
    <use href="#gh-m" x="72"/>
  </g>
  <g fill="#14213a" text-anchor="middle" font-weight="700">
    <text x="88" y="204">−18 °C</text>
    <text x="272" y="204">15 °C</text>
  </g>
  <g fill="#14213a" text-anchor="middle">
    <text x="88" y="232">in 240 J, out 240 J</text>
    <text x="88" y="247">each second for each m²</text>
    <text x="272" y="232">in 240 J, out 240 J</text>
    <text x="272" y="247">each second for each m²</text>
  </g>
  <text x="180" y="272" text-anchor="middle" fill="#14213a">The gases take in much of the infrared and send part of it</text>
  <text x="180" y="288" text-anchor="middle" fill="#14213a">back down, so the ground is warmer when the two are equal.</text>
</svg>
`,"../stations/diagrams/power-half-life.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 300" role="img" aria-labelledby="hl-t hl-d" font-family="inherit" font-size="12">
  <title id="hl-t">Decay curves for 200 coins and 200 dice, and the half-lives of carbon-14</title>
  <desc id="hl-d">Top: a graph of the number left against the number of shakes. The coins fall from 200 to 100 after 1 shake and to 50 after 2 shakes. The dice fall from 200 to 100 after 3.8 shakes and to 50 after 7.6 shakes. Bottom: the carbon-14 left in a sample is 100 percent at the start, 50 percent after 5730 years and 25 percent after 11 460 years.</desc>
  <text x="180" y="13" text-anchor="middle" fill="#14213a" font-weight="800">The number left halves in every half-life</text>
  <g stroke="#d9dde3" stroke-width="1"><path d="M46 26.0H334M46 63.5H334M46 101.0H334M46 138.5H334"/></g>
  <g fill="#4a4f58" text-anchor="end">
    <text x="40" y="30.0">200</text><text x="40" y="67.5">150</text><text x="40" y="105.0">100</text><text x="40" y="142.5">50</text><text x="40" y="180.0">0</text>
  </g>
  <path d="M46 20V176.0H340" fill="none" stroke="#14213a" stroke-width="2"/>
  <path d="M46 101.0H137.2M70 101.0V176.0M137.2 101.0V176.0M46 138.5H228.4M228.4 138.5V176.0M94 138.5V176.0" fill="none" stroke="#8a2f6b" stroke-width="1.5" stroke-dasharray="5 4"/>
  <path d="M46.0 26.0L58.0 69.9L70.0 101.0L82.0 123.0L94.0 138.5L106.0 149.5L118.0 157.2L130.0 162.7L142.0 166.6L154.0 169.4L166.0 171.3L178.0 172.7L190.0 173.7L202.0 174.3L214.0 174.8L226.0 175.2L238.0 175.4L250.0 175.6L262.0 175.7L274.0 175.8L286.0 175.9L298.0 175.9L310.0 175.9L322.0 175.9L334.0 176.0" fill="none" stroke="#b5480f" stroke-width="3"/>
  <path d="M46.0 26.0L58.0 39.1L70.0 51.0L82.0 61.9L94.0 71.8L106.0 80.9L118.0 89.2L130.0 96.8L142.0 103.7L154.0 110.0L166.0 115.7L178.0 121.0L190.0 125.8L202.0 130.1L214.0 134.1L226.0 137.8L238.0 141.1L250.0 144.2L262.0 146.9L274.0 149.5L286.0 151.8L298.0 153.9L310.0 155.8L322.0 157.6L334.0 159.2" fill="none" stroke="#0c6a7c" stroke-width="3"/>
  <g font-weight="700">
    <text x="146.8" y="95.0" fill="#0c6a7c">dice: half-life 3.8 shakes</text>
    <text x="112.0" y="167.0" fill="#b5480f">coins: 1 shake</text>
  </g>
  <g fill="#14213a" text-anchor="middle">
    <text x="70" y="191">1</text><text x="94" y="191">2</text><text x="137.2" y="191">3.8</text><text x="228.4" y="191">7.6</text><text x="334" y="191">12</text>
    <text x="286" y="191">shakes</text>
  </g>
  <text x="50" y="30" fill="#4a4f58">number left</text>
  <g transform="translate(0 208)">
    <text x="180" y="10" text-anchor="middle" fill="#14213a" font-weight="800">Carbon-14 in remains (half-life 5730 years)</text>
    <g stroke="#14213a" stroke-width="1.5">
      <rect x="22" y="22" width="72" height="26" fill="#3c7d4c"/>
      <rect x="144" y="22" width="72" height="26" fill="#ffffff"/><rect x="144" y="22" width="36" height="26" fill="#3c7d4c"/>
      <rect x="266" y="22" width="72" height="26" fill="#ffffff"/><rect x="266" y="22" width="18" height="26" fill="#3c7d4c"/>
    </g>
    <path d="M98 35H134M220 35H256" stroke="#14213a" stroke-width="2"/><path d="M140 35l-9-5v10zM262 35l-9-5v10z" fill="#14213a"/>
    <g text-anchor="middle" fill="#14213a">
      <text x="58" y="64" font-weight="700">100 %</text><text x="180" y="64" font-weight="700">50 %</text><text x="302" y="64" font-weight="700">25 %</text>
      <text x="58" y="80">at death</text><text x="180" y="80">after 5730 years</text><text x="300" y="80">after 11 460 years</text>
    </g>
  </g>
</svg>
`,"../stations/diagrams/power-motor.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 262" role="img" aria-labelledby="motor-t motor-d" font-family="inherit" font-size="12.5">
  <title id="motor-t">A d.c. motor seen from the front: field, currents and forces</title>
  <desc id="motor-d">A coil lies between a north pole on the left and a south pole on the right, so the field points from left to right. The battery's positive lead is on the left brush. The current in the left side of the coil flows away from the viewer and the force on it is downwards; the current in the right side flows towards the viewer and the force on it is upwards. The coil turns anticlockwise. A split-ring commutator and two brushes connect the coil to the battery.</desc>
  <defs>
    <marker id="motor-f" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7d3fc0"/></marker>
    <marker id="motor-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1e8a4c"/></marker>
    <marker id="motor-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- which way it turns -->
  <text x="190" y="13" text-anchor="middle" fill="#0b6f8c" font-weight="700">turns anticlockwise</text>
  <path d="M216 36A42 42 0 0 0 164 36" fill="none" stroke="#0b6f8c" stroke-width="2.2" marker-end="url(#motor-r)"/>

  <!-- poles -->
  <rect x="10" y="50" width="42" height="84" rx="4" fill="#c0392b"/>
  <text x="31" y="100" text-anchor="middle" font-weight="800" font-size="22" fill="#fff">N</text>
  <rect x="328" y="50" width="42" height="84" rx="4" fill="#2b62b8"/>
  <text x="349" y="100" text-anchor="middle" font-weight="800" font-size="22" fill="#fff">S</text>
  <!-- field N to S -->
  <g stroke="#7d3fc0" stroke-width="1.5" marker-end="url(#motor-f)">
    <path d="M56 64H322"/><path d="M56 122H322"/>
  </g>
  <text x="134" y="58" text-anchor="middle" fill="#7d3fc0" font-weight="700">magnetic field: N to S</text>

  <!-- coil seen along the shaft: its plane lies along the field -->
  <path d="M140 92H240" stroke="#c9773a" stroke-width="5" stroke-linecap="round"/>
  <!-- left side: current away from the viewer (a cross) -->
  <circle cx="140" cy="92" r="12" fill="#fff" stroke="#14213a" stroke-width="1.6"/>
  <path d="M132 84L148 100M148 84L132 100" stroke="#14213a" stroke-width="2.2"/>
  <!-- right side: current towards the viewer (a dot) -->
  <circle cx="240" cy="92" r="12" fill="#fff" stroke="#14213a" stroke-width="1.6"/>
  <circle cx="240" cy="92" r="4" fill="#14213a"/>
  <text x="122" y="88" text-anchor="end" fill="#14213a">current</text>
  <text x="122" y="102" text-anchor="end" fill="#14213a">away</text>
  <text x="258" y="88" fill="#14213a">current</text>
  <text x="258" y="102" fill="#14213a">towards you</text>
  <!-- forces -->
  <path d="M140 108V146" stroke="#1e8a4c" stroke-width="3.4" marker-end="url(#motor-g)"/>
  <path d="M240 76V38" stroke="#1e8a4c" stroke-width="3.4" marker-end="url(#motor-g)"/>
  <text x="130" y="150" text-anchor="end" fill="#1e8a4c" font-weight="700">force</text>
  <text x="250" y="44" fill="#1e8a4c" font-weight="700">force</text>

  <!-- split ring, brushes and battery -->
  <text x="190" y="176" text-anchor="middle" fill="#14213a" font-weight="700">split-ring commutator</text>
  <path d="M183 186A14 14 0 0 0 183 214" fill="none" stroke="#9a5a2c" stroke-width="7"/>
  <path d="M197 186A14 14 0 0 1 197 214" fill="none" stroke="#e08a3c" stroke-width="7"/>
  <rect x="152" y="194" width="14" height="12" fill="#2a2f38"/>
  <rect x="214" y="194" width="14" height="12" fill="#2a2f38"/>
  <text x="146" y="192" text-anchor="end" fill="#14213a">brush</text>
  <text x="234" y="192" fill="#14213a">brush</text>
  <path d="M152 200H100V244H168" fill="none" stroke="#c0392b" stroke-width="1.8"/>
  <path d="M228 200H280V244H206" fill="none" stroke="#14213a" stroke-width="1.8"/>
  <path d="M170 232V256M182 238V250M194 232V256M206 238V250" stroke="#14213a" stroke-width="2.2"/>
  <text x="158" y="232" text-anchor="middle" fill="#c0392b" font-weight="800">+</text>
  <text x="218" y="232" text-anchor="middle" fill="#14213a" font-weight="800">−</text>
</svg>
`,"../stations/diagrams/power-plug-and-fuse.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="pf-t pf-d" font-family="inherit" font-size="11">
  <title id="pf-t">A three-pin plug and the circuit of an earthed kettle</title>
  <desc id="pf-d">Left: a three-pin plug seen from the back with the cable at the bottom. The green-and-yellow earth wire goes to the top terminal, the blue neutral wire to the bottom left terminal and the brown live wire to the bottom right terminal, which is joined to the fuse. Right: the circuit. The switch and the fuse are in the live wire, the heater is connected between the live and neutral wires, and the earth wire joins the metal case to earth. The kettle's current is 2000 watts divided by 230 volts, which is 8.7 amperes, so the 10 ampere fuse is fitted.</desc>

  <!-- the plug, from the back -->
  <text x="82" y="14" text-anchor="middle" fill="#14213a" font-weight="800" font-size="13">The plug, from the back</text>
  <rect x="22" y="24" width="120" height="124" rx="14" fill="#f4f1e8" stroke="#14213a" stroke-width="1.8"/>
  <!-- the cable and its three wires -->
  <rect x="72" y="148" width="20" height="24" fill="#e4e0d6" stroke="#14213a" stroke-width="1.4"/>
  <rect x="64" y="134" width="36" height="9" rx="2" fill="#d8d2c4" stroke="#14213a" stroke-width="1.2"/>
  <path d="M82 148V60" fill="none" stroke="#3a9a4a" stroke-width="4.5"/>
  <path d="M82 148V60" fill="none" stroke="#e8d23a" stroke-width="4.5" stroke-dasharray="7 7"/>
  <path d="M77 148C77 118 45 128 45 104" fill="none" stroke="#2b62b8" stroke-width="4.5"/>
  <path d="M87 148C87 120 119 132 119 112" fill="none" stroke="#7a4a2a" stroke-width="4.5"/>
  <!-- the terminals, the fuse and the live pin -->
  <g fill="#d8a24a" stroke="#14213a" stroke-width="1.4">
    <rect x="72" y="38" width="20" height="24"/>
    <rect x="34" y="86" width="22" height="18"/>
    <rect x="108" y="96" width="22" height="16"/>
    <rect x="108" y="36" width="22" height="12"/>
  </g>
  <path d="M119 48V96" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <rect x="113" y="56" width="12" height="32" fill="#ffffff" stroke="#14213a" stroke-width="1.6"/>
  <path d="M119 56V88" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="62" y="54" text-anchor="end" fill="#14213a" font-weight="800">E</text>
  <text x="45" y="81" text-anchor="middle" fill="#14213a" font-weight="800">N</text>
  <text x="136" y="108" fill="#14213a" font-weight="800">L</text>
  <text x="108" y="76" text-anchor="end" fill="#14213a" font-size="10">fuse</text>
  <!-- the colours -->
  <path d="M24 186H44" stroke="#7a4a2a" stroke-width="4.5"/>
  <text x="50" y="190" fill="#14213a">brown: live (L)</text>
  <path d="M24 199H44" stroke="#2b62b8" stroke-width="4.5"/>
  <text x="50" y="203" fill="#14213a">blue: neutral (N)</text>
  <path d="M24 212H44" stroke="#3a9a4a" stroke-width="4.5"/>
  <path d="M24 212H44" stroke="#e8d23a" stroke-width="4.5" stroke-dasharray="5 5"/>
  <text x="50" y="216" fill="#14213a">green and yellow: earth (E)</text>

  <!-- the circuit -->
  <text x="268" y="14" text-anchor="middle" fill="#14213a" font-weight="800" font-size="13">The circuit</text>
  <g fill="none" stroke="#14213a" stroke-width="1.8">
    <!-- live wire: supply, switch, fuse, heater; neutral wire back -->
    <path d="M196 90V50H216M240 50H318V82M318 118V150H196V110" />
    <path d="M218 50L240 50"/>
    <circle cx="196" cy="100" r="10" fill="#ffffff"/>
    <circle cx="218" cy="50" r="2.4" fill="#ffffff"/>
    <circle cx="240" cy="50" r="2.4" fill="#ffffff"/>
    <rect x="254" y="45" width="26" height="10" fill="#ffffff"/>
    <path d="M254 50H280" stroke-width="1.2"/>
    <rect x="311" y="82" width="14" height="36" fill="#ffffff"/>
    <!-- the metal case -->
    <rect x="262" y="68" width="76" height="64" stroke="#6b7280" stroke-dasharray="5 4" stroke-width="1.4"/>
    <!-- the earth wire and the earth symbol -->
    <path d="M330 132V160M320 160H340M324 165H336M327.5 170H332.5" stroke="#3a9a4a"/>
  </g>
  <text x="196" y="104" text-anchor="middle" fill="#14213a" font-weight="800">~</text>
  <text x="210" y="104" fill="#14213a" font-size="10">230 V</text>
  <text x="199" y="44" fill="#7a4a2a" font-weight="800">L</text>
  <text x="199" y="164" fill="#2b62b8" font-weight="800">N</text>
  <text x="229" y="41" text-anchor="middle" fill="#14213a" font-size="10">switch</text>
  <text x="267" y="40" text-anchor="middle" fill="#14213a" font-size="10">fuse</text>
  <text x="306" y="104" text-anchor="end" fill="#14213a" font-size="10">heater</text>
  <text x="266" y="79" fill="#6b7280" font-size="9">metal case</text>
  <text x="316" y="166" text-anchor="end" fill="#3a9a4a" font-size="10" font-weight="700">earth wire</text>
  <text x="268" y="192" text-anchor="middle" fill="#14213a" font-weight="700">I = P ÷ V = 2000 ÷ 230 = 8.7 A</text>
  <text x="268" y="206" text-anchor="middle" fill="#14213a">so the 10 A fuse is fitted</text>

  <text x="12" y="238" fill="#14213a" font-size="10.5">If the live wire touches the metal case, a large current flows</text>
  <text x="12" y="251" fill="#14213a" font-size="10.5">through the earth wire and melts the fuse.</text>
</svg>
`,"../stations/diagrams/power-radiation.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="rd-t rd-d" font-family="inherit" font-size="11">
  <title id="rd-t">What stops alpha, beta and gamma radiation, and a decay curve</title>
  <desc id="rd-d">Top: three kinds of radiation travel from a source towards a sheet of paper, 5 millimetres of aluminium and 5 centimetres of lead. Alpha is stopped by the paper. Beta passes through the paper and is stopped by the aluminium. Gamma passes through the paper and the aluminium and is reduced, but not stopped, by the lead. Bottom: a decay curve. The corrected count rate falls from 800 to 400, 200 and 100 counts per minute at 0, 30, 60 and 90 seconds, so the half-life is 30 seconds.</desc>

  <!-- what stops each kind -->
  <text x="12" y="14" fill="#14213a" font-weight="800" font-size="13">What stops each kind</text>
  <rect x="150" y="22" width="5" height="78" fill="#f3ecd8" stroke="#14213a" stroke-width="1"/>
  <rect x="214" y="22" width="12" height="78" fill="#b4bec8" stroke="#14213a" stroke-width="1"/>
  <rect x="286" y="22" width="34" height="78" fill="#555060" stroke="#14213a" stroke-width="1"/>
  <text x="152" y="111" text-anchor="middle" fill="#14213a" font-size="10">paper</text>
  <text x="220" y="111" text-anchor="middle" fill="#14213a" font-size="10">aluminium, 5 mm</text>
  <text x="303" y="111" text-anchor="middle" fill="#14213a" font-size="10">lead, 5 cm</text>
  <g fill="none" stroke-width="2.4">
    <path d="M70 36H147" stroke="#d9534f"/>
    <path d="M141 32L148 36L141 40" stroke="#d9534f"/>
    <path d="M70 61H211" stroke="#3b7dd8"/>
    <path d="M205 57L212 61L205 65" stroke="#3b7dd8"/>
    <path d="M70 86H284" stroke="#b9820f"/>
    <path d="M286 86H346" stroke="#b9820f" stroke-width="1.2" stroke-dasharray="4 3"/>
    <path d="M340 83L347 86L340 89" stroke="#b9820f" stroke-width="1.2"/>
  </g>
  <text x="12" y="40" fill="#d9534f" font-weight="800">alpha</text>
  <text x="12" y="65" fill="#3b7dd8" font-weight="800">beta</text>
  <text x="12" y="90" fill="#b9820f" font-weight="800">gamma</text>
  <text x="12" y="126" fill="#14213a" font-size="9.6">Ionising effect: alpha strongest, gamma weakest. Penetrating power: the opposite.</text>

  <!-- the decay curve -->
  <text x="12" y="148" fill="#14213a" font-weight="800" font-size="13">Half-life: the time for the count rate to halve</text>
  <g fill="none" stroke="#c9cdd6" stroke-width="1">
    <path d="M60 164H300M60 184H300M60 204H300M60 224H300"/>
    <path d="M120 164V244M180 164V244M240 164V244M300 164V244"/>
  </g>
  <path d="M60 160V244H306" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <!-- 800 x 0.5^(t/30): 1 count per minute is 0.1 px, 1 s is 2 px -->
  <path d="M60 164L70 172.7L80 180.5L90 187.4L100 193.6L110 199.1L120 204L130 208.4L140 212.3L150 215.7L160 218.8L170 221.6L180 224L190 226.2L200 228.1L210 229.9L220 231.4L230 232.8L240 234L250 235.1L260 236.1L270 236.9L280 237.7L290 238.4L300 239" fill="none" stroke="#8a5fc9" stroke-width="2.2"/>
  <g fill="none" stroke="#d94f43" stroke-width="1.2" stroke-dasharray="3 3">
    <path d="M60 204H120V244"/>
    <path d="M60 224H180V244"/>
    <path d="M60 234H240V244"/>
  </g>
  <g fill="#14213a" font-size="10" text-anchor="end">
    <text x="56" y="167">800</text>
    <text x="56" y="207">400</text>
    <text x="56" y="227">200</text>
    <text x="56" y="238">100</text>
    <text x="56" y="248">0</text>
  </g>
  <g fill="#14213a" font-size="10" text-anchor="middle">
    <text x="60" y="256">0</text>
    <text x="120" y="256">30</text>
    <text x="180" y="256">60</text>
    <text x="240" y="256">90</text>
    <text x="300" y="256">120</text>
  </g>
  <text x="352" y="256" text-anchor="end" fill="#14213a" font-size="10">time / s</text>
  <text x="312" y="176" fill="#14213a" font-size="10">count rate</text>
  <text x="312" y="188" fill="#14213a" font-size="10">(corrected)</text>
  <text x="312" y="200" fill="#14213a" font-size="10">per min</text>
</svg>
`,"../stations/diagrams/power-static-dome.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" role="img" aria-labelledby="dome-t dome-d" font-family="inherit" font-size="12.5">
  <title id="dome-t">A dome generator, a foil ball and an earthed ball</title>
  <desc id="dome-d">A belt runs over a roller and carries electrons up to a metal dome, so the dome is negatively charged. The hairs of a model head on the dome are all negative and stand apart. A foil ball that has touched the dome is negative too and is pushed away. An earthed metal ball near the dome lets the extra electrons jump to it as a spark and flow to earth.</desc>
  <defs>
    <marker id="dome-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f6fd6"/></marker>
    <marker id="dome-f" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- base, roller and belt -->
  <rect x="120" y="212" width="120" height="14" rx="3" fill="#b9b4a8"/>
  <rect x="166" y="120" width="7" height="82" fill="#30343a"/>
  <rect x="187" y="120" width="7" height="82" fill="#30343a"/>
  <circle cx="180" cy="198" r="14" fill="#6c737c" stroke="#14213a" stroke-width="1.4"/>
  <path d="M180 198H212" stroke="#14213a" stroke-width="3"/>
  <circle cx="214" cy="198" r="5" fill="#e2a51f" stroke="#14213a" stroke-width="1.2"/>
  <text x="222" y="216" fill="#14213a" font-weight="700">crank</text>
  <!-- electrons going up the belt -->
  <g fill="#2f6fd6" font-weight="800" font-size="14" text-anchor="middle">
    <text x="204" y="186">−</text><text x="204" y="166">−</text><text x="204" y="146">−</text>
  </g>
  <path d="M214 184V140" stroke="#2f6fd6" stroke-width="1.8" marker-end="url(#dome-a)"/>
  <text x="220" y="158" fill="#2f6fd6" font-weight="700">electrons</text>
  <text x="220" y="172" fill="#2f6fd6" font-weight="700">carried up</text>

  <!-- dome with its extra electrons -->
  <circle cx="180" cy="98" r="40" fill="#d3d9de" stroke="#14213a" stroke-width="1.6"/>
  <g fill="#2f6fd6" font-weight="800" font-size="15" text-anchor="middle">
    <text x="160" y="88">−</text><text x="180" y="80">−</text><text x="200" y="88">−</text><text x="156" y="108">−</text><text x="180" y="104">−</text><text x="204" y="108">−</text><text x="168" y="124">−</text><text x="192" y="124">−</text>
  </g>
  <!-- model head and hair -->
  <circle cx="180" cy="44" r="15" fill="#d8d0c2" stroke="#14213a" stroke-width="1.4"/>
  <g stroke="#2b2118" stroke-width="2" stroke-linecap="round">
    <path d="M180 29V8"/><path d="M172 31L162 12"/><path d="M188 31L198 12"/><path d="M167 37L149 26"/><path d="M193 37L211 26"/><path d="M165 46L145 46"/><path d="M195 46L215 46"/>
  </g>
  <text x="138" y="14" text-anchor="end" fill="#14213a" font-weight="700">every hair negative:</text>
  <text x="138" y="28" text-anchor="end" fill="#14213a" font-weight="700">like charges repel</text>

  <!-- foil ball pushed away -->
  <path d="M262 20L290 96" stroke="#5b6577" stroke-width="1.3"/>
  <path d="M250 20H276" stroke="#14213a" stroke-width="3"/>
  <circle cx="290" cy="100" r="9" fill="#e6e9ec" stroke="#14213a" stroke-width="1.4"/>
  <text x="290" y="105" text-anchor="middle" fill="#2f6fd6" font-weight="800" font-size="14">−</text>
  <path d="M304 100H332" stroke="#0b6f8c" stroke-width="2.2" marker-end="url(#dome-f)"/>
  <text x="290" y="126" text-anchor="middle" fill="#14213a" font-weight="700">foil ball: negative,</text>
  <text x="290" y="140" text-anchor="middle" fill="#14213a" font-weight="700">pushed away</text>

  <!-- earthed ball and spark -->
  <circle cx="92" cy="98" r="12" fill="#c9ced4" stroke="#14213a" stroke-width="1.4"/>
  <path d="M104 98L112 92L118 104L126 94L132 102L140 98" fill="none" stroke="#e08a00" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M80 98H52V186" fill="none" stroke="#14213a" stroke-width="1.8"/>
  <path d="M36 186H68M42 194H62M48 202H56" stroke="#14213a" stroke-width="2"/>
  <path d="M44 120V170" stroke="#2f6fd6" stroke-width="1.8" marker-end="url(#dome-a)"/>
  <text x="8" y="112" fill="#2f6fd6" font-weight="700">electrons</text>
  <text x="8" y="218" fill="#14213a" font-weight="700">earth</text>
  <text x="92" y="74" text-anchor="middle" fill="#14213a" font-weight="700">earthed ball</text>
  <text x="122" y="122" text-anchor="middle" fill="#b36b00" font-weight="700">spark</text>
  <text x="180" y="244" text-anchor="middle" fill="#14213a" font-weight="700">The dome gains electrons, so it is negatively charged</text>
</svg>
`,"../stations/diagrams/power-transformer.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 306" role="img" aria-labelledby="tf-t tf-d" font-family="inherit" font-size="12">
  <title id="tf-t">A transformer, and a power line at low and at high voltage</title>
  <desc id="tf-d">Top: a soft-iron core with a primary coil of 200 turns on 12 volts a.c. and a secondary coil of 400 turns giving 24 volts. Bottom: 2000 watts sent along a line of resistance 10 ohms. At 200 volts the current is 10 amperes and 1000 watts is lost as heat. Stepped up to 2000 volts the current is 1.0 ampere and only 10 watts is lost.</desc>

  <!-- transformer -->
  <text x="180" y="13" text-anchor="middle" fill="#4a4f58" font-weight="700">soft-iron core</text>
  <g transform="translate(0 12)">
    <rect x="118" y="20" width="124" height="84" rx="4" fill="none" stroke="#4a4f58" stroke-width="13"/>
    <g stroke="#c9773a" stroke-width="3" fill="none">
      <path d="M106 38h24M106 46h24M106 54h24M106 62h24M106 70h24M106 78h24M106 86h24"/>
      <path d="M230 30h24M230 35h24M230 40h24M230 45h24M230 50h24M230 55h24M230 60h24M230 65h24M230 70h24M230 75h24M230 80h24M230 85h24M230 90h24M230 95h24"/>
    </g>
    <text x="98" y="52" text-anchor="end" fill="#14213a" font-weight="700">primary</text>
    <text x="98" y="67" text-anchor="end" fill="#14213a">200 turns</text>
    <text x="98" y="82" text-anchor="end" fill="#14213a">12 V a.c.</text>
    <text x="262" y="52" fill="#14213a" font-weight="700">secondary</text>
    <text x="262" y="67" fill="#14213a">400 turns</text>
    <text x="262" y="82" fill="#14213a">24 V a.c.</text>
    <text x="180" y="60" text-anchor="middle" fill="#7d3fc0" font-weight="700">changing</text>
    <text x="180" y="74" text-anchor="middle" fill="#7d3fc0" font-weight="700">magnetic field in the core</text>
  </g>
  <text x="100" y="142" text-anchor="middle" fill="#14213a" font-weight="800" font-size="13">Vp ÷ Vs = Np ÷ Ns</text>
  <text x="262" y="142" text-anchor="middle" fill="#14213a" font-weight="800" font-size="13">Vp × Ip = Vs × Is</text>

  <g transform="translate(0 14)">
  <!-- the line, straight from the generator -->
  <text x="12" y="158" fill="#14213a" font-weight="800">2000 W sent along a 10 Ω line</text>
  <rect x="12" y="170" width="52" height="30" rx="3" fill="#9a5a48"/>
  <text x="38" y="189" text-anchor="middle" fill="#fff" font-weight="700" font-size="10.5">station</text>
  <path d="M64 185H296" stroke="#e0651f" stroke-width="5"/>
  <rect x="296" y="170" width="52" height="30" rx="3" fill="#6f9a58"/>
  <text x="322" y="189" text-anchor="middle" fill="#fff" font-weight="700" font-size="10.5">town</text>
  <text x="180" y="177" text-anchor="middle" fill="#14213a">200 V, 10 A</text>
  <text x="180" y="204" text-anchor="middle" fill="#b0431a" font-weight="700">10² × 10 = 1000 W lost as heat</text>

  <!-- the line with a transformer at each end -->
  <rect x="12" y="232" width="52" height="30" rx="3" fill="#9a5a48"/>
  <text x="38" y="251" text-anchor="middle" fill="#fff" font-weight="700" font-size="10.5">station</text>
  <rect x="70" y="234" width="30" height="26" rx="3" fill="#2b62b8"/>
  <text x="85" y="251" text-anchor="middle" fill="#fff" font-weight="700" font-size="9.5">1:10</text>
  <path d="M100 247H260" stroke="#3a3a3a" stroke-width="2.5"/>
  <rect x="260" y="234" width="30" height="26" rx="3" fill="#2b62b8"/>
  <text x="275" y="251" text-anchor="middle" fill="#fff" font-weight="700" font-size="9.5">10:1</text>
  <rect x="296" y="232" width="52" height="30" rx="3" fill="#6f9a58"/>
  <text x="322" y="251" text-anchor="middle" fill="#fff" font-weight="700" font-size="10.5">town</text>
  <text x="180" y="239" text-anchor="middle" fill="#14213a">2000 V, 1.0 A</text>
  <text x="180" y="266" text-anchor="middle" fill="#1e8a4c" font-weight="700">1.0² × 10 = 10 W lost as heat</text>
  <text x="180" y="284" text-anchor="middle" fill="#14213a">Power lost as heat in the cables = I²R</text>
  </g>
</svg>
`,"../stations/diagrams/power-wind-turbine.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 274" role="img" aria-labelledby="wind-t wind-d" font-family="inherit" font-size="12.5">
  <title id="wind-t">Wind passing through a turbine, and the share of its power that is caught</title>
  <desc id="wind-d">Seen from the side: wind blows from the left through the circle that the blades sweep. Behind the turbine the air still moves, but more slowly. Below, three bars: the power in the wind is 100 per cent, the most that any turbine can catch is 59 per cent, and this turbine catches 40 per cent.</desc>
  <path d="M22 52H103" stroke="#1f6fe0" stroke-width="2.6"/><path d="M112 52l-11-5v10z" fill="#1f6fe0"/>
  <path d="M22 82H103" stroke="#1f6fe0" stroke-width="2.6"/><path d="M112 82l-11-5v10z" fill="#1f6fe0"/>
  <path d="M22 112H103" stroke="#1f6fe0" stroke-width="2.6"/><path d="M112 112l-11-5v10z" fill="#1f6fe0"/>
  <path d="M232 52H279" stroke="#7a9cc8" stroke-width="2.6"/><path d="M288 52l-11-5v10z" fill="#7a9cc8"/>
  <path d="M232 82H279" stroke="#7a9cc8" stroke-width="2.6"/><path d="M288 82l-11-5v10z" fill="#7a9cc8"/>
  <path d="M232 112H279" stroke="#7a9cc8" stroke-width="2.6"/><path d="M288 112l-11-5v10z" fill="#7a9cc8"/>
  <ellipse cx="160" cy="82" rx="16" ry="52" fill="#dff1f8" stroke="#14213a" stroke-width="1.4" stroke-dasharray="5 4"/>
  <path d="M184 88V168" stroke="#5b6675" stroke-width="7"/><rect x="166" y="74" width="42" height="16" rx="7" fill="#c9d0d8" stroke="#14213a" stroke-width="1.4"/><path d="M166 74l-10 8 10 8z" fill="#c0241b"/>
  <path d="M160 80C154 66 155 44 160 30C164 44 165 66 161 80Z" fill="#fff" stroke="#14213a" stroke-width="1.4"/><path d="M160 84C154 98 155 120 160 134C164 120 165 98 161 84Z" fill="#fff" stroke="#14213a" stroke-width="1.4"/>
  <path d="M136 168H236" stroke="#5b6675" stroke-width="2"/>
  <rect x="16" y="186" width="348" height="22" fill="#eef1f5"/><rect x="16" y="186" width="348.0" height="22" fill="#1f6fe0"/>
  <text x="24" y="201.5" fill="#fff" font-weight="700">power in the wind: 100 %</text>
  <rect x="16" y="214" width="348" height="22" fill="#eef1f5"/><rect x="16" y="214" width="206.4" height="22" fill="#e0a526"/>
  <text x="24" y="229.5" fill="#14213a" font-weight="700">most that can be caught: 59 %</text>
  <rect x="16" y="242" width="348" height="22" fill="#eef1f5"/><rect x="16" y="242" width="139.2" height="22" fill="#1f8a4c"/>
  <text x="163.2" y="257.5" fill="#14213a" font-weight="700">this turbine: 40 %</text>
  <text x="66" y="36" text-anchor="middle" fill="#1f5fae" font-weight="700">wind, speed v</text>
  <text x="302" y="78" fill="#14213a">slower air</text><text x="302" y="94" fill="#14213a">behind</text>
  <text x="150" y="20" text-anchor="middle" fill="#14213a">area A swept by the blades</text>
  <text x="372" y="160" text-anchor="end" fill="#14213a" font-weight="700">P = ½ρAv³</text>
</svg>
`,"../stations/diagrams/rocket-exhaust.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ex-t ex-d" font-family="inherit" font-size="13">
  <title id="ex-t">The pair of forces between a rocket and its exhaust gas</title>
  <desc id="ex-d">A rocket in space with exhaust gas leaving its engine. An arrow on the gas points backwards: the force of the rocket on the gas. An arrow of the same length on the rocket points forwards: the force of the gas on the rocket. The two forces are equal in size, opposite in direction and act on different bodies. The pair acts between the rocket and its gas, so no air is needed.</desc>
  <defs>
    <marker id="ex-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="ex-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
  </defs>

  <text x="180" y="18" text-anchor="middle" fill="#14213a" font-weight="700">In space: no air to push against</text>

  <!-- exhaust gas, leaving backwards (to the left) -->
  <g fill="#c9cfd8">
    <circle cx="128" cy="92" r="7"/><circle cx="112" cy="84" r="8"/><circle cx="110" cy="100" r="8"/><circle cx="92" cy="92" r="10"/>
    <circle cx="74" cy="82" r="9"/><circle cx="72" cy="102" r="9"/><circle cx="54" cy="92" r="11"/><circle cx="36" cy="84" r="8"/><circle cx="34" cy="102" r="8"/>
  </g>
  <!-- the rocket, pointing to the right -->
  <path d="M140 80H232L262 92L232 104H140z" fill="#f2f2ee" stroke="#14213a" stroke-width="1.6"/>
  <path d="M232 80L262 92L232 104z" fill="#c2512f" stroke="#14213a" stroke-width="1.6"/>
  <path d="M140 84L130 80V104L140 100z" fill="#5b6577" stroke="#14213a" stroke-width="1.4"/>
  <path d="M150 80L140 66H162L170 80zM150 104L140 118H162L170 104z" fill="#c2512f" stroke="#14213a" stroke-width="1.4"/>
  <text x="190" y="96" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">rocket</text>
  <text x="62" y="126" text-anchor="middle" fill="#5b6577" font-size="12" font-weight="700">exhaust gas</text>

  <!-- the pair: equal lengths, opposite directions, one on each body -->
  <path d="M200 60H288" fill="none" stroke="#0b6f8c" stroke-width="3" marker-end="url(#ex-a)"/>
  <text x="246" y="38" text-anchor="middle" fill="#0b6f8c" font-size="12" font-weight="700">Force of the gas</text>
  <text x="246" y="52" text-anchor="middle" fill="#0b6f8c" font-size="12" font-weight="700">on the rocket</text>
  <path d="M118 60H30" fill="none" stroke="#b5451b" stroke-width="3" marker-end="url(#ex-b)"/>
  <text x="76" y="38" text-anchor="middle" fill="#b5451b" font-size="12" font-weight="700">Force of the rocket</text>
  <text x="76" y="52" text-anchor="middle" fill="#b5451b" font-size="12" font-weight="700">on the gas</text>

  <rect x="24" y="142" width="312" height="72" rx="10" fill="#f4efe4"/>
  <text x="180" y="162" text-anchor="middle" fill="#14213a" font-weight="700">An action-reaction pair</text>
  <text x="180" y="180" text-anchor="middle" fill="#14213a" font-size="12">equal in size, opposite in direction,</text>
  <text x="180" y="196" text-anchor="middle" fill="#14213a" font-size="12">acting on different bodies: the gas and the rocket</text>

  <text x="180" y="240" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">The pair is between the rocket and its gas:</text>
  <text x="180" y="255" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">no air is needed.</text>
</svg>
`,"../stations/diagrams/rocket-fuel-tanks.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="ft-t ft-d" font-family="inherit" font-size="13">
  <title id="ft-t">Energy level diagram for hydrogen burning, and hydrogen as a gas and as a liquid</title>
  <desc id="ft-d">An energy level diagram. The reactants, 2 H2 and O2, are at the starting level. Breaking the H–H and O=O bonds takes in 1368 kilojoules, up to the level of the separate atoms. Making the four O–H bonds of two water molecules gives out 1852 kilojoules, down to the level of the products, which is 484 kilojoules below the reactants: the reaction is exothermic. Beside it, two boxes of particles: far apart in hydrogen gas, close together in liquid hydrogen at minus 253 degrees Celsius, which takes up about 800 times less room.</desc>
  <defs>
    <marker id="ft-u" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
    <marker id="ft-d2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="ft-k" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>

  <!-- energy level diagram: 1 kJ = 0.09 units; reactants at y = 150 -->
  <path d="M22 236V16" fill="none" stroke="#14213a" stroke-width="1.6" marker-end="url(#ft-k)"/>
  <text x="14" y="130" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700" transform="rotate(-90 14 130)">Energy</text>

  <path d="M34 150H102" stroke="#14213a" stroke-width="2.4"/>
  <text x="68" y="166" text-anchor="middle" fill="#14213a" font-weight="700">2H₂ + O₂</text>
  <path d="M102 150H222" stroke="#8a93a3" stroke-width="1" stroke-dasharray="4 3"/>

  <path d="M100 27H164" stroke="#14213a" stroke-width="2.4"/>
  <text x="132" y="20" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">4H + 2O (atoms)</text>

  <path d="M160 194H222" stroke="#14213a" stroke-width="2.4"/>
  <text x="191" y="210" text-anchor="middle" fill="#14213a" font-weight="700">2H₂O</text>

  <path d="M94 148V33" fill="none" stroke="#b5451b" stroke-width="2.4" marker-end="url(#ft-u)"/>
  <text x="28" y="84" fill="#b5451b" font-size="12" font-weight="700">bonds</text>
  <text x="28" y="98" fill="#b5451b" font-size="12" font-weight="700">broken</text>
  <text x="28" y="112" fill="#b5451b" font-size="12" font-weight="700">+1368 kJ</text>

  <path d="M174 29V188" fill="none" stroke="#0b6f8c" stroke-width="2.4" marker-end="url(#ft-d2)"/>
  <text x="182" y="84" fill="#0b6f8c" font-size="12" font-weight="700">bonds</text>
  <text x="182" y="98" fill="#0b6f8c" font-size="12" font-weight="700">made</text>
  <text x="182" y="112" fill="#0b6f8c" font-size="12" font-weight="700">−1852 kJ</text>

  <path d="M214 152V188" fill="none" stroke="#14213a" stroke-width="1.8" marker-end="url(#ft-k)"/>
  <text x="138" y="232" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">Overall: 484 kJ given out</text>
  <text x="138" y="247" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">(exothermic)</text>

  <!-- gas and liquid -->
  <rect x="256" y="22" width="84" height="84" rx="6" fill="#eef5f8" stroke="#14213a" stroke-width="1.4"/>
  <g fill="#5b6577">
    <circle cx="270" cy="38" r="3"/><circle cx="312" cy="34" r="3"/><circle cx="328" cy="58" r="3"/><circle cx="290" cy="60" r="3"/>
    <circle cx="266" cy="76" r="3"/><circle cx="304" cy="88" r="3"/><circle cx="330" cy="94" r="3"/><circle cx="282" cy="96" r="3"/>
  </g>
  <text x="298" y="121" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">Gas: far apart</text>

  <rect x="256" y="134" width="84" height="84" rx="6" fill="#eef5f8" stroke="#14213a" stroke-width="1.4"/>
  <g fill="#0b6f8c">
    <!-- a liquid: close together, touching, in no regular arrangement -->
    <circle cx="263" cy="213" r="3"/><circle cx="270.5" cy="212" r="3"/><circle cx="277" cy="214" r="3"/><circle cx="284.5" cy="212.5" r="3"/>
    <circle cx="291" cy="213.5" r="3"/><circle cx="267" cy="206" r="3"/><circle cx="275" cy="207.5" r="3"/><circle cx="282" cy="205.5" r="3"/>
  </g>
  <text x="298" y="232" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">Liquid at −253 °C</text>
  <text x="298" y="247" text-anchor="middle" fill="#0b6f8c" font-size="12" font-weight="700">about 1/800 the room</text>
</svg>
`,"../stations/diagrams/rocket-gravity.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360" role="img" aria-labelledby="rggra-title rggra-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="rggra-title">Gravity in space</title>
  <desc id="rggra-desc">Above, a scale of distances from the centre of the Earth. The arrow for the field strength is 9.8 newtons per kilogram long at one Earth radius, a quarter of that at two radii and one ninth at three. Below, a satellite on a circle round the Earth. Without gravity it would go straight on. It falls towards the Earth all the time, and the ground curves away just as fast.</desc>
  <text x="4" y="14" font-weight="700">The further out, the weaker the field</text>
  <clipPath id="rg-c"><rect x="0" y="24" width="360" height="104"/></clipPath><g clip-path="url(#rg-c)">
  <circle cx="0" cy="76" r="100" fill="#9cc7e8" stroke="#0b6f8c" stroke-width="1.5"/>
  </g>
  <text x="10" y="54" font-weight="700">Earth</text>
  <text x="8" y="95">centre</text>
  <circle cx="0" cy="76" r="4" fill="#14213a"/>
  <path d="M0 76 L356 76" fill="none" stroke="#5b6577" stroke-width="1" stroke-dasharray="3 4"/>
  <circle cx="100" cy="76" r="4.5" fill="#b5451b"/>
  <path d="M100 76 L11.8 76" fill="none" stroke="#b5451b" stroke-width="3"/><path d="M3.8 76 L11.8 71.6 L11.8 80.4 z" fill="#b5451b"/>
  <text x="108" y="58" fill="#b5451b" font-weight="700">9.8 N/kg</text>
  <text x="108" y="100">1 radius</text>
  <circle cx="200" cy="76" r="4.5" fill="#b5451b"/>
  <path d="M200 76 L183.9 76" fill="none" stroke="#b5451b" stroke-width="3"/><path d="M175.9 76 L183.9 71.6 L183.9 80.4 z" fill="#b5451b"/>
  <text x="200" y="58" fill="#b5451b" font-weight="700" text-anchor="middle">2.5 N/kg</text>
  <text x="200" y="100" text-anchor="middle">2 radii: ¼</text>
  <circle cx="300" cy="76" r="4.5" fill="#b5451b"/>
  <path d="M300 76 L295.3 76" fill="none" stroke="#b5451b" stroke-width="3"/><path d="M289.3 76 L295.3 72.7 L295.3 79.3 z" fill="#b5451b"/>
  <text x="300" y="58" fill="#b5451b" font-weight="700" text-anchor="middle">1.1 N/kg</text>
  <text x="300" y="100" text-anchor="middle">3 radii: ¹⁄₉</text>
  <text x="4" y="148" font-weight="700">Falling round the Earth</text>
  <circle cx="118" cy="262" r="62" fill="#9cc7e8" stroke="#0b6f8c" stroke-width="1.5"/>
  <text x="118" y="266" font-weight="700" text-anchor="middle">Earth</text>
  <circle cx="118" cy="262" r="88" fill="none" stroke="#1565c0" stroke-width="2" stroke-dasharray="5 4"/>
  <path d="M118 174 L202 174" fill="none" stroke="#5b6577" stroke-width="1.8"/><path d="M210 174 L202 178.4 L202 169.6 z" fill="#5b6577"/>
  <path d="M176.9 176 L176.9 185.6" fill="none" stroke="#b5451b" stroke-width="2.4"/><path d="M176.9 193.6 L172.5 185.6 L181.3 185.6 z" fill="#b5451b"/>
  <path d="M118 174 L118 200" fill="none" stroke="#b5451b" stroke-width="2.4"/><path d="M118 208 L113.6 200 L122.4 200 z" fill="#b5451b"/>
  <circle cx="118" cy="174" r="6" fill="#d9a531" stroke="#14213a" stroke-width="1.2"/>
  <circle cx="176.9" cy="196.6" r="6" fill="#d9a531" stroke="#14213a" stroke-width="1.2"/>
  <text x="216" y="178">without gravity it</text>
  <text x="216" y="192">would go straight on</text>
  <text x="216" y="220" fill="#b5451b" font-weight="700">it falls all the time,</text>
  <text x="216" y="234">you and the capsule too,</text>
  <text x="216" y="248">so you float</text>
  <text x="216" y="278" fill="#1565c0" font-weight="700">and the ground curves</text>
  <text x="216" y="292">away just as fast:</text>
  <text x="216" y="306">that is an orbit</text>
</svg>
`,"../stations/diagrams/rocket-heat-shield.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="hs-t hs-d" font-family="inherit" font-size="13">
  <title id="hs-t">A poor thermal conductor keeps the cabin cool</title>
  <desc id="hs-d">Two tests side by side. In each, a hot block at 600 degrees Celsius touches one face of a tile and the cabin wall touches the other face. Through the copper tile, a good thermal conductor, energy is conducted quickly and the cabin wall reaches 600 degrees Celsius in 15 seconds. Through the ceramic fibre tile, a poor thermal conductor, very little energy is conducted and the cabin wall stays at about 31 degrees Celsius.</desc>
  <defs>
    <marker id="hs-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
  </defs>

  <!-- copper -->
  <text x="90" y="18" text-anchor="middle" fill="#14213a" font-weight="700">Copper tile</text>
  <text x="90" y="34" text-anchor="middle" fill="#14213a" font-size="12">good thermal conductor</text>
  <rect x="18" y="62" width="44" height="86" rx="3" fill="#e2561c"/>
  <text x="40" y="100" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">hot</text>
  <text x="40" y="114" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">block</text>
  <rect x="62" y="62" width="40" height="86" fill="#c0703a" stroke="#14213a" stroke-width="1.4"/>
  <rect x="102" y="62" width="10" height="86" fill="#e2561c" stroke="#14213a" stroke-width="1.4"/>
  <rect x="112" y="56" width="50" height="98" rx="4" fill="#fbe3d6" stroke="#14213a" stroke-width="1.4"/>
  <text x="137" y="109" text-anchor="middle" fill="#14213a" font-size="11">cabin</text>
  <g stroke="#b5451b" stroke-width="5" marker-end="url(#hs-a)">
    <path d="M66 82H96"/><path d="M66 105H96"/><path d="M66 128H96"/>
  </g>
  <text x="40" y="166" text-anchor="middle" fill="#b5451b" font-weight="700">600 °C</text>
  <text x="130" y="172" text-anchor="middle" fill="#b5451b" font-weight="700">wall 600 °C</text>
  <text x="90" y="194" text-anchor="middle" fill="#14213a" font-size="12">energy is conducted</text>
  <text x="90" y="209" text-anchor="middle" fill="#14213a" font-size="12">through quickly</text>

  <!-- ceramic fibre tile -->
  <text x="270" y="18" text-anchor="middle" fill="#14213a" font-weight="700">Ceramic fibre tile</text>
  <text x="270" y="34" text-anchor="middle" fill="#14213a" font-size="12">poor thermal conductor</text>
  <rect x="198" y="62" width="44" height="86" rx="3" fill="#e2561c"/>
  <text x="220" y="100" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">hot</text>
  <text x="220" y="114" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">block</text>
  <rect x="242" y="62" width="40" height="86" fill="#f4f1e8" stroke="#14213a" stroke-width="1.4"/>
  <rect x="282" y="62" width="10" height="86" fill="#cfd8e3" stroke="#14213a" stroke-width="1.4"/>
  <rect x="292" y="56" width="50" height="98" rx="4" fill="#e6f0f8" stroke="#14213a" stroke-width="1.4"/>
  <text x="317" y="109" text-anchor="middle" fill="#14213a" font-size="11">cabin</text>
  <path d="M248 105H274" stroke="#b5451b" stroke-width="1.4" marker-end="url(#hs-a)"/>
  <text x="220" y="166" text-anchor="middle" fill="#b5451b" font-weight="700">600 °C</text>
  <text x="310" y="172" text-anchor="middle" fill="#0b6f8c" font-weight="700">wall 31 °C</text>
  <text x="270" y="194" text-anchor="middle" fill="#14213a" font-size="12">very little energy</text>
  <text x="270" y="209" text-anchor="middle" fill="#14213a" font-size="12">is conducted through</text>

  <text x="180" y="238" text-anchor="middle" fill="#14213a" font-size="12">Same size of tile, same hot block, 15 s of heating.</text>
  <text x="180" y="254" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">The heat shield is a poor thermal conductor.</text>
</svg>
`,"../stations/diagrams/rocket-lift-off.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="lo-t lo-d" font-family="inherit" font-size="13">
  <title id="lo-t">Forces on a rocket at lift-off, and its acceleration against time</title>
  <desc id="lo-d">A rocket of mass 500 000 kg. Its thrust of 7 500 000 N acts upwards and its weight of 5 000 000 N acts downwards, so the resultant force is 2 500 000 N upwards and the acceleration is 5 metres per second squared. A graph of acceleration against time starts at 5 metres per second squared and curves upwards as the fuel burns and the mass falls.</desc>
  <defs>
    <marker id="lo-up" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
    <marker id="lo-w" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
    <marker id="lo-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="lo-ax" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5b6577"/></marker>
  </defs>

  <!-- the rocket -->
  <path d="M70 44Q78 22 86 44V150H70z" fill="#f1f0ea" stroke="#14213a" stroke-width="1.6"/>
  <path d="M70 128L60 152H70zM86 128L96 152H86z" fill="#2c3038"/>
  <path d="M72 150H84L88 162H68z" fill="#5b6577"/>
  <path d="M70 112H86" stroke="#c2512f" stroke-width="4"/>
  <text x="78" y="16" text-anchor="middle" fill="#14213a" font-weight="700">mass 500 000 kg</text>
  <path d="M40 176H116" stroke="#5b6577" stroke-width="3"/>

  <!-- thrust: 90 units for 7 500 000 N -->
  <path d="M44 162V76" stroke="#0b6f8c" stroke-width="4" marker-end="url(#lo-up)"/>
  <text x="40" y="196" text-anchor="middle" fill="#0b6f8c" font-weight="700">thrust</text>
  <text x="40" y="211" text-anchor="middle" fill="#0b6f8c" font-size="12">7 500 000 N</text>
  <!-- weight: 60 units for 5 000 000 N -->
  <path d="M112 92V148" stroke="#b5451b" stroke-width="4" marker-end="url(#lo-w)"/>
  <text x="122" y="196" text-anchor="middle" fill="#b5451b" font-weight="700">weight</text>
  <text x="122" y="211" text-anchor="middle" fill="#b5451b" font-size="12">5 000 000 N</text>
  <!-- resultant: 30 units for 2 500 000 N -->
  <path d="M146 150V124" stroke="#14213a" stroke-width="4" marker-end="url(#lo-r)"/>
  <text x="150" y="108" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">resultant</text>
  <text x="150" y="92" text-anchor="middle" fill="#14213a" font-size="12">2 500 000 N</text>

  <text x="8" y="236" fill="#14213a" font-size="12">resultant force = thrust − weight</text>
  <text x="8" y="253" fill="#14213a" font-size="12" font-weight="700">a = F ÷ m = 5 m/s² at lift-off</text>

  <!-- graph of acceleration against time -->
  <path d="M214 196V40" stroke="#14213a" stroke-width="1.6" marker-end="url(#lo-ax)"/>
  <path d="M214 196H346" stroke="#14213a" stroke-width="1.6" marker-end="url(#lo-ax)"/>
  <text x="210" y="30" fill="#14213a" font-size="12">acceleration / m/s²</text>
  <text x="346" y="214" text-anchor="end" fill="#14213a" font-size="12">time / s</text>
  <text x="208" y="200" text-anchor="end" fill="#14213a" font-size="12">0</text>
  <path d="M210 156H214" stroke="#14213a" stroke-width="1.6"/>
  <text x="208" y="160" text-anchor="end" fill="#14213a" font-size="12">5</text>
  <path d="M214 156C262 146 304 118 336 60" fill="none" stroke="#1d8a4f" stroke-width="2.6"/>
  <text x="280" y="236" text-anchor="middle" fill="#14213a" font-size="12">Fuel burns, mass falls:</text>
  <text x="280" y="253" text-anchor="middle" fill="#1d8a4f" font-size="12" font-weight="700">the acceleration increases</text>
</svg>
`,"../stations/diagrams/rocket-solar-panels.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="sp-t sp-d" font-family="inherit" font-size="13">
  <title id="sp-t">Two ways to supply a spacecraft with electricity</title>
  <desc id="sp-d">Top: light rays reach a solar panel. When the panel faces the light, all eight rays land on it and it gives its greatest power. Turned 60 degrees away, only four rays land on it and it gives half the power. Bottom: a hydrogen fuel cell. Hydrogen and oxygen go in, electricity and water come out. The equation is 2 H2 plus O2 gives 2 H2O.</desc>
  <defs>
    <marker id="sp-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b8860b"/></marker>
    <marker id="sp-b" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
  </defs>

  <!-- panel facing the light -->
  <text x="88" y="16" text-anchor="middle" fill="#14213a" font-weight="700">Facing the light</text>
  <g stroke="#b8860b" stroke-width="1.6" marker-end="url(#sp-a)">
    <path d="M18 34H120"/><path d="M18 44H120"/><path d="M18 54H120"/><path d="M18 64H120"/>
    <path d="M18 74H120"/><path d="M18 84H120"/><path d="M18 94H120"/><path d="M18 104H120"/>
  </g>
  <rect x="122" y="28" width="7" height="82" fill="#1b3f92" stroke="#14213a" stroke-width="1"/>
  <text x="88" y="126" text-anchor="middle" fill="#14213a" font-size="12">8 rays land: 20 W</text>

  <!-- panel turned 60 degrees -->
  <text x="268" y="16" text-anchor="middle" fill="#14213a" font-weight="700">Turned 60° away</text>
  <g stroke="#b8860b" stroke-width="1.6" marker-end="url(#sp-a)">
    <path d="M198 54H313"/><path d="M198 64H296"/><path d="M198 74H279"/><path d="M198 84H262"/>
  </g>
  <g stroke="#b8860b" stroke-width="1.6" opacity="0.4" marker-end="url(#sp-a)">
    <path d="M198 34H346"/><path d="M198 44H346"/><path d="M198 94H346"/><path d="M198 104H346"/>
  </g>
  <g transform="rotate(60 288 69)">
    <rect x="284.500" y="28" width="7" height="82" fill="#1b3f92" stroke="#14213a" stroke-width="1"/>
  </g>
  <text x="268" y="126" text-anchor="middle" fill="#14213a" font-size="12">4 rays land: 10 W</text>

  <line x1="12" y1="140" x2="348" y2="140" stroke="#c9ced6" stroke-width="1"/>

  <!-- fuel cell -->
  <text x="180" y="158" text-anchor="middle" fill="#14213a" font-weight="700">Hydrogen fuel cell</text>
  <rect x="140" y="170" width="80" height="50" rx="5" fill="#e8eef6" stroke="#14213a" stroke-width="1.6"/>
  <text x="180" y="200" text-anchor="middle" fill="#14213a" font-size="12" font-weight="700">fuel cell</text>
  <path d="M70 182H134" stroke="#14213a" stroke-width="1.6" marker-end="url(#sp-b)"/>
  <path d="M70 208H134" stroke="#14213a" stroke-width="1.6" marker-end="url(#sp-b)"/>
  <text x="64" y="186" text-anchor="end" fill="#b02a20" font-weight="700">hydrogen</text>
  <text x="64" y="212" text-anchor="end" fill="#1f55ad" font-weight="700">oxygen</text>
  <path d="M226 182H290" stroke="#14213a" stroke-width="1.6" marker-end="url(#sp-b)"/>
  <path d="M226 208H290" stroke="#14213a" stroke-width="1.6" marker-end="url(#sp-b)"/>
  <text x="296" y="186" fill="#8a6a00" font-weight="700">electricity</text>
  <text x="296" y="212" fill="#0b6f8c" font-weight="700">water</text>
  <text x="180" y="246" text-anchor="middle" fill="#14213a" font-weight="700">2H₂ + O₂ → 2H₂O</text>
</svg>
`,"../stations/diagrams/rocket-space-radio.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="sr-t sr-d" font-family="inherit" font-size="13">
  <title id="sr-t">Sound needs a medium; radio waves do not</title>
  <desc id="sr-d">Two bell jars. In the first the jar is full of air: particles pass on the vibrations of the bell and the sound gets out. In the second the air has been pumped out: there are almost no particles, so the sound does not get out, but a radio wave from a transmitter crosses the vacuum and lights a lamp inside. Radio waves travel through a vacuum at 3 times 10 to the power 8 metres per second.</desc>
  <defs>
    <marker id="sr-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.5" markerHeight="5.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- jar with air -->
  <text x="90" y="18" text-anchor="middle" fill="#14213a" font-weight="700">Air in the jar</text>
  <path d="M40 170V80A50 50 0 0 1 140 80V170z" fill="#eef5f8" stroke="#14213a" stroke-width="1.6"/>
  <rect x="30" y="170" width="120" height="10" rx="3" fill="#5b6577"/>
  <g fill="#5b6577">
    <circle cx="56" cy="70" r="2.4"/><circle cx="78" cy="56" r="2.4"/><circle cx="104" cy="60" r="2.4"/><circle cx="124" cy="76" r="2.4"/>
    <circle cx="52" cy="104" r="2.4"/><circle cx="128" cy="108" r="2.4"/><circle cx="60" cy="140" r="2.4"/><circle cx="82" cy="154" r="2.4"/>
    <circle cx="106" cy="150" r="2.4"/><circle cx="126" cy="140" r="2.4"/><circle cx="68" cy="88" r="2.4"/><circle cx="114" cy="92" r="2.4"/>
    <circle cx="50" cy="158" r="2.4"/><circle cx="130" cy="160" r="2.4"/><circle cx="92" cy="42" r="2.4"/>
  </g>
  <circle cx="90" cy="112" r="14" fill="#c9a24a" stroke="#14213a" stroke-width="1.4"/>
  <text x="90" y="116" text-anchor="middle" fill="#14213a" font-size="11" font-weight="700">bell</text>
  <g fill="none" stroke="#b5451b" stroke-width="1.8">
    <path d="M110 96A26 26 0 0 1 110 128"/><path d="M122 86A42 42 0 0 1 122 138"/><path d="M158 78A76 76 0 0 1 158 146"/>
  </g>
  <text x="90" y="198" text-anchor="middle" fill="#b5451b" font-weight="700">Sound gets out</text>
  <text x="90" y="214" text-anchor="middle" fill="#14213a" font-size="12">particles pass on</text>
  <text x="90" y="229" text-anchor="middle" fill="#14213a" font-size="12">the vibrations</text>

  <!-- jar pumped out -->
  <text x="262" y="18" text-anchor="middle" fill="#14213a" font-weight="700">Air pumped out</text>
  <path d="M212 170V80A50 50 0 0 1 312 80V170z" fill="#f7f9fa" stroke="#14213a" stroke-width="1.6"/>
  <rect x="202" y="170" width="120" height="10" rx="3" fill="#5b6577"/>
  <circle cx="232" cy="64" r="2.4" fill="#5b6577"/>
  <circle cx="262" cy="100" r="14" fill="#c9a24a" stroke="#14213a" stroke-width="1.4"/>
  <text x="262" y="104" text-anchor="middle" fill="#14213a" font-size="11" font-weight="700">bell</text>
  <!-- lamp inside, lit -->
  <circle cx="262" cy="150" r="8" fill="#ffd24a" stroke="#14213a" stroke-width="1.4"/>
  <path d="M262 136V130M249 142L244 138M275 142L280 138" stroke="#b5451b" stroke-width="1.6"/>
  <!-- radio wave from the right -->
  <path d="M352 150C346 140 340 160 334 150S322 140 316 150S304 160 298 150S286 140 278 150" fill="none" stroke="#0b6f8c" stroke-width="2" marker-end="url(#sr-a)"/>
  <text x="338" y="134" text-anchor="middle" fill="#0b6f8c" font-size="12" font-weight="700">radio</text>
  <text x="262" y="196" text-anchor="middle" fill="#b5451b" font-size="12" font-weight="700">Sound cannot get out:</text>
  <text x="262" y="209" text-anchor="middle" fill="#b5451b" font-size="12" font-weight="700">almost a vacuum</text>
  <text x="262" y="223" text-anchor="middle" fill="#0b6f8c" font-size="12" font-weight="700">Radio waves cross it</text>
  <text x="262" y="236" text-anchor="middle" fill="#0b6f8c" font-size="12">at 3 × 10⁸ m/s</text>

  <text x="180" y="252" text-anchor="middle" fill="#14213a" font-size="12">Sound is a longitudinal wave. Radio waves are electromagnetic.</text>
</svg>
`,"../stations/diagrams/rocket-weigh-yourself.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="wy-t wy-d" font-family="inherit" font-size="13">
  <title id="wy-t">The same 5 kg mass on Earth, the Moon and Mars</title>
  <desc id="wy-d">Three panels show the same mass of 5 kilograms. On Earth, where g is 10 newtons per kilogram, its weight is 50 newtons. On the Moon, where g is 1.6 newtons per kilogram, its weight is 8 newtons. On Mars, where g is 3.7 newtons per kilogram, its weight is 18.5 newtons. The weight arrows point downwards and their lengths are in proportion. The mass stays 5 kilograms in all three.</desc>
  <defs>
    <marker id="wy-w" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3" markerHeight="3" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
  </defs>

  <text x="180" y="18" text-anchor="middle" fill="#14213a" font-weight="700">W = mg: the same mass, a different weight</text>

  <!-- Earth -->
  <rect x="10" y="30" width="108" height="182" rx="8" fill="#e6eef6" stroke="#2e6da4" stroke-width="1.6"/>
  <text x="64" y="50" text-anchor="middle" fill="#2e6da4" font-weight="800">Earth</text>
  <text x="64" y="66" text-anchor="middle" fill="#14213a" font-size="12">g = 10 N/kg</text>
  <rect x="44" y="78" width="40" height="30" rx="4" fill="#c9a24a" stroke="#14213a" stroke-width="1.4"/>
  <text x="64" y="98" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">5 kg</text>
  <!-- 1.5 units for each newton, to the tip of the arrowhead: 50 N is 75 units -->
  <path d="M64 110V182.6" stroke="#b5451b" stroke-width="4" marker-end="url(#wy-w)"/>
  <text x="64" y="206" text-anchor="middle" fill="#b5451b" font-weight="700">50 N</text>

  <!-- Moon -->
  <rect x="126" y="30" width="108" height="182" rx="8" fill="#eceef1" stroke="#6b727d" stroke-width="1.6"/>
  <text x="180" y="50" text-anchor="middle" fill="#5b6577" font-weight="800">Moon</text>
  <text x="180" y="66" text-anchor="middle" fill="#14213a" font-size="12">g = 1.6 N/kg</text>
  <rect x="160" y="78" width="40" height="30" rx="4" fill="#c9a24a" stroke="#14213a" stroke-width="1.4"/>
  <text x="180" y="98" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">5 kg</text>
  <!-- 8 N: 12 units -->
  <path d="M180 110V119.6" stroke="#b5451b" stroke-width="4" marker-end="url(#wy-w)"/>
  <text x="180" y="206" text-anchor="middle" fill="#b5451b" font-weight="700">8.0 N</text>

  <!-- Mars -->
  <rect x="242" y="30" width="108" height="182" rx="8" fill="#f6e9e3" stroke="#b4532e" stroke-width="1.6"/>
  <text x="296" y="50" text-anchor="middle" fill="#b4532e" font-weight="800">Mars</text>
  <text x="296" y="66" text-anchor="middle" fill="#14213a" font-size="12">g = 3.7 N/kg</text>
  <rect x="276" y="78" width="40" height="30" rx="4" fill="#c9a24a" stroke="#14213a" stroke-width="1.4"/>
  <text x="296" y="98" text-anchor="middle" fill="#14213a" font-weight="700" font-size="12">5 kg</text>
  <!-- 18.5 N: 27.75 units -->
  <path d="M296 110V135.35" stroke="#b5451b" stroke-width="4" marker-end="url(#wy-w)"/>
  <text x="296" y="206" text-anchor="middle" fill="#b5451b" font-weight="700">18.5 N</text>

  <text x="180" y="234" text-anchor="middle" fill="#0b6f8c" font-weight="700">Mass: 5 kg in every bay (beam balance)</text>
  <text x="180" y="252" text-anchor="middle" fill="#b5451b" font-weight="700">Weight: changes with g (newton meter)</text>
</svg>
`,"../stations/diagrams/seesaw-moments.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" role="img" aria-labelledby="ssm-t ssm-d" font-family="inherit" font-size="13">
  <title id="ssm-t">Moments about the pivot of the balanced seesaw</title>
  <desc id="ssm-d">A level beam on a pivot. On the left a 300 N crate sits 1.0 m from the pivot and gives an anticlockwise moment of 300 N m. On the right a 150 N crate sits 2.0 m from the pivot and gives a clockwise moment of 300 N m.</desc>
  <defs>
    <marker id="ssm-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="ssm-w" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
    <marker id="ssm-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- moments -->
  <g text-anchor="middle" font-weight="700">
    <text x="92" y="18" fill="#b5451b">Anticlockwise moment</text>
    <text x="92" y="35" fill="#14213a" font-weight="400">300 N × 1.0 m = 300 N m</text>
    <text x="268" y="18" fill="#0b6f8c">Clockwise moment</text>
    <text x="268" y="35" fill="#14213a" font-weight="400">150 N × 2.0 m = 300 N m</text>
  </g>
  <path d="M166 62A34 34 0 0 0 146 84" fill="none" stroke="#b5451b" stroke-width="2.5" marker-end="url(#ssm-w)"/>
  <path d="M194 62A34 34 0 0 1 214 84" fill="none" stroke="#0b6f8c" stroke-width="2.5" marker-end="url(#ssm-c)"/>

  <!-- ground, pivot and beam -->
  <path d="M14 186H346" stroke="#14213a" stroke-width="2" stroke-linecap="round"/>
  <path d="M180 132L158 186H202Z" fill="#8a94a6" stroke="#14213a" stroke-width="2" stroke-linejoin="round"/>
  <rect x="25" y="122" width="310" height="10" rx="2" fill="#d9a865" stroke="#14213a" stroke-width="2"/>
  <text x="180" y="204" text-anchor="middle" fill="#14213a">pivot</text>

  <!-- crates -->
  <rect x="95" y="76" width="46" height="46" rx="3" fill="#e08a4a" stroke="#14213a" stroke-width="2"/>
  <rect x="288" y="90" width="32" height="32" rx="3" fill="#5cc3dd" stroke="#14213a" stroke-width="2"/>

  <!-- weights -->
  <path d="M118 100V166" stroke="#b5451b" stroke-width="3" marker-end="url(#ssm-w)"/>
  <text x="110" y="162" text-anchor="end" font-weight="700" fill="#b5451b">300 N</text>
  <path d="M304 106V139" stroke="#0b6f8c" stroke-width="3" marker-end="url(#ssm-c)"/>
  <text x="312" y="162" font-weight="700" fill="#0b6f8c">150 N</text>

  <!-- distances from the pivot -->
  <g stroke="#14213a" stroke-width="1.5" fill="none">
    <path d="M118 214V236M180 214V236M304 214V236" stroke-dasharray="3 3"/>
    <path d="M122 228H176" marker-start="url(#ssm-a)" marker-end="url(#ssm-a)"/>
    <path d="M184 228H300" marker-start="url(#ssm-a)" marker-end="url(#ssm-a)"/>
  </g>
  <g text-anchor="middle" fill="#14213a" font-weight="700">
    <text x="149" y="246">1.0 m</text>
    <text x="242" y="246">2.0 m</text>
  </g>
</svg>
`,"../stations/diagrams/sky-curves.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 420" role="img" aria-labelledby="sccur-title sccur-desc" font-family="inherit" font-size="12" fill="#14213a">
  <title id="sccur-title">What the numbers do to a graph</title>
  <desc id="sccur-desc">Above, the parabola y = 0.5(x minus 5) squared plus 2. Its lowest point is at x = h = 5 and y = k = 2. With a = 2 it would be steeper. Below, the curve y = 3 sin x plus 5. It swings 3 above and 3 below the line y = 5, and one wave is 2 pi long.</desc>
  <text x="4" y="14" font-weight="700">y = a(x − h)² + k</text>
  <path d="M28 172 L28 30" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M28 172 L328 172" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="332" y="176" font-weight="700">x</text>
  <text x="24" y="25" font-weight="700">y</text>
  <path d="M63.4 38.3 L64.9 41 L66.3 43.7 L67.8 46.4 L69.3 49 L70.8 51.6 L72.2 54.2 L73.7 56.7 L75.2 59.2 L76.7 61.6 L78.2 64 L79.6 66.4 L81.1 68.8 L82.6 71.1 L84 73.3 L85.5 75.6 L87 77.8 L88.5 79.9 L90 82 L91.4 84.1 L92.9 86.2 L94.4 88.2 L95.8 90.1 L97.3 92.1 L98.8 94 L100.3 95.9 L101.8 97.7 L103.2 99.5 L104.7 101.2 L106.2 103 L107.7 104.6 L109.1 106.3 L110.6 107.9 L112.1 109.5 L113.5 111 L115 112.5 L116.5 114 L118 115.4 L119.5 116.8 L120.9 118.2 L122.4 119.5 L123.9 120.8 L125.3 122 L126.8 123.3 L128.3 124.4 L129.8 125.6 L131.2 126.7 L132.7 127.8 L134.2 128.8 L135.7 129.8 L137.2 130.7 L138.6 131.7 L140.1 132.6 L141.6 133.4 L143.1 134.2 L144.5 135 L146 135.8 L147.5 136.5 L148.9 137.1 L150.4 137.8 L151.9 138.4 L153.4 138.9 L154.8 139.4 L156.3 139.9 L157.8 140.4 L159.3 140.8 L160.8 141.2 L162.2 141.5 L163.7 141.8 L165.2 142.1 L166.7 142.3 L168.1 142.5 L169.6 142.7 L171.1 142.8 L172.6 142.9 L174 143 L175.5 143 L177 143 L178.4 142.9 L179.9 142.8 L181.4 142.7 L182.9 142.5 L184.3 142.3 L185.8 142.1 L187.3 141.8 L188.8 141.5 L190.2 141.2 L191.7 140.8 L193.2 140.4 L194.7 139.9 L196.2 139.4 L197.6 138.9 L199.1 138.4 L200.6 137.8 L202.1 137.1 L203.5 136.5 L205 135.8 L206.5 135 L207.9 134.2 L209.4 133.4 L210.9 132.6 L212.4 131.7 L213.8 130.7 L215.3 129.8 L216.8 128.8 L218.3 127.8 L219.8 126.7 L221.2 125.6 L222.7 124.4 L224.2 123.3 L225.7 122 L227.1 120.8 L228.6 119.5 L230.1 118.2 L231.6 116.8 L233 115.4 L234.5 114 L236 112.5 L237.4 111 L238.9 109.5 L240.4 107.9 L241.9 106.3 L243.3 104.6 L244.8 103 L246.3 101.2 L247.8 99.5 L249.2 97.7 L250.7 95.9 L252.2 94 L253.7 92.1 L255.2 90.1 L256.6 88.2 L258.1 86.2 L259.6 84.1 L261.1 82 L262.5 79.9 L264 77.8 L265.5 75.6 L266.9 73.3 L268.4 71.1 L269.9 68.8 L271.4 66.4 L272.9 64 L274.3 61.6 L275.8 59.2 L277.3 56.7 L278.8 54.2 L280.2 51.6 L281.7 49 L283.2 46.4 L284.6 43.7 L286.1 41 L287.6 38.3" fill="none" stroke="#1565c0" stroke-width="2.4"/>
  <path d="M119.5 38.3 L120.9 43.7 L122.4 49 L123.9 54.2 L125.3 59.2 L126.8 64 L128.3 68.8 L129.8 73.3 L131.2 77.8 L132.7 82 L134.2 86.2 L135.7 90.1 L137.2 94 L138.6 97.7 L140.1 101.2 L141.6 104.6 L143.1 107.9 L144.5 111 L146 114 L147.5 116.8 L148.9 119.5 L150.4 122 L151.9 124.4 L153.4 126.7 L154.8 128.8 L156.3 130.7 L157.8 132.6 L159.3 134.2 L160.8 135.8 L162.2 137.1 L163.7 138.4 L165.2 139.4 L166.7 140.4 L168.1 141.2 L169.6 141.8 L171.1 142.3 L172.6 142.7 L174 142.9 L175.5 143 L177 142.9 L178.4 142.7 L179.9 142.3 L181.4 141.8 L182.9 141.2 L184.3 140.4 L185.8 139.4 L187.3 138.4 L188.8 137.1 L190.2 135.8 L191.7 134.2 L193.2 132.6 L194.7 130.7 L196.2 128.8 L197.6 126.7 L199.1 124.4 L200.6 122 L202.1 119.5 L203.5 116.8 L205 114 L206.5 111 L207.9 107.9 L209.4 104.6 L210.9 101.2 L212.4 97.7 L213.8 94 L215.3 90.1 L216.8 86.2 L218.3 82 L219.8 77.8 L221.2 73.3 L222.7 68.8 L224.2 64 L225.7 59.2 L227.1 54.2 L228.6 49 L230.1 43.7 L231.6 38.3" fill="none" stroke="#5b6577" stroke-width="1.6" stroke-dasharray="4 4"/>
  <path d="M175.5 172 L175.5 143" fill="none" stroke="#b5451b" stroke-width="1.6" stroke-dasharray="3 3"/>
  <path d="M28 143 L175.5 143" fill="none" stroke="#1d8a4f" stroke-width="1.6" stroke-dasharray="3 3"/>
  <circle cx="175.5" cy="143" r="5" fill="#ffc21a" stroke="#14213a" stroke-width="1.2"/>
  <text x="175.5" y="188" fill="#b5451b" font-weight="700" text-anchor="middle">h = 5</text>
  <text x="34" y="138" fill="#1d8a4f" font-weight="700">k = 2</text>
  <text x="184.5" y="158">lowest point (5, 2)</text>
  <text x="272.9" y="105.3" fill="#1565c0" font-weight="700">a = 0.5</text>
  <text x="175.5" y="47.3" fill="#5b6577" text-anchor="middle">a = 2: steeper</text>
  <text x="4" y="212" font-weight="700">y = a sin bx + c</text>
  <path d="M28 396 L28 246" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <path d="M28 396 L328 396" fill="none" stroke="#14213a" stroke-width="1.5"/>
  <text x="332" y="400" font-weight="700">x</text>
  <text x="24" y="241" font-weight="700">y</text>
  <path d="M28 318.5 L29.5 316.2 L30.9 313.9 L32.4 311.6 L33.9 309.3 L35.4 307 L36.9 304.8 L38.3 302.6 L39.8 300.4 L41.3 298.3 L42.8 296.2 L44.2 294.2 L45.7 292.2 L47.2 290.4 L48.6 288.5 L50.1 286.8 L51.6 285.1 L53.1 283.6 L54.5 282.1 L56 280.7 L57.5 279.4 L59 278.2 L60.5 277.1 L61.9 276.1 L63.4 275.2 L64.9 274.4 L66.3 273.7 L67.8 273.1 L69.3 272.7 L70.8 272.3 L72.2 272.1 L73.7 272 L75.2 272 L76.7 272.1 L78.2 272.4 L79.6 272.7 L81.1 273.2 L82.6 273.8 L84 274.5 L85.5 275.3 L87 276.2 L88.5 277.2 L90 278.4 L91.4 279.6 L92.9 280.9 L94.4 282.3 L95.8 283.8 L97.3 285.4 L98.8 287.1 L100.3 288.8 L101.8 290.7 L103.2 292.6 L104.7 294.5 L106.2 296.6 L107.7 298.6 L109.1 300.8 L110.6 302.9 L112.1 305.1 L113.5 307.4 L115 309.6 L116.5 311.9 L118 314.2 L119.5 316.6 L120.9 318.9 L122.4 321.2 L123.9 323.5 L125.3 325.8 L126.8 328.1 L128.3 330.4 L129.8 332.6 L131.2 334.8 L132.7 337 L134.2 339.1 L135.7 341.1 L137.2 343.1 L138.6 345.1 L140.1 347 L141.6 348.8 L143.1 350.5 L144.5 352.1 L146 353.7 L147.5 355.2 L148.9 356.5 L150.4 357.8 L151.9 359 L153.4 360.1 L154.8 361.1 L156.3 362 L157.8 362.7 L159.3 363.4 L160.8 364 L162.2 364.4 L163.7 364.7 L165.2 364.9 L166.7 365 L168.1 365 L169.6 364.8 L171.1 364.6 L172.6 364.2 L174 363.7 L175.5 363.1 L177 362.4 L178.4 361.6 L179.9 360.6 L181.4 359.6 L182.9 358.4 L184.3 357.2 L185.8 355.9 L187.3 354.4 L188.8 352.9 L190.2 351.3 L191.7 349.6 L193.2 347.9 L194.7 346 L196.2 344.1 L197.6 342.1 L199.1 340.1 L200.6 338 L202.1 335.9 L203.5 333.7 L205 331.5 L206.5 329.2 L207.9 327 L209.4 324.7 L210.9 322.4 L212.4 320 L213.8 317.7 L215.3 315.4 L216.8 313.1 L218.3 310.8 L219.8 308.5 L221.2 306.2 L222.7 304 L224.2 301.8 L225.7 299.7 L227.1 297.6 L228.6 295.5 L230.1 293.5 L231.6 291.6 L233 289.7 L234.5 288 L236 286.2 L237.4 284.6 L238.9 283.1 L240.4 281.6 L241.9 280.2 L243.3 279 L244.8 277.8 L246.3 276.7 L247.8 275.7 L249.2 274.9 L250.7 274.1 L252.2 273.5 L253.7 273 L255.2 272.6 L256.6 272.3 L258.1 272.1 L259.6 272 L261.1 272 L262.5 272.2 L264 272.5 L265.5 272.9 L266.9 273.4 L268.4 274 L269.9 274.8 L271.4 275.6 L272.9 276.5 L274.3 277.6 L275.8 278.8 L277.3 280 L278.8 281.4 L280.2 282.8 L281.7 284.4 L283.2 286 L284.6 287.7 L286.1 289.5 L287.6 291.3 L289.1 293.2 L290.6 295.2 L292 297.2 L293.5 299.3 L295 301.5 L296.4 303.7 L297.9 305.9 L299.4 308.1 L300.9 310.4 L302.4 312.7 L303.8 315 L305.3 317.3 L306.8 319.7 L308.2 322 L309.7 324.3 L311.2 326.6 L312.7 328.9 L314.1 331.1 L315.6 333.4 L317.1 335.5 L318.6 337.7 L320.1 339.8 L321.5 341.8 L323 343.8" fill="none" stroke="#1565c0" stroke-width="2.4"/>
  <path d="M28 318.5 L323 318.5" fill="none" stroke="#1d8a4f" stroke-width="1.6" stroke-dasharray="3 3"/>
  <text x="167" y="312.5" fill="#1d8a4f" font-weight="700" text-anchor="middle">c = 5</text>
  <path d="M74.3 318.5 L74.3 281" fill="none" stroke="#b5451b" stroke-width="2"/><path d="M74.3 274 L78.2 281 L70.5 281 z" fill="#b5451b"/>
  <text x="80.3" y="310.8" fill="#b5451b" font-weight="700" font-size="11">a = 3</text>
  <path d="M74.3 260.4 L259.7 260.4" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M74.3 265 L74.3 255.7" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <path d="M259.7 265 L259.7 255.7" fill="none" stroke="#14213a" stroke-width="1.6"/>
  <text x="167" y="255.4" font-weight="700" text-anchor="middle">one wave: 2π ÷ b</text>
  <path d="M74.3 396 L74.3 400" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="74.3" y="412" text-anchor="middle" font-size="11">π/2</text>
  <path d="M120.7 396 L120.7 400" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="120.7" y="412" text-anchor="middle" font-size="11">π</text>
  <path d="M167 396 L167 400" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="167" y="412" text-anchor="middle" font-size="11">3π/2</text>
  <path d="M213.4 396 L213.4 400" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="213.4" y="412" text-anchor="middle" font-size="11">2π</text>
  <path d="M259.7 396 L259.7 400" fill="none" stroke="#14213a" stroke-width="1.2"/>
  <text x="259.7" y="412" text-anchor="middle" font-size="11">5π/2</text>
</svg>
`,"../stations/diagrams/sky-drag.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="t d" font-family="Atkinson Hyperlegible Next, system-ui, sans-serif">
  <title id="t">Drag on three shapes at the same speed</title>
  <desc id="d">A flat plate, a ball and a teardrop move to the left through the air at 20 m/s. All three have the same area facing the wind. The drag on each acts to the right, against the motion: 28.8 N on the plate, 12 N on the ball and 2.4 N on the teardrop.</desc>
  <rect x="0" y="0" width="360" height="260" fill="#ffffff"/>
  <text x="180" y="20" text-anchor="middle" font-size="13" font-weight="700" fill="#14213a">Same speed (20 m/s), same area facing the wind</text>
  <line x1="150" y1="36" x2="84" y2="36" stroke="#14213a" stroke-width="2.5"/>
  <polygon points="74,36 88,30 88,42" fill="#14213a"/>
  <text x="158" y="40" font-size="11.5" fill="#14213a">motion of the shapes</text>
  <!-- the air -->
  <g fill="none" stroke="#7fb4c8" stroke-width="1.5">
    <path d="M14 70 H62 Q88 58 110 58 Q150 58 200 64"/>
    <path d="M14 98 H62 Q88 110 110 110 Q150 110 200 104"/>
    <path d="M112 74 q10 -8 16 2 t16 2 t16 0"/>
    <path d="M112 95 q10 8 16 -2 t16 -2 t16 0"/>
    <path d="M14 138 H66 Q88 124 104 126 Q140 128 200 134"/>
    <path d="M14 166 H66 Q88 180 104 178 Q140 176 200 170"/>
    <path d="M124 146 q8 -6 14 1 t14 1"/>
    <path d="M124 159 q8 6 14 -1 t14 -1"/>
    <path d="M14 206 H66 Q90 193 108 194 Q150 198 200 208"/>
    <path d="M14 230 H66 Q90 243 108 242 Q150 238 200 228"/>
  </g>
  <!-- shapes, centred on x = 92 -->
  <rect x="88" y="64" width="7" height="40" fill="#f5b800" stroke="#14213a" stroke-width="1.5"/>
  <circle cx="98" cy="152" r="20" fill="#d8392b" stroke="#14213a" stroke-width="1.5"/>
  <path d="M78 218 C78 192 108 194 134 206 Q156 215 176 218 Q156 221 134 230 C108 242 78 244 78 218 Z" fill="#2b6fd1" stroke="#14213a" stroke-width="1.5"/>
  <!-- drag, to scale: 3.6 px for each newton -->
  <g fill="#b5451b" stroke="#b5451b">
    <line x1="97" y1="84" x2="192" y2="84" stroke-width="5"/>
    <polygon points="201,84 187,76 187,92" stroke="none"/>
    <line x1="119" y1="152" x2="153" y2="152" stroke-width="5"/>
    <polygon points="162,152 148,144 148,160" stroke="none"/>
    <polygon points="186,218 177,212 177,224" stroke="none"/>
  </g>
  <g font-size="12" font-weight="700" fill="#14213a">
    <text x="216" y="80">flat plate</text>
    <text x="216" y="148">ball</text>
    <text x="216" y="214">teardrop (streamlined)</text>
  </g>
  <g font-size="12" font-weight="700" fill="#b5451b">
    <text x="216" y="96">drag 28.8 N</text>
    <text x="216" y="164">drag 12 N</text>
    <text x="216" y="230">drag 2.4 N</text>
  </g>
  <text x="180" y="256" text-anchor="middle" font-size="11" fill="#14213a">Drag acts against the motion.</text>
</svg>
`,"../stations/diagrams/tcm-acupuncture.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260" role="img" aria-labelledby="acu-t acu-d" font-family="inherit" font-size="11">
  <title id="acu-t">What each group in the fair test had, and how many patients had their pain at least halved</title>
  <desc id="acu-d">Three bars show about how many of every 200 patients had their pain at least halved: 60 with no acupuncture (30%), 85 with sham acupuncture (42.5%) and 100 with real acupuncture (50%). The first 60 in every bar come with time and usual care. The next 25, in the sham and real bars, come with sham treatment: attention, expecting to get better, and perhaps the sham needles themselves. The last 15, only in the real bar, come with real needles in the right places. Real minus sham is 15 in 200.</desc>
  <text x="180" y="14" text-anchor="middle" fill="#14213a" font-weight="700" font-size="13">One thing at a time: a fair test</text>

  <!-- the bars: one unit for each patient, from y = 150 up -->
  <g fill="#14213a">
    <text x="8" y="66">Pain at least</text>
    <text x="8" y="79">halved, in every</text>
    <text x="8" y="92">200 patients</text>
    <text x="8" y="105">(about)</text>
  </g>
  <path d="M112 150H352" stroke="#14213a" stroke-width="1.2"/>
  <g fill="#c4bba8">
    <rect x="128" y="90" width="48" height="60"/>
    <rect x="206" y="90" width="48" height="60"/>
    <rect x="284" y="90" width="48" height="60"/>
  </g>
  <g fill="#1f7480">
    <rect x="206" y="65" width="48" height="25"/>
    <rect x="284" y="65" width="48" height="25"/>
  </g>
  <rect x="284" y="50" width="48" height="15" fill="#e9b52f"/>
  <path d="M176 90H206M254 90H284M254 65H284" stroke="#14213a" stroke-width="1" stroke-dasharray="3 3"/>
  <g text-anchor="middle" fill="#14213a" font-weight="700">
    <text x="152" y="124">60</text>
    <text x="230" y="124">60</text>
    <text x="308" y="124">60</text>
    <text x="230" y="81.5" fill="#ffffff">25</text>
    <text x="308" y="81.5" fill="#ffffff">25</text>
    <text x="308" y="61.5">15</text>
    <text x="152" y="85">60 (30%)</text>
    <text x="230" y="60">85 (42.5%)</text>
    <text x="308" y="45">100 (50%)</text>
    <text x="152" y="165" font-size="12">None</text>
    <text x="230" y="165" font-size="12">Sham</text>
    <text x="308" y="165" font-size="12">Real</text>
  </g>

  <!-- what each group had -->
  <path d="M8 171H352M8 190H352M8 217H352M8 243H352" stroke="#14213a" stroke-width="0.6" opacity="0.35"/>
  <rect x="8" y="175.5" width="10" height="10" fill="#c4bba8"/>
  <rect x="8" y="198.5" width="10" height="10" fill="#1f7480"/>
  <rect x="8" y="225" width="10" height="10" fill="#e9b52f"/>
  <g fill="#14213a">
    <text x="23" y="184.5">time, usual care</text>
    <text x="23" y="201">sham treatment:</text>
    <text x="23" y="213">attention, hope</text>
    <text x="23" y="227.5">real needles in</text>
    <text x="23" y="239.5">the right places</text>
  </g>
  <g text-anchor="middle" fill="#14213a">
    <text x="152" y="184.5">yes</text>
    <text x="230" y="184.5">yes</text>
    <text x="308" y="184.5">yes</text>
    <text x="152" y="207">no</text>
    <text x="230" y="207">yes</text>
    <text x="308" y="207">yes</text>
    <text x="152" y="234">no</text>
    <text x="230" y="234">no</text>
    <text x="308" y="234" font-weight="700">yes</text>
  </g>
  <text x="180" y="256" text-anchor="middle" fill="#14213a" font-weight="700">Only the needles and places differ: 100 − 85 = 15</text>
</svg>
`,"../stations/diagrams/tcm-baduanjin.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 268" role="img" aria-labelledby="bdj-t bdj-d" font-family="inherit" font-size="12">
  <title id="bdj-t">When a standing figure topples</title>
  <desc id="bdj-d">Two wooden figures, each on a board tilted until the figure is about to topple. In both, the line of action of the weight, drawn straight down from the centre of gravity, passes exactly through the lower edge of the base. With feet together, half the base is 0.10 m and the centre of gravity is 1.00 m up: the board is tilted by only 5.7 degrees. In the wide horse stance, half the base is 0.45 m and the centre of gravity is 0.75 m up: the board is tilted by 31 degrees.</desc>
  <defs>
    <marker id="bdj-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
  </defs>
  <g text-anchor="middle" fill="#14213a" font-weight="700" font-size="14"><text x="92" y="16">Feet together</text><text x="268" y="16">Horse stance</text></g>
  <path d="M180 8V262" stroke="#c9c2b2" stroke-width="1.2"/>

  <!-- the level, and the angle of each board -->
  <path d="M20 180H118M196 180H318" stroke="#5a6472" stroke-width="1.2" stroke-dasharray="4 3" fill="none"/>
  <!-- each group is turned about the lower edge of the figure's base -->
  <g transform="translate(100 180) rotate(5.71)">
    <rect x="-82" y="0" width="100" height="6" fill="#b8824c" stroke="#14213a" stroke-width="1.3"/>
    <rect x="-16" y="0" width="16" height="6" fill="#1e8a4c"/>
    <g transform="translate(-8 0)" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g stroke="#14213a" stroke-width="10"><path d="M-4 -72V-4M4 -72V-4M-15 -110L-18 -84L-17 -64M15 -110L18 -84L17 -64"/></g>
      <g stroke="#dcae72" stroke-width="7"><path d="M-15 -110L-18 -84L-17 -64M15 -110L18 -84L17 -64M-4 -72V-4M4 -72V-4"/></g>
      <path d="M-14 -115Q0 -119 14 -115L10 -72H-10Z" fill="#dcae72" stroke="#14213a" stroke-width="1.5"/>
      <ellipse cx="0" cy="-129" rx="7.5" ry="10" fill="#dcae72" stroke="#14213a" stroke-width="1.5"/>
    </g>
  </g>
  <g transform="translate(290 180) rotate(30.96)">
    <rect x="-92" y="0" width="112" height="6" fill="#b8824c" stroke="#14213a" stroke-width="1.3"/>
    <rect x="-72" y="0" width="72" height="6" fill="#1e8a4c"/>
    <g transform="translate(-36 0)" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g stroke="#14213a" stroke-width="10"><path d="M-6 -53L-30 -34L-31 -4M6 -53L30 -34L31 -4"/></g>
      <g stroke="#dcae72" stroke-width="7"><path d="M-6 -53L-30 -34L-31 -4M6 -53L30 -34L31 -4"/></g>
      <path d="M-14 -96Q0 -100 14 -96L10 -52H-10Z" fill="#dcae72" stroke="#14213a" stroke-width="1.5"/>
      <g stroke="#14213a" stroke-width="9"><path d="M-15 -91L-28 -78L-12 -76M15 -91L28 -78L12 -76"/></g>
      <g stroke="#dcae72" stroke-width="6"><path d="M-15 -91L-28 -78L-12 -76M15 -91L28 -78L12 -76"/></g>
      <ellipse cx="0" cy="-110" rx="7.5" ry="10" fill="#dcae72" stroke="#14213a" stroke-width="1.5"/>
    </g>
  </g>

  <!-- the line of action of the weight, from the centre of gravity through the edge of the base -->
  <g stroke="#b5451b" stroke-width="2.6" fill="none"><path d="M100 99.6V201.6" marker-end="url(#bdj-a)"/><path d="M290 110V212" marker-end="url(#bdj-a)"/></g>
  <g fill="#fff" stroke="#14213a" stroke-width="1.6"><circle cx="100" cy="99.6" r="4.6"/><circle cx="290" cy="110" r="4.6"/></g>
  <g fill="#b5451b" font-weight="700"><text x="108" y="199">weight</text><text x="298" y="209">weight</text></g>
  <g fill="#14213a" font-weight="700"><text x="24" y="196">5.7°</text><text x="226" y="174">31°</text></g>

  <g text-anchor="middle" fill="#14213a">
    <text x="92" y="232">0.10 m ÷ 1.00 m = 0.10</text><text x="268" y="232">0.45 m ÷ 0.75 m = 0.60</text>
    <text x="92" y="252" font-weight="700" font-size="14">topples at 5.7°</text><text x="268" y="252" font-weight="700" font-size="14">topples at 31°</text>
  </g>
</svg>
`,"../stations/diagrams/tcm-herbs.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 310" role="img" aria-labelledby="herb-t herb-d" font-family="inherit" font-size="13">
  <title id="herb-t">Moments on the steelyard, and the temperature of the water in the pot</title>
  <desc id="herb-d">Above: a level beam hangs from a cord. A pan 5.0 cm to the left of the cord holds flowers that weigh 0.060 N and gives an anticlockwise moment of 0.30 N cm. A brass weight of 0.20 N hangs 1.5 cm to the right of the cord and gives a clockwise moment of 0.30 N cm. Below: a graph of temperature against the energy given to the water. The line rises from 30 to 100 degrees Celsius as 147 000 J warm the water, then stays flat at 100 degrees Celsius while the energy turns water into steam.</desc>
  <defs>
    <marker id="herb-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#14213a"/></marker>
    <marker id="herb-w" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b5451b"/></marker>
    <marker id="herb-c" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- the moments -->
  <g font-weight="700">
    <text x="8" y="18" fill="#b5451b">Anticlockwise moment</text>
    <text x="8" y="35" fill="#14213a" font-weight="400" font-size="12">0.060 N × 5.0 cm = 0.30 N cm</text>
    <text x="352" y="18" text-anchor="end" fill="#0b6f8c">Clockwise moment</text>
    <text x="352" y="35" text-anchor="end" fill="#14213a" font-weight="400" font-size="12">0.20 N × 1.5 cm = 0.30 N cm</text>
  </g>

  <!-- the cord and the beam: 22 units to 1 cm -->
  <path d="M184 44V74" stroke="#b3272d" stroke-width="3" stroke-linecap="round"/>
  <text x="191" y="52" fill="#14213a" font-size="12">cord</text>
  <rect x="62" y="74" width="240" height="9" rx="2" fill="#f1e8d2" stroke="#14213a" stroke-width="1.8"/>
  <path d="M206 76V81M228 76V81M250 76V81M272 76V81M294 76V81" stroke="#14213a" stroke-width="1.2"/>

  <!-- distances from the cord -->
  <g stroke="#14213a" stroke-width="1.4" fill="none">
    <path d="M74 60V72M217 60V72" stroke-dasharray="3 3"/>
    <path d="M77 65H181" marker-start="url(#herb-a)" marker-end="url(#herb-a)"/>
    <path d="M187 65H214" marker-start="url(#herb-a)" marker-end="url(#herb-a)"/>
  </g>
  <text x="129" y="59" text-anchor="middle" font-weight="700" fill="#14213a">5.0 cm</text>
  <text x="223" y="68" fill="#14213a" font-weight="700">1.5 cm</text>

  <!-- the pan with the flowers, and the brass weight -->
  <path d="M74 83L46 124M74 83L102 124" stroke="#8d1f24" stroke-width="1.4"/>
  <g fill="#ffffff" stroke="#8a94a6" stroke-width="1"><circle cx="62" cy="120" r="5.5"/><circle cx="75" cy="118" r="5.5"/><circle cx="87" cy="120" r="5.5"/></g>
  <g fill="#e8b21c"><circle cx="62" cy="120" r="2"/><circle cx="75" cy="118" r="2"/><circle cx="87" cy="120" r="2"/></g>
  <path d="M42 124H106Q98 136 74 136T42 124Z" fill="#d9ac45" stroke="#14213a" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M217 83V104" stroke="#8d1f24" stroke-width="1.4"/>
  <path d="M230 104H242Q243 118 247 128H225Q229 118 230 104Z" transform="translate(-19 0)" fill="#d9ac45" stroke="#14213a" stroke-width="1.8" stroke-linejoin="round"/>

  <!-- the two weights, drawn to one scale -->
  <path d="M74 130V148" stroke="#b5451b" stroke-width="3" marker-end="url(#herb-w)"/>
  <text x="84" y="152" font-weight="700" fill="#b5451b">0.060 N</text>
  <path d="M217 114V174" stroke="#0b6f8c" stroke-width="3" marker-end="url(#herb-c)"/>
  <text x="227" y="158" font-weight="700" fill="#0b6f8c">0.20 N</text>

  <!-- the temperature of the water as energy goes in -->
  <path d="M58 188V286H346" fill="none" stroke="#14213a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M58 212H160" stroke="#8a94a6" stroke-width="1.2" stroke-dasharray="3 4"/>
  <path d="M58 272L160 212H340" fill="none" stroke="#c2570c" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>
  <g fill="#14213a" text-anchor="end" font-size="12">
    <text x="52" y="216">100 °C</text>
    <text x="52" y="276">30 °C</text>
    <text x="346" y="301">energy given to the water</text>
  </g>
  <text x="250" y="203" text-anchor="middle" font-weight="700" fill="#c2570c" font-size="12">boiling: energy makes steam</text>
  <text x="138" y="249" fill="#14213a" font-size="12">warming: 147 000 J for 0.50 kg</text>
</svg>
`,"../stations/diagrams/tcm-moxibustion.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 262" role="img" aria-labelledby="mox-t mox-d" font-family="inherit" font-size="12">
  <title id="mox-t">How energy leaves the glowing tip of a moxa stick, and the skin temperature at four distances</title>
  <desc id="mox-d">Left: a moxa stick held above the skin. Red arrows for infrared radiation leave the glowing tip in every direction, and some reach the skin. Grey arrows show hot air and smoke rising beside the stick, away from the skin. Right: model skin temperatures of 37.3 °C at 8 cm, 42.9 °C at 4 cm, 46.9 °C at 3 cm and 55.6 °C at 2 cm. The band from 40 to 44 °C is marked warm, and above it is marked too hot. Below: 240 g of leaves gives 24 g of floss, and 240 ÷ 24 = 10, so the grade is 10 to 1.</desc>
  <defs>
    <marker id="mox-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#c8322a"/></marker>
    <marker id="mox-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.4" markerHeight="4.4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#5d6b7a"/></marker>
  </defs>

  <!-- the stick over the skin -->
  <rect x="70" y="22" width="20" height="94" fill="#f3ead2" stroke="#14213a" stroke-width="1.5"/>
  <rect x="70" y="42" width="20" height="30" fill="#b3322e" stroke="#14213a" stroke-width="1.5"/>
  <path d="M70 116H90V122Q80 130 70 122Z" fill="#ff7a2a" stroke="#14213a" stroke-width="1.5"/>
  <path d="M6 182Q80 172 154 182V206H6Z" fill="#edc3a0" stroke="#9a5a40" stroke-width="1.5"/>
  <text x="80" y="200" text-anchor="middle" fill="#14213a">skin</text>
  <g stroke="#c8322a" stroke-width="2.4" fill="none">
    <path d="M80 133V170" marker-end="url(#mox-r)"/><path d="M73 132L58 168" marker-end="url(#mox-r)"/><path d="M87 132L102 168" marker-end="url(#mox-r)"/>
    <path d="M66 126L38 142" marker-end="url(#mox-r)"/><path d="M94 126L122 142" marker-end="url(#mox-r)"/>
  </g>
  <g stroke="#5d6b7a" stroke-width="2.4" fill="none" stroke-linecap="round">
    <path d="M60 114Q50 98 60 84Q68 68 56 46" marker-end="url(#mox-g)"/><path d="M100 114Q110 98 100 84Q92 68 104 46" marker-end="url(#mox-g)"/>
  </g>
  <g fill="#3f4b59"><text x="4" y="30">hot air</text><text x="4" y="44">and smoke</text><text x="4" y="58">rise</text></g>
  <g fill="#a3271f" font-weight="700"><text x="108" y="118">infrared</text><text x="108" y="132">radiation</text></g>

  <path d="M170 8V206" stroke="#c9c2b2" stroke-width="1.2"/>

  <!-- the temperatures: 4 units for 1 °C, from 30 °C at y = 176 -->
  <text x="180" y="16" fill="#14213a" font-weight="700">Skin temperature (model)</text>
  <rect x="180" y="120" width="172" height="16" fill="#bfe3c8"/>
  <text x="184" y="132.5" fill="#1d5a35">warm</text>
  <text x="184" y="114" fill="#a3271f">too hot</text>
  <g stroke="#14213a" stroke-width="1.2">
    <rect x="226" y="146.8" width="24" height="29.2" fill="#8fb4d4"/><rect x="258" y="124.4" width="24" height="51.6" fill="#58b277"/><rect x="290" y="108.4" width="24" height="67.6" fill="#e58a6a"/><rect x="322" y="73.6" width="24" height="102.4" fill="#d4452f"/>
  </g>
  <g fill="#14213a" text-anchor="middle" font-weight="700"><text x="238" y="142">37.3</text><text x="268" y="114">42.9</text><text x="301" y="102">46.9</text><text x="334" y="68">55.6</text></g>
  <path d="M180 176H352" stroke="#14213a" stroke-width="1.5"/>
  <g fill="#14213a" text-anchor="middle"><text x="238" y="190">8 cm</text><text x="270" y="190">4 cm</text><text x="302" y="190">3 cm</text><text x="334" y="190">2 cm</text></g>
  <g fill="#14213a"><text x="180" y="50">in °C, with the</text><text x="180" y="64">tip this far away.</text><text x="180" y="80" font-size="11.5">Bars start at 30 °C.</text></g>

  <!-- from leaf to floss -->
  <path d="M6 214H354" stroke="#c9c2b2" stroke-width="1.2"/>
  <g fill="#14213a"><text x="6" y="232">240 g of leaves → pound and sieve → 24 g of moxa floss</text><text x="6" y="251" font-weight="700">240 ÷ 24 = 10, so the grade is 10:1</text></g>
</svg>
`,"../stations/diagrams/tcm-pulse.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 262" role="img" aria-labelledby="pul-t pul-d" font-family="inherit" font-size="12">
  <title id="pul-t">How a heartbeat reaches three fingers, and two pulse rates</title>
  <desc id="pul-d">Top: the left ventricle contracts and sends a wave of pressure along an elastic artery. Where the wave is, the artery bulges. At the wrist the artery lies between the skin and a bone, and three fingers on the skin feel the bulge pass. Below: five seconds of the pulse at rest, 36 beats in 30 s, which is 72 beats per minute, and five seconds after running up the stairs, 33 beats in 15 s, which is 132 beats per minute. The beats after the stairs are closer together and taller.</desc>
  <defs>
    <marker id="pul-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <!-- the arm: skin above and below, a bone under the artery at the wrist -->
  <path d="M96 58Q180 50 246 58Q300 63 356 60V130H96Z" fill="#edc3a0" stroke="#9a5a40" stroke-width="1.4"/>
  <path d="M224 108Q226 98 238 100L342 98Q356 98 356 110V122H232Q222 120 224 108Z" fill="#fbf4e2" stroke="#8a7a60" stroke-width="1.4"/>
  <text x="292" y="115" text-anchor="middle" fill="#14213a">bone</text>

  <!-- the artery, with its bulge -->
  <path d="M60 74H150C164 74 166 66 180 66C194 66 196 74 210 74H356V90H210C196 90 194 98 180 98C166 98 164 90 150 90H60Z" fill="#e2604f" stroke="#7d1f1a" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M196 82H222" stroke="#ffffff" stroke-width="2.4" fill="none"/>
  <path d="M222 77L231 82L222 87z" fill="#ffffff"/>

  <!-- the heart -->
  <path d="M44 64C38 50 14 52 12 74C10 96 34 116 50 124C66 114 78 96 72 76C68 62 50 54 44 64Z" fill="#c23a2b" stroke="#7d1f1a" stroke-width="1.6"/>
  <path d="M46 78Q62 78 62 90Q60 104 50 112Q40 100 40 88Q40 80 46 78Z" fill="#f0a08c" stroke="#7d1f1a" stroke-width="1.2"/>
  <g stroke="#0b6f8c" stroke-width="2.6" fill="none"><path d="M24 92H37" marker-end="url(#pul-a)"/><path d="M76 104L64 99" marker-end="url(#pul-a)"/></g>

  <!-- three fingers -->
  <g fill="#d9a06a" stroke="#14213a" stroke-width="1.5" stroke-linejoin="round">
    <path d="M246 24V50Q246 60 256 60Q266 60 266 50V24Z"/><path d="M272 22V52Q272 62 282 62Q292 62 292 52V22Z"/><path d="M298 24V52Q298 62 308 62Q318 62 318 52V24Z"/>
  </g>
  <g fill="#14213a" text-anchor="middle"><text x="256" y="17">chi</text><text x="282" y="15">guan</text><text x="308" y="17">cun</text></g>
  <text x="352" y="48" text-anchor="end" fill="#14213a">skin</text>
  <g fill="#14213a"><text x="6" y="16" font-weight="700" font-size="13">The left ventricle contracts</text><text x="100" y="34">A wave of pressure runs</text><text x="100" y="48">along the elastic artery</text></g>

  <path d="M8 142H352" stroke="#c9c2b2" stroke-width="1.2"/>

  <!-- five seconds of each pulse, to one scale -->
  <g fill="none" stroke-width="2" stroke-linejoin="round"><path d="M18.0 195.9L18.5 195.5L19.0 194.0L19.5 189.8L20.0 182.3L20.5 173.8L21.0 170.0L21.5 170.8L22.0 173.2L23.5 184.6L24.0 187.9L24.5 190.5L25.0 192.2L25.5 192.9L26.5 192.0L28.0 188.5L28.5 188.2L29.5 189.6L31.0 193.7L32.0 195.3L42.5 196.0L43.5 195.5L44.0 194.0L44.5 189.8L45.0 182.3L45.5 173.8L46.0 170.0L46.5 170.8L47.0 173.2L48.5 184.6L49.0 187.9L49.5 190.5L50.0 192.2L50.5 192.9L51.5 192.0L53.0 188.5L53.5 188.2L54.5 189.6L56.0 193.7L57.0 195.3L67.5 196.0L68.5 195.5L69.0 194.0L69.5 189.8L70.0 182.3L70.5 173.8L71.0 170.0L71.5 170.8L72.0 173.2L73.5 184.6L74.0 187.9L74.5 190.5L75.0 192.2L75.5 192.9L76.5 192.0L78.0 188.5L78.5 188.2L79.5 189.6L81.0 193.7L82.0 195.3L92.5 196.0L93.5 195.5L94.0 194.0L94.5 189.8L95.0 182.3L95.5 173.8L96.0 170.0L96.5 170.8L97.0 173.2L98.5 184.6L99.0 187.9L99.5 190.5L100.0 192.2L100.5 192.9L101.5 192.0L103.0 188.5L103.5 188.2L104.5 189.6L106.0 193.7L107.0 195.3L117.5 196.0L118.5 195.5L119.0 194.0L119.5 189.8L120.0 182.3L120.5 173.8L121.0 170.0L121.5 170.8L122.0 173.2L123.5 184.6L124.0 187.9L124.5 190.5L125.0 192.2L125.5 192.9L126.5 192.0L128.0 188.5L128.5 188.2L129.5 189.6L131.0 193.7L132.0 195.3L142.5 196.0L143.5 195.5L144.0 194.0L144.5 189.8L145.0 182.3L145.5 173.8L146.0 170.0L146.5 170.8L147.0 173.2L148.5 184.6L149.0 187.9L149.5 190.5L150.0 192.2L150.5 192.9L151.5 192.0L153.0 188.5L153.5 188.2L154.5 189.6L156.0 193.7L157.0 195.3L167.5 196.0L168.0 195.9" stroke="#0b6f8c"/><path d="M18.0 249.9L18.5 247.8L19.0 234.9L19.5 215.4L20.0 216.1L20.5 224.1L21.0 234.2L21.5 241.9L22.0 245.5L22.5 245.1L23.5 239.5L24.0 239.7L25.0 246.3L25.5 248.7L26.0 249.6L31.5 250.0L32.0 248.9L32.5 240.0L33.0 219.3L33.5 214.8L34.0 221.5L34.5 231.5L35.0 240.2L35.5 245.0L36.0 245.5L37.0 240.0L37.5 239.3L38.0 241.7L38.5 245.4L39.0 248.2L39.5 249.5L45.0 250.0L45.5 249.5L46.0 243.9L46.5 224.9L47.0 214.1L47.5 219.2L48.5 238.1L49.0 244.1L49.5 245.8L50.0 243.9L50.5 240.7L51.0 239.2L51.5 240.8L52.5 247.6L53.0 249.2L54.5 250.0L58.5 250.0L59.0 249.8L59.5 246.6L60.0 231.0L60.5 214.2L61.0 217.2L61.5 226.0L62.0 235.8L62.5 242.9L63.0 245.7L63.5 244.7L64.0 241.6L64.5 239.3L65.0 240.1L66.0 246.9L66.5 248.9L67.5 250.0L72.5 250.0L73.0 248.2L73.5 236.8L74.0 216.5L74.5 215.6L75.0 223.3L75.5 233.3L76.0 241.4L76.5 245.4L77.0 245.3L78.0 239.7L78.5 239.6L79.0 242.4L79.5 246.0L80.0 248.5L80.5 249.6L86.0 250.0L86.5 249.1L87.0 241.5L87.5 221.0L88.0 214.5L88.5 220.7L89.0 230.6L89.5 239.5L90.0 244.7L90.5 245.6L91.0 243.4L91.5 240.2L92.0 239.2L92.5 241.4L93.0 245.1L93.5 248.0L94.0 249.4L99.5 250.0L100.0 249.6L100.5 244.9L101.0 226.9L101.5 214.0L102.0 218.5L103.0 237.4L103.5 243.7L104.0 245.8L104.5 244.2L105.0 241.0L105.5 239.2L106.0 240.6L107.0 247.3L107.5 249.1L108.5 250.0L113.0 250.0L113.5 249.8L114.0 247.2L114.5 233.0L115.0 214.6L115.5 216.6L116.0 225.1L116.5 235.0L117.0 242.4L117.5 245.6L118.0 244.9L119.0 239.4L119.5 239.9L120.5 246.6L121.0 248.8L122.0 249.9L127.0 250.0L127.5 248.6L128.0 238.5L128.5 217.8L129.0 215.2L129.5 222.4L130.0 232.4L130.5 240.8L131.0 245.2L131.5 245.4L132.5 239.8L133.0 239.4L133.5 242.1L134.0 245.7L134.5 248.3L135.0 249.5L140.5 250.0L141.0 249.3L141.5 242.8L142.0 222.9L142.5 214.3L143.0 219.9L144.0 238.9L144.5 244.4L145.0 245.7L145.5 243.6L146.0 240.5L146.5 239.2L147.0 241.1L148.0 247.8L148.5 249.3L154.0 250.0L154.5 249.7L155.0 245.8L155.5 229.0L156.0 214.0L156.5 217.8L157.5 236.6L158.0 243.3L158.5 245.7L159.0 244.4L159.5 241.3L160.0 239.2L160.5 240.3L161.5 247.1L162.0 249.0L163.0 250.0L167.5 250.0L168.0 249.9" stroke="#c23a2b"/></g>
  <g stroke="#8a8f99" stroke-width="1"><path d="M18 197H168M18 251H168"/></g>
  <g fill="#14213a"><text x="18" y="160" font-weight="700">At rest, 5 s</text><text x="18" y="211" font-weight="700">After the stairs, 5 s</text>
    <text x="180" y="170">36 beats in 30 s</text><text x="180" y="188" font-weight="700">36 × 2 = 72 beats per minute</text>
    <text x="180" y="224">33 beats in 15 s</text><text x="180" y="242" font-weight="700">33 × 4 = 132 beats per minute</text></g>
</svg>
`,"../stations/diagrams/tcm-tuina.svg":`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 262" role="img" aria-labelledby="tui-t tui-d" font-family="inherit" font-size="12">
  <title id="tui-t">The same push on a palm and on a thumb</title>
  <desc id="tui-d">Two hands press a bag of rice, each with a force of 40 N downwards. The palm touches the bag over 100 square centimetres, which is 0.010 square metres: the pressure is 4000 Pa and the bag hardly dents. The thumb touches it over 4 square centimetres, which is 0.0004 square metres: the pressure is 100 000 Pa, 25 times as great, and the dent is deep. The two areas are drawn to the same scale as a large and a small square.</desc>
  <defs>
    <marker id="tui-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#0b6f8c"/></marker>
  </defs>

  <g text-anchor="middle" fill="#14213a" font-weight="700" font-size="14"><text x="92" y="16">Palm</text><text x="268" y="16">Thumb</text></g>
  <path d="M180 8V254" stroke="#c9c2b2" stroke-width="1.2"/>

  <!-- the bags: a shallow dent and a deep one -->
  <path d="M24 122Q24 101 42 99Q48 98 52 101Q58 104 92 104Q126 104 132 101Q136 98 142 99Q160 101 160 122Q160 139 142 139H42Q24 139 24 122Z" fill="#efe4cb" stroke="#14213a" stroke-width="1.6"/>
  <path d="M200 122Q200 101 218 98Q244 94 254 98Q260 101 262 121Q263 127 268 127Q273 127 274 121Q276 101 282 98Q292 94 318 98Q336 101 336 122Q336 139 318 139H218Q200 139 200 122Z" fill="#efe4cb" stroke="#14213a" stroke-width="1.6"/>
  <g fill="none" stroke="#34507f" stroke-width="3"><path d="M37 103V137M147 103V137M213 101V137M323 101V137"/></g>

  <!-- the hands -->
  <path d="M50 101Q46 97 52 94L92 86Q104 82 105 70V44H128V84Q131 104 118 104H64Q55 104 50 101Z" fill="#d9a06a" stroke="#14213a" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M261 118V88Q247 86 246 74Q246 62 258 60V44H282V74Q282 82 275 88V118Q275 126 268 126Q261 126 261 118Z" fill="#d9a06a" stroke="#14213a" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M249 68H260M248 76H260" stroke="#14213a" stroke-width="1.2" fill="none"/>

  <!-- the same push on each -->
  <g stroke="#0b6f8c" stroke-width="4" fill="none"><path d="M78 42V80" marker-end="url(#tui-a)"/><path d="M296 42V80" marker-end="url(#tui-a)"/></g>
  <g fill="#0b6f8c" font-weight="700"><text x="68" y="54" text-anchor="end">40 N</text><text x="306" y="54">40 N</text></g>
  

  <!-- the areas, to one scale: 4 units for a centimetre -->
  <rect x="36" y="156" width="40" height="40" fill="#e79a80" stroke="#7d2f22" stroke-width="1.2"/>
  <rect x="222" y="172" width="8" height="8" fill="#e79a80" stroke="#7d2f22" stroke-width="1.2"/>
  <g fill="#14213a"><text x="86" y="172">100 cm²</text><text x="86" y="188">= 0.010 m²</text><text x="244" y="172">4 cm²</text><text x="244" y="188">= 0.0004 m²</text></g>

  <!-- the working -->
  <g text-anchor="middle" fill="#14213a">
    <text x="92" y="218">40 N ÷ 0.010 m²</text><text x="268" y="218">40 N ÷ 0.0004 m²</text>
    <text x="92" y="235" font-weight="700" font-size="14">4000 Pa</text><text x="268" y="235" font-weight="700" font-size="14">100 000 Pa</text>
    <text x="92" y="252">hardly a dent</text><text x="268" y="252">25 times as great: a deep dent</text>
  </g>
</svg>
`}),mS=e=>e?Object.entries(pS).find(([t])=>t.endsWith(`/`+e))?.[1]??null:null,hS=[`A`,`B`,`C`,`D`,`E`],gS=1.55,_S=.46,eC=.55,tC=7,nC=e=>e.replace(/(\d) (?=\p{L})/gu,`$1\xA0`).replace(/\bN m\b/g,`N\xA0m`),rC=e=>h(`li`,{},h(`a`,{attrs:{href:e.url,target:`_blank`,rel:`noopener`}},h(`strong`,{text:e.title}),h(`span`,{text:e.kind})));function iC(e,{game:t,input:r,store:i}){let a=h(`span`,{class:`st-eyebrow`}),s=h(`h2`,{class:`st-question vsc-display`,attrs:{"data-test":`station-question`}}),c=h(`header`,{class:`st-cap`},a,s),l=h(`button`,{class:`st-leave vsc-glass`,attrs:{type:`button`,"data-test":`station-leave`,title:`Leave the station (Esc)`},on:{click:()=>t.leaveStation()}},V(o.leave,20),h(`span`,{text:`Leave`})),u=h(`span`,{text:`Look closer`}),p=h(`i`,{},V(o.closer,22)),m=h(`button`,{class:`st-closer vsc-glass`,attrs:{type:`button`,hidden:!0,"data-test":`station-closer`},on:{click:()=>(B.on?B.back():(B.back(),B.grow(lS,ue.x,ue.y)),fe(),void 0),keydown:e=>me(e)}},p,u),g=h(`p`,{class:`st-tip vsc-glass`,attrs:{hidden:!0,"data-test":`station-tip`},text:`Pinch to look closer, then drag to look about`}),_=h(`div`,{class:`st-tags`,attrs:{"aria-hidden":`true`}}),v=h(`div`,{class:`st-dock vsc-card`,attrs:{tabindex:-1}}),b=h(`aside`,{class:`st-side vsc-card`,attrs:{tabindex:-1}}),x=h(`div`,{class:`st-stamp`}),S=h(`section`,{class:`st`,attrs:{hidden:!0,"aria-label":`Station`,"data-test":`station`}},_,c,l,m,g,v,b,x);e.stage.append(S),S.addEventListener(`keydown`,e=>{e.key===`Escape`&&e.target instanceof HTMLInputElement&&t.leaveStation()});let C=``,w=``,T=!1,E=[],D=null,O=new Map,k=[],A=[],j=null,M=null,N=``,P=null,F=null,ee=null,te={x:0,y:0},L=0,R=0,ne=0,re=0,ie={w:0,h:0},ae=0,oe=1,se=0,z={x:0,y:0,zoom:1},B=new dS,ce=null,le=0,ue={x:0,y:0,w:1,h:1},de=(e,t,n,r=`vsc-btn`,i,a=!1)=>h(`button`,{class:r,attrs:{type:`button`,"data-test":t},on:{click:n}},a&&i?V(i,18):null,h(`span`,{text:e}),!a&&i?V(i,18):null);function fe(e=!1){let n=B.lie(z,S.clientWidth,S.clientHeight);t.setViewShift(n.x,n.y,n.zoom,e);let r=B.on,i=t.run?.sim?.shot;r?!ce&&i&&(ce={position:i.position.clone(),target:i.target.clone()}):ce=null,m.classList.contains(`is-on`)===r&&m.title||(m.classList.toggle(`is-on`,r),d(p,V(r?o.wider:o.closer,22)),u.textContent=r?`Whole exhibit`:`Look closer`,m.title=r?`Show the whole exhibit again`:`Look closer: pinch, turn the wheel or press here, then drag to look about`,m.setAttribute(`aria-label`,u.textContent)),r&&pe()}function pe(){window.clearTimeout(le),g.hidden=!0,i.data.settings.knowsCloser||(i.data.settings.knowsCloser=!0,i.save())}function me(e){let t={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key];if(t)B.slide(t[0],t[1]);else if(e.key===`+`||e.key===`=`)B.grow(1.3,ue.x,ue.y);else if(e.key===`-`)B.grow(1/1.3,ue.x,ue.y);else return;e.preventDefault(),fe()}function he(e){m.hidden=!e,window.clearTimeout(le),g.hidden=!(e&&n()&&!i.data.settings.knowsCloser),g.hidden||(le=window.setTimeout(pe,tC*1e3)),r.view=e?{begin:()=>I.working?.letGo(),slide:(e,t)=>{B.on&&(B.slide(e,t),fe(!0))},grow:(e,t,n)=>{let r=S.getBoundingClientRect();B.grow(e,t-r.left,n-r.top),fe(!0)}}:null}function ge(){let e=t.run?.sim?.shot;ce&&e&&!t.run?.sim?.seat&&(ce.target.distanceTo(e.target)<.35&&ce.position.distanceTo(e.position)<.5||(B.back(),fe()))}function _e(){let e=S.clientWidth,t=S.clientHeight,n=0,r=0,i=1;L=0,window.clearTimeout(re);let a=S.dataset.phase;if(nt(),ne=v.offsetHeight,a===`explain`||a===`check`){let i=b.getBoundingClientRect();i.width<e*.7?n=(e-i.left)/2:r=(t-i.top)/2}else if(a===`question`||a===`try`){let o=v.getBoundingClientRect();if(L=(o.left+o.right)/2>e*.6?o.left-S.getBoundingClientRect().left:0)n=(e-L)/2,i=Math.min(1,L/t/gS);else if(a===`try`&&t>e){let n=l.offsetTop+c.offsetHeight,a=v.offsetTop-n;r=t/2-(n+a/2),oe=et(),se=performance.now(),i=Math.min(oe,Math.max(.6,a*gS/e))}else r=(t-o.top)/2}z={x:n,y:Math.min(r,t*.3),zoom:i};let o=l.offsetTop+c.offsetHeight,s=L?t:v.offsetTop||t,u=L||e;ue={x:u/2,y:(o+s)/2,w:u/2,h:Math.max(1,(s-o)/2)},B.fit(ue),fe()}function et(){let e=S.clientWidth,n=S.clientHeight,r=t.run?.sim?.shot;if(!r||!I.working)return 1;let i=v.offsetTop-l.offsetTop-c.offsetHeight,a=I.working.span(r,e/n,1.1*i/n);return a?Math.min(1,Math.max(eC,(1-52/e)/a)):1}function tt(){if(B.on||S.clientHeight<=S.clientWidth||performance.now()-se<500||(se=performance.now(),I.working?.held))return;let e=et();(e<oe-.02||e>oe*1.12)&&_e()}function nt(){let[e,t]=[S.clientWidth,S.clientHeight],n=S.dataset.phase===`try`&&t>e,r=n=>{v.classList.toggle(`is-sliding`,n),F&&(F.sliding=n),ie={w:e,h:t}};v.classList.contains(`is-sliding`)&&(!n||e!==ie.w||t>ie.h*1.2)&&r(!1),n&&!v.classList.contains(`is-sliding`)&&v.offsetHeight>t*_S&&r(!0);let i=v.classList.contains(`is-tight`);M&&!i&&M.offsetHeight&&(ae=M.offsetHeight+8),n&&!i&&v.offsetHeight>t*_S?v.classList.add(`is-tight`):i&&(!n||v.offsetHeight+ae<t*.43000000000000005)&&v.classList.remove(`is-tight`)}function rt(e){d(v,h(`div`,{class:`st-try`},h(`span`,{class:`vsc-eyebrow`,text:`Try it`}),h(`p`,{class:`st-tryit`,text:nC(e.station.tryIt)})),h(`div`,{class:`st-actions`},de(`Start`,`station-next`,()=>t.stationNext(),`vsc-btn is-primary st-go`,o.next))),v.querySelector(`.st-go`)?.focus({preventScroll:!0})}function it(e){let n=e.sim;n&&(j=h(`div`,{class:`st-tiles`,attrs:{"aria-live":`polite`,"data-test":`station-readout`}}),at(n.readout()),F=new sS(()=>t.reducedMotion),ot(n.controls()),ee=h(`div`,{class:`st-own`}),d(ee,n.panel),N=n.hint(),M=h(`p`,{class:`st-hint`,attrs:{"aria-live":`polite`,"data-test":`station-hint`},text:N}),P=de(`Continue`,`station-next`,()=>t.stationNext(),`vsc-btn is-primary st-go`,o.next),P.disabled=!0,P.setAttribute(`aria-label`,`Continue`),d(v,j,ee,h(`div`,{class:`st-actions`},F.el,M,h(`div`,{class:`st-last`},P))),T=!1,v.classList.remove(`is-tight`,`is-sliding`),v.focus({preventScroll:!0}))}function at(e){k=e.map(e=>{let t=h(`strong`,{class:`st-tile-value vsc-num`,text:nC(e.value)}),n=h(`span`,{class:`st-tile-label`,text:e.label});return{value:t,label:n,box:h(`div`,{class:e.label===`Your task`?`st-tile is-task`:`st-tile`},n,t),text:e.value,name:e.label,tone:``}}),j&&d(j,...k.map(e=>e.box))}function ot(e){A=e.map((e,n)=>{let r=e.icon??(e.main?`none`:n===0?`left`:`right`),i=de(e.label,`sim-${e.id}`,()=>{},e.main?`vsc-btn is-primary st-ctl is-main`:`vsc-btn st-ctl`,r===`none`?void 0:o[r],r===`left`);return i.classList.toggle(`is-plain`,!e.icon),y(i,()=>t.run?.sim?.controls().find(t=>t.id===e.id&&!t.disabled)?.run()),{button:i,id:e.id,label:e.label}}),F&&d(F.buttons,...A.map(e=>e.button))}function st(t){let n=t.sim;if(!n)return;let r=n.readout();r.length!==k.length&&at(r),r.forEach((e,t)=>{let n=k[t];if(!n)return;n.text!==e.value&&(n.text=e.value,n.value.textContent=nC(e.value)),n.name!==e.label&&(n.name=e.label,n.label.textContent=e.label);let r=e.tone??``;n.tone!==r&&(n.tone=r,n.box.classList.toggle(`is-ok`,r===`ok`))});let i=n.controls(),a=n.panel??null;if((ee?.firstElementChild??null)!==a||i.map(e=>e.id).join()!==A.map(e=>e.id).join()){let e=v.contains(document.activeElement);ot(i),ee&&d(ee,a),e&&v.focus({preventScroll:!0}),_e()}let o=!1;for(let e of A){let t=i.find(t=>t.id===e.id),n=!t||!!t.disabled;if(e.button.disabled!==n&&(e.button.disabled=n,o=!0),t&&t.label!==e.label){e.label=t.label;let n=e.button.querySelector(`span`);n&&(n.textContent=t.label)}}o&&F?.follow();let s=n.hint();M&&s!==N&&(N=s,M.textContent=s);let c=n.solved;P&&P.disabled===c&&(P.disabled=!c),c!==T&&(T=c,v.classList.toggle(`is-solved`,c),c&&e.sound(`right`)),ct(n.labels?.()??[])}function ct(e){let n=new Set,r=e.length?S.getBoundingClientRect():null,i=r?c.getBoundingClientRect():null,a=Math.round(L||(r?.width??0));if(r&&a!==R){R=a,_.style.setProperty(`--room`,`${R}px`);for(let e of O.values())e.w=0}let o=[];for(let a of e){n.add(a.id);let e=O.get(a.id);if(!e){let t=h(`strong`),n=h(`span`),r=h(`div`,{class:`st-tag is-${a.id}`},t,n);_.append(r),O.set(a.id,e={el:r,text:t,sub:n,x:0,y:0,w:0,h:0})}(e.text.textContent!==a.text||e.sub.textContent!==(a.sub??``))&&(e.text.textContent=a.text,e.sub.textContent=a.sub??``,e.w=0);let s=t.toScreen(a.position,te);if(e.el.hidden=!s,!s)continue;e.w||(e.w=e.el.offsetWidth,e.h=e.el.offsetHeight);let c=te.y-10;if(r&&i&&i.width){let t=i.bottom-r.top+4;te.x+e.w/2>i.left-r.left&&te.x-e.w/2<i.right-r.left&&c-e.h<t&&(c=t+e.h)}e.x=te.x,e.y=c,o.push(e)}r&&eo(o,R);for(let e of O.values())e.el.hidden||(e.el.style.transform=`translate(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px) translate(-50%, -100%)`);for(let[e,t]of O)n.has(e)||(t.el.remove(),O.delete(e))}function lt(e){let n=e.station,r=mS(n.diagram),i=r?h(`figure`,{class:`st-figure`}):null;i&&r&&(i.innerHTML=r);let a=function(e){let t=nS[e.id]??[...eS(e),...tS[e.id]??[]];return t.filter((e,n)=>t.findIndex(t=>t.url===e.url)===n).slice(0,5)}(n),s=n.syllabus.map(e=>`${e.subject}${e.code?` ${e.code}, topic ${e.topic}`:``}${e.note?`: ${e.note}`:``}`).join(`; `);d(b,h(`div`,{class:`st-scroll`},h(`span`,{class:`vsc-eyebrow`,text:`Why it works`}),h(`h3`,{class:`st-side-title vsc-display`,text:n.title}),h(`ol`,{class:`st-explain`,attrs:{"data-test":`station-explain`}},...n.explain.map(e=>h(`li`,{text:nC(e)}))),i,n.further?h(`section`,{class:`st-further`,attrs:{"data-test":`station-further`}},h(`h4`,{text:`Going further, to A-Level`}),...n.further.map(e=>h(`p`,{text:nC(e)}))):null,h(`p`,{class:`st-syllabus vsc-muted`,text:`Syllabus: ${s}`}),a.length?h(`nav`,{class:`st-refer`,attrs:{"aria-label":`Notes to read`,"data-test":`station-more`}},h(`h4`,{text:`For more, refer to`}),h(`ul`,{},...a.map(rC))):null),h(`footer`,{class:`st-foot`},de(e.right.every(Boolean)?`Back to the questions`:`Check your understanding`,`station-next`,()=>t.stationNext(),`vsc-btn is-primary st-go`,o.next))),b.setAttribute(`aria-label`,`Explanation`),b.focus({preventScroll:!0})}function ut(n){let r=n.checkIndex,i=n.station.checks[r],a=n.station.checks.length,s=r+1>=a,c=h(`div`,{class:`st-note`,attrs:{role:`status`,"data-test":`station-feedback`}}),l=de(s?`Get your stamp`:`Next question`,`station-check-next`,()=>t.checkNext(),`vsc-btn is-primary st-go`,o.next),u=de(`Read the explanation again`,`station-back`,()=>t.stationBack(),`vsc-btn is-quiet is-small`,o.back,!0),f=()=>{let e=c.parentElement;if(!e)return;let t=c.getBoundingClientRect().bottom-e.getBoundingClientRect().bottom+12;t>0&&(e.scrollTop+=t)},p=()=>{c.className=`st-note is-ok`,d(c,h(`strong`,{},V(o.tick,18),`Correct`),h(`p`,{text:nC(i.feedback)})),l.disabled=!1,u.hidden=!0,f()},m=e=>{c.className=`st-note is-warn`;let t=e>1?`Not yet. The explanation has what you need.`:`Not quite. Have another go.`;d(c,h(`strong`,{text:t})),D={index:r,text:t},c.style.animation=`none`,c.offsetWidth,c.style.animation=``,f()},g=n=>{let i=t.answerCheck(n);return i?(e.sound(i.correct?`right`:`wrong`),i.correct?p():m(t.run?.attempts[r]??1),i.correct):null},_=i.kind===`mcq`?dt(i,r,n,g):ft(i,n,g);l.disabled=!n.right[r],d(b,h(`div`,{class:`st-scroll`},h(`div`,{class:`st-check-head`},h(`span`,{class:`vsc-eyebrow`,text:a>1?`Check ${r+1} of ${a}`:`Check`}),h(`span`,{class:`st-pips`},...n.station.checks.map((e,t)=>h(`i`,{class:n.right[t]?`is-done`:t===r?`is-on`:``})))),h(`h3`,{class:`st-prompt`,attrs:{"data-test":`station-check-prompt`},text:nC(i.prompt)}),_.el,c),h(`footer`,{class:`st-foot`},u,l)),b.setAttribute(`aria-label`,`Check ${r+1} of ${a}`),n.right[r]?(p(),l.focus({preventScroll:!0})):(D?.index===r&&(c.className=`st-note is-warn`,d(c,h(`strong`,{text:D.text}))),_.focus())}function dt(e,t,n,r){let i=n.right[t],a=iS(n.station.id,t,e.options.length).map((n,o)=>{let s=e.options[n],c=h(`button`,{class:`st-option`,attrs:{type:`button`,"data-test":`opt-${n}`}},h(`b`,{text:hS[o]}),h(`span`,{text:nC(s)}));return i?(c.disabled=!0,n===e.answer&&c.classList.add(`is-right`)):E[t].has(n)&&(c.disabled=!0,c.classList.add(`is-wrong`)),c.addEventListener(`click`,()=>{let e=r(n);if(e!==null){if(e){c.classList.add(`is-right`);for(let e of a)e.disabled=!0;b.querySelector(`.st-go`)?.focus({preventScroll:!0})}else E[t].add(n),c.classList.add(`is-wrong`),c.disabled=!0,a.find(e=>!e.disabled)?.focus({preventScroll:!0})}}),c});return{el:h(`div`,{class:`st-options`,attrs:{role:`group`,"aria-label":`Answers`}},...a),focus:()=>b.focus({preventScroll:!0})}}function ft(e,t,n){let r=t.right[t.checkIndex],i=h(`input`,{class:`vsc-input st-answer`,attrs:{type:`text`,inputmode:`decimal`,autocomplete:`off`,"aria-label":e.unit?`Your answer in ${e.unit}`:`Your answer`,"data-test":`answer`,enterkeyhint:`done`}}),a=de(`Check`,`mark`,()=>s(),`vsc-btn`),o=h(`p`,{class:`st-answer-warn vsc-muted`,attrs:{hidden:!0},text:`Type your answer as a number.`});r&&(i.value=String(e.answer),i.disabled=a.disabled=!0);function s(){if(!f(i.value).length){o.hidden=!1,i.focus();return}o.hidden=!0;let e=n(i.value);e?(i.disabled=a.disabled=!0,b.querySelector(`.st-go`)?.focus({preventScroll:!0})):e===!1&&(i.focus(),i.select())}return i.addEventListener(`keydown`,e=>{e.key===`Enter`&&(e.preventDefault(),s())}),{el:h(`div`,{class:`st-number`},h(`div`,{class:`st-number-row`},i,h(`span`,{class:`st-unit`,text:e.unit}),a),o),focus:()=>i.focus({preventScroll:!0})}}function pt(e){let t=[];for(let n of e)n.kind===`xp`?t.push(h(`li`,{class:`is-xp`},h(`b`,{class:`vsc-num`,text:`+${n.amount} XP`}),h(`span`,{text:n.reason}))):n.kind===`badge`?t.push(h(`li`,{class:`is-badge`},h(`b`,{text:`Badge`}),h(`span`,{text:`${n.badge.title}: ${n.badge.text}`}))):n.kind===`level`?t.push(h(`li`,{class:`is-level`},h(`b`,{text:`New level`}),h(`span`,{text:n.title}))):n.kind===`quest-step`?t.push(h(`li`,{class:`is-quest`},h(`b`,{text:`Quest`}),h(`span`,{text:n.text}))):n.kind===`quest-done`&&t.push(h(`li`,{class:`is-quest`},h(`b`,{text:`Quest complete`}),h(`span`,{text:n.quest.title})));return t}function mt(n){let r=pt(n.rewards),i=de(`Keep exploring`,`station-next`,()=>t.stationNext(),`vsc-btn is-primary st-go`,o.next);d(x,h(`div`,{class:`st-stamp-card vsc-card`,attrs:{role:`group`,"aria-label":`Station complete`,"data-test":`station-stamp`}},ea(h(`div`,{class:`st-ink${n.repeat?` is-repeat`:``}`},function(e){let t=document.createElementNS(`http://www.w3.org/2000/svg`,`svg`);return t.setAttribute(`viewBox`,`0 0 200 200`),t.setAttribute(`class`,`st-ink-art`),t.setAttribute(`aria-hidden`,`true`),t.innerHTML=`
    <defs>
      <path id="st-arc-top" d="M 30 100 A 70 70 0 0 1 170 100"/>
      <path id="st-arc-bottom" d="M 22 100 A 78 78 0 0 0 178 100"/>
    </defs>
    <circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" stroke-width="5"/>
    <circle cx="100" cy="100" r="85" fill="none" stroke="currentColor" stroke-width="1.5"/>
    <circle cx="100" cy="100" r="52" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="2 5"/>
    <text font-size="17" font-weight="800" letter-spacing="3" fill="currentColor" text-anchor="middle"><textPath href="#st-arc-top" startOffset="50%">SCIENCE CENTRE</textPath></text>
    <text font-size="14" font-weight="700" letter-spacing="4" fill="currentColor" text-anchor="middle"><textPath href="#st-arc-bottom" startOffset="50%">${e.syllabus[0]?.subject.toUpperCase()??`SCIENCE`} · STATION</textPath></text>
    <path d="M72 102l20 20 38-44" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`,t}(n.station)),gi(n.station.hall)),h(`h3`,{class:`vsc-display`,text:n.repeat?`Station done again`:`Stamp added to your passport`}),h(`p`,{class:`vsc-muted`,text:n.repeat?`Your stamp for this station is already in your passport.`:n.station.title}),r.length?h(`ul`,{class:`st-gains`,attrs:{"data-test":`station-gains`}},...r):null,i)),e.sound(`stamp`),i.focus({preventScroll:!0})}function ht(){S.hidden=!0,C=w=``,d(v),d(b),d(x),d(_),O=new Map,k=[],A=[],F=ee=P=j=null,D=null,v.classList.remove(`is-solved`,`is-tight`,`is-sliding`),he(!1),B.back(),ce=null,e.hush(`none`),t.setViewShift(0,0)}t.events.on(`station`,t=>{if(!t){S.hidden||ht();return}if(t.station.id!==C){C=t.station.id,w=``,E=t.station.checks.map(()=>new Set),D=null;let e=t.station;d(a,`${gi(e.hall).name} · Station ${e.number}`,h(`span`,{class:`st-eyebrow-extra`,text:` · ${e.syllabus[0]?.subject??`Science`}`})),s.textContent=e.title,S.hidden=!1}let n=`${t.phase}:${t.checkIndex}`;n!==w&&(w=n,S.dataset.phase=t.phase,e.hush(innerWidth<560||innerHeight<481?`all`:`none`),t.phase!==`try`&&(ct([]),v.classList.remove(`is-solved`),k=[],A=[],F=ee=P=j=null),t.phase!==`question`&&t.phase!==`try`&&d(v),t.phase!==`explain`&&t.phase!==`check`&&d(b),t.phase!==`stamp`&&d(x),t.phase===`question`?rt(t):t.phase===`try`?it(t):t.phase===`explain`?lt(t):t.phase===`check`?ut(t):mt(t),B.back(),he(t.phase===`try`),_e()),t.phase===`try`&&st(t)}),t.events.on(`frame`,()=>{let e=t.run;!S.hidden&&e?.phase===`try`&&e.sim&&(ge(),tt(),ct(e.sim.labels?.()??[]))});let gt=()=>{S.hidden||_e()};addEventListener(`resize`,gt),typeof ResizeObserver==`function`&&(new ResizeObserver(gt).observe(S),new ResizeObserver(()=>{if(!(S.hidden||v.offsetHeight===ne)){if(v.offsetHeight>ne)return _e();window.clearTimeout(re),re=window.setTimeout(gt,1200)}}).observe(v))}function aC(e){let{game:t,store:n,input:r,root:i}=e,a=r9(i,t,r),o=()=>{let e=n.data.settings;document.documentElement.classList.toggle(`vsc-large`,e.largeText),document.documentElement.classList.toggle(`vsc-calm`,t.reducedMotion),R(e.volume,e.muted)};n.subscribe(o),o();for(let t of[ua,go,ei,fS,io,ri,to,p7])t.mount(a,e);for(let t of[r7,e5,n5,e7,l8,i8,ab,mb,o7,h6])t.register(a,e);t.events.on(`sound`,e=>a.sound(e));let s=!!e.account.state.player;e.account.subscribe(e=>{s&&!e.player&&e.ended&&a.toast({title:`Signed out of your class`,text:`Sign in again to keep saving to your class. Nothing you did here is lost.`,tone:`note`,seconds:9,here:!0}),s=!!e.player}),e.skipIntro||a.onChange(e=>{e===null&&queueMicrotask(()=>!a.current&&!n.data.look&&t.mode===`explore`&&a.open(`designer`))});let c=oe();if(e.teacherFirst){a.open(`teacher`);let t=!1;a.onChange(n=>{n!==null||t||(t=!0,e.skipIntro||queueMicrotask(()=>a.open(`start`)))})}else c?queueMicrotask(()=>c===`class`?t.returnToMini(`baduanjin`):t.returnToMini(`tongue-check`,`mirror`)):e.skipIntro||a.open(`start`)}export{aC as mountUi};