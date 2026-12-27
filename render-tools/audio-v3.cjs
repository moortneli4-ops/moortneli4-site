'use strict';

// The V2 patch still owns the cache limits, HTTP freshness policy, subscriber
// cancellation, sample rate and padding. Replace only its storage and handoff
// paths. Keep the same database so upgrades can use existing ArrayBuffers.
const v2 = require('./audio-v2.cjs');

function warmDisk() {
  // Opening a database on the first click can delay the network miss. Warm
  // only an existing database, during idle time. No DB is created on visit.
  if (!enabled || typeof requestIdleCallback !== 'function') return;
  requestIdleCallback(async () => {
    try {
      if (!enabled || opening || !indexedDB.databases) return;
      const list = await indexedDB.databases();
      if (enabled && list.some(db => db.name === databaseName)) await open();
    } catch { /* private mode and blocked storage are optional */ }
  });
}

async function readDisk(url, signal) {
  let timer, finish, stopped = false;
  const timeout = new Promise(resolve => { finish = () => { stopped = true; resolve(null); }; });
  function budget(ms) {
    clearTimeout(timer);
    timer = setTimeout(finish, ms);
  }
  // Opening a database and waiting for a transaction use separate budgets.
  // Only wait longer for a file if the metadata confirms a fresh entry.
  signal.addEventListener('abort', finish, {once:true});
  budget(350);
  try {
    const read = store('readonly', (meta, data) => {
      if (stopped) return;
      budget(350);
      const info = meta.get(url);
      let entry;
      info.onsuccess = () => {
        const row = info.result;
        if (stopped || !row || !(row.expires > Date.now()) || !(row.size > 0 && row.size <= fileLimit)) return;
        budget(1200);
        entry = data.get(url);
      };
      return () => entry && {row: info.result, file: entry.result};
    }).then(async hit => {
      if (stopped || !hit) return null;
      const {row, file} = hit;
      let bytes = file;
      if (typeof Blob === 'function' && file instanceof Blob) {
        if (file.size !== row.size) return null;
        bytes = await file.arrayBuffer();
      }
      if (!(bytes instanceof ArrayBuffer) || bytes.byteLength !== row.size || row.expires <= Date.now()) return null;
      return {bytes, expires: row.expires};
    });
    return await Promise.race([read, timeout]);
  } catch { return null; }
  finally {
    stopped = true;
    clearTimeout(timer);
    signal.removeEventListener('abort', finish);
  }
}

function snapshot(bytes) {
  // decodeAudioData detaches its input. Blob snapshots avoid moving a large
  // ArrayBuffer through IndexedDB's structured clone on both write and read.
  // For small clips the extra Blob conversion can cost more than it saves.
  if (bytes.byteLength >= 512 * 1024 && typeof Blob === 'function' && Blob.prototype.arrayBuffer) {
    return new Blob([bytes]);
  }
  return bytes.slice(0);
}

function reserve(key, signal, payload) {
  reservation = {key, signal, ...payload};
  signal?.addEventListener('abort', () => {
    if (reservation?.signal === signal) reservation = null;
  }, {once:true});
}

module.exports = input => {
  const {main, worker} = v2(input);
  const start = main.indexOf('function createRendererAudioCache()');
  const end = main.indexOf('async function __mtnStagePacks(', start);
  if (start < 0 || end < 0) throw Error('V3 expects the V2 audio module');
  let source = main.slice(start, end).replaceAll('\r\n','\n');

  function change(before, after) {
    const i = source.indexOf(before);
    if (i < 0 || i !== source.lastIndexOf(before)) throw Error('Unexpected V2 audio anchor: ' + before);
    source = source.slice(0,i) + after + source.slice(i + before.length);
  }
  function section(from, to, after) {
    const i = source.indexOf(from), j = source.indexOf(to, i);
    if (i < 0 || j <= i) throw Error('Unexpected V2 audio section: ' + from);
    change(source.slice(i, j), after);
  }
  const helpers = [warmDisk, readDisk, snapshot, reserve].join('\n').replaceAll('\r\n','\n');
  section('  async function readDisk(url)', '  function writeDisk(', '  ' + helpers.replaceAll('\n','\n  ') + '\n');
  change('const hit=await readDisk(url);', 'const hit=await readDisk(url,signal);');
  change('  return acquire;', '  warmDisk();\n  return acquire;');
  change('db.onversionchange =', 'db.onclose = () => { opening = undefined; };\n        db.onversionchange =');
  change('    return opening;\n  }', '    opening.catch(() => { opening = undefined; });\n    return opening;\n  }');
  change('let total=bytes.byteLength, count=1;', 'const size=bytes.size ?? bytes.byteLength;\n        let total=size, count=1;');
  change('meta.put({url,expires,size:bytes.byteLength,used:now});', 'meta.put({url,expires,size,used:now});');
  change('const response=await fetch(url,{signal});',
    "const response=await fetch(url,{signal, priority:eligible(url)?'high':'auto'});");
  change('const bytes=await response.arrayBuffer();',
    "const bytes=typeof __v3ReadBody==='function' ? await __v3ReadBody(response) : await response.arrayBuffer();");
  change('const copy=persistent && response.status===200', 'const copy=persistent && enabled && epoch===generation && response.status===200');
  change('bytes.byteLength<=fileLimit ? bytes.slice(0) : null;', 'bytes.byteLength<=fileLimit ? snapshot(bytes) : null;');
  change('const value=reservation.result;\n      reservation=null;',
    'const handoff=reservation;\n      reservation=null;\n      if ("error" in handoff) throw handoff.error;\n      const value=handoff.result;');
  section('    const result=await subscribe(job,signal);', '    if(!preload) last={...result.info,shared,', `
    let result;
    try {
      result=await subscribe(job,signal);
    } catch (error) {
      // A fast HTTP/decoder failure can precede the chart. Deliver that
      // failure once to this selection, instead of repeating all retries.
      if (preload && signal && !signal.aborted && !job.claimed && epoch===generation &&
          error?.name!=='AbortError') reserve(key,signal,{error});
      throw error;
    }
    signal?.throwIfAborted();
    if (preload && !job.claimed && epoch===generation) reserve(key,signal,{result});
`);
  return {main:main.slice(0,start)+source+main.slice(end), worker};
};
