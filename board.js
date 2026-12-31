// The red string board: your line about a story, the strings between two stories, and the theories they add up to. No screen code.
// The app never suggests a connection. It only asks, when a later headline touches both ends of a string, whether you called it.
(function (root) {
  const TAKE = 50, SHARE = 100, STRING = 200, THEORY = 1000, CALLED = 2500, LOOSE = 3;
  // Kinds: take { story, text, shared }, string { a, b, why, called, passed }, theory { root, name, shared }. All have { id, kind, made, at }, and removed ones stay as { id, gone, at }.
  const all = (s) => s.board || [], live = (s, kind) => all(s).filter((x) => !x.gone && x.kind === kind), find = (s, id) => all(s).find((x) => x.id === id && !x.gone);
  const clean = (text) => String(text).trim().replace(/\s+/g, ' ').slice(0, 240);
  /** What the board keeps of a story, because its edition forgets it after two weeks. */
  const clip = (x, day) => ({ key: x.link, title: x.title, desk: x.desk, source: x.source, day });
  function put(s, now, id, next) { s.board ||= []; const i = s.board.findIndex((x) => x.id === id), old = s.board[i]; const x = { id, made: now, ...(old && !old.gone ? old : {}), ...next, at: Math.max(now, (old?.at || 0) + 1) }; if (i < 0) s.board.push(x); else s.board[i] = x; return x; }
  function drop(s, now, id) { const i = all(s).findIndex((x) => x.id === id); if (i >= 0 && !s.board[i].gone) s.board[i] = { id, gone: true, at: Math.max(now, s.board[i].at + 1) }; }

  const takeOf = (s, key) => find(s, `take:${key}`);
  /** One line about a story. An empty one takes it back. */
  function take(s, story, day, text, now) { const t = clean(text), id = `take:${story.link}`; if (!t) { drop(s, now, id); return null; } return put(s, now, id, { kind: 'take', story: clip(story, day), text: t }); }
  /** Marks a take or a theory as passed on. It pays once. */
  function share(s, id, now) { const x = find(s, id); return x && !x.shared ? put(s, now, id, { shared: now }) : null; }
  /** A string between two stories needs a reason. The same two stories give the same id, so two devices cannot tie them twice. */
  function tie(s, a, b, why, now) { const t = clean(why); if (!t || !a || !b || a.key === b.key) return null; const [x, y] = [a, b].sort((p, q) => (p.key < q.key ? -1 : 1)); return put(s, now, `string:${x.key}|${y.key}`, { kind: 'string', a: x, b: y, why: t }); }
  const tied = (s, a, b) => live(s, 'string').find((x) => (x.a.key === a && x.b.key === b) || (x.a.key === b && x.b.key === a));

  /** The strings in groups that hang together: [{ strings, stories: Map, theory }], newest first. */
  function groups(s) {
    const out = [];
    for (const x of live(s, 'string').sort((a, b) => a.made - b.made || (a.id < b.id ? -1 : 1))) {
      const near = out.filter((g) => g.stories.has(x.a.key) || g.stories.has(x.b.key)), g = near[0] || { strings: [], stories: new Map() }; if (!near.length) out.push(g);
      for (const o of near.slice(1)) { g.strings.push(...o.strings); for (const [k, v] of o.stories) g.stories.set(k, v); out.splice(out.indexOf(o), 1); }
      g.strings.push(x); g.stories.set(x.a.key, x.a); g.stories.set(x.b.key, x.b);
    }
    const names = live(s, 'theory').sort((a, b) => a.made - b.made || (a.id < b.id ? -1 : 1));
    for (const g of out) { g.theory = g.stories.size >= LOOSE ? names.find((t) => g.strings.some((x) => x.id === t.root)) || null : null; g.called = g.strings.some((x) => x.called); g.at = Math.max(...g.strings.map((x) => x.made)); }
    return out.sort((a, b) => b.at - a.at);
  }
  /** Gives a group of three stories or more its name. Its theory hangs on the oldest string. */
  function name(s, group, text, now) { const t = clean(text).slice(0, 80); if (!t || group.stories.size < LOOSE) return null; const root = (group.theory || { root: group.strings[0].id }).root; return put(s, now, `theory:${root}`, { kind: 'theory', root, name: t }); }

  // ---- "You called it?" ----
  const words = (text) => new Set((String(text).toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}-]{3,}/gu) || []).filter((w) => !root.Logic.STOP.has(w)).map((w) => w.slice(0, 7)));
  /** The oldest string whose two ends a newer story touches, or undefined. One word from each end is needed, and they have to differ. */
  function echo(s, story, day) {
    const here = words(`${story.title} ${story.text || ''}`), hit = (x) => [...words(x.title)].filter((w) => here.has(w));
    return live(s, 'string').sort((a, b) => a.made - b.made).find((x) => { if (x.called || x.passed?.includes(story.link) || day <= root.Logic.dayOf(x.made) || [x.a.key, x.b.key].includes(story.link)) return false; const a = hit(x.a), b = hit(x.b); return a.length && b.length && new Set([...a, ...b]).size > 1; });
  }
  /** Your answer. Yes keeps the headline that proved it, no is not asked again for this story. */
  const judge = (s, id, story, day, yes, now) => { const x = find(s, id); return x && put(s, now, id, yes ? { called: clip(story, day) } : { passed: [...(x.passed || []), story.link].slice(-9) }); };

  // ---- What it is worth ----
  function pay(s) {
    let n = 0; for (const x of all(s)) if (!x.gone) n += (x.kind === 'take' ? TAKE : 0) + (x.kind === 'string' ? STRING + (x.called ? CALLED : 0) : 0) + (x.shared ? SHARE : 0);
    return n + groups(s).filter((g) => g.theory).length * THEORY;
  }
  /** The text that leaves the app. It always says what it is, and where the stories came from. */
  function tell(s, x) {
    const line = (c) => `${c.title} (${c.source}) ${/^https?:/.test(c.key) ? c.key : ''}`.trim();
    if (x.kind === 'take') return `${x.text}\n\n${line(x.story)}`;
    const g = groups(s).find((q) => q.theory?.id === x.id); if (!g) return '';
    return `${x.name}\n${g.called ? 'A theory. One headline since agrees.' : 'A theory, unproven.'}\n\n${g.strings.map((q) => `${q.a.title} + ${q.b.title}: ${q.why}`).join('\n')}\n\nSources:\n${[...g.stories.values()].map(line).join('\n')}`;
  }
  root.Board = { TAKE, SHARE, STRING, THEORY, CALLED, LOOSE, all, live, find, clip, take, takeOf, share, tie, tied, groups, name, echo, judge, drop, pay, tell };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Board;
