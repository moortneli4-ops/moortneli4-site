'use strict';

// The retry shim already consumed the complete body. Hand that same buffer
// to known binary readers once, retaining Response semantics for other users.
function __v3Response(response,bytes,url) {
  const init={status:response.status,statusText:response.statusText,headers:response.headers};
  const binary=/^https:\/\/assets2\.lxns\.net\/chunithm\/(?:music\/\d+\.mp3|engine\/[^?#]+\.bin)$/.test(url);
  if(!binary&& !response.redirected)return new Response(bytes,init);
  const body=binary?new ReadableStream({start(ctrl){ctrl.enqueue(new Uint8Array(bytes));ctrl.close();}}):bytes;
  const res=new Response(body,init);
  if(response.redirected)Object.defineProperty(res,'redirected',{value:true});
  if(binary)__v3Bodies.set(res,bytes);
  return res;
}
async function __v3ReadBody(response) {
  const bytes=__v3Bodies.get(response);
  if(!bytes||response.bodyUsed||response.body?.locked)return response.arrayBuffer();
  __v3Bodies.delete(response);
  await response.body.cancel();
  return bytes;
}
module.exports=({main,worker})=>{
  function replace(a,b){
    const i=main.indexOf(a);
    if(i<0||i!==main.lastIndexOf(a))throw Error('Response anchor: '+a);
    main=main.slice(0,i)+b+main.slice(i+a.length);
  }
  // The callback's n is an AbortController. The outer absolute URL is v(e).
  replace('let i=await r.arrayBuffer();return new Response(i,{status:r.status,statusText:r.statusText,headers:r.headers})',
    'let i=await r.arrayBuffer();return __v3Response(r,i,v(e))');
  replace('return ss(t,await res.arrayBuffer(),e.signal)','return ss(t,await __v3ReadBody(res),e.signal)');
  replace('return rs(await r.arrayBuffer(),n)}async function Km','return rs(await __v3ReadBody(r),n)}async function Km');
  replace('s[n.id]=eh(new Uint8Array(await a.arrayBuffer()))','s[n.id]=eh(new Uint8Array(await __v3ReadBody(a)))');
  replace('async()=>(await iw(new URL(nw,e.base).href,t)).arrayBuffer()', 'async()=>__v3ReadBody(await iw(new URL(nw,e.base).href,t))');
  replace('await(await u(t?.tiers[g]?.url??n.tiers[g].url)).arrayBuffer()', 'await __v3ReadBody(await u(t?.tiers[g]?.url??n.tiers[g].url))');
  return {main:'const __v3Bodies=new WeakMap();\n'+[__v3Response,__v3ReadBody].join('\n')+'\n'+main,worker};
};
