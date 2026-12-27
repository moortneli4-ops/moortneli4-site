'use strict';
// No network, audio files, browser or npm dependencies.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createHarness() {
  const calls = [];
  let decodes=0;
  class OfflineAudioContext {
    async decodeAudioData() {
      decodes++;
      return {duration:2,numberOfChannels:2,sampleRate:48000,length:96000,getChannelData(){}};
    }
    createBuffer(numberOfChannels,length) {return {numberOfChannels,length,copyToChannel(){}};}
  }
  const env={
    AbortController, URL, URLSearchParams, DOMException, OfflineAudioContext,
    setTimeout,clearTimeout, performance, location:{href:'https://example.test/',search:''},
    window:{},navigator:{deviceMemory:8},Is:2,
    fetch(url,{signal}) {
      const p=Promise.withResolvers();
      signal.addEventListener('abort',()=>p.reject(signal.reason),{once:true});
      calls.push({url,signal,finish:(policy='public, max-age=30')=>
        p.resolve(new Response(new Uint8Array(16),{headers:{'cache-control':policy}}))});
      return p.promise;
    }
  };
  const source=fs.readFileSync(path.join(__dirname,'audio-v2.cjs'),'utf8');
  vm.runInNewContext(source.slice(0,source.indexOf('module.exports='))+
      '\nconst __v2Acquire=createRendererAudioCache();',env);
  return {calls,cache:env.window.rendererAudioCache,decodes:()=>decodes,
    prefetch:(url,signal)=>env.__v2Prefetch(url,signal),
    play:(url,signal)=>env.__mtnMusic({sampleRate:48000},{musicAddress:url,signal})};
}

const url='https://example.test/nonmusical-fixture';
const tick=()=>new Promise(r=>setImmediate(r));
test('shared request survives one cancellation and decodes once',async()=>{
  const h=createHarness(), a=new AbortController(), b=new AbortController();
  const pre=h.prefetch(url,a.signal),play=h.play(url,b.signal);
  await tick();
  a.abort();
  await assert.rejects(pre,{name:'AbortError'});
  assert.equal(h.calls.length,1);
  assert.equal(h.calls[0].signal.aborted,false);
  h.calls[0].finish();
  const result=await play;
  assert.equal((await h.play(url,b.signal)).buffer,result.buffer);
  assert.equal(h.decodes(),1);
  assert.equal(h.cache.last.source,'memory');
  await h.cache.clear();
  assert.equal(h.cache.memoryBytes,0);
});
test('cancelled selection can be requested again',async()=>{
  const h=createHarness(), c=new AbortController();
  const pre=h.prefetch(url,c.signal);
  c.abort();
  await assert.rejects(pre,{name:'AbortError'});
  const next=h.play(url,new AbortController().signal);
  await tick();
  assert.equal(h.calls[0].signal.aborted,true);
  assert.equal(h.calls.length,2);
  h.calls[1].finish();
  await next;
});
test('no-store hands off once and never enters the decoded cache',async()=>{
  const h=createHarness(), a=new AbortController();
  const pre=h.prefetch(url,a.signal);
  h.calls[0].finish('no-store');
  await pre;
  await h.play(url,a.signal);
  assert.equal(h.decodes(),1);
  assert.equal(h.cache.memoryBytes,0);
  const next=h.play(url,a.signal);
  await tick();
  assert.equal(h.calls.length,2);
  h.calls[1].finish('no-store');
  await next;
  assert.equal(h.decodes(),2);
});
test('memory cache is bounded and a recent hit refreshes its LRU order',async()=>{
  const h=createHarness(), a=new AbortController();
  for(let i=0;i<4;i++){
    const playing=h.play(url+i,a.signal);
    await tick();
    h.calls[i].finish();
    await playing;
    if(i===2)await h.play(url+0,a.signal);
  }
  assert.equal(h.cache.memoryBytes,3*2*288000*4);
  await h.play(url+0,a.signal);
  const evicted=h.play(url+1,a.signal);
  await tick();
  assert.equal(h.calls.length,5);
  h.calls[4].finish();
  await evicted;
});
