'use strict';

// Injected into the browser bundle. Limit both the in-flight work and the
// number of results retained while a slow earlier entry is being read.
async function* __mtnReadOrdered(entries, read) {
  const queue = [];
  let active = true;
  const scanActive = () => active;
  try {
    for await (const entry of entries) {
      // Capture even out-of-order errors immediately. Rethrow on consumption
      // inside the original per-file try/catch so diagnostics stay ordered.
      queue.push(Promise.resolve().then(() => read(entry, scanActive)).then(
        value => [entry, () => value],
        error => [entry, () => { throw error; }]
      ));
      if (queue.length === 6) yield await queue.shift();
    }
    while (queue.length) yield await queue.shift();
  } finally {
    active = false;
  }
}

// Keep real File snapshots, including their path, size and modification date.
// Each concurrent directory reader has at most one pending getFile() call.
async function __mtnReadHddDirectory(parent, folder, active) {
  if (folder.kind !== 'directory') return null;
  const files = [];
  for await (const entry of folder.values()) {
    if (!active()) return null;
    if (entry.kind !== 'file' || !/(Music\.xml|\.c2s|\.awb|\.wav|\.mp3|\.ogg|\.flac|\.m4a|\.dds)$/i.test(entry.name)) continue;
    const file = await entry.getFile();
    const path = ['HDD', 'data', 'A000', parent, folder.name, entry.name].join('/');
    Object.defineProperty(file, 'webkitRelativePath', {value: path});
    files.push(file);
  }
  return files;
}

// Only a complete @ENDHEAD line terminates the header. Preserve CR, CRLF,
// UTF-8 code points spanning slices, and dZ's existing malformed-file errors.
async function __mtnUgcHeader(file) {
  const chunk = 16384;
  if (file.size <= chunk || typeof file.slice !== 'function') return file.text();
  const decoder = new TextDecoder();
  const parts = [];
  let tail = '';
  for (let start = 0; start < file.size; start += chunk) {
    const bytes = await file.slice(start, start + chunk).arrayBuffer();
    const text = decoder.decode(bytes, {stream: start + chunk < file.size});
    parts.push(text);
    const lines = tail + text;
    if (/(?:^|[\r\n])@ENDHEAD(?:\t[^\r\n]*)?[\r\n]/.test(lines)) break;
    const last = lines.slice(1 + Math.max(lines.lastIndexOf('\n'), lines.lastIndexOf('\r')));
    // An incomplete unrelated line cannot become an @ENDHEAD directive.
    tail = '@ENDHEAD'.startsWith(last) || last.startsWith('@ENDHEAD\t') ? last : '!';
  }
  return parts.join('');
}

module.exports = ({main, worker}) => {
  function replaceOnce(before, after) {
    const index = main.indexOf(before);
    if (index < 0 || index !== main.lastIndexOf(before)) {
      throw new Error('Library patch expected one occurrence of ' + before.slice(0, 68));
    }
    main = main.slice(0, index) + after + main.slice(index + before.length);
  }

  const helpers = [__mtnReadOrdered, __mtnReadHddDirectory, __mtnUgcHeader];
  for (const fn of helpers) {
    if (main.includes(fn.name)) throw new Error('Existing symbol ' + fn.name);
  }
  const marker = 'async function PZ(e){let t=Array.from(e);';
  replaceOnce(marker, '\n' + helpers.map(String).join('\n') + '\n' + marker);

  replaceOnce(
    'for await(let n of t.values())if(n.kind===`directory`){for await(let t of n.values()){if(t.kind!==`file`||!/(Music\\.xml|\\.c2s|\\.awb|\\.wav|\\.mp3|\\.ogg|\\.flac|\\.m4a|\\.dds)$/i.test(t.name))continue;let i=await t.getFile();Object.defineProperty(i,"webkitRelativePath",{value:[`HDD`,`data`,`A000`,e,n.name,t.name].join(`/`)}),r.push(i)}',
    'for await(const [,readFiles] of __mtnReadOrdered(t.values(),(dir,active)=>__mtnReadHddDirectory(e,dir,active))){const files=readFiles();if(!files)continue;for(const file of files)r.push(file);'
  );
  replaceOnce(
    'for(let e of o){let t;try{let n=new DOMParser().parseFromString(await e.file.text(),',
    'for await(const [e,readXml] of __mtnReadOrdered(o,row=>row.file.text())){let t;try{let n=new DOMParser().parseFromString(readXml(),'
  );
  replaceOnce(
    'for(let e of s){let t,n;try{t=await e.file.text(),n=dZ(t)}',
    'for await(const [e,readHeader] of __mtnReadOrdered(s,row=>__mtnUgcHeader(row.file))){let t,n;try{t=readHeader(),n=dZ(t)}'
  );
  return {main, worker};
};
