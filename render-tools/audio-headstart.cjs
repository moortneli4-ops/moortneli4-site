'use strict';

// When the chart itself was already cached, a synchronous AudioContext
// setup can stall a nearly complete IndexedDB read. Let the disk result
// start decoding before creating the rest of the graph. Never wait on HTTP.
module.exports=({main,worker})=>{
  function edit(from,to) {
    const i=main.indexOf(from);
    if(i<0||i!==main.lastIndexOf(from))throw Error('Audio scheduling anchor: '+from);
    main=main.slice(0,i)+to+main.slice(i+from.length);
  }
  edit('const hit=await readDisk(url,signal);',
    `const pending={url,read:readDisk(url,signal)};
     __v3Reading=pending;
     const hit=await pending.read;
     if(__v3Reading===pending)__v3Reading=null;`);
  edit('if(n!==E1)return;W1(s,!!o),s1=r,t2(r.song)',
    `if(n!==E1)return;
    if(__v3Reading?.url===r.musicUrl) {
      let timer;
      try {
        await Promise.race([__v3Reading.read,new Promise(r=>{timer=setTimeout(r,26);})]);
      } finally { clearTimeout(timer); }
      if(n!==E1)return;
    }
    W1(s,!!o),s1=r,t2(r.song)`);
  // A warm song can finish decoding before the HUD. Show the real chart
  // then as well: SFX and effect preparation still gate playback/export.
  edit('let me=M.ready, hasAudio=false;', 'let me=M.ready;');
  edit('me.then(()=>{hasAudio=true},()=>{});', '');
  edit("const preview=!hasAudio && S1==='online' &&", "const preview=S1==='online' &&");
  edit("lQ.textContent = '可预览 · 音频加载中';","lQ.textContent = '可预览 · 准备播放中';");
  return {main:'let __v3Reading;\n'+main,worker};
};
