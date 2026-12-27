'use strict';

// A buffer already held by a running AudioBufferSourceNode is immutable.
// Replace the voice at a scheduled audio-context time, never at the last
// animation-frame timestamp. go() retains its single original output clock.
function __v4Attach(music, player, options, replace) {
  const {flow,complete}=music;
  let pending=!!flow;
  const state={
    get pending(){return pending;},
    poll(result) {
      if(!pending)return;
      const waiting=result.waiting && result.intendedPlaying;
      const was=flow.wanted;
      // If playback is close to the edge, use bytes already on hand
      // even when a stalled connection produces no new read() callbacks.
      const edge=flow.latest?.available;
      const near=result.position.phase==='playing' && result.intendedPlaying &&
        edge!=null && result.position.bufferSeconds-Is>edge-2*result.position.playbackRate;
      flow.wanted=waiting ? Math.max(0,(result.requestedSeconds??result.position.bufferSeconds)-Is) : near?edge:null;
      if(flow.wanted!=null && flow.wanted!==was)flow.request?.();
      options.streamChanged(waiting?'waiting':'true');
    }
  };
  if(!flow)return state;
  const update=part=>{
    if(options.signal.aborted || !pending)return;
    replace(part,true);
    player.install(part.buffer,part.duration);
    options.streamChanged('true',true);
  };
  const cleanup=()=>{
    flow.subscribers.delete(update);
    options.signal.removeEventListener('abort',cleanup);
  };
  flow.subscribers.add(update);
  options.signal.addEventListener('abort',cleanup,{once:true});
  if(flow.latest && flow.latest.buffer!==music.buffer)update(flow.latest);
  complete.then(full=>{
    cleanup();
    if(options.signal.aborted)return;
    pending=false;
    replace(full,false);
    player.install(full.buffer,null);
    options.streamChanged(null,true);
  }).catch(err=>{
    cleanup();
    if(!options.signal.aborted)options.streamError(Error(/音乐加载失败/.test(err?.message)?err.message:'音乐加载失败 · '+(err?.message||err)));
  });
  return state;
}

// Preserve the loop selection when the exact end padding becomes known.
function __v4Duration(duration) {
  if(duration===l1)return;
  if(A0<duration && (A0!==0 || j0!==l1)){
    if(j0===l1)j0=duration;
    $0=true;
  }
  T4.setDurationSeconds(duration);
}
function __v4Status(value) {
  if((document.body.dataset.streaming||null)===value)return;
  if(value)document.body.dataset.streaming=value;
  else delete document.body.dataset.streaming;
  if(c1==='ready'){
    lQ.textContent=value==='waiting'?'正在缓冲 · 可拖动':value?'可播放 · 下载中':'已就绪';
    W0();
  }
}

module.exports=({main,worker})=>{
  function edit(from,to) {
    const i=main.indexOf(from);
    if(i<0 || main.lastIndexOf(from)!==i)throw Error('Transport anchor: '+from);
    main=main.slice(0,i)+to+main.slice(i+from.length);
  }
  // Virtual duration drives the timeline. Each voice also keeps its actual
  // length: on underrun the transport holds the last real frame. Polling
  // uses the same paused-seek machinery for targets not yet downloaded.
  edit('function go(e,t,n){let r=t.sampleRate,i=t.length,a=i/r,',
    'function go(e,t,n,whole){let r=t.sampleRate,i=whole??t.length,a=i/r,');
  edit('Math.min(i,e.offsetFrames+Math.max(0,t-e.atContextTime)*r*e.playbackRate)',
    'Math.min(i,e.limit,e.offsetFrames+Math.max(0,t-e.atContextTime)*r*e.playbackRate)');
  edit('c&&g(c,a)>=i&&(c=null,u=i);','c&&g(c,a)>=Math.min(c.limit,i)&&(u=Math.min(c.limit,i),c=null);');
  edit('S=(a,u)=>{if(!Number.isFinite(u)||u<0||u>=i)', 'S=(a,u,upgrade=false)=>{if(!Number.isFinite(u)||u<0||u>=i)');
  // When starting from rest a single delayed render quantum could exhaust
  // the normal 256-frame lead. Leave room for the first start() to reach
  // the audio thread. A running handoff still uses the exact old clock.
  edit('f.connect(n),a=_(a),o.set(p,{source:f,at:a}),f.start(a,u/r)',
    `f.connect(n);
     a=_(a);
     if(whole!=null && !c)a=Math.max(a,e.currentTime+.024);
     if(upgrade && c)u=g(c,a);
     o.set(p,{source:f,at:a});f.start(a,u/r)`);
  edit('c&&g(c,a)<i&&C(c,a);let m=Object.freeze({voice:p,',
       'c&&g(c,a)<Math.min(c.limit,i)&&C(c,a);let m=Object.freeze({voice:p,limit:t.length,');
  edit('if(!n)throw Error(`Current music voice disappeared before its handoff`);',
       'if(!n&&e.limit<i)return;if(!n)throw Error(`Current music voice disappeared before its handoff`);');
  edit('if(t>=i)return null;if(!n)throw Error(`Active music source is missing`);',
       'if(t>=Math.min(i,c.limit)||!n&&c.limit<i)return null;if(!n)throw Error(`Active music source is missing`);');
  edit('return n<i&&C(c,t),l={at:t,next:null,heldFrame:n}', 'return n<Math.min(c.limit,i)&&C(c,t),l={at:t,next:null,heldFrame:n}');
  edit('return{durationSeconds:a,read:y,scheduledPosition()',`return{
      get durationSeconds(){return a;},
      get available(){return t.length/r;},
      install(buffer,seconds){
        m();
        t=buffer;
        i=seconds==null?t.length:Math.round((seconds+2*Is)*r);
        a=i/r;
        u=Math.min(u,i);
        if(l)l.heldFrame=Math.min(l.heldFrame,i);
      },
      upgrade(at){
        if(!c || c.limit===t.length)return null;
        const end=c.atContextTime+(c.limit-c.offsetFrames)/(r*c.playbackRate);
        at=Math.min(end,at);
        const frame=g(c,at);
        return frame<i && frame<t.length ? S(at,frame,true) : null;
      },
      read:y,scheduledPosition()`);
  edit('i=go(t,n,e.destination??t.destination)', 'i=go(t,n,e.destination??t.destination,e.virtualFrames)');
  edit('Object.freeze({durationSeconds:i.durationSeconds,activate()', `Object.freeze({
    get durationSeconds(){return i.durationSeconds;},
    install(buffer,seconds){
      i.install(buffer,seconds);e.buffer=n=buffer;
      if(l!==null)l=Math.min(l,i.durationSeconds);
      for(const target of [p,f])if(target)target.seconds=Math.min(target.seconds,i.durationSeconds);
    },activate()`);
  // Keep the play intent c while blocked, so a new buffer resumes at the
  // requested sample. A pause, second seek or cancellation can supersede it.
  edit('let s=l??p?.seconds??null;s===null?c&&e.phase!==`playing`?',`let s=l??p?.seconds??null;
    if(c && i.available<i.durationSeconds && (s??e.bufferSeconds)>=i.available) {
      if(e.phase==='playing')d=i.pause(a);
      else if(s!==null){i.seekPaused(s);l=null;p=null;u=false;}
    } else if(s===null && c && e.phase==='playing' && e.playbackRate===o){
      d=i.upgrade(n);
    } else s===null?c&&e.phase!=='playing'?`);
  edit('p=null),e=i.read()}return Object.freeze({position:e,scheduledPosition:i.scheduledPosition()',`p=null);
    e=i.read()}
    const waiting=c && i.available<i.durationSeconds && (l??e.bufferSeconds)>=i.available;
    return Object.freeze({waiting,position:e,scheduledPosition:i.scheduledPosition()`);
  edit('transitioning:d!==null,needsFrame:d!==null||l!==null', 'transitioning:waiting||d!==null,needsFrame:c&&!waiting&&e.phase===`paused`||d!==null||l!==null');
  // Install the complete buffer for playback AND offline export. Pitch
  // preservation uses a worklet initialized with complete PCM, so bypass it.
  edit('let {buffer:f,duration:s}=await __mtnMusic(t,e);', 'let music=await __mtnMusic(t,e),{buffer:f,duration:s}=music;');
  edit('let m=vo({context:t,...p,initialSeconds:', 'let m=vo({context:t,...p,virtualFrames:music.flow?Math.round((s+2*Is)*t.sampleRate):null,initialSeconds:');
  edit('return o=m,{get durationSeconds(){return s+Math.max(0,i)}',`
    const stream=__v4Attach(music,m,e,(next,partial)=>{
      d=partial?null:next.buffer;s=next.duration;
    });
    if(stream.pending)d=null;
    return o=m,{get streaming(){return stream.pending;},get durationSeconds(){return s+Math.max(0,i)}`);
  edit('poll(){let e=m.poll();return g(e.position.playbackRate)', 'poll(){let e=m.poll();stream.poll(e);return g(e.position.playbackRate)');
  edit('M=zs({preservePitch:e.preservePitch,assetBase:b,','M=zs({streamChanged,streamError:it,preservePitch:e.preservePitch,assetBase:b,');
  edit('st=Hm(t,e.resolution??`auto`,()=>!Me||Ne,ot),ct=',`
    streamChanged=(state,changed=false)=>{
      if(!o()||!j)return;
      if(changed){
        if(!state){
          ue=j.durationSeconds;
          de=Math.min(de,ue);
          if(Te)Te.seconds=Math.min(Te.seconds,ue);
          __v4Duration(ue);
        }
        ot();
      }
      __v4Status(state);
    },
    st=Hm(t,e.resolution??'auto',()=>!Me||Ne,ot),ct=`);
  edit("v=Ce;r.setStatus('ready');","v=Ce;__v4Status(j.streaming?'true':null);r.setStatus('ready');");
  edit('lQ.textContent=`已就绪`,Q0','lQ.textContent=document.body.dataset.streaming?"可播放 · 下载中":"已就绪",Q0');
  edit('if(e===\'ready\'||e===\'error\')__v2StopSelection();',
       "if(e!=='ready')delete document.body.dataset.streaming; if(e==='ready'||e==='error')__v2StopSelection();");
  edit('u$.disabled=!e||s0||!Q1()', 'u$.disabled=!e||s0||!!document.body.dataset.streaming||!Q1()');
  edit('async exportVideo(i,c,l,u){if(!Me||!j||Ne||C)', 'async exportVideo(i,c,l,u){if(j?.streaming)throw Error("音乐仍在下载，请稍后再导出");if(!Me||!j||Ne||C)');
  return {main:[__v4Attach,__v4Duration,__v4Status].join('\n')+'\n'+main,worker};
};
