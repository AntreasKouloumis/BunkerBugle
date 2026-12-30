// The feeds of RibbonFeed, and how to read them. The apps fetch them, for the browser fetch.js does.
(function (root) {
  const LIST = [
    ['world', 'BBC News', 'https://feeds.bbci.co.uk/news/world/rss.xml'], ['tech', 'Ars Technica', 'https://arstechnica.com/feed/'],
    ['crypto', 'CoinDesk', 'https://www.coindesk.com/arc/outboundfeeds/rss/?outputType=xml'], ['money', 'CNBC', 'https://www.cnbc.com/id/15839069/device/rss/rss.html'],
  ];
  const NAMES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '...', ndash: '-', mdash: ', ', lsquo: "'", rsquo: "'", ldquo: '"', rdquo: '"' };
  const decode = (t) => t.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, k) => (k[0] === '#' ? String.fromCodePoint(Math.min(0x10ffff, parseInt(k.slice(/x/i.test(k[1]) ? 2 : 1), /x/i.test(k[1]) ? 16 : 10) || 32)) : NAMES[k.toLowerCase()] ?? all));
  /** The plain text of a tag. Markup can be hidden in CDATA or in entities, so tags go twice. */
  function plain(xml, tag) { const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i')); if (!m) return ''; const bare = (t) => decode(t.replace(/<[^>]*>/g, ' ')); return bare(bare(m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'))).replace(/\s+/g, ' ').trim(); }
  function parse(xml) {
    return (xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || []).map((x) => {
      const link = plain(x, 'link') || decode((x.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || ''), text = plain(x, 'description') || plain(x, 'summary');
      return { title: plain(x, 'title'), text: text.length > 260 ? text.slice(0, 260).replace(/\s+\S*$/, '') + '...' : text, link, at: Date.parse(plain(x, 'pubDate') || plain(x, 'published') || plain(x, 'updated')) || 0 };
    }).filter((x) => x.title && /^https?:\/\//.test(x.link)).slice(0, 25);
  }
  /** New headlines from the raw feeds, { id: xml }. A desk whose feed failed keeps its last ones. Null when nothing came. */
  function news(raw, old, now) {
    const desks = {}; let got = 0;
    for (const [id, source] of LIST) { const stories = parse(raw[id] || ''); if (stories.length) { desks[id] = { source, stories }; got++; } else if (old?.desks[id]) desks[id] = old.desks[id]; }
    return got ? { at: now, desks } : null;
  }
  root.Feeds = { LIST, parse, plain, news };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Feeds;
