// The screen: one censored story at a time, three words to choose from, and the front page that they add up to.
(function () {
  const { $, make, button, buzz } = Kit, { move, grow, rotX, rotY, rotZ, all, lin, smooth, lathe, slab, clamp, mix } = G3, L = Logic, NAMES = { world: 'World', tech: 'Tech', crypto: 'Crypto', money: 'Money' };
  const KEY = 'bunkerbugle', HOUR = 36e5, now = () => Date.now(), keepIn = (key, v) => { try { if (v) localStorage.setItem(KEY + key, JSON.stringify(v)); else localStorage.removeItem(KEY + key); } catch { /* storage is off */ } }, readFrom = (key) => { try { return JSON.parse(localStorage.getItem(KEY + key)); } catch { return null; } };
  // An edition nobody touched yet is a draft: it is not in the state, so the other device does not get it
  let at = -1, page = false, day = L.dayOf(now()), draft = null, wire = null, asking = 0, asked = 0, offWas = '';
  const news = () => (kit.lab ? window.SAMPLE : kit.phone ? wire : window.NEWS || window.SAMPLE), edition = () => L.current(kit.state, draft, day, !!news()?.sample), setDraft = (e) => { draft = e; if (!kit.lab) keepIn('.draft', e); };
  const kit = Kit.open({
    name: 'BunkerBugle', sample: L.fresh, draw: () => begin(), brief: (s) => L.brief(s, draft, L.dayOf(now())), calls: { feeds: arrived },
    idle() { const s = kit.state, b = L.book(s), days = L.streak(b.days, now()), r = L.rank(b.points); if (news()?.sample && !kit.lab) return 'Made-up sample. The Run button fetches real news.'; if (days > 1) return `${days} days in a row.`; return r.next ? `${(r.next[0] - b.points).toLocaleString('en-US')} points to ${r.next[1]}.` : 'Need-to-know basis, now opt-in.'; },
    opened() { for (const b of boxes) b.checked = !kit.state.off.includes(b.dataset.desk); offWas = kit.state.off.join(); },
    kept() { const off = boxes.filter((b) => !b.checked).map((b) => b.dataset.desk); if (off.join() === offWas || off.length === boxes.length) return; offWas = off.join(); L.setOff(kit.state, off, now()); setDraft(null); },
  });
  // ---- The news. The shells fetch the feeds, because a page may not. ----
  function order(force) {
    if (!kit.phone || kit.lab || asking || (wire && now() - wire.at < HOUR && !force) || (now() - asked < 6e4 && !force)) return;
    asked = now(); asking = setTimeout(() => arrived({}), 15000); kit.phone.fetch(JSON.stringify(Feeds.LIST.map(([id, , url]) => ({ id, url }))));
  }
  function arrived(raw) {
    if (!asking) return; clearTimeout(asking); asking = 0; const next = Feeds.news(raw, wire, now()); if (next) { wire = next; keepIn('.news', next); }
    if (kit.lab) return; if (!edition()) begin(); else if (page) draw();
  }
  const boxes = [...document.querySelectorAll('#desks input')];

  // ---- The rubber stamp. Its axis points at you, because you look down on the desk. ----
  const calm = Stage.calm, G = G3.open($('scene'), { low: '#1c3026', warm: '#fff0dc' });
  const back = G3.sky($('sky'), `float r = length((s - vec2(-.12, .16)) * vec2(1.1, .8)); vec3 c = mix(vec3(.062, .115, .090), vec3(.014, .024, .020), smoothstep(.0, .85, r)); float grain = noise(vec3(s * 90., 1.)) * .5 + noise(vec3(s * 34., 4.)) * .5; c *= .84 + .32 * grain;
    float b = (s.y * .92 + s.x * .30) * 9. + sin(time * .05) * 1.3; float slat = smoothstep(.30, .46, abs(fract(b) - .5)); c += vec3(.105, .085, .045) * slat * smoothstep(.75, .1, length(s - vec2(.16 + .05 * sin(time * .04), -.02))) * .8; return c + vec3(.20, .04, .02) * lift * exp(-r * 2.5);`, calm);
  const eye = G3.viewer(back), stamp = { t: 9, x: 0, y: 0, good: true, hit: true, lean: 0 }; let clock = 0;
  const HANDLE = smooth([[0, 1.42], [.14, 1.40], [.26, 1.28], [.30, 1.10], [.25, .92], [.15, .76], [.13, .60], [.17, .46], [.30, .36], [.36, .30], [.36, .24], [0, .24]], 5), RING = smooth([[.13, .64], [.185, .63], [.195, .59], [.185, .55], [.13, .54]], 4);
  function frame(t, dt) {
    if (!G) return false; const j = eye.begin(t, dt); clock += dt; if (page) { G.draw(clock); return eye.end(); }
    const box = $('stage').getBoundingClientRect(), unit = 78; G.aim(box.left + box.width / 2, box.top + box.height / 2, unit); eye.fade(back, 'lift', 2.5, dt);
    // It rests at the lower right corner of the file. On a guess it flies over, hits the paper and goes back.
    const rest = [box.width / unit / 2 - .72, -box.height / unit / 2 + .62, .1], s = stamp; let [x, y, z] = rest, tilt = 1, k = 0; s.t += dt; if (s.t < .9) eye.moving = true;
    if (s.t < .13) { k = s.t / .13; k = k * k; x = mix(rest[0], s.x, k); y = mix(rest[1], s.y, k); z = Math.sin(k * Math.PI * .8) * 1.9 * (1 - k * .9) + .1; tilt = 1 - k * .75; } else if (s.t < .24) { x = s.x; y = s.y; z = 0; tilt = .25; } else if (s.t < .8) { k = (s.t - .24) / .56; k = 1 - (1 - k) ** 3; x = mix(s.x, rest[0], k); y = mix(s.y, rest[1], k); z = Math.sin(k * Math.PI) * 1.5 + .1; tilt = mix(.25, 1, k); }
    if (!s.hit && s.t >= .13) { s.hit = true; slam(); }
    const M = all(move(x + (Math.random() - .5) * j * .05, y, z), rotX(-46 * tilt - eye.y * 5), rotY(24 * tilt + eye.x * 9), rotZ(-9 * (1 - tilt) + 12 * tilt), rotX(90), grow(.92)); G.shadow(all(move(x + .16 + z * .22, y - .20 - z * .22, 0), grow(1.05 + z * .2, .72 + z * .2, 1)), .62 / (1 + z * .7));
    G.put(G.mesh('handle', () => lathe(HANDLE, 44)), M, { kind: 5, base: lin('#7a3518'), spot: lin('#b4622e'), mat: [.22, 0, 1.4, .35] }); G.put(G.mesh('ring', () => lathe(RING, 40)), M, { base: lin('#e8b64c'), mat: [.2, 1, 1, .2] });
    const F = all(M, rotX(-90)); G.put(G.mesh('mount', () => slab(1.50, .66, .22, .08, .05)), all(F, move(0, 0, .14)), { kind: 5, base: lin('#6b2d14'), spot: lin('#9a4f25'), mat: [.26, 0, 1.2, .35] }); G.put(G.mesh('rubber', () => slab(1.44, .60, .08, .05, .02)), F, { base: lin(s.good ? '#c9281c' : '#41557c'), mat: [.6, 0, .4, .5] });
    G.draw(clock); return eye.end();
  }
  Stage.add(frame);

  // ---- What you do ----
  let pending = null;
  const rank = () => L.rank(L.book(kit.state).points).name;
  function guess(word) {
    const s = kit.state, e = edition(), i = at; if (!e || L.mark(e, i) !== null || pending) return; kit.settle(); const was = rank(), got = L.answer(s, e, i, word, now()); if (e === draft) setDraft(null); pending = { ...got, up: rank() !== was ? rank() : '' }; kit.save();
    const box = $('stage').getBoundingClientRect(), bar = $('title').querySelector('.bar')?.getBoundingClientRect(); if (bar) { Fx.chips(bar.left + bar.width / 2, bar.top + bar.height / 2, 16, '#14120e', .8); Sound.tear(); }
    draw(); const ink = $('ink'), r = [ink.offsetLeft + ink.offsetWidth / 2 + $('file').offsetLeft, ink.offsetTop + ink.offsetHeight / 2 + $('file').offsetTop]; Object.assign(stamp, { t: 0, hit: false, good: got.good, x: (r[0] - box.width / 2) / 78, y: (box.height / 2 - r[1]) / 78 }); if (!G || calm.matches) { stamp.hit = true; slam(); } eye.stir();
  }
  /** The stamp touches the paper: now the ink, the noise and the points. */
  function slam() {
    const p = pending; pending = null; if (!p) return; const ink = $('ink'), r = ink.getBoundingClientRect(); ink.style.visibility = ''; const [x, y] = Fx.middle(ink); Fx.shake(p.good ? .9 : .5); buzz(p.good ? [50, 30, 30] : 40);
    if (p.good) { Sound.stamp(Math.min(8, p.chain)); back.lift = 1; Fx.sparks(x, y, 22, .5); Fx.text(innerWidth / 2, r.top - 70, `+${p.points}`, 40); Fx.fly(x, y, Fx.middle($('points')), Math.min(16, 4 + p.chain * 2), (i) => Sound.star(i)); kit.say(p.chain > 1 ? `${p.chain} in a row, times ${Math.min(5, p.chain)}.` : 'Declassified.'); } else { Sound.cut(); kit.say('Leaked. The chain starts again.'); }
    if (p.perfect || p.up) { Sound.fanfare(); Fx.foil(innerWidth / 2, innerHeight * .4, 60, 1.1); kit.say(p.up ? `New clearance: ${p.up}.` : `All right. ${L.PERFECT} extra points.`, 6000); } score();
  }
  function go() { const n = L.next(edition()); Sound.paper(); if (n < 0) { page = true; draw(); return; } at = n; draw(); const f = $('file'); f.classList.remove('deal'); void f.offsetWidth; f.classList.add('deal'); }
  $('shelf').onclick = () => { if (pending) return; page = !page; Sound.paper(); if (!page && at < 0) at = 0; draw(); };
  addEventListener('keydown', (e) => { const x = edition(); if (page || !x || $('settings').open || e.repeat || e.target.closest('button, a, input')) return; if (/^[123]$/.test(e.key) && L.mark(x, at) === null) guess(x.stories[at].options[e.key - 1]); else if (e.key === 'Enter' && L.mark(x, at) !== null) go(); });
  /** Looks for today's edition. A new day waits for new headlines, and takes the old ones only when none come. */
  function begin() {
    pending = null; stamp.t = 9; stamp.hit = true; day = L.dayOf(now()); draft = kit.lab ? draft?.sample ? draft : null : readFrom('.draft'); if (!wire) wire = readFrom('.news'); order();
    let e = edition(); if (!e && news() && !(asking && L.dayOf(wire?.at || 0) !== day)) { setDraft(L.print(kit.state, news(), day, now())); e = edition(); if (e) kit.save(); }
    page = !!e && L.done(e); at = e ? Math.max(0, L.next(e)) : -1; draw();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden || kit.lab) return; if (day !== L.dayOf(now()) || !edition()) begin(); else order(); });

  // ---- Drawing ----
  const score = () => { const n = L.book(kit.state).points; $('points').textContent = n.toLocaleString('en-US'); $('rank').textContent = L.rank(n).name; };
  /** A text with its secret word as a black bar, or open once it was guessed. [mark] is what the answer was, or null. */
  function fill(el, text, story, mark) {
    el.replaceChildren(...L.censor(text, story.word).map((p) => { if (!p.bar) return document.createTextNode(p.t); if (mark !== null) return make('span', `word ${mark === 1 ? '' : mark ? 'free' : 'bad'}`, p.t); const b = make('span', 'bar', '\u2003'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'blacked out'); b.style.width = '4em'; return b; }));
  }
  const web = (link) => /^https?:\/\//.test(link), dated = (d) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  function draw() {
    const s = kit.state, e = edition(); if (!pending) score(); $('shelf').textContent = page ? 'Files' : 'Front page'; $('shelf').setAttribute('aria-pressed', page); $('file').hidden = page || !e; $('page').hidden = !page || !e;
    $('empty').hidden = !!e; $('shelf').hidden = !e;
    if (!e) {
      const off = s.off.length === L.DESKS.length; $('pips').replaceChildren(); $('empty').textContent = asking ? 'Fetching the news.' : wire ? 'No more news today.' : 'No news came through.';
      $('pad').replaceChildren(...(asking || off ? [] : [button('Try again', 'go all', () => { order(true); draw(); })])); kit.print(); return;
    }
    $('pips').setAttribute('aria-label', `${L.score(e)} of ${e.stories.length} right`); $('pips').replaceChildren(...e.stories.map((x, i) => make('i', L.mark(e, i) === null ? (i === at && !page ? 'now' : '') : L.right(e, i) ? 'good' : 'bad')));
    if (page) drawPage(s, e); else drawFile(e); kit.print(); eye.stir();
  }
  function drawFile(e) {
    const x = e.stories[at], a = L.mark(e, at), open = a !== null; $('date').textContent = `File ${at + 1} of ${e.stories.length}`; $('desk').textContent = NAMES[x.desk]; $('title').className = x.title.length > 70 ? 'long' : ''; fill($('title'), x.title, x, a); fill($('text'), x.text, x, a); $('source').textContent = x.source;
    const ink = $('ink'); ink.hidden = !open; ink.style.visibility = pending ? 'hidden' : ''; ink.textContent = L.right(e, at) ? 'DECLASSIFIED' : 'LEAKED'; ink.className = L.right(e, at) ? '' : 'bad';
    if (!open) { $('pad').replaceChildren(...x.options.map((o) => button(o, 'strip', () => guess(o)))); return; }
    const next = button(L.done(e) ? 'See the front page' : 'Next file', web(x.link) ? 'go most' : 'go all', go); $('pad').replaceChildren(...(web(x.link) ? [link('Read story', x.link)] : []), next);
  }
  const link = (text, href) => { const l = make('a', 'glass', text); l.href = href; l.target = '_blank'; l.rel = 'noopener noreferrer'; return l; };
  function drawPage(s, e) {
    const head = make('header'), done = L.done(e), no = L.number(s, e), part = (x, i) => { const box = make('section', i ? '' : 'lead'), h = make('h2'), p = make('p'), t = L.mark(e, i) !== null && web(x.link) ? make('a') : make('span'); if (t.href !== undefined) { t.href = x.link; t.target = '_blank'; t.rel = 'noopener noreferrer'; } fill(t, x.title, x, L.mark(e, i)); fill(p, x.text, x, L.mark(e, i)); h.append(t); box.append(make('small', '', `${NAMES[x.desk]}, ${x.source}`), h, p); return box; };
    head.append(make('b', '', 'BunkerBugle'), make('span', '', no > 1 ? `Extra edition ${no - 1}` : dated(e.day))); const cols = make('div', 'cols'); cols.append(...e.stories.slice(1).map((x, i) => part(x, i + 1)), ...(e.open || []).map((x) => { const box = make('section'), h = make('h2'), t = web(x.link) ? link('', x.link) : make('span'); t.className = ''; t.textContent = x.title; h.append(t); box.append(make('small', '', `${NAMES[x.desk]}, ${x.source}`), h, make('p', '', x.text)); return box; }));
    $('page').replaceChildren(head, make('p', 'sum', done ? `${L.score(e)} of ${e.stories.length} words found, ${(L.book(s).got[e.id] || 0).toLocaleString('en-US')} points` : `${L.left(e)} files are still censored`), part(e.stories[0], 0), cols);
    const more = L.unseen(s, news()).length;
    $('pad').replaceChildren(...(!done ? [button('Just read', 'glass', () => { const e = edition(); kit.change((q) => L.openAll(q, e, now()), 'All open, no points.'); if (e === draft) setDraft(null); Sound.tear(); draw(); }), button('Go on guessing', 'go most', () => { page = false; go(); })] : more >= 2 ? [button('Extra edition', 'go all', () => { setDraft(L.print(kit.state, news(), day, now())); kit.save(); kit.settle(); page = false; at = 0; go(); })] : [make('p', 'all', asking ? 'Fetching more news.' : 'That was all the news for now.')]));
  }
  kit.start();
})();
