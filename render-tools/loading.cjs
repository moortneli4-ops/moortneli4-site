'use strict';
// Cache completed, immutable resource data only. Never retain WebGL objects,
// ImageBitmaps, pending requests, or the AbortSignal of a previous player.
function __mtnCache() {
  const slots = new Map();
  return async function get(slot, key, signal, load) {
    signal?.throwIfAborted();
    const previous = slots.get(slot);
    if (previous?.key === key) return previous.value;
    slots.delete(slot);
    const value = await load();
    signal?.throwIfAborted();
    slots.set(slot,{key,value});
    return value;
  };
}
async function __mtnMusic(ctx, options) {
  const url = new URL(await options.musicAddress,location.href).href;
  const key = ctx.sampleRate+'|'+url;
  return __mtnUse('song',key,options.signal,async()=>{
    const response = await fetch(url,{signal:options.signal});
    if(!response.ok) throw Error('音乐加载失败（'+response.status+'）。');
    const raw = await ctx.decodeAudioData(await response.arrayBuffer());
    options.signal.throwIfAborted();
    const padding = Math.round(Is*raw.sampleRate);
    const buffer = ctx.createBuffer(raw.numberOfChannels,raw.length+2*padding,raw.sampleRate);
    for(let ch=0;ch<raw.numberOfChannels;ch++) buffer.copyToChannel(raw.getChannelData(ch),ch,padding);
    return {buffer,duration:raw.duration};
  });
}
async function __mtnStagePacks(gl, stage, base, signal) {
  const caps = Js(gl);
  const tier = ['bc','astc','etc2'].find(k => stage.tiers[k] && (k==='bc'?caps.s3tc:caps[k])) ?? 'rgba8';
  const paths = [stage.core, stage.tiers[tier]].map(p=>new URL(p,base).href);
  const packs = await __mtnUse('stage',JSON.stringify(paths),signal,()=>Promise.all(paths.map(url=>MX(url,signal))));
  return [...packs,tier];
}

module.exports = ({main, worker}) => {
  function change(old, replacement) {
    const i = main.indexOf(old);
    if (i<0 || i!==main.lastIndexOf(old)) throw Error('Loading anchor: '+old);
    main = main.slice(0,i)+replacement+main.slice(i+old.length);
  }
  function span(start,end,replacement) {
    const a=main.indexOf(start), b=main.indexOf(end,a+start.length);
    if(a<0||b<0||b-a>1500)throw Error('Span: '+start);
    change(main.slice(a,b),replacement);
  }
  main = [__mtnCache,__mtnMusic,__mtnStagePacks].map(String).join('\n')+
    '\nconst __mtnUse=__mtnCache(), __mtnEvents=new EventTarget(); let __mtnStages;\n'+main;
  // Keep the original transitions, but start I/O during the transition.
  for(const title of ['正在载入 · ','正在读取落雪官谱 · ','正在扫描本地谱面…']) {
    change('await J0(`'+title+'`','Y0(`'+title+'`');
  }
  // One selected score skin is enough to enable import. The existing skin
  // selector invokes Q2 for newly requested presets.
  change('Q2(`5`).then($2)', 'Q2($.scoreFramePreset).catch(()=>Q2(`5`))');
  change('Vn(new URL(Bn,e.assetBase).href,t,e=>`判定配置加载失败（${e}）。`)',
    '(e.assetBase===v1&&b1?b1:Vn(new URL(Bn,e.assetBase).href,t,e=>`判定配置加载失败（${e}）。`))');

  // Keep the index and just one stage. Start network work as soon as the
  // scene exists. Defer GPU installation until the base scene is ready.
  change('let t=Object.entries(e.stages??{}).filter','__mtnStages=e;let t=Object.entries(e.stages??{}).filter'); 
  change('await Z0(n);let o=Z1??await t,s=await u2();',
    'let o=Z1??await t,s=await u2();');
  change('base:y1,scene:e,stage:Promise.resolve(t),signal:n,',
    'base:y1,scene:e,stage:Promise.resolve(t),signal:n,stageIndex:__mtnStages,');
  change('Promise.all([fetch(t+`stages.json`,{signal:d})','Promise.all([e.stageIndex??fetch(t+`stages.json`,{signal:d})');
  span('let x=n.withPresentation(e=>e).gl,S=Js(x),C=[`bc`,`astc`,`etc2`]', 'if(i.aborted)return v;let E=aA(w);',
    'let x=n.withPresentation(e=>e).gl,[w,T,C]=await __mtnStagePacks(x,y,new URL(t,location.href),d);await Z0(d);await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));');
  // The normal renderer already cancels the stage's signal on navigation.
  span('async function Z0(e){for(;c1!==','var Q0=!1,$0=!1;',`
    async function Z0(signal) {
      signal.throwIfAborted();
      if(c1==='ready')return;
      await new Promise((resolve,reject)=>{
        function ready(){signal.removeEventListener('abort',cancel); resolve()}
        function cancel(){__mtnEvents.removeEventListener('ready',ready); reject(signal.reason)}
        signal.addEventListener('abort',cancel,{once:true});
        __mtnEvents.addEventListener('ready',ready,{once:true});
      });
    }
  `);
  change('p1&&!Q1()&&h1===`loading`&&$.showBackground?Y0(`正在载入官方舞台…`):X0()', 'X0(),__mtnEvents.dispatchEvent(new Event("ready"))');
  // If the early HTTP request fails, wait for the UI before using its normal fallback.
  change('e===`error`&&t!==X1&&queueMicrotask(()=>{!n.aborted&&c1===`ready`&&!s0&&',
    'e===`error`&&t!==X1&&queueMicrotask(async()=>{try{await Z0(n)}catch{return} !n.aborted&&c1===`ready`&&!s0&&');
  // Parsing and uploading disposable resources remain the responsibility of
  // the owning player. Immutable bytes can survive between songs.
  change('function UD(e,t){return Gm(new URL(zD,e).href,e=>fetch(e,{signal:t}))}',
    'function UD(e,t){return __mtnUse("models",e,t,()=>Gm(new URL(zD,e).href,e=>fetch(e,{signal:t})))}');
  change('let c=iw(new URL(nw,e.base).href,t).then(e=>e.arrayBuffer()).then(e=>wC(rs(e,`chunithm`)))',
    'let c=__mtnUse("hud",e.base,t,async()=>(await iw(new URL(nw,e.base).href,t)).arrayBuffer()).then(e=>wC(rs(e,`chunithm`)))');
  span('T=fetch(w,{signal:e.signal}).then(e=>','T.catch(()=>{});let E=(async()=>{',
    'T=__mtnUse("sfx",w+"|"+t.sampleRate,e.signal,async()=>{const res=await fetch(w,{signal:e.signal});if(!res.ok)throw Error("SFX HTTP "+res.status);return ss(t,await res.arrayBuffer(),e.signal)});');
  span('let r=await fetch(new URL(await e.musicAddress,window.location.href).href','d=f;let p=l?await lo(t,f,n)',
    'let {buffer:f,duration:s}=await __mtnMusic(t,e);Fn(e.signal);');
  change('let n=await T;Fn(e.signal),T=null;let r=await ss(t,n,e.signal);Fn(e.signal),c=r',
    'let n=await T;Fn(e.signal),T=null,c=n');
  return {main,worker};
};
