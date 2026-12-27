'use strict';
// No network, audio files, browser or npm dependencies.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function deployed() {
  const dir=path.join(__dirname,'../render');
  const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  const file=html.match(/src="\/render\/assets\/(index-v3-[a-f0-9]+\.js)"/)[1];
  return fs.readFileSync(path.join(dir,'assets',file),'utf8');
}
const bundle=deployed();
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
      calls.push({url,signal,fail:()=>p.reject(Error('fixture failure')),finish:(policy='public, max-age=30')=>
        p.resolve(new Response(new Uint8Array(16),{headers:{'cache-control':policy}}))});
      return p.promise;
    }
  };
  const start=bundle.indexOf('function createRendererAudioCache()');
  const end=bundle.indexOf('async function __mtnStagePacks(',start);
  assert.ok(start>=0 && end>start);
  vm.runInNewContext(bundle.slice(start,end),env);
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
test('prefetch failure is delivered once and an explicit retry starts a new read',async()=>{
  const h=createHarness(), c=new AbortController();
  const first=h.prefetch(url,c.signal);
  c.abort(new Error('stale selection'));
  await assert.rejects(first,/stale selection/);
  const next=h.prefetch(url,new AbortController().signal);
  const pending=h.calls.at(-1);
  pending.fail();
  await assert.rejects(next,/fixture failure/);
  await assert.rejects(h.play(url,new AbortController().signal),/fixture failure/);
  assert.equal(h.calls.length,2);
  const retry=h.play(url,new AbortController().signal);
  await tick();
  assert.equal(h.calls.length,3);
  h.calls.at(-1).finish();
  await retry;
});
test('binary response handoff is one-shot and preserves no-store and redirect markers',async()=>{
  const start=bundle.indexOf('const __v3Bodies='),end=bundle.indexOf('function createLayoutCache()',start);
  assert.ok(start>=0&&end>start);
  const env={ReadableStream,Response,Uint8Array};
  vm.runInNewContext(bundle.slice(start,end),env);
  const bytes=new Uint8Array([6,9,8,1]).buffer;
  const response=env.__v3Response({status:200,headers:{'Cache-Control':'no-store'},redirected:true},
    bytes,'https://assets2.lxns.net/chunithm/engine/test.bin');
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.redirected,true);
  assert.equal(await env.__v3ReadBody(response),bytes);
  assert.equal(response.bodyUsed,true);
  await assert.rejects(env.__v3ReadBody(response));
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

test('layout reuse requires exact chart bytes, judge config and worker settings',async()=>{
  const start=bundle.indexOf('function createLayoutCache()');
  const end=bundle.indexOf('const __v3Layouts=',start);
  assert.ok(start>=0&&end>start);
  let record;
  const db={transaction(){return {objectStore(){return {get(key){
    const req={result:key===record.key?record:undefined};
    queueMicrotask(()=>req.onsuccess());return req;
  }};}};}};
  const env={
    window:{},location:{search:''},URLSearchParams,Map,Uint8Array,ArrayBuffer,performance,
    setTimeout,clearTimeout,DOMException,
    indexedDB:{open(){
      const req={result:db};queueMicrotask(()=>req.onsuccess());return req;
    }},
    ID(){return {compute:async()=> 'worker',dispose(){}};},
    __v3Restore:()=> 'restored'
  };
  vm.runInNewContext(bundle.slice(start,end)+'\nwindow.cache=createLayoutCache()',env);
  const cache=env.window.cache;
  const policy=new Response(null,{headers:{'cache-control':'public, max-age=600'}});
  const chart={musicId:93,difficulty:3,mirror:false,judgeTimingRow:20,bytes:cache.note(new Uint8Array([1,2]),policy),config:new Uint8Array([4])};
  const raw={ok:true,score:{records:[],timeline:new Map()},timeline:new ArrayBuffer(10),
      livePlayback:{timeline:new ArrayBuffer(4)},motion:{records:[]},lifetimes:{records:[]},effects:{instances:{}}};
  record={key:JSON.stringify(['CTayrLqD/1',93,3,false,false,28,20]),created:Date.now(),
          bytes:chart.bytes.slice(),config:chart.config.slice(),size:14,raw};
  const compute=(update={},speed=28,both=false)=>cache.session({...chart,...update},both).compute(speed);
  assert.equal(await compute(),'restored');
  assert.equal(await compute({difficulty:2}),'worker');
  assert.equal(await compute({musicId:94}),'worker');
  assert.equal(await compute({mirror:true}),'worker');
  assert.equal(await compute({judgeTimingRow:21}),'worker');
  assert.equal(await compute({},29),'worker');
  assert.equal(await compute({},28,true),'worker');
  assert.equal(await compute({config:new Uint8Array([5])}),'worker');
  assert.equal(await compute({bytes:cache.note(new Uint8Array([1,3]),policy)}),'worker');
  assert.equal(await compute({bytes:chart.bytes.slice()}),'worker');
  const noStore=new Response(null,{headers:{'cache-control':'no-store'}});
  assert.equal(await compute({bytes:cache.note(chart.bytes.slice(),noStore)}),'worker');
  record.size++;
  assert.equal(await compute(),'worker');
  record.size--;record.created-=86400001;
  assert.equal(await compute(),'worker');
});
