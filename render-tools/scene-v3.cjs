'use strict';

// Resolve the same texture tier as Km while the worker builds the score.
// Keep the renderer as the sole owner of shader compilation and GPU uploads.
async function __v3NoteTextures(pack,canvas,base,override,signal) {
  const assets=await pack;
  signal.throwIfAborted();
  const gl=canvas.getContext('webgl2');
  if(!gl)return;
  const tier=Ks(Js(gl),override??null).target;
  const path=assets.entries.get('textures/manifest')?.meta.tiers?.[tier];
  if(typeof path!=='string'||!path)return;
  const url=new URL(path,base).href;
  const data=await __mtnUse('note-textures',url,signal,()=>Gm(url,u=>fetch(u,{signal})));
  return {url,data};
}
module.exports=({main,worker})=>{
  function replace(a,b){
    const i=main.indexOf(a);
    if(i<0||i!==main.lastIndexOf(a))throw Error('Scene anchor: '+a);
    main=main.slice(0,i)+b+main.slice(i+a.length);
  }
  replace('g=f?xb(f,m):null,_,v;try{if(Fn(r),_=await(c??h(s,r))',
    `g=f?xb(f,m):null,_,v;
     const pack=(l?.()??UD(p,r)).then(LD);
     const override=new URLSearchParams(location.search).get('texture');
     const textures=__v3NoteTextures(pack,t,new URL(zD,p),override,r);
     textures.catch(()=>{});
     try{if(Fn(r),_=await(c??h(s,r))`);
  replace('pack:(l?.()??UD(p,r)).then(LD),override:y','pack,preloaded:await textures,override:y');
  replace('o=await Gm(new URL(e,t).href,n.fetch??fetch,n.engine)}let s=new Set',
     'o=n.preloaded?.url===new URL(e,t).href?n.preloaded.data:await Gm(new URL(e,t).href,n.fetch??fetch,n.engine)}let s=new Set');
  // An active instance may start on exactly the requested frame. Its raw
  // seed has not gone through LT yet. Apply the existing loop clock with
  // zero elapsed time only for an out-of-range, positive loop seed.
  replace('return s>0?LT(o.frame,a.clock,a.tick*s):o.frame}}}var QE=',
     'return s>0?LT(o.frame,a.clock,a.tick*s):s===0&&a.clock.loop&&o.frame>a.clock.upper?LT(o.frame,a.clock,0):o.frame}}}var QE=');
  return {main:__v3NoteTextures.toString()+'\n'+main,worker};
};
