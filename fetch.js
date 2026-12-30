// Fetches the headlines and writes them to news.js, because a page may not read feeds from other sites itself.
// Only the page in the browser needs this. The apps fetch the feeds themselves. Run it with: node fetch.js
const fs = require('node:fs'), path = require('node:path'), Feeds = require('./feeds.js'), OUT = path.join(__dirname, 'news.js');
async function main() {
  let old = null; try { old = JSON.parse(fs.readFileSync(OUT, 'utf8').replace(/^window\.NEWS = |;\s*$/g, '')); } catch { /* the first time */ }
  const raw = {};
  await Promise.all(Feeds.LIST.map(async ([id, source, url]) => {
    try { const r = await fetch(url, { headers: { 'User-Agent': 'BunkerBugle/0.1' }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); raw[id] = await r.text(); const n = Feeds.parse(raw[id]).length; if (!n) throw new Error('no stories'); console.log(`${source}: ${n} headlines`); }
    catch (e) { console.log(`${source}: ${e.message}, the last headlines stay`); }
  }));
  const news = Feeds.news(raw, old, Date.now());
  if (news) fs.writeFileSync(OUT, `window.NEWS = ${JSON.stringify(news).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ')};\n`);
}
main();
