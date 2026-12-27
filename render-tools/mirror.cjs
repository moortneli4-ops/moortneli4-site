'use strict';

// Target the render bundle from 6431d7d. Reject a stale or ambiguous anchor
// instead of silently shipping an inconsistent main-thread / worker pair.
function replaceOnce(source, before, after) {
  const offset = source.indexOf(before);
  if (offset === -1 || source.indexOf(before, offset + 1) !== -1) {
    throw new Error('Expected one mirror patch anchor: ' + before);
  }
  return source.slice(0, offset) + after + source.slice(offset + before.length);
}

module.exports = function patchMirror({main, worker}) {
  // 'or' is the lxchu table with assignSla replaced by a prefiltered lookup.
  // Keep the postprocessing order and preserve the optional step-count limit.
  worker = replaceOnce(worker, 'for(;f<m;f++)Sn[f](d);', 'for(;f<m;f++)or[f](d);');

  main = replaceOnce(main,
    'function HD(e){return ID(e.bytes,{...e,includeMirror:!0,',
    'function HD(e,includeMirror=false){return ID(e.bytes,{...e,includeMirror,');
  // Once the opposite direction has been requested, judgement updates must
  // regenerate both sets of effects. A new difficulty starts single-sided.
  main = replaceOnce(main, 'i=HD(v),o=()=>i.dispose()', 'i=HD(v,!!g.chart.mirrored),o=()=>i.dispose()');

  // The normal replacement path prepares the required textures and models.
  // Preserve the current timeline, sounds and live play state just as the
  // built-in showRecorded() and setLiveSlack() methods do.
  main = replaceOnce(main,
    'replaceChart(t,n){j(t,n,e.live?.(t))},showRecorded()',
    'replaceChart(t,n){j(t,n,e.live?.(t))},attachMirror(layout){j({..._,mirrored:layout},T,l)},showRecorded()');

  // Zk keeps the chart in v, committed judge row in O and current direction
  // in te. Use the original full computation on first demand so that the
  // mirrored layout and its effects share exactly the same original runs.
  // Reuse the cancellation and UI lock used for difficulty changes. When a
  // newer change supersedes us, only its owner may unlock controls or resume.
  main = replaceOnce(main, 'let lt=async()=>{if(E?.abort(),E=null,', `
    let mirrorGoal=te, pendingMirror=null;
    function applyMirror(direction) {
      const layout=g.chart;
      _e?.reset();
      he?.selectScore(direction===v.mirror?layout.score:layout.mirrored.score,Ve(de));
      He();
      g.selectMirror(direction);
      k.selectMirror(direction);
      te=direction;
      ot();
    }
    async function prepareMirror() {
      const resume=Ce;
      dt.pause();
      E?.abort();
      E=null;
      const owner=new AbortController();
      T=pendingMirror=owner;
      const request=In([a,owner.signal]);
      C=true;
      r.setChangingDifficulty(true);
      let session;
      try {
        session=HD(v,true);
        const result=await session.compute(N,request.signal,O);
        if(request.signal.aborted)return;
        if(!result.mirrored)throw Error("缺少镜像谱面数据");
        await y?.ensureEffects(result.mirrored.effects,fe);
        if(request.signal.aborted)return;
        g.attachMirror(result.mirrored);
        if(mirrorGoal!==te)applyMirror(mirrorGoal);
      } catch (error) {
        if(!request.signal.aborted)it(error);
      } finally {
        session?.dispose();
        request.dispose();
        if(pendingMirror===owner)pendingMirror=null;
        if(o()&&T===owner){
          T=null;
          C=false;
          r.setChangingDifficulty(false);
          lt().catch(it);
          if(resume)dt.toggle();
          ot();
        }
      }
    }
    let lt=async()=>{if(E?.abort(),E=null,`);
  main = replaceOnce(main,
    'selectMirror(e){let t=g?.chart;_e?.reset(),t&&v&&(he?.selectScore(e===v.mirror?t.score:t.mirrored?.score??t.score,Ve(de)),He()),g?.selectMirror(e),k?.selectMirror(e),te=e,ot()}',
    `selectMirror(direction){
      if(pendingMirror&&T===pendingMirror){mirrorGoal=direction;return}
      if(!o()||!v||!g||!Me||Ne||C||direction===te)return;
      mirrorGoal=direction;
      if(direction===v.mirror||g.chart.mirrored)return applyMirror(direction);
      return prepareMirror().catch(it)
    }`);
  return {main, worker};
};
