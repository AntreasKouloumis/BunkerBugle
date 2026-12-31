// The game: which word is blacked out, which wrong words stand beside it, and what a right guess is worth.
if (typeof module !== 'undefined') { require('./game.js'); require('./board.js'); }
(function (root) {
  const Game = root.Game, Board = root.Board;
  const DESKS = ['world', 'tech', 'crypto', 'money'], PER = 2, STEP = 100, TOP = 5, PERFECT = 500, READ = 20, WRONG = 3;
  const RANKS = [[0, 'Public'], [1000, 'Restricted'], [4000, 'Confidential'], [10000, 'Secret'], [22000, 'Top secret'], [45000, 'Eyes only']];
  const STOP = new Set('about above after again against ahead also amid among another because been before being below between both cannot could does doing down during each even ever every from further have having here hers himself into itself just like made make makes more most much must need next none only other ours over said same says shall should show shows since some still such take than that their them then there these they this those through today told toward under until upon very want wants week were what when where which while whom will with within without would year years your first last days years back come comes gets goes near'.split(' '));
  /** `board` holds the red strings, see board.js. `items` are the editions that were started. One that nobody touched yet is a draft, and it stays on its own device. */
  const fresh = () => ({ v: 2, items: [], board: [], off: [], offAt: 0, game: Game.fresh() });
  /** Days until an edition keeps only its answers. By then its stories have left the feeds. */
  const KEEP = 14, DAY = 864e5;
  function hash(t) { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; }
  function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const shuffle = (list, roll) => { const o = [...list]; for (let i = o.length - 1; i > 0; i--) { const k = Math.floor(roll() * (i + 1)); [o[i], o[k]] = [o[k], o[i]]; } return o; };

  const TOKEN = /\d[\d.,]*\d|\d|[\p{L}][\p{L}\p{M}-]*/gu, big = (w) => /^\p{Lu}/u.test(w), esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const tail = (w) => (/ing$/.test(w) ? 'ing' : /ed$/.test(w) ? 'ed' : /ly$/.test(w) ? 'ly' : /s$/.test(w) && !/ss$/.test(w) ? 's' : '');
  /** The words of a headline that can be blacked out, with what kind of word each one is. */
  function words(title) {
    const all = [...title.matchAll(TOKEN)].map((m) => ({ w: m[0], i: m.index })), letters = all.filter((x) => /\p{L}/u.test(x.w)), loud = letters.filter((x) => big(x.w)).length > letters.length * .6;
    return all.map((x, k) => ({ ...x, kind: /^\d/.test(x.w) ? 'num' : !loud && k && big(x.w) ? 'name' : 'word' })).filter((x) => (x.kind === 'num' ? x.w.length > 1 && !/^(19|20)\d\d$/.test(x.w) : x.w.length >= 4 && !STOP.has(x.w.toLowerCase())));
  }
  /** Longer words that are not the opening one say more about the story. */
  function secret(title, roll) { const l = words(title).map((x) => ({ ...x, v: Math.min(9, x.w.length) + (x.i ? 2 : 0) + (x.kind === 'num' ? 4 : 0) + roll() * 4 })).sort((a, b) => b.v - a.v); return l[0] || null; }
  /** Wrong numbers that look like the right one. */
  function numbers(w, roll) {
    const dot = (w.match(/\.(\d+)$/) || [, ''])[1].length, n = Number(w.replace(/,/g, '')), out = new Set(); if (!Number.isFinite(n)) return [];
    for (let i = 0; i < 40 && out.size < 2; i++) { const k = [.5, .6, .75, 1.25, 1.4, 1.6, 2][Math.floor(roll() * 7)], v = n * k, t = dot ? v.toFixed(dot) : String(Math.round(n >= 100 && n % 10 === 0 ? Math.round(v / 10) * 10 : v)), s = w.includes(',') ? Number(t).toLocaleString('en-US', { minimumFractionDigits: dot }) : t; if (s !== w) out.add(s); }
    return [...out];
  }
  const SPARE = ['pigeons', 'cheese', 'gravity', 'umbrellas', 'soup', 'trousers', 'wizards', 'biscuits'];
  /** Two wrong words from other headlines: the same kind, the same ending if possible, and nearly the same length. */
  function decoys(x, story, pool, roll) {
    if (x.kind === 'num') { const n = numbers(x.w, roll); if (n.length === 2) return n; }
    const here = `${story.title} ${story.text}`.toLowerCase(), fit = (w) => (big(x.w) ? w[0].toUpperCase() + w.slice(1) : x.kind === 'name' ? w : w.toLowerCase()), out = [];
    const l = pool.filter((p) => p.kind === x.kind && !here.includes(p.w.toLowerCase())).map((p) => ({ w: fit(p.w), v: (tail(p.w) === tail(x.w) ? 0 : 5) + Math.abs(p.w.length - x.w.length) * .6 + roll() * 3 })).sort((a, b) => a.v - b.v);
    for (const p of [...l, ...shuffle(SPARE, roll).map((w) => ({ w: fit(w) }))]) if (out.length < 2 && !same(p.w, x.w) && !out.some((o) => same(o, p.w))) out.push(p.w);
    return out;
  }
  /** Splits a text at the secret word: [{ t }, { t, bar: true }, ...]. In the summary it is hidden too. */
  function censor(text, word) { const at = new RegExp(`(?<![\\p{L}\\p{N}])(${esc(word)})(?![\\p{L}\\p{N}])`, 'giu'); return text.split(at).map((t, i) => (i % 2 ? { t, bar: true } : { t })).filter((x) => x.t); }

  /** Death and disaster are news, not a game. These stories are printed openly and earn nothing. */
  const GRAVE = /(?<!\p{L})(kill\p{L}*|dead(ly|liest)?|death\p{L}*|die[sd]?|dying|murder\p{L}*|massacre\p{L}*|bomb\p{L}*|shooting\p{L}*|shot|shelling|airstrike\p{L}*|strikes? on|attack(s|ed)?|terror\p{L}*|victim\p{L}*|wounded|injur\p{L}*|casualt\p{L}*|hostage\p{L}*|kidnap\p{L}*|abduct\p{L}*|rape\p{L}*|abus\p{L}*|assault\p{L}*|suicid\p{L}*|famine|genocide|earthquake\p{L}*|funeral\p{L}*|memoriam|obituar\p{L}*|mourn\p{L}*|grie(f|v\p{L}*)|stabb\p{L}*|drown\p{L}*|crash(es|ed)? (kill|into)|war crimes?|cancer|tortur\p{L}*|bodies|execut(ed|ions?))(?!\p{L})/iu;
  const grave = (x) => GRAVE.test(`${x.title} ${x.text}`);
  // ---- Editions: { id, day, made, open, stories, answers }. An answer is { g, w, at }: 1 right, 0 wrong, -1 only read, no g taken back. ----
  const mark = (e, i) => e.answers[i]?.g ?? null, next = (e) => e.answers.findIndex((_, i) => mark(e, i) === null), done = (e) => next(e) < 0;
  const right = (e, i) => mark(e, i) === 1, score = (e) => e.answers.filter((_, i) => right(e, i)).length, left = (e) => e.answers.filter((_, i) => mark(e, i) === null).length;
  const touched = (e) => Math.max(0, ...e.answers.map((x) => x?.at || 0)), seen = (s) => new Set(s.items.flatMap((e) => [...(e.stories || []), ...(e.open || [])].map((x) => x.link)));
  /** Stories that were not in an earlier edition, newest first, dealt from the desks in turn. */
  function unseen(s, news, open) {
    const old = seen(s), desks = DESKS.filter((d) => !s.off.includes(d) && news?.desks?.[d]);
    const lists = desks.map((d) => news.desks[d].stories.filter((x) => !old.has(x.link) && x.title.length > 18 && words(x.title).length > 1 && grave(x) === !!open).map((x) => ({ ...x, desk: d, source: news.desks[d].source }))), out = [];
    for (let i = 0; lists.some((l) => l[i]); i++) for (const l of lists) if (l[i]) out.push(l[i]); return out;
  }
  /** A draft from the stories that are left, or null. The same news gives the same id, so two devices start the same edition. */
  function print(s, news, day, now) {
    const stories = unseen(s, news).slice(0, PER * DESKS.length); if (stories.length < 2) return null; const open = unseen(s, news, true).slice(0, 4);
    const pool = Object.values(news.desks).flatMap((d) => d.stories.flatMap((x) => words(x.title)));
    return { id: `${day}:${hash(stories.map((x) => x.link).join(' ')).toString(36)}`, day, made: now, sample: !!news.sample, open, answers: stories.map(() => null), stories: stories.map((x) => { const roll = dice(hash(x.link)), hit = secret(x.title, roll); return { ...x, word: hit.w, options: shuffle([hit.w, ...decoys(hit, x, pool, roll)], roll) }; }) };
  }
  /** What is on the desk today: an edition someone began, then the draft if its stories are still new, then the last finished one. */
  function current(s, draft, day, sample = false) {
    const l = s.items.filter((e) => e.day === day && e.stories && !!e.sample === sample).sort((a, b) => touched(b) - touched(a) || (a.id < b.id ? -1 : 1)), old = seen(s);
    return l.find((e) => !done(e)) || (draft?.day === day && !!draft.sample === sample && !draft.stories.some((x) => old.has(x.link)) ? draft : null) || l[0] || null;
  }
  /** Which edition of its day this is, counted from 1. */
  const number = (s, e) => 1 + s.items.filter((x) => x.day === e.day && !!x.sample === !!e.sample && (x.made < e.made || (x.made === e.made && x.id < e.id))).length;
  const start = (s, e) => s.items.find((x) => x.id === e.id) || (s.items.push(structuredClone(e)), s.items.at(-1));

  /** Everything that is counted follows from the answers in the order they were given, so two devices always agree. */
  function book(s) {
    const said = s.items.flatMap((e) => e.answers.map((x, i) => ({ ...x, e, i }))).filter((x) => x.g === 0 || x.g === 1).sort((a, b) => a.at - b.at || (a.e.id === b.e.id ? a.i - b.i : a.e.id < b.e.id ? -1 : 1)), got = {}; let points = 0, chain = 0;
    const pay = (e, n) => { points += n; got[e.id] = (got[e.id] || 0) + n; };
    for (const x of said) { chain = x.g ? chain + 1 : 0; if (x.g) pay(x.e, STEP * Math.min(TOP, chain)); }
    for (const e of s.items) { const read = e.answers.filter((x) => x?.g === -1).length; if (read) pay(e, read * READ); if (e.answers.length && score(e) === e.answers.length) pay(e, PERFECT); points += e.points || 0; }
    points += Board.pay(s); return { points, chain, got, days: [...new Set(s.items.flatMap((e) => (e.answers.length ? (done(e) ? [e.day] : []) : e.days || [])))] };
  }
  /** Starts the edition if it is still a draft. Returns what the guess earned: { good, points, chain, perfect }. */
  function answer(s, draft, i, word, now) {
    const e = start(s, draft); if (mark(e, i) !== null) return null; const was = book(s).points, good = word === e.stories[i].word; e.answers[i] = { g: good ? 1 : 0, w: word, at: Math.max(now, touched(e) + 1) };
    const b = book(s); return { good, points: b.points - was, chain: b.chain, perfect: score(e) === e.answers.length };
  }
  /** Reading without decoding: everything opens, for a little each. */
  function openAll(s, draft, now) { const e = start(s, draft), at = Math.max(now, touched(e) + 1); e.answers = e.answers.map((x, i) => (mark(e, i) === null ? { g: -1, at } : x)); }
  /** Reads only this one story. */
  function read(s, draft, i, now) { const e = start(s, draft); if (mark(e, i) === null) e.answers[i] = { g: -1, at: Math.max(now, touched(e) + 1) }; }
  /** Three wrong words in one edition: the call was traced, and the lines stay dead for the rest of the day. */
  const traced = (s, day, sample = false) => s.items.some((e) => e.day === day && !!e.sample === !!sample && e.answers.filter((x) => x?.g === 0).length >= WRONG);
  /** A day is won when every file of an edition was opened. Decoded ones make its square brighter than read ones. */
  function daily(s) {
    const days = new Map(); let first = '';
    for (const e of s.items) for (const [day, v] of e.answers.length ? (done(e) ? [[e.day, .3 + .7 * score(e) / e.answers.length]] : []) : (e.days || []).map((d) => [d, .5])) { days.set(day, Math.max(days.get(day) || 0, v)); if (!first || day < first) first = day; }
    return { first, of: (day) => ({ v: days.get(day) || 0, met: days.has(day) }) };
  }
  /** What the achievements ask for. */
  function feats(s) {
    const g = Board.groups(s).filter((x) => x.theory), called = Board.live(s, 'string').some((x) => x.called);
    return { edition: s.items.some((e) => e.answers.length ? done(e) : e.days?.length), string: Board.live(s, 'string').length > 0, desks: g.some((x) => new Set([...x.stories.values()].map((c) => c.desk)).size === DESKS.length), called, tinfoil: g.length >= 10 && !called };
  }
  /** Takes the step from [before] to [after] back. What the other device did in the meantime stays. */
  function undo(s, before, after, now) {
    const at = (state, e, i) => state.items.find((x) => x.id === e.id)?.answers[i] || null;
    for (const e of s.items) e.answers = e.answers.map((x, i) => { const old = at(before, e, i); return x && equal(x, at(after, e, i)) && !equal(x, old) ? { ...old, at: Math.max(now, x.at + 1) } : x; });
    const was = new Map(before.board.map((x) => [x.id, x])), then = new Map(after.board.map((x) => [x.id, x]));
    s.board = s.board.map((x) => { const old = was.get(x.id); return !equal(x, then.get(x.id)) || equal(x, old) ? x : { ...(old || { id: x.id, gone: true }), at: Math.max(now, x.at + 1) }; });
  }
  const setOff = (s, off, now) => { s.off = off; s.offAt = Math.max(now, s.offAt + 1); };

  // ---- Two devices ----
  const plain = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));
  const equal = (a, b) => plain(a) === plain(b);
  // Any fixed choice works, as long as both devices make the same one
  const either = (a, b) => (plain(a) > plain(b) ? a : b), newer = (a, b) => (a.at > b.at ? a : b.at > a.at ? b : either(a, b));
  const slim = ({ stories, open, ...e }) => ({ ...e, answers: e.answers.map((x) => x && (({ w, ...rest }) => rest)(x)) });
  const tidy = (s, now) => { const end = dayOf(now - KEEP * DAY); s.items = s.items.map((e) => (e.stories && e.day < end ? slim(e) : e)); };
  /** The same edition from two devices: the newer answer to each story counts. */
  function join(a, b) {
    if (!a.stories || !b.stories) { a = slim(a); b = slim(b); }
    return { ...either({ ...a, answers: 0 }, { ...b, answers: 0 }), answers: Array.from({ length: Math.max(a.answers.length, b.answers.length) }, (_, i) => { const x = a.answers[i], y = b.answers[i]; return x && y ? newer(x, y) : x || y || null; }) };
  }
  /** Both devices get the same result, whatever the order. [b] may hold only some of the editions. */
  function merge(a, b) {
    const items = new Map(a.items.map((x) => [x.id, x])); for (const x of b.items) items.set(x.id, items.has(x.id) ? join(items.get(x.id), x) : x);
    const board = new Map((a.board || []).map((x) => [x.id, x])); for (const x of b.board || []) board.set(x.id, board.has(x.id) ? newer(board.get(x.id), x) : x);
    const off = newer({ v: a.off, at: a.offAt }, { v: b.off, at: b.offAt }); return structuredClone({ v: 2, items: [...items.values()].sort((x, y) => (x.id < y.id ? -1 : 1)), board: [...board.values()].sort((x, y) => (x.id < y.id ? -1 : 1)), off: off.v, offAt: off.at, game: Game.merge(a.game, b.game) });
  }
  /** What the other device still misses after its message, or null. Editions it did not send count only when it sent [all]. */
  function missing(merged, theirs, all) {
    const known = new Map(theirs.items.map((x) => [x.id, x])), items = merged.items.filter((x) => (known.has(x.id) ? !equal(x, known.get(x.id)) : all));
    // An older version sends no board and no game, and would throw them away again
    const rest = (s) => ({ ...s, items: 0, board: theirs.board ? s.board : 0, game: 0 });
    return items.length || !equal(rest(merged), rest(theirs)) || !Game.agrees(merged.game, theirs.game) ? { ...merged, items } : null;
  }
  /** What the bubble and the tab need while no page is running: the files left on [day]. On a later day a whole edition waits, `size`. */
  function brief(s, draft, day) { const e = current(s, draft, day), size = PER * (DESKS.length - s.off.length); return { day, left: e ? left(e) : size, all: e ? e.answers.length : size, size }; }

  const rank = (points) => { const i = RANKS.findLastIndex(([n]) => points >= n); return { name: RANKS[i][1], next: RANKS[i + 1] || null }; };
  const dayOf = (at) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  /** Days in a row with a finished edition. Today may still be open. */
  function streak(days, now) { const has = new Set(days), d = new Date(now); d.setHours(12, 0, 0, 0); if (!has.has(dayOf(d))) d.setDate(d.getDate() - 1); let n = 0; while (has.has(dayOf(d))) { n++; d.setDate(d.getDate() - 1); } return n; }
  /** What was saved. The first draft of the page kept only sums, and they stay as one item. */
  function revive(d) {
    if (d?.v === 2 && Array.isArray(d.items)) return { ...fresh(), ...d, game: Game.revive(d.game) }; const s = fresh(); if (!Number.isFinite(d?.points)) return s;
    if (d.points) s.items.push({ id: 'before', day: '', made: 0, points: d.points, days: d.days || [], answers: [] }); s.off = d.off || []; return s;
  }
  root.Logic = { STOP, READ, WRONG, read, traced, daily, feats, DESKS, PERFECT, RANKS, fresh, revive, words, secret, numbers, censor, grave, unseen, print, current, number, start, mark, next, done, right, score, left, book, answer, openAll, undo, setOff, tidy, merge, missing, same: equal, brief, rank, dayOf, streak };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Logic;
