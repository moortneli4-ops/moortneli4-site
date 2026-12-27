'use strict';

// Decode prefixes starting at byte zero. An arbitrary cut into Layer III can
// lose the bit reservoir, the encoder delay and the resampler's phase.
// The full native decode is still authoritative, including gapless trimming.
function __v4Probe(bytes, end, size) {
  const tag = (at, text) => [...text].every((ch,i)=>bytes[at+i]===ch.charCodeAt(0));
  const u32 = at => new DataView(bytes.buffer,bytes.byteOffset+at,4).getUint32(0);
  let first = 0;
  if (tag(0,'ID3')) {
    if (bytes[3]<2 || bytes[3]>4) return false;
    for (let i=6;i<10;i++) {
      if (bytes[i]&128) return false;
      first=first*128+bytes[i];
    }
    first+=10+(bytes[3]===4 && (bytes[5]&16)?10:0);
    if (first>512*1024) return false;
  }
  if (end < first+2048) return;
  const kbps = [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320];
  const rate = [44100,48000][(bytes[first+2]>>2)&3];
  if (!rate || tag(first+36,'VBRI')) return false;
  const mono=(bytes[first+3]>>6)===3;
  const at=first+4+((bytes[first+1]&1)?0:2)+(mono?17:32);
  const indexed=tag(at,'Xing') || tag(at,'Info');
  const bitrate=kbps[bytes[first+2]>>4];
  let seconds;
  if(indexed) {
    const flags=u32(at+4);
    if (!(flags&1)) return false;
    const frames=u32(at+8);
    let enc=at+12+((flags&2)?4:0)+((flags&4)?100:0)+((flags&8)?4:0);
    let trim=0;
    if (['LAME','Lavc','Lavf'].some(s=>tag(enc,s))) {
      trim=(bytes[enc+21]<<4)+(bytes[enc+22]>>4)+((bytes[enc+22]&15)<<8)+bytes[enc+23];
    }
    seconds=(frames*1152-trim)/rate;
  } else {
    seconds=Math.round((size-first)*rate/(bitrate*144000))*1152/rate;
  }
  if (!(seconds>24 && seconds<=600)) return false;
  let cursor=first, count=0;
  return {
    seconds, channels:mono?1:2,
    advance(received) {
      while(cursor+4<=received) {
        const header=bytes[cursor+1], code=bytes[cursor+2], br=kbps[code>>4];
        if(bytes[cursor]!==255 || (header&254)!==250 || !br ||
            (code&12)!==(bytes[first+2]&12) || ((bytes[cursor+3]>>6)===3)!==mono ||
            (!indexed && br!==bitrate)) return null;
        const next=cursor+Math.floor(144000*br/rate)+((code>>1)&1);
        if(next>received) break;
        cursor=next; count++;
      }
      return {offset:cursor, seconds:(count-(indexed?1:0))*1152/rate};
    }
  };
}

function __v4Flow(signal) {
  let start;
  const first=new Promise(resolve=>{start=resolve;});
  return {signal,first,start,subscribers:new Set(),attempt:0,closed:false};
}

async function __v4Receive(response,flow) {
  const attempt=++flow.attempt;
  const size=Number(response.headers.get('content-length'));
  if(response.status!==200 || response.redirected || !response.body?.getReader ||
     !(size>=512*1024 && size<=16*1024*1024 && Number.isInteger(size)) ||
     !/^(identity)?$/i.test(response.headers.get('content-encoding')||'')) return response.arrayBuffer();
  const reader=response.body.getReader(), bytes=new Uint8Array(size);
  const began=performance.now();
  let used=0, probe, busy=false, closed=false;
  const valid=()=>!closed && attempt===flow.attempt && !flow.closed && !flow.signal.aborted;
  // Only spend CPU on partial decoding if there is time left to save.
  // A fast body, a browser-cache hit or an unsupported header uses V3.
  function feed() {
    if(!valid() || busy || probe===false || used<32768 || used>=size*(flow.wanted==null ? .86 : .97)) return;
    const elapsed=performance.now()-began;
    const remaining=elapsed*(size-used)/used;
    if(flow.wanted==null && (elapsed<175 || remaining<500)) return;
    probe??=__v4Probe(bytes,used,size);
    if(!probe) return;
    const frame=probe.advance(used);
    if(!frame) {probe=false;return;}
    const previous=flow.latest?.available||0;
    const threshold=previous ? Math.max(previous+15,previous*2.7) : 10.25;
    // A pending forward seek can bring the next upgrade forward.
    const wanted=flow.wanted;
    if (frame.seconds<Math.min(threshold, wanted!=null && wanted>=previous-1/48000 ? wanted+2 : Infinity)) return;
    if(previous && wanted==null && (elapsed<1450 || remaining<4000))return;
    if(previous && frame.seconds>100 && !wanted)return;
    if (frame.seconds<=previous+1.5 || frame.seconds>probe.seconds+.1) return;
    busy=true;
    const cut=frame.offset;
    const ctx=new OfflineAudioContext(2,1,48000);
    ctx.decodeAudioData(bytes.buffer.slice(0,cut)).then(raw=>{
      if(!valid() || used>=size*(flow.wanted==null ? .94 : .99)) return;
      if(raw.sampleRate!==48000 || raw.numberOfChannels!==probe.channels ||
         Math.abs(raw.duration-frame.seconds)>.15) {probe=false;return;}
      // Drop the decoder's trailing boundary. Only the complete file gets
      // the renderer's trailing two seconds of silence and enters a cache.
      const pad=Is*raw.sampleRate, frames=raw.length-Math.ceil(raw.sampleRate*.25);
      const buffer=ctx.createBuffer(raw.numberOfChannels,frames+pad,raw.sampleRate);
      for(let c=0;c<raw.numberOfChannels;c++)buffer.copyToChannel(raw.getChannelData(c).subarray(0,frames),c,pad);
      if(flow.latest && !__v4Matches(flow.latest.buffer,buffer)) {probe=false;return;}
      const part={buffer,duration:probe.seconds,available:frames/raw.sampleRate};
      flow.latest=part;
      flow.prefix=bytes.subarray(0,cut);
      if(flow.wanted<=part.available)flow.wanted=null;
      flow.start();
      for(const fn of flow.subscribers)fn(part);
    }).catch(()=>{probe=false;}).finally(()=>{busy=false;if(flow.wanted!=null && used>cut+4096)available();});
  }
  function available() {try{feed();}catch{probe=false;}}
  if(attempt===1)flow.request=available;
  try {
    while(true) {
      const {value,done}=await reader.read();
      if(done)break;
      if (used+value.length>size) {
        // A transformed response can have a different decoded byte length.
        const chunks=[bytes.subarray(0,used),value];
        for (;;) {
          const next=await reader.read();
          if(next.done)break;
          chunks.push(next.value);
        }
        return new Blob(chunks).arrayBuffer();
      }
      bytes.set(value,used);used+=value.length;
      if(attempt===1)available();
    }
    if(used!==size)throw TypeError('音乐加载失败，响应不完整');
    return bytes.buffer;
  } finally {closed=true;flow.request=null;reader.releaseLock();}
}

// Compare at the start, middle and near the join, away from codec edges.
// A changed retry is separately checked byte for byte before decoding.
function __v4Matches(early,late) {
  if(early.numberOfChannels!==late.numberOfChannels || early.sampleRate!==late.sampleRate ||
      early.length>late.length)return false;
  for(let c=0;c<early.numberOfChannels;c++){
    const a=early.getChannelData(c),b=late.getChannelData(c);
    for(const start of [Is*early.sampleRate,Math.floor(early.length/2),early.length-4096])
      for(let i=start;i<start+4096;i++)if(Math.abs(a[i]-b[i])>1e-5)return false;
  }
  return true;
}

async function __mtnMusic(ctx,options) {
  const url=await options.musicAddress;
  if(options.preservePitch || ctx.sampleRate!==48000) return __v2Acquire(url,ctx.sampleRate,options.signal,false);
  let publish;
  const early=new Promise(resolve=>{publish=resolve;});
  const complete=__v2Acquire(url,ctx.sampleRate,options.signal,false,flow=>{
    flow.first.then(()=>{
      if(!flow.closed && flow.latest && !options.signal?.aborted)
        publish({...flow.latest,flow,complete});
    });
  });
  return Promise.race([complete,early]);
}

module.exports=({main,worker})=>{
  function edit(from,to) {
    const i=main.indexOf(from);
    if(i<0||main.lastIndexOf(from)!==i)throw Error('MP3 anchor: '+from);
    main=main.slice(0,i)+to+main.slice(i+from.length);
  }
  // Keep the retry shim in charge of timeout, cancellation and scheduling.
  edit('let i=await r.arrayBuffer();return __v3Response(r,i,v(e))',
    'let i=t?.[__v4Key]?await __v4Receive(r,t[__v4Key]):await r.arrayBuffer();return __v3Response(r,i,v(e))');
  edit('async function load(url, rate, signal, generation)', 'async function load(url, rate, signal, generation, flow)');
  edit("fetch(url,{signal, priority:eligible(url)?'high':'auto'})",
       "fetch(url,{signal, priority:eligible(url)?'high':'auto', [__v4Key]:flow})");
  edit('const expires=expiration(response);',
    "if(flow?.prefix && flow.prefix.buffer!==bytes && !__v4Same(flow.prefix,bytes))throw Error('音乐加载失败，重试时音源已变更');\n    const expires=expiration(response);");
  edit('if (copy && enabled && epoch===generation)',
    "if(flow?.latest && !__v4Matches(flow.latest.buffer,buffer))throw Error('音乐加载失败，音频解码不一致，请追加 stream=off 后重试');\n      if (copy && enabled && epoch===generation)");
  edit('async function acquire(address,rate,signal,preload)', 'async function acquire(address,rate,signal,preload,observe)');
  edit('job.promise=load(url,rate,job.control.signal,generation)',
    "if(rate===48000 && eligible(url) && !$.preservePitch && new URLSearchParams(location.search).get('stream')!=='off')job.flow=__v4Flow(job.control.signal);\n      job.promise=load(url,rate,job.control.signal,generation,job.flow)");
  edit('finally(()=>{if(pending.get(key)===job)pending.delete(key);});',
    'finally(()=>{if(job.flow){job.flow.closed=true;job.flow.prefix=null;job.flow.latest=null;job.flow.start();}if(pending.get(key)===job)pending.delete(key);});');
  edit('if(!preload)job.claimed=true;', 'if(!preload)job.claimed=true;\n    if(job.flow)observe?.(job.flow);');
  const i=main.indexOf('async function __mtnMusic(ctx,options) {');
  const helpers=[__v4Probe,__v4Flow,__v4Receive,__v4Matches,__mtnMusic].join('\n');
  edit(main.slice(i,main.indexOf('async function __mtnStagePacks(',i)),
    "const __v4Key=Symbol('audio progress');\nfunction __v4Same(prefix,buffer){const b=new Uint8Array(buffer);return prefix.every((v,i)=>v===b[i]);}\n"+helpers+'\n');
  return {main,worker};
};
