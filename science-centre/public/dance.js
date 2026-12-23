// The camera side of the 八段锦 class: it finds 33 points on the student's body in each picture and hands them to the game.
// The picture stays on the student's device. It is never saved, recorded or sent, and the camera stops when they leave.
// The tracker is MediaPipe Tasks Vision 0.10.21 with the pose landmarker (lite) model, both Apache-2.0, kept in pose/.
// It is loaded only after the student chooses to use the camera.
import {reader} from './moves.js';
const LINKS=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
const $=s=>document.querySelector(s);
export function makeDance(){
  const box=$('#dance'),eye=$('#eye'),video=$('#eye video'),cv=$('#eye canvas'),say=$('#eye p'),X=cv.getContext('2d');let run=0,stream=null,mark=null,read=null,note=()=>{};
  const o={state:'off',me:null,at:0,fresh:0,
    status(t){if(say.textContent!==t)say.textContent=t;},
    async open(changed){
      note=changed||note;o.close();const id=++run,set=(s,t)=>{if(id!==run)return;o.state=s;o.status(t);eye.hidden=s==='off'||s==='none';box.hidden=false;note(s,t);};
      set('asking','Waiting for the camera');
      try{
        if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(new Error(),{name:'NotFoundError'});
        const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30,max:30}}});
        if(id!==run){for(const t of s.getTracks())t.stop();return;}
        stream=s;video.srcObject=s;await video.play().catch(()=>{});if(id!==run)return;s.getVideoTracks()[0].onended=()=>{if(id===run){o.close();set2('The camera stopped. Turn it on again, or play by hand.');}};
      }catch(e){if(id!==run)return;const t=e.name==='NotAllowedError'||e.name==='SecurityError'?'The camera is not allowed here. If you have just allowed it, press again. You can also play by hand.':e.name==='NotFoundError'?'No camera was found. You can play by hand.':'The camera could not start. Another app may be using it. You can play by hand.';o.close();set2(t);return;}
      set('loading','Loading the movement tracker, about 9 MB');
      try{
        const V=await import('./pose/vision_bundle.js'),base=new URL('pose/',document.baseURI).href;
        if(!await V.FilesetResolver.isSimdSupported())throw new Error('simd');
        const r=await fetch(base+'pose_landmarker_lite.bin');if(!r.ok)throw new Error('model');const model=new Uint8Array(await r.arrayBuffer());if(id!==run)return;
        const m=await V.PoseLandmarker.createFromOptions({wasmLoaderPath:base+'vision_wasm_internal.js',wasmBinaryPath:base+'vision_wasm_internal.wasm'},{baseOptions:{modelAssetBuffer:model,delegate:'CPU'},runningMode:'VIDEO',numPoses:1});
        if(id!==run){m.close();return;}mark=m;
      }catch(e){if(id!==run)return;console.warn('Movement tracker:',e?.message||e);o.close();set2('The movement tracker did not load in this browser. You can play by hand.');return;}
      read=reader();document.body.classList.add('filmed');set('on','Step back until your hands and hips are in view');loop(id);
    },
    close(){document.body.classList.remove('filmed');run++;for(const t of stream?.getTracks()||[])t.stop();stream=null;video.srcObject=null;try{mark?.close();}catch{/* already closed */}mark=null;o.state='off';o.me=null;eye.hidden=true;X.clearRect(0,0,cv.width,cv.height);},
    // the words at the top of the class: movement, what to do, and how close the student is
    cue(zh,en,what,f=null){box.hidden=false;$('#cue').hidden=!en;for(const [q,t] of [['#cue b',zh],['#cue strong',en],['#cue span',what]])if($(q).textContent!==t)$(q).textContent=t;$('#cue i').hidden=f===null;if(f!==null){$('#cue u').style.width=`${Math.round(f*100)}%`;$('#cue i').className=f>.75?'good':f>.45?'fair':'';}},
    fit(w){box.style.width=`${w}px`;},
    hide(){box.hidden=true;$('#cue').hidden=true;}
  };
  const set2=t=>{o.state='none';note('none',t);};
  function loop(id){
    let last=-1;const next=ms=>setTimeout(()=>go(),ms),go=()=>{
      if(id!==run||!mark)return;const t=performance.now();if(video.readyState<2||video.currentTime===last||document.hidden){next(30);return;}last=video.currentTime;
      try{const r=mark.detectForVideo(video,t),P=r.landmarks?.[0],w=video.videoWidth,h=video.videoHeight;o.me=P?read(P,w/h,t/1000):null;o.at=t;o.fresh++;draw(P,w,h);
        o.status(!P||!o.me?'I cannot see you yet':!o.me.arms?'Step back so that both hands stay in view':o.me.legs?'I can see all of you':o.me.full?'I can see your arms and hips':'I can see your arms. Step back to show your hips');}
      catch(e){console.warn('Movement tracker:',e?.message||e);o.close();set2('The movement tracker stopped. You can play by hand.');return;}
      next(Math.max(45,(performance.now()-t)*1.2)); // leaves time for the game on slower machines
    };go();
  }
  function draw(P,w,h){
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}X.clearRect(0,0,w,h);if(!P)return;X.lineWidth=w/70;X.lineCap='round';
    for(const [a,b] of LINKS){const p=P[a],q=P[b];if((p.visibility??1)<.5||(q.visibility??1)<.5)continue;X.strokeStyle='#ffbe3d';X.beginPath();X.moveTo(p.x*w,p.y*h);X.lineTo(q.x*w,q.y*h);X.stroke();}
    X.fillStyle='#fff';for(const i of [0,11,12,13,14,15,16,23,24,25,26,27,28])if((P[i].visibility??1)>.5){X.beginPath();X.arc(P[i].x*w,P[i].y*h,w/85,0,7);X.fill();}
  }
  addEventListener('pagehide',()=>o.close());
  return o;
}
