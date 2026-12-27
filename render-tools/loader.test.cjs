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
  const file=html.match(/src="\/render\/assets\/(index-v4-[a-f0-9]+\.js)"/)[1];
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

// Test the shipped code. These are empty placeholder frames, no media files
// or browser decoders are involved.
function streamHelpers(){
  const start=bundle.indexOf('function __v4Same(');
  const end=bundle.indexOf('async function __mtnMusic(',start);
  assert.ok(start>=0 && end>start);
  const env={Is:2,performance};
  vm.runInNewContext(bundle.slice(start,end),env);
  return env;
}
function emptyFrames(count,offset=0){
  const bytes=new Uint8Array(offset+576*count);
  for(let p=offset;p<bytes.length;p+=576)bytes.set([255,251,180,0],p);
  return bytes;
}
test('walk only complete 48 kHz MPEG-1 layer III frames and reject header changes',()=>{
  const {__v4Probe:probe}=streamHelpers();
  const bytes=emptyFrames(500);
  const meta=probe(bytes,bytes.length,576*7385);
  assert.equal(meta.seconds,177.24);
  assert.equal(meta.advance(576*200+70).offset,576*200);
  assert.equal(meta.advance(576*300).seconds,7.2);
  bytes[576*300+2]=0xb0;
  assert.equal(meta.advance(bytes.length),null);
  assert.equal(probe(new Uint8Array(32768),32768,1000000),false);
});
test('ID3v2 and Xing length, encoder delay and padding are separate from playback time',()=>{
  const {__v4Probe:probe}=streamHelpers();
  const bytes=emptyFrames(450,30);
  bytes.set([73,68,51,3,0,0,0,0,0,20]); // 20 bytes plus 10 byte header
  const x=30+36, tag=x+12;
  bytes.set([88,105,110,103,0,0,0,1],x);
  new DataView(bytes.buffer).setUint32(x+8,7385);
  bytes.set([76,65,77,69],tag);
  bytes.set([0x24,0x03,0x60],tag+21); // 576 + 864
  const meta=probe(bytes,bytes.length,576*7386+30);
  assert.equal(meta.seconds,177.21);
  assert.equal(meta.advance(bytes.length).seconds,449*1152/48000);
  bytes[8]=128;
  assert.equal(probe(bytes,bytes.length,576*7386+30),false);
});
test('reject different compressed retries, truncated PCM and channel mismatches',()=>{
  const {__v4Same:same,__v4Matches:matches}=streamHelpers();
  const a=Uint8Array.of(12,4,5), b=Uint8Array.of(12,4,5,6);
  assert.equal(same(a,b.buffer),true);
  b[1]=0;
  assert.equal(same(a,b.buffer),false);
  const pcm=new Float32Array(200000);
  const base={sampleRate:48000,length:pcm.length,numberOfChannels:1,getChannelData:()=>pcm};
  const tail=pcm.slice();
  const next={...base,getChannelData:()=>tail};
  assert.equal(matches(base,next),true);
  tail[pcm.length-12]=.25;
  assert.equal(matches(base,next),false);
  assert.equal(matches(base,{...base,numberOfChannels:2}),false);
  assert.equal(matches(base,{...base,length:999}),false);
});

function transport(){
  const start=bundle.indexOf('var uo=class extends Error');
  const end=bundle.indexOf('var yo=65530',start);
  assert.ok(start>0 && end>start);
  const voices=[];
  const ctx={
    sampleRate:48000,currentTime:1,state:'running',destination:{},
    getOutputTimestamp(){return {contextTime:this.currentTime,performanceTime:1000};},
    createBufferSource(){
      const voice={playbackRate:{},connect(){},disconnect(){},
        start(at,offset){Object.assign(this,{at,offset});},stop(at){this.end=at;}};
      voices.push(voice);
      return voice;
    }
  };
  const env={AbortController,DOMException,Is:2,performance:{now:()=>1000}};
  vm.runInNewContext(bundle.slice(start,end),env);
  const buffer=seconds=>({sampleRate:48000,length:48000*seconds});
  const player=env.vo({context:ctx,buffer:buffer(12),initialSeconds:2,
    scheduleLeadSeconds:.05,virtualFrames:48000*181});
  function at(time){ctx.currentTime=time;return player.poll();}
  return {player,voices,buffer,at};
}
test('a blocked seek resumes once, at the last requested sample',()=>{
  const {player,voices,buffer,at}=transport();
  player.play();at(1);at(1.1);
  player.seek(83);
  assert.ok(at(1.2).waiting);
  at(1.3);
  player.seek(92);
  assert.ok(at(1.4).waiting);
  assert.equal(voices.length,1);
  player.install(buffer(181),null);
  at(1.5);
  assert.equal(voices.length,2);
  assert.equal(voices.at(-1).offset,92);
  assert.equal(at(1.7).waiting,false);
  player.dispose();
});
test('a pause during starvation cancels auto-resume',()=>{
  const {player,voices,buffer,at}=transport();
  player.play();at(1);
  assert.equal(at(12).waiting,true);
  player.pause();
  player.install(buffer(181),null);
  assert.equal(at(13).intendedPlaying,false);
  assert.equal(voices.length,1);
  player.play();at(14);
  assert.equal(voices.at(-1).offset,12);
});
test('join uses the output clock, even with less than 50 ms left',()=>{
  const {player,voices,buffer,at}=transport();
  player.play();at(1);at(1.1);
  const end=voices[0].at+10;
  player.install(buffer(181),null);
  at(end-.01);
  assert.ok(Math.abs(voices[1].at-end)<1e-8);
  assert.ok(Math.abs(voices[1].offset-12)<1e-8);
  assert.ok(Math.abs(at(end+.05).position.bufferSeconds-12.05)<1e-8);
});


test('reserve a scheduling margin on a fresh streaming start and after a pause',()=>{
  const {player,voices,at}=transport();
  player.play();at(1);
  assert.ok(voices[0].at>=1.023);
  at(1.2);
  player.pause();
  at(1.4);
  player.play();at(1.6);
  assert.ok(voices[1].at>=1.623);
});
test('an update without a complete track cannot unlock the offline path',async()=>{
  const start=bundle.indexOf('function __v4Attach(');
  const end=bundle.indexOf('function __v4Duration(',start);
  assert.ok(start>=0&&end>start);
  const env={Is:2};
  vm.runInNewContext(bundle.slice(start,end),env);
  const signal=new AbortController();
  const flow={subscribers:new Set()};
  const done=Promise.withResolvers(), log=[];
  const partial={buffer:{},duration:181,flow,complete:done.promise};
  const observer=env.__v4Attach(partial,{install(){}},
    {signal:signal.signal,streamChanged(){},streamError:assert.fail},
    (next,partial)=>log.push(partial?'preview':'full'));
  assert.ok(observer.pending);
  for(const fn of flow.subscribers)fn({buffer:{},duration:181});
  assert.ok(observer.pending);
  assert.deepEqual(log,['preview']);
  signal.abort();
  done.resolve({buffer:{},duration:180});
  await tick();
  assert.equal(flow.subscribers.size,0);
  assert.deepEqual(log,['preview']);
});

