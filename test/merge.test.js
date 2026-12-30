const test = require('node:test'), assert = require('node:assert/strict'); globalThis.window = globalThis; require('../sample.js'); const L = require('../logic.js'), NEWS = globalThis.SAMPLE, D = '2026-12-24';
const T = new Date(2026, 11, 24, 9).getTime(), draft = () => L.print(L.fresh(), NEWS, D, T);
const both = (a, b) => { const x = L.merge(a, b), y = L.merge(b, a); assert.ok(L.same(x, y), 'the order does not matter'); assert.ok(L.same(L.merge(x, a), x)); assert.ok(L.same(L.merge(x, b), x)); return x; };
const say = (s, i, at, word) => { const e = draft(); return L.answer(s, e, i, word ?? e.stories[i].word, at); };

test('both devices start the same edition, and their answers come together', () => {
  const a = L.fresh(), b = L.fresh(); say(a, 0, T); say(a, 1, T + 1); say(b, 2, T + 2); const c = both(a, b); assert.equal(c.items.length, 1); assert.equal(L.left(c.items[0]), 5); assert.equal(L.book(c).points, 100 + 200 + 300);
});
test('drafts made at different times are still the same edition', () => { const a = L.fresh(), b = L.fresh(); say(a, 0, T); L.answer(b, { ...draft(), made: T + 5e6 }, 1, 'wrong', T + 6e6); assert.equal(both(a, b).items.length, 1); });
test('the newer answer to the same story counts', () => { const a = L.fresh(), b = L.fresh(); say(a, 0, T, 'wrong'); say(b, 0, T + 1); assert.equal(L.score(both(a, b).items[0]), 1); });
test('an undo travels, and keeps what the other device did meanwhile', () => {
  const a = L.fresh(); say(a, 0, T); const before = structuredClone(a); L.openAll(a, draft(), T + 5); const after = structuredClone(a), b = structuredClone(a);
  const c = L.fresh(); say(c, 7, T + 6); a.items = L.merge(a, c).items; L.undo(a, before, after, T + 8); const d = both(a, b); assert.equal(L.left(d.items[0]), 6); assert.equal(L.score(d.items[0]), 2);
});
test('after two weeks only the answers stay, and an older copy does not bring the stories back', () => {
  const a = L.fresh(); for (let i = 0; i < 8; i++) say(a, i, T + i); const old = structuredClone(a), b = L.book(a); L.tidy(a, T + 13 * 864e5); assert.ok(a.items[0].stories); L.tidy(a, T + 16 * 864e5); assert.equal(a.items[0].stories, undefined); assert.deepEqual(L.book(a), b);
  const c = both(a, old); assert.equal(c.items[0].stories, undefined); assert.ok(L.same(c, a)); assert.ok(JSON.stringify(c).length < 600);
});
test('the last choice of desks wins', () => { const a = L.fresh(), b = L.fresh(); L.setOff(a, ['money'], T); L.setOff(b, ['tech'], T + 1); assert.deepEqual(both(a, b).off, ['tech']); });
test('only what is missing travels', () => {
  const a = L.fresh(); say(a, 0, T); const b = structuredClone(a); assert.equal(L.missing(a, b, true), null); const c = L.print(a, NEWS, D, T); L.answer(a, c, 0, 'x', T + 3); assert.deepEqual(L.missing(a, b, true).items.map((x) => x.id), [c.id]);
});
