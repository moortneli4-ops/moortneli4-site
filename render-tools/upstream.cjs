'use strict';
// Adapter for the pinned upstream network/SLA revision (587aff19,
// still active in efce9445). Both main bundles coexist in render/assets.
// The application after the network shim has the same 613241 tokens modulo
// identifier renaming, the three asset URLs and the download notice below.
// Use the earlier spelling for patch anchors. Reject unrelated builds instead
// of accidentally replacing future changes with this pinned source.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

function verify(text, hash, file) {
  const normalized = text.replaceAll('\r\n', '\n');
  if (createHash('sha256').update(normalized).digest('hex') !== hash) {
    throw Error('Unsupported upstream renderer artifact: ' + file);
  }
  return normalized;
}

function readTemplate() {
  for (const base of ['.', 'original', 'upstream']) {
    const file = path.resolve(__dirname, '..', base, 'render/assets/index-KBZaWdU4.js');
    if (fs.existsSync(file)) return fs.readFileSync(file,'utf8');
  }
  throw Error('Missing index-KBZaWdU4.js. Pass the template from render/assets.');
}

function splitOnce(text, anchor) {
  const at = text.indexOf(anchor);
  if (at < 0 || at !== text.lastIndexOf(anchor)) throw Error('Unexpected anchor: ' + anchor);
  return [text.slice(0, at), text.slice(at)];
}

function networkLayer(shim) {
  // Reuse the exact upstream single-slot queue (including abort handling)
  // once for the selected audio and once for the regular asset requests.
  // Both lanes share the original retries, backoff and response-body timeout.
  const [head, rest] = splitOnce(shim,'async function _(e,t,n)');
  const [queue, fetcher] = splitOnce(rest,'function v(e)');
  const [before, after] = splitOnce(fetcher,'let r=await _(n,i,async()=>');
  const policy = `
    const audioSlot = (()=>{let h=0,g=[];return ${queue}})();
    function schedule(url, signal, task) {
      const slot = /^https:\\/\\/assets2\\.lxns\\.net\\/chunithm\\/music\\/\\d+\\.mp3(?:[?#]|$)/.test(url)
        ? audioSlot : _;
      return slot(url,signal,task);
    }
  `;
  return head + queue + policy + before + after.replace('await _(', 'await schedule(');
}

module.exports = function upstream({main, worker, template=readTemplate()}) {
  main = verify(main,'1ab20d8b2f6423ea97aa41ea8528727753acca9a2954afbd75cd1a6fab23b4db','index-CRP7jCSn.js');
  template = verify(template,'d5bf8f36a8acb92cb1d4e4b88054e7f7b6deefe7f306461269b8ee05f9e7e656','index-KBZaWdU4.js');
  worker = verify(worker,'733e4de00997098ff83c806e955f95bd640cfae68bf7df17f9c9d3b5086ea105','chartWorker-CTayrLqD.js');
  const [bootstrap, body] = splitOnce(main, 'var l=globalThis.fetch.bind(globalThis)');
  const [shim] = splitOnce(body, 'var b=`https://moortneli4-collect-api.netlify.app/api/render-feedback`');
  const [, app] = splitOnce(template, 'var m=`https://moortneli4-collect-api.netlify.app/api/render-feedback`');
  const updated = app
    .replace('gifenc-CEd0mkTR.js','gifenc-D1RaosId.js')
    .replace('chartWorker-BrtlCAmj.js','chartWorker-CTayrLqD.js')
    .replace('src-BPWKwPdq.js','src-reLqXkIU.js')
    .replace('仍在加载引擎资源，首次下载可能较慢…','首次需逐个下载引擎与舞台素材，可能需要几分钟；请保持页面打开，完成后会缓存。');
  // Isolate the new shim's short variables from the older bundle's names.
  main = bootstrap + '(()=>{\n' + networkLayer(shim) + '\n})();\n' + updated;
  for (const name of ['loading','fast-difficulty','library','mirror']) {
    // Upstream already fixed C2S. Keep the Worker byte-for-byte intact.
    main = require('./'+name+'.cjs')({main,worker}).main;
  }
  return {main,worker};
};
