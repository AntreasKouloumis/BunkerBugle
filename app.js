// The screen: one censored story at a time, three words to choose from, and the front page that they add up to.
(function () {
  const { $, make, button, buzz } = Kit, B = Board, { move, grow, rotX, rotY, rotZ, all, lin, smooth, lathe, slab, clamp, mix } = G3, L = Logic, NAMES = { world: 'World bunker', tech: 'Tech bunker', crypto: 'Crypto bunker', money: 'Money bunker' };
  const KEY = 'bunkerbugle', HOUR = 36e5, now = () => Date.now(), keepIn = (key, v) => { try { if (v) localStorage.setItem(KEY + key, JSON.stringify(v)); else localStorage.removeItem(KEY + key); } catch { /* storage is off */ } }, readFrom = (key) => { try { return JSON.parse(localStorage.getItem(KEY + key)); } catch { return null; } };
  // An edition nobody touched yet is a draft: it is not in the state, so the other device does not get it
  // `page` is '' for the files, 'page' for the front page and 'board' for the strings
  let at = -1, page = '', day = L.dayOf(now()), draft = null, wire = null, asking = 0, asked = 0, offWas = '';
  const news = () => (kit.lab ? window.SAMPLE : kit.phone ? wire : window.NEWS || window.SAMPLE), edition = () => L.current(kit.state, draft, day, !!news()?.sample), setDraft = (e) => { draft = e; if (!kit.lab) keepIn('.draft', e); };
  const kit = Kit.open({
    name: 'BunkerBugle', sample: L.fresh, draw: () => { begin(); game.update(); }, brief: (s) => L.brief(s, draft, L.dayOf(now())), calls: { feeds: arrived },
    idle() { const s = kit.state, b = L.book(s), days = L.streak(b.days, now()), n = life(), r = L.rank(n); if (news()?.sample && !kit.lab) return 'Made-up sample. The Run button fetches real news.'; if (days > 1) return `${days} days in a row.`; return r.next ? `${(r.next[0] - n).toLocaleString('en-US')} leaks to ${r.next[1]}.` : 'The hatch is open. They can hear birds.'; },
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
  const purse = () => Game.wallet(Game.revive(kit.state.game), L.book(kit.state).points), life = () => purse().life, rank = () => L.rank(life()).name;
  function guess(word) {
    const s = kit.state, e = edition(), i = at; if (!e || L.mark(e, i) !== null || pending) return; kit.settle(); const was = rank(), got = L.answer(s, e, i, word, now()); if (e === draft) setDraft(null); pending = { ...got, up: rank() !== was ? rank() : '' }; kit.save();
    const box = $('stage').getBoundingClientRect(), bar = $('title').querySelector('.bar')?.getBoundingClientRect(); if (bar) { Fx.chips(bar.left + bar.width / 2, bar.top + bar.height / 2, 16, '#14120e', .8); Sound.tear(); }
    draw(); const ink = $('ink'), r = [ink.offsetLeft + ink.offsetWidth / 2 + $('file').offsetLeft, ink.offsetTop + ink.offsetHeight / 2 + $('file').offsetTop]; Object.assign(stamp, { t: 0, hit: false, good: got.good, x: (r[0] - box.width / 2) / 78, y: (box.height / 2 - r[1]) / 78 }); if (!G || calm.matches) { stamp.hit = true; slam(); } eye.stir();
  }
  /** The stamp touches the paper: now the ink, the noise and the points. */
  function slam() {
    const p = pending; pending = null; if (!p) return; const ink = $('ink'), r = ink.getBoundingClientRect(); ink.style.visibility = ''; const [x, y] = Fx.middle(ink); Fx.shake(p.good ? .9 : .5); buzz(p.good ? [50, 30, 30] : 40);
    if (p.good) { Sound.stamp(Math.min(8, p.chain)); back.lift = 1; Fx.sparks(x, y, 22, .5); Fx.text(innerWidth / 2, r.top - 70, `+${p.points}`, 40); Fx.fly(x, y, Fx.middle($('points')), Math.min(16, 4 + p.chain * 2), (i) => Sound.star(i)); kit.say(p.chain > 1 ? `Clear signal, times ${Math.min(5, p.chain)}.` : 'Decoded. They said too much.'); } else { Sound.cut(); const n = edition()?.answers.filter((x) => x?.g === 0).length; kit.say(n === L.WRONG ? 'Traced. No extra edition today.' : 'Static. The signal starts again.', n === L.WRONG ? 6000 : undefined); }
    if (p.perfect || p.up) { Sound.fanfare(); Fx.foil(innerWidth / 2, innerHeight * .4, 60, 1.1); kit.say(p.up ? `New clearance: ${p.up}.` : `The whole edition. ${L.PERFECT} extra.`, 6000); } score(); game.mood(p.good ? 'win' : 'sad', p.perfect ? 1 : .6); game.update(); hatch();
  }
  function go() { const n = L.next(edition()); Sound.paper(); page = ''; if (n < 0) { page = 'page'; draw(); return; } at = n; draw(); const f = $('file'); f.classList.remove('deal'); void f.offsetWidth; f.classList.add('deal'); }
  const turn = (to) => { if (pending) return; page = page === to ? '' : to; picked = ''; Sound.paper(); if (!page && at < 0) at = 0; draw(); };
  $('shelf').onclick = () => turn('page'); $('strings').onclick = () => turn('board');
  addEventListener('keydown', (e) => { const x = edition(); if (page || !x || document.querySelector('dialog[open]') || e.repeat || e.target.closest('button, a, input')) return; if (/^[123]$/.test(e.key) && L.mark(x, at) === null) guess(x.stories[at].options[e.key - 1]); else if (e.key === 'Enter' && L.mark(x, at) !== null) go(); });
  /** Looks for today's edition. A new day waits for new headlines, and takes the old ones only when none come. */
  function begin() {
    pending = null; stamp.t = 9; stamp.hit = true; day = L.dayOf(now()); draft = kit.lab ? draft?.sample ? draft : null : readFrom('.draft'); if (!wire) wire = readFrom('.news'); order();
    let e = edition(); if (!e && news() && !(asking && L.dayOf(wire?.at || 0) !== day)) { setDraft(L.print(kit.state, news(), day, now())); e = edition(); if (e) kit.save(); }
    if (page !== 'board') page = e && L.done(e) ? 'page' : ''; at = e ? Math.max(0, L.next(e)) : -1; draw();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden || kit.lab) return; if (day !== L.dayOf(now()) || !edition()) begin(); else order(); });

  // ---- Drawing ----
  const score = () => { const w = purse(); $('points').textContent = Game.short(w.have); $('rank').textContent = L.rank(w.life).name; };
  /** A text with its secret word as a black bar, or open once it was guessed. [mark] is what the answer was, or null. */
  function fill(el, text, story, mark) {
    el.replaceChildren(...L.censor(text, story.word).map((p) => { if (!p.bar) return document.createTextNode(p.t); if (mark !== null) return make('span', `word ${mark === 1 ? '' : mark ? 'free' : 'bad'}`, p.t); const b = make('span', 'bar', '\u2003'); b.setAttribute('role', 'img'); b.setAttribute('aria-label', 'blacked out'); b.style.width = '4em'; return b; }));
  }
  const web = (link) => /^https?:\/\//.test(link), dated = (d) => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  function draw() {
    const s = kit.state, e = edition(); if (!pending) score(); $('shelf').setAttribute('aria-pressed', page === 'page'); $('strings').setAttribute('aria-pressed', page === 'board'); $('file').hidden = !!page || !e; $('page').hidden = page !== 'page' || !e; $('board').hidden = page !== 'board';
    $('empty').hidden = !!e || page === 'board'; $('shelf').hidden = !e; $('take').hidden = true; $('pips').hidden = page === 'board'; if (page === 'board') { drawBoard(s); kit.print(); return; }
    if (!e) {
      const off = s.off.length === L.DESKS.length; $('pips').replaceChildren(); $('empty').textContent = asking ? 'Fetching the news.' : wire ? 'No more news today.' : 'No news came through.';
      $('pad').replaceChildren(...(asking || off ? [] : [button('Try again', 'go all', () => { order(true); draw(); })])); kit.print(); return;
    }
    $('pips').setAttribute('aria-label', `${L.score(e)} of ${e.stories.length} right`); $('pips').replaceChildren(...e.stories.map((x, i) => make('i', L.mark(e, i) === null ? (i === at && !page ? 'now' : '') : L.right(e, i) ? 'good' : 'bad')));
    if (page) drawPage(s, e); else drawFile(s, e); kit.print(); eye.stir();
  }
  function drawFile(s, e) {
    const x = e.stories[at], a = L.mark(e, at), open = a !== null; $('date').textContent = `File ${at + 1} of ${e.stories.length}`; $('desk').textContent = NAMES[x.desk]; $('title').className = x.title.length > 70 ? 'long' : ''; fill($('title'), x.title, x, a); fill($('text'), x.text, x, a); $('source').textContent = x.source; const mine = B.takeOf(s, x.link); if (mine) $('text').append(make('p', 'mine', mine.text));
    const ink = $('ink'); ink.hidden = !open; ink.style.visibility = pending ? 'hidden' : ''; ink.textContent = a === -1 ? 'READ' : L.right(e, at) ? 'DECODED' : 'STATIC'; ink.className = L.right(e, at) ? '' : 'bad';
    if (!open) { $('pad').replaceChildren(...x.options.map((o) => button(o, `strip${o.length > 8 ? ' tight' : ''}`, () => guess(o)))); return; }
    offerTake(s, x, e, mine);
    const next = button(L.done(e) ? 'See the front page' : 'Next file', web(x.link) ? 'go most' : 'go all', go); $('pad').replaceChildren(...(web(x.link) ? [link('Read story', x.link)] : []), next);
  }
  const link = (text, href) => { const l = make('a', 'glass', text); l.href = href; l.target = '_blank'; l.rel = 'noopener noreferrer'; return l; };
  function drawPage(s, e) {
    const head = make('header'), done = L.done(e), no = L.number(s, e), part = (x, i) => { const box = make('section', i ? '' : 'lead'), h = make('h2'), p = make('p'), t = L.mark(e, i) !== null && web(x.link) ? make('a') : make('span'); if (t.href !== undefined) { t.href = x.link; t.target = '_blank'; t.rel = 'noopener noreferrer'; } fill(t, x.title, x, L.mark(e, i)); fill(p, x.text, x, L.mark(e, i)); h.append(t); box.append(make('small', '', `${NAMES[x.desk]}, ${x.source}`), h, p); return box; };
    head.append(make('b', '', 'BunkerBugle'), make('span', '', no > 1 ? `Extra edition ${no - 1}` : dated(e.day))); const cols = make('div', 'cols'); cols.append(...e.stories.slice(1).map((x, i) => part(x, i + 1)), ...(e.open || []).map((x) => { const box = make('section'), h = make('h2'), t = web(x.link) ? link('', x.link) : make('span'); t.className = ''; t.textContent = x.title; h.append(t); box.append(make('small', '', `${NAMES[x.desk]}, ${x.source}`), h, make('p', '', x.text)); return box; }));
    $('page').replaceChildren(head, make('p', 'sum', done ? `${L.score(e)} of ${e.stories.length} files decoded, ${(L.book(s).got[e.id] || 0).toLocaleString('en-US')} leaks` : `${L.left(e)} files are still censored`), part(e.stories[0], 0), cols);
    const more = L.unseen(s, news()).length, dead = L.traced(s, day, !!news()?.sample);
    $('pad').replaceChildren(...(!done ? [button('Just read', 'glass', () => { const e = edition(); kit.change((q) => L.openAll(q, e, now()), `All open, ${L.READ} leaks each.`); if (e === draft) setDraft(null); Sound.tear(); draw(); game.update(); }), button('Go on decoding', 'go most', () => go())] : dead ? [make('p', 'all', 'Traced. The lines stay dead until tomorrow.')] : more >= 2 ? [button('Extra edition', 'go all', () => { setDraft(L.print(kit.state, news(), day, now())); kit.save(); kit.settle(); at = 0; go(); })] : [make('p', 'all', asking ? 'Fetching more news.' : 'That was all the news for now.')]));
  }
  // ---- Your take on a story ----
  let asks = null;
  /** The line under a file. Once it is pinned, it can be passed on. */
  function offerTake(s, x, e, mine) {
    const f = $('take'), i = $('said'), b = f.querySelector('button'); f.hidden = false; i.hidden = !!mine; b.className = mine ? 'wide' : '';
    if (mine) { i.value = ''; b.textContent = mine.shared ? 'Passed on' : `Pass it on, ${B.SHARE} leaks`; asks = () => send(mine); return; }
    if (i.dataset.key !== x.link) { i.dataset.key = x.link; i.value = ''; } i.placeholder = `Your take in one line, ${B.TAKE} leaks`; b.textContent = 'Pin';
    asks = () => { if (!i.value.trim()) { i.focus(); return; } const text = i.value; i.blur(); kit.change((q) => B.take(q, x, e.day, text, now()), 'Pinned to the board.'); earn(B.TAKE, f); };
  }
  $('take').onsubmit = (e) => { e.preventDefault(); if (asks) asks(); };
  /** Leaks fly to the score, and everything that follows from it is checked. */
  function earn(n, from) { const [x, y] = Fx.middle(from), was = $('rank').textContent; Sound.stamp(2); buzz(30); Fx.text(innerWidth / 2, y - 40, `+${n.toLocaleString('en-US')}`, 36); Fx.fly(x, y, Fx.middle($('points')), Math.min(16, 3 + Math.round(n / 100)), (i) => Sound.star(i)); draw(); game.mood('win', n >= B.THEORY ? 1 : .4); game.update(); if (rank() !== was) { Sound.fanfare(); kit.say(`New clearance: ${rank()}.`, 6000); } hatch(); }
  /** Hands a text to the share sheet of the phone, or to the clipboard. It pays when it left the app. */
  async function send(x) {
    const text = B.tell(kit.state, x), paid = () => { if (B.share(kit.state, x.id, now())) { kit.save(); earn(B.SHARE, $('pad')); } };
    if (kit.phone?.share) { kit.phone.share(text); paid(); return; }
    try { if (navigator.share && !kit.onPc && matchMedia('(pointer: coarse)').matches) await navigator.share({ text }); else { await copy(text); kit.say('Copied. Paste it anywhere.'); } paid(); } catch (e) { if (e?.name !== 'AbortError') kit.say('Copying did not work.'); }
  }
  async function copy(text) { try { await navigator.clipboard.writeText(text); } catch { const t = make('textarea'); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); if (!ok) throw new Error('copy'); } }

  // ---- The red string board. It shows what you opened, and never says what belongs together. ----
  let picked = '', other = '', tiedNow = '', pinned = new Map();
  /** Stories from the last three days with an opened file that hang on no string yet, newest first. */
  function loose(s, used) {
    const l = s.items.filter((e) => e.stories && !!e.sample === !!news()?.sample).sort((a, b) => b.made - a.made), days = [...new Set(l.map((e) => e.day))].sort().slice(-3);
    return l.filter((e) => days.includes(e.day)).flatMap((e) => e.stories.filter((x, i) => L.mark(e, i) !== null && !used.has(x.link)).map((x) => B.clip(x, e.day)));
  }
  function drawBoard(s) {
    const groups = B.groups(s), used = new Set(groups.flatMap((g) => [...g.stories.keys()])), rest = loose(s, used), pins = $('pins'); pinned = new Map([...groups.flatMap((g) => [...g.stories]), ...rest.map((c) => [c.key, c])]); if (!pinned.has(picked)) picked = ''; if (!pinned.has(other) || !picked) other = '';
    const card = (c) => { const b = button('', `clip${[picked, other].includes(c.key) ? ' on' : ''}`, () => pick(c.key)), t = B.takeOf(s, c.key); b.dataset.key = c.key; b.setAttribute('aria-pressed', [picked, other].includes(c.key)); b.append(make('small', '', NAMES[c.desk]), document.createTextNode(c.title)); if (t) b.append(make('i', '', t.text)); return b; };
    pins.replaceChildren(...groups.flatMap((g) => { const t = g.theory, l = [...g.stories.values()].map(card); if (t) { const h = button(t.name, 'theory', () => send(t)); h.append(make('small', '', `${g.called ? 'Vindicated' : 'Theory, unproven'}. ${t.shared ? 'Passed on.' : `Tap to pass it on, ${B.SHARE} leaks.`}`)); l.unshift(h); } return l; }), ...(rest.length && groups.length ? [make('h3', '', 'Loose ends')] : []), ...rest.map(card));
    $('empty').hidden = pinned.size > 0; if (!pinned.size) $('empty').textContent = 'Open a file, and it hangs here.'; boardPad(s, groups); yarn(groups);
  }
  /** Strings from pin to pin. They sag a little, like real ones. */
  function yarn(groups) {
    const svg = $('yarn'), box = $('pins'), o = box.offsetLeft, u = box.offsetTop, at = (key) => { const c = [...box.children].find((x) => x.dataset.key === key); return c && [o + c.offsetLeft + c.offsetWidth / 2, u + c.offsetTop + 12]; }; svg.style.height = `${box.offsetHeight + u}px`;
    svg.replaceChildren(...groups.flatMap((g) => g.strings).map((x) => { const a = at(x.a.key), b = at(x.b.key), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); if (!a || !b) return p; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); p.setAttribute('d', `M${a} Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + 10 + d * .09} ${b}`); p.setAttribute('pathLength', 1); if (x.id === tiedNow) p.setAttribute('class', 'fresh'); return p; })); tiedNow = '';
  }
  addEventListener('resize', () => { if (page === 'board') yarn(B.groups(kit.state)); });
  function pick(key) { Sound.paper(); if (key === picked) { picked = other; other = ''; } else if (key === other) other = ''; else if (!picked) picked = key; else if (B.tied(kit.state, picked, key)) { picked = key; other = ''; } else other = key; draw(); if (other) $('said').focus({ preventScroll: true }); }
  function boardPad(s, groups) {
    const f = $('take'), i = $('said'), b = f.querySelector('button'), pad = $('pad'); i.hidden = false; b.className = ''; asks = null; delete i.dataset.key;
    const g = groups.find((x) => x.stories.has(picked)), strings = g ? g.strings.filter((x) => [x.a.key, x.b.key].includes(picked)) : [], open = groups.find((x) => x.stories.size >= B.LOOSE && !x.theory);
    if (other) { f.hidden = false; i.value = ''; i.placeholder = `Why are they connected? ${B.STRING} leaks`; b.textContent = 'Tie'; asks = () => { if (!i.value.trim()) { i.focus(); return; } const [x, y, why] = [pinned.get(picked), pinned.get(other), i.value]; i.blur(); let made; kit.change((q) => { made = B.tie(q, x, y, why, now()); }, 'Tied. They never saw it coming.'); tiedNow = made.id; picked = other = ''; Sound.tear(); earn(B.STRING, $('pins')); }; pad.replaceChildren(button('Untie, start over', 'glass all', () => { picked = other = ''; draw(); })); return; }
    if (picked) { const list = make('div', 'why glass'); list.append(...(strings.length ? strings.map((x) => { const p = make('p'), to = x.a.key === picked ? x.b : x.a; p.append(make('span', '', `${x.why} (${to.title.slice(0, 34)}${to.title.length > 34 ? '...' : ''})`), button('Cut', '', () => { kit.change((q) => B.drop(q, now(), x.id), 'String cut.'); Sound.cut(); draw(); })); return p; }) : [make('p', '', 'Tap a second story to connect them.')])); list.style.padding = '4px 14px'; pad.replaceChildren(list); return; }
    if (open) { f.hidden = false; i.value = ''; i.placeholder = `Name your theory, ${B.THEORY.toLocaleString('en-US')} leaks`; b.textContent = 'Name'; asks = () => { if (!i.value.trim()) { i.focus(); return; } const text = i.value; i.blur(); kit.change((q) => B.name(q, B.groups(q).find((x) => x.strings.some((y) => y.id === open.strings[0].id)), text, now()), 'A theory. It stays yours until you pass it on.'); $('board').scrollTop = 0; Sound.fanfare(); earn(B.THEORY, $('pins')); }; }
    pad.replaceChildren(button(edition() && !L.done(edition()) ? 'Back to the files' : 'Front page', 'glass all', () => { page = ''; const e = edition(); if (!e || L.done(e)) page = 'page'; else at = Math.max(0, L.next(e)); draw(); }));
  }
  /** A newer headline touches both ends of a string: did you call it? Every opened story asks once. */
  const later = new Set();
  function called() {
    const e = edition(), s = kit.state; if (!e?.stories || document.querySelector('dialog[open]') || pending) return false;
    for (let i = 0; i < e.stories.length; i++) {
      const story = e.stories[i]; if (L.mark(e, i) === null) continue; const x = B.echo(s, story, e.day); if (!x || later.has(x.id + story.link)) continue;
      const done = (yes) => { if (yes === undefined) { later.add(x.id + story.link); return; } B.judge(kit.state, x.id, story, e.day, yes, now()); kit.save(); draw(); if (yes) { Sound.fanfare(); Fx.foil(innerWidth / 2, innerHeight * .4, 60, 1.1); earn(B.CALLED, $('stage')); kit.say('Vindicated. You were right first.', 6000); } };
      game.tell({ top: 'You connected these', title: 'Did you call it?', text: [`${x.a.title} + ${x.b.title}: "${x.why}"`, `Now this: ${story.title}`], close: 'Yes, I called it', other: 'Not this one', mood: 'win', done }); return true;
    }
    return false;
  }
  /** At 45,000 leaks the hatch opens. Told once per device. */
  const seen = {}; const mark = (key, v) => { if (kit.lab) { const old = seen[key]; seen[key] = v; return old; } const old = readFrom(key); keepIn(key, v); return old; };
  function hatch() { if (life() < 45000 || mark('.hatch', 1)) return; Sound.fanfare(); game.tell({ top: 'Clearance: Eyes only', title: 'The hatch is open', text: ['Four bunkers, one daylight. The CEOs blink at the sun and at you.', 'You listened when everyone else scrolled.'], rows: [['Leaked in total', `${life().toLocaleString('en-US')} leaks`]], close: 'Let the light in', mood: 'win' }); }

  // ---- The character ----
  const game = Play.open({
    hero: Hero, name: 'BunkerBugle', place: $('heroSpot'), get: () => kit.state, save: () => kit.save(), now, lab: () => kit.lab, changed: () => score(),
    sound: { key: () => Sound.key(), buy: () => Sound.coin(5), win: () => Sound.fanfare(), no: () => Sound.no() },
    lost: () => game.tell({ top: 'Midnight', title: 'The edition was shredded', text: 'Nobody opened it, so the CEOs had it shredded. Your days in a row went with it.', close: 'Tap the lines again', mood: 'sad', tone: '#8fa39a' }),
  });
  const closePane = BunkerBugle.back; BunkerBugle.back = () => { if (game.close()) return true; if (closePane()) return true; if (page === 'board') { turn('board'); return true; } return false; };

  // ---- Test lab ----
  function inLab(fill) { $('settings').close(); if (!kit.lab) $('labToggle').click(); if (!kit.lab) return; kit.state = L.fresh(); for (const k in seen) delete seen[k]; draft = null; fill(kit.state); page = ''; begin(); game.update(); }
  $('labBoard').onclick = () => inLab((s) => {
    const D = 864e5, t = now() - 2 * D, old = structuredClone(window.SAMPLE), day2 = L.dayOf(t), pool = Object.entries(old.desks).map(([desk, d]) => ({ ...d.stories[2], desk, source: d.source })), c = pool.map((x) => B.clip(x, day2));
    B.tie(s, c[0], c[1], 'Neither wants to be seen', t); B.tie(s, c[1], c[2], 'Both fell asleep on the job', t + 1); B.tie(s, c[2], c[3], 'Someone else always pays', t + 2); B.name(s, B.groups(s)[0], 'The Big Lunch', t + 3); B.take(s, pool[3], day2, 'They ordered dessert first.', t);
    const e = L.print(s, news(), day, now()); e.stories[0] = { ...e.stories[0], title: 'Village residents share one phone, and it finally stands', text: 'The weather report was not consulted.', word: 'finally', options: ['finally', 'loudly', 'never'] }; setDraft(e); L.read(s, e, 0, now()); draft = null;
  });
  $('labHatch').onclick = () => inLab((s) => s.items.push({ id: 'before', day: '', made: 0, points: 44900, days: [], answers: [] }));

  kit.start(); game.update(); if (life() >= 45000) mark('.hatch', 1);
  setInterval(() => { if (!document.hidden && !page) called(); }, 1500);
})();
