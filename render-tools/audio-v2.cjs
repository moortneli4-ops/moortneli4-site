'use strict';

// Injected into the renderer as one module-scoped instance. Each caller can
// cancel independently. Only the last subscriber leaving cancels a download.
function createRendererAudioCache() {
  const MiB = 1024 * 1024;
  const memoryLimit = (navigator.deviceMemory <= 4 ? 80 : 160) * MiB;
  const diskLimit = 64 * MiB, fileLimit = 16 * MiB;
  const databaseName = 'chunithm-audio-v2';
  const disabledKey = 'renderer:audio-cache-disabled';
  const forcedOff = new URLSearchParams(location.search).get('audioCache') === 'off';
  let enabled = !forcedOff;
  try { enabled &&= localStorage.getItem(disabledKey) !== '1'; } catch {}
  const decoded = new Map(), pending = new Map(), writes = new Set();
  let retainedBytes = 0, epoch = 0, sequence = 0, last = null, opening, reservation;
  const ms = start => Math.round((performance.now()-start)*10)/10;
  const eligible = url => /^https:\/\/assets2\.lxns\.net\/chunithm\/music\/\d+\.mp3$/.test(url);

  function expiration(response) {
    const headers = response.headers;
    const policy = headers.get('cache-control') || '';
    if (/no-store|no-cache|private/i.test(policy) || headers.get('vary') === '*' ||
        headers.get('pragma')?.toLowerCase().includes('no-cache')) return 0;
    const now = Date.now(), date = Date.parse(headers.get('date'));
    const age = Math.max(0, (Number(headers.get('age')) || 0)*1000, now-(date || now));
    const maxAge = /(?:^|,)\s*max-age\s*=\s*"?(\d+)/i.exec(policy);
    const expires = headers.get('expires');
    const ttl = maxAge ? +maxAge[1]*1000-age : expires != null
      ? (Date.parse(expires) || 0)-(date || now)-age : 6*3600*1000-age;
    return now + Math.min(ttl, 24*3600*1000);
  }

  // Metadata is separate so pruning never loads all compressed songs into RAM.
  function open() {
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      const req = indexedDB.open(databaseName, 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore('data');
        req.result.createObjectStore('meta', {keyPath:'url'});
      };
      let blocked=false;
      req.onblocked = () => { blocked=true;reject(Error('Audio storage blocked')); };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        if (blocked) {db.close();return;}
        db.onversionchange = () => { db.close(); opening = undefined; };
        resolve(db);
      };
    });
    return opening;
  }
  async function store(mode, operation) {
    const db = await open();
    return new Promise((resolve,reject) => {
      const tx = db.transaction(['meta','data'], mode);
      let value;
      tx.oncomplete = () => resolve(value?.());
      tx.onabort = () => reject(tx.error);
      try { value = operation(tx.objectStore('meta'),tx.objectStore('data')); }
      catch (error) { tx.abort(); reject(error); }
    });
  }
  function background(promise) {
    const safe = promise.catch(()=>{});
    writes.add(safe);
    safe.then(()=>writes.delete(safe));
  }
  async function readDisk(url) {
    let timer;
    try {
      return await Promise.race([
        store('readonly',(meta,data)=>{
          const info = meta.get(url), bytes = data.get(url);
          return () => info.result?.expires > Date.now() && bytes.result instanceof ArrayBuffer &&
            bytes.result.byteLength === info.result.size && info.result.size <= fileLimit
            ? {bytes:bytes.result,expires:info.result.expires} : null;
        }),
        new Promise(resolve=>{timer=setTimeout(resolve,180);})
      ]);
    } catch { return null; }
    finally { clearTimeout(timer); }
  }
  function writeDisk(url,bytes,expires,generation) {
    return store('readwrite',(meta,data)=>{
      const all = meta.getAll();
      all.onsuccess = () => {
        if (!enabled || generation!==epoch || expires<=Date.now()) return;
        const now=Date.now();
        let total=bytes.byteLength, count=1;
        for (const row of all.result.sort((a,b)=>b.used-a.used)) {
          if (row.url===url) continue;
          if(row.expires<=now || count>=12 || total+row.size>diskLimit) {
            meta.delete(row.url);data.delete(row.url);
          } else { total+=row.size; count++; }
        }
        meta.put({url,expires,size:bytes.byteLength,used:now});
        data.put(bytes,url);
      };
    });
  }
  function remove(key) {
    const item=decoded.get(key);
    if(item) { retainedBytes-=item.size; decoded.delete(key); }
  }
  function remember(key, result) {
    if (result.expires<=Date.now() || result.size>memoryLimit) return;
    remove(key);
    while(decoded.size>=3 || retainedBytes+result.size>memoryLimit) remove(decoded.keys().next().value);
    decoded.set(key,result);
    retainedBytes+=result.size;
  }
  async function load(url, rate, signal, generation) {
    const start=performance.now();
    const persistent=enabled && eligible(url);
    async function decode(bytes,source,expires,copy) {
      signal.throwIfAborted();
      const info={source,read:ms(start),bytes:bytes.byteLength,decode:0,shared:false};
      // A player may be disposed while another consumer still uses this job.
      // Use a context independent of either player's audio graph.
      const ctx=new OfflineAudioContext(2,1,rate);
      const decodeStart=performance.now();
      const raw=await ctx.decodeAudioData(bytes);
      info.decode=ms(decodeStart);
      signal.throwIfAborted();
      const padding=Math.round(Is*raw.sampleRate);
      const buffer=ctx.createBuffer(raw.numberOfChannels,raw.length+padding*2,raw.sampleRate);
      for(let ch=0;ch<raw.numberOfChannels;ch++) buffer.copyToChannel(raw.getChannelData(ch),ch,padding);
      const size=buffer.numberOfChannels*buffer.length*4;
      if (copy && enabled && epoch===generation) background(writeDisk(url,copy,expires,generation));
      return {audio:{buffer,duration:raw.duration},size,info,expires};
    }
    if (persistent) {
      const hit=await readDisk(url);
      signal.throwIfAborted();
      if (hit && enabled && generation===epoch) {
        try {
          const result=await decode(hit.bytes,'persistent',hit.expires);
          background(store('readwrite',meta=>{
            const info=meta.get(url);
            info.onsuccess=()=>{if(info.result)meta.put({...info.result,used:Date.now()});};
          }));
          return result;
        } catch {
          signal.throwIfAborted();
          background(store('readwrite',(meta,data)=>{meta.delete(url);data.delete(url);}));
        }
      }
    }
    const response=await fetch(url,{signal});
    if(!response.ok)throw Error('音乐加载失败（'+response.status+'）。');
    const bytes=await response.arrayBuffer();
    signal.throwIfAborted();
    const expires=expiration(response);
    // decodeAudioData detaches the input. Snapshot before decoding, but write
    // only after the decoder confirms the file is usable.
    const copy=persistent && response.status===200 && !response.redirected &&
      expires>Date.now() && bytes.byteLength<=fileLimit ? bytes.slice(0) : null;
    return decode(bytes,url.startsWith('blob:')?'blob':'network',expires,copy);
  }

  function subscribe(job,signal) {
    job.users++;
    return new Promise((resolve,reject)=>{
      let done=false;
      function finish(fn,value) {
        if(done)return;
        done=true;signal?.removeEventListener('abort',cancel);
        if(--job.users===0 && pending.get(job.key)===job) {
          pending.delete(job.key);job.control.abort();
        }
        fn(value);
      }
      function cancel(){finish(reject,signal.reason);}
      signal?.addEventListener('abort',cancel,{once:true});
      job.promise.then(v=>finish(resolve,v),error=>finish(reject,error));
      if(signal?.aborted)cancel();
    });
  }
  async function acquire(address,rate,signal,preload) {
    signal?.throwIfAborted();
    const url=new URL(address,location.href).href, key=rate+'|'+url;
    const generation=epoch;
    if(!preload && reservation?.key===key && !reservation.signal?.aborted) {
      const value=reservation.result;
      reservation=null;
      last={...value.info,sequence:++sequence,shared:true};
      return value.audio;
    }
    reservation=null;
    const hit=decoded.get(key);
    if(hit && enabled && hit.expires>Date.now()) {
      decoded.delete(key);decoded.set(key,hit);
      if(!preload) last={source:'memory',shared:false,read:0,decode:0,bytes:0,sequence:++sequence};
      return hit.audio;
    }
    remove(key);
    let job=pending.get(key);
    const shared=!!job;
    if(!job) {
      job={key,control:new AbortController(),users:0,claimed:false};
      pending.set(key,job);
      job.promise=load(url,rate,job.control.signal,generation).then(result=>{
        if(enabled && epoch===generation && !job.control.signal.aborted) remember(key,result);
        return result;
      }).finally(()=>{if(pending.get(key)===job)pending.delete(key);});
    }
    if(!preload)job.claimed=true;
    const result=await subscribe(job,signal);
    signal?.throwIfAborted();
    if(preload && !job.claimed && epoch===generation) {
      // Single-use handoff. Even an uncacheable response may finish before
      // the matching chart, and still belongs to this one selection.
      reservation={key,result,signal};
      signal?.addEventListener('abort',()=>{
        if(reservation?.signal===signal)reservation=null;
      },{once:true});
    }
    if(!preload) last={...result.info,shared,sequence:++sequence};
    return result.audio;
  }
  async function clear() {
    epoch++;decoded.clear();retainedBytes=0;reservation=null;last=null;
    try {
      await store('readwrite',(meta,data)=>{meta.clear();data.clear();});
      return true;
    } catch {return false;}
  }
  window.rendererAudioCache={
    get enabled(){return enabled;},
    get last(){return last && {...last};},
    get memoryBytes(){return retainedBytes;},
    flush:()=>Promise.all([...writes]),
    clear,
    async setEnabled(value) {
      enabled=!!value&&!forcedOff;
      try {localStorage.setItem(disabledKey,value?'0':'1');} catch {}
      return enabled || clear();
    }
  };
  return acquire;
}

function __v2Prefetch(url,signal) {
  const task=__v2Acquire(url,48000,signal,true);
  task.catch(()=>{});
  return task;
}
async function __mtnMusic(ctx,options) {
  return __v2Acquire(await options.musicAddress,ctx.sampleRate,options.signal,false);
}

module.exports=({main,worker})=>{
  const anchor='async function __mtnMusic(ctx, options) {';
  const start=main.indexOf(anchor), end=main.indexOf('async function __mtnStagePacks(',start);
  const digest=require('node:crypto').createHash('sha256')
    .update(main.slice(start,end).replaceAll('\r\n','\n')).digest('hex');
  if(start<0 || main.lastIndexOf(anchor)!==start ||
     digest!=='e84902046f651d66128d87533fc7f61f05aa37fe24382662d3f4f895a0709f30')
    throw Error('V2 audio patch requires the verified V1 loader');
  const source=[createRendererAudioCache,'const __v2Acquire=createRendererAudioCache();',
    __v2Prefetch,__mtnMusic].join('\n')+'\n';
  return {main:main.slice(0,start)+source+main.slice(end),worker};
};
