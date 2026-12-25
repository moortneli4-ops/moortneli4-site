const fs = require('node:fs');
function catalog(records) {
  const sites = new Map();
  for (const entry of records) {
    if (entry?.status !== 'accepted') continue;
    let url;
    try { url = new URL(entry.url); } catch { continue; }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) continue;
    const text = (value, n) => typeof value === 'string' ? value.trim().slice(0,n) : '';
    sites.set(url.href, {
      url: url.href, name: text(entry.name,60) || url.hostname,
      description: text(entry.description,300), category: text(entry.category,16)
    });
  }
  return [...sites.values()];
}
module.exports = catalog;
if (require.main === module) {
  const records = fs.readdirSync('suggestions').filter(f => f.endsWith('.json')).sort()
    .map(f => JSON.parse(fs.readFileSync('suggestions/' + f, 'utf8')));
  fs.writeFileSync('catalog.json', JSON.stringify(catalog(records),null,2)+'\n');
}
