'use strict';

// Store raw, structured-cloneable Worker messages only. Every load still
// validates the current online chart, its configuration and every Worker
// option. No local file, audio, WebGL object or mutable player is persisted.
function createLayoutCache() {
  const allowed=new WeakSet(), writes=new Set();
  const off=new URLSearchParams(location.search).get('chartCache')==='off';
  const limit=8*1024*1024, day=86400000;
  let opening, last, generation=0;
  const note=(bytes,res)=>{
    const cc=res.headers.get('cache-control')||'';
    if(!off && res.status===200 && !res.redirected && bytes.length<=1024*1024 &&
       !/no-store|no-cache|private|max-age\s*=\s*"?0\b/i.test(cc) &&
       res.headers.get('vary')!=='*') {
      allowed.add(bytes);
      database().catch(()=>{});
    }
    return bytes;
  };
  function database() {
    return opening??=new Promise((resolve,reject)=>{
      const req=indexedDB.open('chunithm-layout-v3',1);
      req.onupgradeneeded=()=>{
        req.result.createObjectStore('layouts');
        req.result.createObjectStore('ages');
      };
      let blocked=false;
      req.onblocked=()=>{blocked=true;reject(Error('Layout storage blocked'));};
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>{
        const db=req.result;
        if(blocked){db.close();return;}
        db.onversionchange=()=>{db.close();opening=null;};
        resolve(db);
      };
    });
  }
  function same(a,b) {
    if(!(a instanceof Uint8Array)||a.length!==b.length)return false;
    for(let i=0;i<b.length;i++)if(a[i]!==b[i])return false;
    return true;
  }
  // Count shared backing stores once, and reject excessively large graphs.
  function sizeOf(root) {
    let bytes=0;
    const seen=new Set();
    function visit(v) {
      if(!v||typeof v!=='object'||seen.has(v))return;
      seen.add(v);
      if(seen.size>100000)throw Error('Large layout');
      if(v instanceof ArrayBuffer)bytes+=v.byteLength;
      else if(ArrayBuffer.isView(v))visit(v.buffer);
      else if(v instanceof Map)for(const item of v.values())visit(item);
      else if(Array.isArray(v))v.forEach(visit);
      else for(const key in v)visit(v[key]);
    }
    visit(root);
    return bytes;
  }
  async function read(key,chart) {
    const db=await database();
    const record=await new Promise((resolve,reject)=>{
      const req=db.transaction('layouts').objectStore('layouts').get(key);
      req.onerror=()=>reject(req.error);
      req.onsuccess=()=>resolve(req.result);
    });
    if(!record||record.key!==key||Date.now()-record.created>day||
       !same(record.bytes,chart.bytes)||!same(record.config,chart.config))return;
    const raw=record.raw;
    if(!raw?.ok||!Array.isArray(raw.score?.records)||!(raw.score.timeline instanceof Map)||
       !(raw.timeline instanceof ArrayBuffer)||!(raw.livePlayback?.timeline instanceof ArrayBuffer)||
       !raw.motion?.records||!raw.lifetimes?.records||!raw.effects?.instances||
       record.size!==sizeOf(raw))return;
    return __v3Restore(raw);
  }
  function save(key,chart,raw,epoch) {
    if(!opening||epoch!==generation)return;
    const write=opening.then(db=>new Promise((resolve,reject)=>{
      if(epoch!==generation)return resolve();
      const size=sizeOf(raw);
      if(size>limit)return resolve();
      const tx=db.transaction(['layouts','ages'],'readwrite');
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
      const layouts=tx.objectStore('layouts'),ages=tx.objectStore('ages');
      const created=Date.now();
      // put() snapshots the message before the player can change it.
      layouts.put({key,created,size,bytes:chart.bytes,config:chart.config,raw},key);
      ages.put({key,created},key);
      const rows=ages.getAll();
      rows.onsuccess=()=>{
        const old=rows.result.filter(r=>r.key!==key).sort((a,b)=>b.created-a.created);
        old.forEach((row,i)=>{
          if(i>=2||created-row.created>day){ages.delete(row.key);layouts.delete(row.key);}
        });
      };
    })).catch(()=>{});
    writes.add(write);
    write.then(()=>writes.delete(write));
  }
  async function clear() {
    generation++;
    const db=await database();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction(['layouts','ages'],'readwrite');
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
      tx.objectStore('layouts').clear();tx.objectStore('ages').clear();
    });
  }
  window.rendererChartCache={get last(){return last&&{...last};},clear,flush:()=>Promise.all([...writes])};
  function session(chart,both) {
    const options={...chart,includeMirror:both,timeoutMs:chart.timeoutMs??18e4};
    const normal=()=>ID(chart.bytes,options);
    if(!allowed.has(chart.bytes)||chart.createWorker||chart.config?.length>65536||both)return normal();
    let delegate,closed=false,used=false;
    return {
      async compute(speed,signal,judge=options.judgeTimingRow) {
        signal?.throwIfAborted();
        if(closed)throw new DOMException('Chart session disposed','AbortError');
        if(used)return (delegate??=normal()).compute(speed,signal,judge);
        used=true;
        const key=JSON.stringify(['CTayrLqD/1',chart.musicId,chart.difficulty,!!chart.mirror,
                                 both,speed,judge??null]);
        const start=performance.now(),epoch=generation;
        let hit,timer;
        try {
          hit=await Promise.race([read(key,chart),new Promise(r=>{timer=setTimeout(r,400);})]);
        } catch {} finally {clearTimeout(timer);}
        signal?.throwIfAborted();
        if(closed)throw new DOMException('Chart session disposed','AbortError');
        last={source:hit?'persistent':'worker',read:Math.round(performance.now()-start)};
        if(hit)return hit;
        const remember=raw=>save(key,chart,raw,epoch);
        delegate??=ID(chart.bytes,options,remember);
        return delegate.compute(speed,signal,judge);
      },
      dispose(){closed=true;delegate?.dispose();}
    };
  }
  return {session,note};
}

module.exports=({main,worker})=>{
  function edit(before,after) {
    const at=main.indexOf(before);
    if(at<0||main.lastIndexOf(before)!==at)throw Error('Layout anchor: '+before);
    main=main.slice(0,at)+after+main.slice(at+before.length);
  }
  // Only qn's remote chart read carries a cache policy.
  edit('Vn(be(n),t,e=>`谱面加载失败（${e}）。`)','Vn(be(n),t,e=>`谱面加载失败（${e}）。`,true)');
  edit('async function Vn(e,t,n){let r=await fetch(e,{signal:t});if(!r.ok)throw Error(n(r.status));return new Uint8Array(await r.arrayBuffer())}',
       'async function Vn(e,t,n,online=false){let r=await fetch(e,{signal:t});if(!r.ok)throw Error(n(r.status));const bytes=new Uint8Array(await r.arrayBuffer());return online?__v3Layouts.note(bytes,r):bytes}');
  edit('function HD(e,includeMirror=false){return ID(e.bytes,{...e,includeMirror,timeoutMs:e.timeoutMs??18e4})}',
       'function HD(e,includeMirror=false){return __v3Layouts.session(e,includeMirror)}');
  edit('function ID(e,t){let n=t.timeoutMs??MD','function ID(e,t,remember){let n=t.timeoutMs??MD');
  // Reuse the bundle's own full score/timeline validation on both paths.
  const from=main.indexOf('if(!t.score||!t.motion||!t.lifetimes||!t.effects||!t.livePlayback)',main.indexOf('function ID(e,t,remember)'));
  const to=main.indexOf('}catch(e){n.reject(e)}}f()',from);
  if(from<0||to<0||to-from>750)throw Error('Layout restoration anchor');
  const original=main.slice(from,to);
  const restore=original.replace(',n.resolve({timeline:e,',';return ({timeline:e,');
  if(original===restore)throw Error('Unexpected worker response');
  edit(original,'const layout=__v3Restore(t);remember?.(t);remember=null;n.resolve(layout)');
  main=createLayoutCache.toString()+'\nconst __v3Layouts=createLayoutCache();\nfunction __v3Restore(t){'+restore+'}\n'+main;
  return {main,worker};
};
