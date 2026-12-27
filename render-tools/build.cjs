'use strict';
// Pinned static site build. See README.md for inputs and recovery.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname,'../render');
const base = root, out = root;
const entry = 'index-CRP7jCSn.js';
const workerFile = 'chartWorker-CTayrLqD.js';
const lazyFiles = ['gifenc-D1RaosId.js', 'src-reLqXkIU.js'];
const read = (dir,file) => fs.readFileSync(path.join(dir,file),'utf8').replaceAll('\r\n','\n');

function writeChanged(file, data) {
  const bytes = Buffer.from(data);
  if (fs.existsSync(file) && fs.readFileSync(file).equals(bytes)) return;
  fs.mkdirSync(path.dirname(file), { recursive:true });
  fs.writeFileSync(file,bytes);
}

const worker = read(root,'assets/'+workerFile);
let result = require('./upstream.cjs')({
  main: read(root,'assets/'+entry),
  template: read(base,'assets/index-KBZaWdU4.js'),
  worker
});
for (const file of ['audio-v3', 'preview-v2', 'layout-v3', 'response-v3', 'scene-v3','audio-headstart','stream-mp3','stream-clock','stream-sfx']) {
  result = require('./'+file+'.cjs')(result);
}
if (result.worker !== worker || !result.main.includes('/render/assets/'+workerFile)) {
  throw Error('The site build must reuse the upstream Worker');
}
for (const name of lazyFiles) {
  if (!read(root,'assets/'+name).includes('from"./'+entry+'"') ||
      !result.main.includes('./'+name)) throw Error('Unexpected import graph for '+name);
}
execFileSync(process.execPath,['--input-type=module','--check'], {
  input:result.main, maxBuffer:8*1024*1024, stdio:['pipe','ignore','pipe']
});
const hash = createHash('sha256').update(result.main).digest('hex').slice(0,12);
const target = 'index-v4-'+hash+'.js';
const src = '/render/assets/'+target;
// Both lazy chunks import the original entry's CommonJS interop helper.
// Resolve those imports to this instance so the UI only boots once.
const imports = { ['/render/assets/'+entry]:src };
const old = '<script type="module" crossorigin src="/render/assets/'+entry+'"></script>';
const block = '<!-- render-v4:start -->\n'+
  '<script type="importmap">'+JSON.stringify({imports})+'</script>\n'+
  '<script type="module" crossorigin src="'+src+'"></script>\n'+
  '<!-- render-v4:end -->';
const html = read(root,'index.html').replace(/<!-- render-v[234]:start -->[\s\S]*?<!-- render-v[234]:end -->/,old);
if (html.split(old).length !== 2) throw Error('Unexpected /render/ entry. Refusing to change the site.');

// Write entry last. Leave all previous content-hashed URLs intact for open tabs.
writeChanged(path.join(out,'assets',target),result.main);
writeChanged(path.join(out,'index.html'),html.replace(old,block));
console.log('Renderer built: '+path.relative(__dirname,out)+'/assets/'+target);
