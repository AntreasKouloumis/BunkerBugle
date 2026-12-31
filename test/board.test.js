const test = require('node:test'), assert = require('node:assert/strict'); const L = require('../logic.js'), B = globalThis.Board;
const T = new Date(2026, 11, 24, 9).getTime(), DAY = 864e5, D = '2026-12-24';
const story = (n, title, desk = 'world') => ({ link: `https://a.example/${n}`, title, text: '', desk, source: 'Wire' }), clip = (x) => B.clip(x, D);
const A = story(1, 'Umbrella factory opens in the desert'), C = story(2, 'Robot vacuum files a complaint', 'tech'), E = story(3, 'Sandwich coin reaches record lunch', 'crypto'), F = story(4, 'Bank replaces music with sighing', 'money');
const both = (a, b) => { const x = L.merge(a, b), y = L.merge(b, a); assert.ok(L.same(x, y), 'the order does not matter'); return x; };

test('a line about a story pays 50, passing it on pays 100 once', () => {
  const s = L.fresh(); assert.equal(B.take(s, A, D, '  ', T), null); B.take(s, A, D, ' They know   something. ', T); assert.equal(B.takeOf(s, A.link).text, 'They know something.'); assert.equal(L.book(s).points, 50);
  B.take(s, A, D, 'They know a lot.', T + 1); assert.equal(L.book(s).points, 50); B.share(s, `take:${A.link}`, T + 2); assert.equal(B.share(s, `take:${A.link}`, T + 3), null); assert.equal(L.book(s).points, 150);
  B.take(s, A, D, '', T + 4); assert.equal(L.book(s).points, 0);
});
test('a string needs a reason and two stories, and the same two are tied once', () => {
  const s = L.fresh(); assert.equal(B.tie(s, clip(A), clip(C), ' ', T), null); assert.equal(B.tie(s, clip(A), clip(A), 'why', T), null); B.tie(s, clip(A), clip(C), 'Same owner', T); B.tie(s, clip(C), clip(A), 'Same boss', T + 1);
  assert.equal(B.live(s, 'string').length, 1); assert.equal(B.tied(s, C.link, A.link).why, 'Same boss'); assert.equal(L.book(s).points, 200); assert.equal(L.feats(s).string, true);
});
test('three stories make a theory worth 1,000, until a string is cut', () => {
  const s = L.fresh(); B.tie(s, clip(A), clip(C), 'x', T); assert.equal(B.name(s, B.groups(s)[0], 'Too small', T), null); B.tie(s, clip(C), clip(E), 'y', T + 1); B.tie(s, clip(A), clip(F), 'z', T + 2);
  const [g] = B.groups(s); assert.equal(B.groups(s).length, 1); assert.equal(g.stories.size, 4); B.name(s, g, 'Big Umbrella', T + 3); assert.equal(L.book(s).points, 600 + 1000); assert.equal(L.feats(s).desks, true); assert.equal(B.groups(s)[0].theory.name, 'Big Umbrella');
  B.name(s, B.groups(s)[0], 'Bigger Umbrella', T + 4); assert.equal(L.book(s).points, 1600, 'a new name is not a new theory');
  B.drop(s, T + 5, g.strings[0].id); assert.equal(L.book(s).points, 400);
});
test('two groups grow together', () => { const s = L.fresh(); B.tie(s, clip(A), clip(C), 'x', T); B.tie(s, clip(E), clip(F), 'y', T + 1); assert.equal(B.groups(s).length, 2); B.tie(s, clip(C), clip(E), 'z', T + 2); assert.equal(B.groups(s).length, 1); assert.equal(B.groups(s)[0].strings.length, 3); });
test('a later headline that touches both ends asks, once per story, and yes pays 2,500', () => {
  const s = L.fresh(), x = B.tie(s, clip(A), clip(C), 'Same owner', T), late = L.dayOf(T + DAY), hit = story(9, 'Umbrella maker buys robot company'), other = story(10, 'Umbrella prices rise');
  assert.equal(B.echo(s, hit, D), undefined, 'not on the same day'); assert.equal(B.echo(s, other, late), undefined, 'one end is not enough'); assert.equal(B.echo(s, hit, late).id, x.id);
  B.judge(s, x.id, hit, late, false, T + DAY); assert.equal(B.echo(s, hit, late), undefined); assert.equal(L.book(s).points, 200); const again = story(11, 'Robot carries umbrella across desert'); B.judge(s, x.id, again, late, true, T + DAY + 1);
  assert.equal(L.book(s).points, 2700); assert.equal(L.feats(s).called, true); assert.equal(B.echo(s, story(12, 'Robot umbrella again'), late), undefined);
  assert.equal(B.echo(s, story(13, 'One word shared by both'), late), undefined);
});
test('what leaves the app says that it is a theory and names its sources', () => {
  const s = L.fresh(); B.tie(s, clip(A), clip(C), 'Same owner', T); B.tie(s, clip(C), clip(E), 'Same lunch', T + 1); const t = B.name(s, B.groups(s)[0], 'Big Umbrella', T + 2), text = B.tell(s, t);
  assert.match(text, /A theory, unproven\./); for (const x of [A, C, E]) assert.ok(text.includes(x.link)); assert.ok(text.includes('Same owner'));
});
test('two boards come together, a cut string stays cut, and an undo travels', () => {
  const a = L.fresh(), b = L.fresh(); B.tie(a, clip(A), clip(C), 'x', T); B.tie(b, clip(C), clip(E), 'y', T + 1); const c = both(a, b); assert.equal(B.groups(c)[0].stories.size, 3);
  const before = structuredClone(c); B.drop(c, T + 5, B.tied(c, A.link, C.link).id); assert.equal(B.live(both(c, a), 'string').length, 1); const after = structuredClone(c); L.undo(c, before, after, T + 6); assert.equal(B.live(both(c, after), 'string').length, 2);
  const d = L.fresh(), was = structuredClone(d); B.take(d, A, D, 'hm', T); const then = structuredClone(d); L.undo(d, was, then, T + 1); assert.equal(L.book(both(d, then)).points, 0);
});
test('an older version without a board is not asked again and again', () => { const a = L.fresh(); B.tie(a, clip(A), clip(C), 'x', T); const { board, game, ...old } = L.fresh(); assert.equal(L.missing(L.merge(a, old), old, true), null); assert.ok(L.missing(a, L.fresh(), true)); });
