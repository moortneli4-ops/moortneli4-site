'use strict';

// The SFX bank has many independent FLAC samples. Decode a small batch
// concurrently, using the same context, validation and original map order.
// No additional asset requests. Stop scheduling on cancellation or failure.
module.exports=({main,worker})=>{
  function edit(from,to) {
    const i=main.indexOf(from);
    if(i<0||main.lastIndexOf(from)!==i)throw Error('SFX anchor: '+from);
    main=main.slice(0,i)+to+main.slice(i+from.length);
  }
  edit('a=new Map;for(let t of r.entries.values()){if(t.kind!==`sample`)continue;n?.throwIfAborted();',
    `a=new Map;
    const entries=Array.from(r.entries.values()).filter(t=>t.kind==='sample');
    const batch=(navigator.hardwareConcurrency||2)>=6?4:2;
    async function sample(t){n?.throwIfAborted();`);
  edit('a.set(t.name,{buffer:d,frames:i,loopStart:c,loopEnd:l})}let o=new Map;',
    `return [t.name,{buffer:d,frames:i,loopStart:c,loopEnd:l}];}
    for(let at=0;at<entries.length;at+=batch){
      n?.throwIfAborted();
      const group=await Promise.all(entries.slice(at,at+batch).map(sample));
      for(const [name,voice] of group)a.set(name,voice);
    }
    let o=new Map;`);
  return {main,worker};
};
