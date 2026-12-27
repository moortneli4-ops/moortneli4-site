'use strict';

// Start only the selected online track. HDD and override files take priority.
// WORLD'S END uses the origin ID from the chart, so defer that lookup.
function __v2StartTrack(id, difficulty, signal) {
  const song = f4.get(id);
  if (C || h4.has(id) || C1?.songs.some(row => row.id === id && row.audioFile) ||
      difficulty === Rn || song?.defaultDifficulty === Rn ||
      song?.diffs?.some(d => d.d === Rn)) return;
  __v2Prefetch(xe(id), signal);
}
function __v2StopSelection() {
  __v2Selection?.abort();
  __v2Selection = null;
}
function __v2ShowChart() {
  if (!o1 || c1 !== 'loading') return;
  document.body.dataset.preview = 'ready';
  lQ.textContent = '可预览 · 音频加载中';
  X0();
  W0();
  __mtnEvents.dispatchEvent(new Event('preview'));
}
function __v2CanScrub() {
  return !!o1 && document.body.dataset.preview === 'ready' && !s0 && !K0 && !D1 && !d1;
}

// Reopening the active title from the search results should reset its score
// and seek to the beginning. Re-read the chart before reusing the scene. A
// retry, a new local file, a different track or any byte change takes x4.
async function __v2Choose(id, requested) {
  const previous=k1, player=o1, version=E1;
  const normal=()=>x4(id,requested);
  if(S1!=='online'||p4!==id||s1!==previous||previous?.musicId!==id||
     !player||c1!=='ready'||K0||s0||d1||D1||C||h4.has(id)||
     C1?.songs.some(row=>row.id===id&&row.audioFile)||!f4.has(id))return normal();
  const difficulty=requested??f4.get(id).defaultDifficulty;
  const current=()=>o1===player && version===E1 && c1==='ready';
  player.pause();
  T4.setChangingDifficulty(true);
  let fresh;
  try {
    fresh=await qn({assetBase:v1,musicId:id,difficulty,mirror:$.mirror,signal:AbortSignal.timeout(3e4)});
  } catch {
    // Use the normal error/retry flow if the chart cannot be verified.
  } finally {
    if(current())T4.setChangingDifficulty(false);
  }
  if(!current())return;
  if(!fresh||fresh.musicUrl!==previous.musicUrl||fresh.config!==previous.config||
     fresh.bytes.length!==previous.bytes.length||
     !fresh.bytes.every((b,i)=>b===previous.bytes[i]))return normal();
  pQ.value='';
  b4();
  await __mtnDifficulty(fresh.difficulty,true);
}

module.exports = ({main,worker}) => {
  function change(old, replacement) {
    const i=main.indexOf(old);
    if(i<0 || i!==main.lastIndexOf(old)) throw Error('Preview anchor: '+old);
    main=main.slice(0,i)+replacement+main.slice(i+old.length);
  }

  change('else e&&x4(e)}),yQ.addEventListener','else e&&__v2Choose(e)}),yQ.addEventListener');
  change('function I4(e){if(e.online)return x4(e.id,e.difficulty);','function I4(e){if(e.online)return __v2Choose(e.id,e.difficulty);');
  change('async function __mtnDifficulty(difficulty) {','async function __mtnDifficulty(difficulty, reload=false) {');
  change('if (difficulty === chart.difficulty) return;', 'if (!reload && difficulty === chart.difficulty) return;');
  change('let n=++E1;if(S1===`local`', '__v2StopSelection();let n=++E1;if(S1===`local`');
  change('let n=++E1;if(K0=!0,W0()', '__v2StopSelection();let n=++E1;if(K0=!0,W0()');
  change('function S4(){S1=', 'function S4(){++E1;__v2StopSelection();S1=');
  change('window.addEventListener(`pagehide`,()=>{e.abort(),x1?.()', 'window.addEventListener(`pagehide`,()=>{__v2StopSelection();e.abort(),x1?.()');
  change('try{let r=await qn({assetBase:v1,musicId:e,difficulty:t??f4.get(e).defaultDifficulty,mirror:$.mirror,signal:AbortSignal.timeout(3e4)});',
    `try{
      const selection=__v2Selection=new AbortController();
      const difficulty=t??f4.get(e).defaultDifficulty;
      const deadline=In([selection.signal,AbortSignal.timeout(3e4)]);
      const chart=qn({assetBase:v1,musicId:e,difficulty,mirror:$.mirror,signal:deadline.signal});
      __v2StartTrack(e,difficulty,selection.signal);
      let r=await chart.finally(deadline.dispose);
    `);
  change('let o=de(e,r.stage),s=await fe(o);',
    'if(a || r.musicUrl!==xe(e))selection.abort();let o=de(e,r.stage),s=await fe(o);');
  change('p2(r,0)}catch(e){if(n!==E1)return;', 'p2(r,0)}catch(e){if(n!==E1)return;__v2StopSelection();');
  // Dispose pending speculation even when constructing the player fails.
  change('T4={setStatus(e){if(c1=e,', `T4={setStatus(e){
    delete document.body.dataset.preview;
    if(e==='ready'||e==='error')__v2StopSelection();
    if(c1=e,`);
  change('function e2(e=!1){Q0=', 'function e2(e=!1){delete document.body.dataset.preview;Q0=');
  change('GQ.disabled=!e,yQ.disabled=', 'GQ.disabled=!e&&!__v2CanScrub(),yQ.disabled=');
  change('gQ.disabled=s0||K0||D1||!v1||!b1||c1===`loading`','gQ.disabled=s0||K0||D1||!v1||!b1||(c1===`loading`&&!__v2CanScrub())');
  change('function O4(e){if(c1!==`ready`||!o1)', 'function O4(e){if(c1!==`ready`&&!__v2CanScrub()||!o1)');
  change('function k4(e){c1===`ready`&&O4(', 'function k4(e){(c1===`ready`||__v2CanScrub())&&O4(');
  // While audio is pending, scrub a real paused scene. No synthetic play
  // clock. Commit the last selected time when the decoded track is attached.
  change('scrub(e){!j||!Number.isFinite(e)', 'scrub(e){if(!j&&Me)return dt.seek(e);!j||!Number.isFinite(e)');
  change('x=e,j||(de=e);return}let t=Te?.resume', 'x=e;if(!j){de=e;if(Me){s?.resetBackgroundHistory();n.setSeconds(e);ot()}}return}let t=Te?.resume');
  // A stage can install after the first chart frame. Keep the original ready
  // event for error recovery (replacing the stage needs a complete player).
  change('async function Z0(signal) {','async function Z0(signal, event="ready") {');
  change("if(c1==='ready')return;", "if(c1==='ready'||event==='preview'&&__v2CanScrub())return;");
  change("__mtnEvents.removeEventListener('ready',ready)", "__mtnEvents.removeEventListener(event,ready)");
  change("__mtnEvents.addEventListener('ready',ready", "__mtnEvents.addEventListener(event,ready");
  change('await Z0(d);await new Promise(resolve=>requestAnimationFrame', 'await Z0(d,"preview");await new Promise(resolve=>requestAnimationFrame');
  change('X0(),__mtnEvents.dispatchEvent(new Event("ready"))','X0(),__mtnEvents.dispatchEvent(new Event("preview")),__mtnEvents.dispatchEvent(new Event("ready"))');

  change('let me=M.ready;for(let e of[w,T,E,O,se,me,ae])',`
    let me=M.ready, hasAudio=false;
    me.then(()=>{hasAudio=true},()=>{});
    for(let e of[w,T,E,O,se,me,ae])`);
  const effects='Promise.all([M.connectSfx(we.timeline),Se?.then(async e=>{o()&&(y=e,fe&&(await e.ensureEffects(we.effects,!0),ot()))})])';
  change('let Oe=await me;o()&&(j=Oe,ue=j.durationSeconds,de=Math.min(de,ue),j.seek(de),j.setPlaybackRate(ne),ie=ne,r.setDurationSeconds(ue),st.resize(),Me=!0,ze(de),ze(de),await '+effects+',o()&&(v=Ce,r.setStatus(`ready`),S?ut().catch(it):lt().catch(it)))',
    `
    const effectsReady=${effects};
    effectsReady.catch(()=>{});
    const preview=!hasAudio && S1==='online' && Number.isFinite(we.timeline.duration) && we.timeline.duration>0;
    if(preview) {
      ue=we.timeline.duration;
      r.setDurationSeconds(ue);
      st.resize();
      Me=true;
      ze(de);
      __v2ShowChart();
    }
    let Oe;
    try { Oe=await me; }
    catch (err) {
      if(!o() || !preview)throw err;
      // Keep the timeline usable and the original local-file/retry actions.
      __v2StopSelection();
      r.setError('音乐加载失败 · '+(err?.message||err));
      lQ.textContent='可预览 · 音频失败';
      W0();
      return;
    }
    if(!o())return;
    await effectsReady;
    if(!o())return;
    j=Oe;ue=j.durationSeconds;de=Math.min(de,ue);
    j.seek(de);j.setPlaybackRate(ne);ie=ne;
    r.setDurationSeconds(ue);st.resize();Me=true;
    ze(de);
    if(!preview)ze(de);
    v=Ce;r.setStatus('ready');
    S?ut().catch(it):lt().catch(it);
    `);
  const code=[__v2StartTrack,__v2StopSelection,__v2ShowChart,__v2CanScrub,__v2Choose].join('\n');
  return {main:'let __v2Selection;\n'+code+'\n'+main,worker};
};
