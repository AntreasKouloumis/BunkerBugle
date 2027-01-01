// The Whistleblower, a hacker in a hood and a mask, at the listening post, and everything to wear and to listen with. No page here, so Node can test it.
(function (root) {
  const L = root.Logic, B = root.Board;
  // A thing without a price is won with a streak or an achievement.
  const items = [
    { id: 'trench', slot: 'coat', name: 'Black Hoodie', c: '#333a47', d: '#c2263a' },
    { id: 'gloves', slot: 'coat', name: 'Fingerless Gloves', streak: 10, tier: 'rare', c: '#4a5a48', d: '#2f3a2e' },
    { id: 'paper', slot: 'coat', name: 'Newspaper Coat', price: 10000, c: '#efe7d2', d: '#cfc5ab' },
    { id: 'string', slot: 'coat', name: 'Red String Coat', badge: 'string', tier: 'rare', c: '#5a5148', d: '#38322c' },
    { id: 'baron', slot: 'coat', name: 'Press Baron Velvet', price: 35000, tier: 'rare', c: '#7a1230', d: '#e8b64c' },
    { id: 'statue', slot: 'coat', name: 'Your Statue in the City Square', streak: 1000, tier: 'epic', c: '#c98a3c', d: '#c98a3c' },
    { id: 'fedora', slot: 'mask', name: 'The Grin' },
    { id: 'burglar', slot: 'mask', name: 'Burglar Mask', price: 10000 },
    { id: 'gas', slot: 'mask', name: 'Gas Mask', price: 35000, tier: 'rare' },
    { id: 'shades', slot: 'mask', name: 'Told You Shades', badge: 'called', tier: 'epic' },
    { id: 'tinfoil', slot: 'mask', name: 'Tinfoil Hat', badge: 'tinfoil', tier: 'rare' },
    { id: 'owl', slot: 'mask', name: 'Night Owl', price: 100000, tier: 'epic' },
    { id: 'press', slot: 'bugle', name: 'Red Bugle', c: '#ff3348' },
    { id: 'can', slot: 'bugle', name: 'Tin Can Phone', price: 10000 },
    { id: 'mega', slot: 'bugle', name: 'Megaphone', price: 35000, tier: 'rare' },
    { id: 'golden', slot: 'bugle', name: 'Golden Bugle', streak: 100, tier: 'epic', c: '#ffc23d', metal: true },
    { id: 'siren', slot: 'bugle', name: 'Air Raid Siren', price: 100000, tier: 'epic' },
    { id: 'hanger', slot: 'antenna', name: 'Coat Hanger' },
    { id: 'rabbit', slot: 'antenna', name: 'Rabbit Ears', price: 10000 },
    { id: 'tap', slot: 'antenna', name: 'Wiretap', badge: 'edition' },
    { id: 'dish', slot: 'antenna', name: 'Kitchen Dish', price: 35000, tier: 'rare' },
    { id: 'mast', slot: 'antenna', name: 'Four Bunker Mast', badge: 'desks', tier: 'epic' },
    { id: 'pigeon', slot: 'antenna', name: 'Carrier Pigeon', price: 100000, tier: 'epic' },
    { id: 'moon', slot: 'antenna', name: 'Moon Relay', streak: 365, tier: 'epic' },
  ];
  const cache = new WeakMap(), feats = (s, c) => { if (!cache.has(c)) cache.set(c, L.feats(s)); return cache.get(c); };
  const badges = [
    { id: 'edition', name: 'Wiretap', how: 'Open every file of an edition.', pay: 1000, test: (s, c) => feats(s, c).edition },
    { id: 'string', name: 'Red String', how: 'Connect two stories on the board.', pay: 1000, test: (s, c) => feats(s, c).string },
    { id: 'desks', name: 'Four Bunkers', how: 'Build a theory that reaches all four bunkers.', pay: 10000, test: (s, c) => feats(s, c).desks },
    { id: 'called', name: 'Told You So', how: 'Be right about a connection.', pay: 20000, test: (s, c) => feats(s, c).called },
    { id: 'tinfoil', name: 'Tinfoil Hat', how: 'Name 10 theories, none of them proven so far.', pay: 10000, test: (s, c) => feats(s, c).tinfoil },
  ];

  function figure(D, look, { win = 0, sad = 0 }) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, { coat, mask, bugle, antenna } = look, bronze = coat.id === 'statue', wave = Math.sin(D.t * 1.7), hop = win * Math.abs(Math.sin(D.t * 8)) * .16, red = '#ff3348';
    // The statue is cast in one metal, whatever it wears
    const cast = M.gold('#d9963c'), paint = (kind) => (c, d) => (bronze ? cast : M[kind](c, d)), cloth = paint('cloth'), skin = paint('skin'), shiny = paint('shiny'), matt = paint('matt'), main = cloth(coat.c, coat.d), edge = coat.id === 'baron' && !bronze ? M.gold() : cloth(coat.d), steel = bronze ? cast : M.metal('#7d8f8a'), lamp = (c, k) => (bronze ? cast : M.light(c, k));

    // ---- The hatch of a bunker, or the plinth in the square ----
    if (bronze) { D.box([0, -1.36, 0], [1.75, .30, 1.3], M.stone('#b9b7ae', '#94928a'), grow(1), .04, .02); D.box([0, -1.20, 0], [1.4, .12, 1.1], M.stone('#cfcdc4', '#a9a79e'), grow(1), .03, .02); D.box([0, -1.36, .665], [.86, .17, .03], M.gold(), grow(1), .02, .01); for (let i = 0; i < 3; i++) D.box([0, -1.32 - i * .04, .685], [.62 - i * .14, .014, .01], M.matt('#6b4612')); }
    else { D.turn([0, -1.34, 0], [[0, .12], [.66, .12], [.68, .16], [.80, .16], [.84, .10], [.84, -.06], [.72, -.12], [0, -.12]], M.metal('#56655f'), grow(1), true); D.ring([0, -1.43, 0], .80, .03, M.light(red, 1.5)); for (let i = 0; i < 8; i++) D.ball([Math.cos(i * .785 + .3) * .75, -1.175, Math.sin(i * .785 + .3) * .75], [.04, .02, .04], M.metal('#aab8b2')); }

    D.group(all(move(0, hop * (bronze ? .3 : 1), 0), rotY(6), rotZ(wave * .6), rotX(sad * 6)), () => {
      D.pair((s) => { D.clay('leg', (c) => c.blend(.07, c.limb(.17, -.62, 0, .18, .23, -.98, .02, .135)), cloth('#3c4656', '#242a35'), grow(s, 1, 1)); D.boot([s * .25, -1.21, .03], s, matt('#22262e', bronze ? undefined : '#c2283a'), rotY(s * 20), 1.02); });
      // A backpack that hears everything, with the antenna on it
      D.box([0, -.02, -.44], [.74, .80, .30], bronze ? cast : M.shiny('#3f5a4c'), grow(1), .1, .06); D.pair((s) => { D.turn([s * .41, -.30, -.42], [[0, -.16], [.09, -.16], [.1, -.1], [.1, .12], [.06, .18], [0, .18]], bronze ? cast : M.shiny('#2c4036')); D.ball([s * .26, .26, -.30], .03, lamp(red, D.calm || Math.sin(D.t * 4 + s) > -.3 ? 2 : .4)); }); D.rod([[.30, .34, -.46], [.42, .58, -.48], [.42, .78, -.48]], .045, steel); D.group(all(move(.42, .76, -.48), grow(1.35)), () => aerial(D, antenna, win));
      // The coat
      const robe = (c) => c.cut(.04, c.blend(.11, c.egg(0, .02, 0, .48, .30, .31), c.egg(0, -.36, .02, .38, .34, .28), c.limb(0, -.45, .0, .32, 0, -.72, .01, .40), c.both(c.egg(.43, .08, -.01, .19, .18, .19))), c.block(0, -1.27, 0, 2, .40, 2, .01), c.egg(0, -.95, .40, .10, .34, .22));
      D.clay('robe', robe, main); D.clay('hem', (c) => c.patch(robe(c), .016, c.block(0, -.835, 0, 1, .045, 1, .01), c.block(0, -.10, .5, .022, 1, .5, .01)), edge, grow(1), .034); D.clay('pouch', (c) => c.patch(robe(c), .035, c.cut(.02, c.block(0, -.42, .5, .27, .15, .5, .04), c.both(c.egg(.31, -.33, .4, .1, .12, .6)))), coat.id === 'paper' || coat.id === 'string' ? edge : main, grow(1), .034);
      D.pair((s) => { D.rod([[s * .33, .28, .10], [s * .30, .10, .27], [s * .33, -.16, .28], [s * .40, -.28, .10]], .045, matt('#1b1e24')); D.rod([[s * .09, .16, .30], [s * .10, .02, .33], [s * .085, -.10 - (s > 0 ? .05 : 0), .335]], .016, bronze ? cast : M.shiny(red)); D.ball([s * .085, -.12 - (s > 0 ? .05 : 0), .335], [.022, .04, .022], steel); if (coat.id === 'baron') D.clay('epaulette', (c) => c.egg(.47, .22, 0, .18, .07, .17, [0, 0, -18]), edge, grow(s, 1, 1)); });
      if (coat.id === 'string') { const r = bronze ? cast : M.shiny(red), p = [[-.28, .06, .29], [.24, -.06, .32], [-.22, -.36, .33], [.26, -.52, .33], [-.24, -.74, .37]]; D.rod(p, .014, r, false); D.rod([p[0], [.02, -.34, .36], p[3]], .014, r, false); for (const q of p) { D.ball([q[0], q[1], q[2] + .02], .036, r); D.box([q[0], q[1] - .07, q[2] + .01], [.13, .10, .012], M.matt('#efe7d2'), all(rotY(q[0] * 90), rotZ(q[0] * 40))); } }
      // Headlines and columns
      if (coat.id === 'paper') D.clay('print', (c) => c.patch(robe(c), .008, ...[-1, 1].flatMap((s) => [c.block(s * .23, .10, .5, .13, .035, .5, .005), ...[0, 1, 2, 3].map((i) => c.block(s * .23, .02 - i * .055, .5, i === 3 ? .08 : .13, .012, .5, .004)), ...[0, 1, 2].map((i) => c.block(s * .24, -.66 - i * .055, .5, .12, .012, .5, .004))])), M.matt('#3a352b'), grow(1), .022);
      // Left hand on the headphones, right hand on the bugle
      const free = coat.id === 'gloves' && !bronze, glove = free ? M.cloth('#c22a1f') : shiny('#1d2129', '#3a4250'), tips = free ? M.skin('#f0b48a') : null;
      D.group(move(0, wave * .01, 0), () => { D.clay('armL', (c) => c.blend(.07, c.limb(-.45, .08, 0, .155, -.86, .0, .06, .125), c.limb(-.86, .0, .06, .125, -.70, .36, .12, .13)), main); D.fist([-.62, .58, .10], -1, glove, all(rotZ(-38), rotY(50)), 1.02, tips); });
      const lift = win * .22 - sad * .14, H = [.77, -.02, .40]; D.group(move(0, lift, 0), () => { D.clay('armR', (c) => c.blend(.07, c.limb(.45, .08, 0, .155, .78, -.24, .08, .125), c.limb(.78, -.24, .08, .125, .77, -.14, .32, .13)), main); D.fist(H, 1, glove, rotX(-12), 1.08, tips); D.group(all(move(H[0], H[1] + .10, H[2] + .08), rotY(-16), rotX(-22 - win * 14), grow(1.45)), () => horn(D, bugle, win, bronze)); });
      D.group(all(move(0, .60, .05), rotY(wave * 5 - 4), rotX(sad * 12 - win * 6)), () => head(D, mask, { win, sad, bronze, skin, shiny, matt, cloth, main, edge, cast, lamp, steel }));
    });
  }
  function head(D, { id }, { win, sad, bronze, skin, shiny, matt, cloth, main, edge, cast, lamp, steel }) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, bare = ['burglar', 'shades', 'tinfoil'].includes(id), red = '#ff3348', on = (x, y, out = .008) => [x, y, .03 + (.385 + out) * Math.sqrt(Math.max(.02, 1 - (x / .37) ** 2 - ((y + .02) / .43) ** 2))];
    // The hood, a fold around it, and headphones on top
    if (id !== 'owl') { const hood = (c) => c.cut(.05, c.blend(.10, c.egg(0, .06, -.07, .51, .50, .49), c.limb(0, .34, -.20, .24, .02, .60, -.44, .06), c.egg(0, -.34, -.02, .42, .20, .36)), c.egg(0, -.02, .44, .37, .44, .46)); D.clay('hood', hood, main); D.rod(Array.from({ length: 37 }, (_, k) => { const a = k / 36 * 6.283, x = Math.sin(a) * .388, y = -.01 + Math.cos(a) * .445; return [x, y, .335 - Math.abs(x) * .36 - Math.max(0, y) * .05]; }), .046, edge); D.ball([0, .0, -.02], [.385, .43, .33], matt('#07080b')); }
    D.rod([[-.50, .04, .0], [-.44, .36, -.02], [-.24, .56, -.03], [0, .625, -.04], [.24, .56, -.03], [.44, .36, -.02], [.50, .04, .0]], .042, shiny('#14171c')); D.pair((s) => D.group(all(move(s * .50, .0, .02), rotZ(-90 * s)), () => { D.turn([0, 0, 0], [[0, -.04], [.17, -.04], [.185, .02], [.16, .09], [0, .09]], shiny('#22262e')); D.ring([0, .085, 0], .11, .022, lamp(red, 1.8)); D.ball([0, .09, 0], [.07, .02, .07], steel); }));
    if (bare) { D.face('leaker', skin('#eab08c', '#d8735a'), { jaw: .29, chin: .13 }); if (id !== 'shades') D.pair((s) => D.eye([s * .155, .03, .33], s, { r: .082, iris: '#c22a3a', mad: .35, skin: skin('#eab08c'), shut: !D.calm && D.t % 4.4 < .12, look: .2 })); D.brows(matt('#2a1a14'), { mad: .4 - sad }); D.mouth([0, -.21, .345], { smile: sad > .4 ? -.7 : .8, open: win > .1 ? .7 : 0 }); }
    if (id === 'fedora') {
      // A mask of its own: smooth and white, with laughing eyes and a smug smile. No beard and no moustache.
      const line = (pts, r, h, out = .006) => D.rod(pts.map(([x, y]) => on(x, y, out)), r, h), black = matt('#17181f'), paintRed = bronze ? cast : M.paint(red, null, .6);
      D.clay('porcelain', (c) => c.cut(.012, c.blend(.05, c.egg(0, -.02, .03, .37, .43, .385), c.egg(0, -.03, .395, .040, .085, .050), c.both(c.egg(.20, -.07, .30, .08, .055, .055))), c.block(0, 0, -.5, 1, 1, .58, .01)), bronze ? cast : M.paint('#f7f4f0', null, .8), grow(1), .032);
      const k = sad > .4 ? -1 : 1; D.pair((s) => line(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [s * .165 + u * .085, .055 + k * (.045 - u * u * .060) + (s > 0 ? .012 : 0)]; }), .0215 + win * .003, black));
      line(Array.from({ length: 13 }, (_, i) => { const u = i / 6 - 1; return [u * .190 + .012, -.245 + k * (u * u * .080 + u * .040)]; }), .0195, black); if (win > .2) D.sheet('laugh', (u, v) => { const x = (u * 2 - 1) * .165 + .012, w = (u * 2 - 1), top = -.245 + w * w * .062 + w * .034, p = on(x, top - v * (1 - w * w) * .085, .004); return [p[0], p[1], p[2], 0, 0]; }, black);
      for (const r of [.034, .070]) line(Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - .5) * 1.9; return [Math.sin(a) * r, .225 + Math.cos(a) * r]; }), .0115, paintRed); D.ball(on(0, .225, .008), .019, paintRed);
    }
    if (id === 'burglar') { D.clay('domino', (c) => c.cut(.02, c.blend(.04, c.egg(0, .05, -.01, .425, .15, .405), c.limb(0, .06, .37, .10, 0, .02, .40, .07)), c.both(c.egg(.16, .035, .45, .10, .075, .16))), matt('#14120f'), grow(1), .03); D.clay('beanie', (c) => c.cut(.02, c.egg(0, .12, -.03, .45, .43, .43), c.block(0, -.30, 0, 1, .52, 1, .01)), cloth('#3a3f4a', '#22262e')); D.clay('beanie edge', (c) => c.patch(c.egg(0, .12, -.03, .45, .43, .43), .035, c.block(0, .265, 0, 1, .05, 1, .02)), cloth('#c22a1f')); }
    if (id === 'gas') { D.clay('gas', (c) => c.blend(.06, c.egg(0, .0, .03, .375, .42, .36), c.egg(0, -.20, .30, .17, .15, .14)), matt('#5b6f57', '#3a4838')); D.pair((s) => { D.ring([s * .165, .07, .345], .125, .034, steel, all(rotY(s * 18), rotX(90))); D.ball([s * .165, .07, .345], [.115, .115, .05], lamp('#ffb45a', .9), rotY(s * 18)); D.group(all(move(s * .25, -.24, .30), rotY(s * 48), rotX(90)), () => D.turn([0, 0, 0], [[0, .20], [.12, .20], [.13, .15], [.13, .04], [.09, 0]], bronze ? cast : M.shiny('#8c9c8e'), grow(1), true)); }); D.group(all(move(0, -.19, .42), rotX(90)), () => D.turn([0, 0, 0], [[0, .07], [.08, .07], [.1, 0]], matt('#22291f'), grow(1), true)); }
    if (id === 'shades') { D.pair((s) => { D.box([s * .175, .04, .375], [.30, .17, .04], M.shiny('#0b0b0d'), rotY(s * 12), .05, .014); D.rod([[s * .32, .06, .33], [s * .42, .08, .04]], .018, M.gold()); D.box([s * .175 - .03, .065, .402], [.13, .018, .006], M.light('#ffffff', .9), all(rotY(s * 12), rotZ(24))); }); D.rod([[-.05, .08, .39], [.05, .08, .39]], .018, M.gold()); D.clay('quiff', (c) => c.blend(.06, c.egg(0, .30, .12, .33, .14, .22), c.vein(.06, [-.20, .32, .24, .09], [.02, .42, .32, .11], [.22, .36, .28, .07])), shiny('#3a2014', '#6b3c1e')); for (let i = 0; i < 3; i++) { const k = D.calm ? .7 : (D.t * .7 + i * .33) % 1; D.ball([-.26 + i * .26, .13 + k * .06, .42], .022 * Math.sin(k * 3.14), M.light('#ffffff', 2.4)); } }
    if (id === 'tinfoil') { const foil = bronze ? cast : M.metal('#e4ebf2'); D.group(all(move(0, .30, -.05), rotZ(7), grow(1.42)), () => { D.sheet('tinfoil', (u, v) => { const a = u * Math.PI * 2, h = v, crease = 1 + .09 * Math.sin(a * 7 + h * 5) * (1 - h) + .05 * Math.sin(a * 13 + h * 17), r = (.4 * (1 - h) ** .85 + .012) * crease; return [Math.cos(a) * r, -.04 + h * .62 + .02 * Math.sin(a * 5), Math.sin(a) * r]; }, foil); D.turn([0, -.04, 0], [[.36, .02], [.47, -.03], [.48, 0], [.37, .05]], foil, grow(1), true); D.ball([0, .59, 0], .045, foil); }); }
    if (id === 'owl') { const f = cloth('#8a6844', '#5e442a'), l = cloth('#f0dcb4', '#d8b888'); D.clay('owl', (c) => c.blend(.07, c.egg(0, .04, -.02, .48, .48, .44), c.both(c.limb(.28, .36, .02, .16, .48, .66, -.02, .02)), c.both(c.limb(.05, .20, .40, .06, .34, .36, .24, .05))), f); D.pair((s) => { D.ball([s * .185, .05, .31], [.21, .22, .14], l); D.ball([s * .185, .05, .415], [.13, .135, .05], lamp('#ffc23d', 1.1)); D.ball([s * .185, .05, .455], [.065, sad > .4 ? .025 : .078, .025], M.shiny('#0b0906')); }); D.cone([0, -.03, .47], .07, .18, bronze ? cast : M.shiny('#e8852a'), rotX(150)); for (let i = 0; i < 7; i++) D.ball([-.22 + (i % 4) * .145 + (i > 3 ? .07 : 0), -.20 - (i > 3 ? .11 : 0), .36 - Math.abs(i % 4 - 1.5) * .035 - (i > 3 ? .05 : 0)], [.065, .075, .04], l); }
  }
  /** What it is told with. The hand is at 0, and the bell points to +z. */
  function horn(D, it, win, bronze) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, brass = bronze ? M.gold('#c98a3c') : it.metal ? M.gold(it.c) : it.c ? M.shiny(it.c) : null, blow = (z, c) => { if (win > .05) for (let i = 0; i < 3; i++) { const k = (D.t * 1.6 + i / 3) % 1; D.ring([0, .06, z + k * .4], .16 + k * .2, .014, M.light(c, 1.8 * (1 - k)), rotX(90)); } };
    if (it.id === 'press' || it.id === 'golden') { D.group(all(move(0, .06, .06), rotX(90)), () => D.turn([0, 0, 0], [[.028, -.4], [.03, .1], [.05, .28], [.1, .4], [.21, .5], [.215, .515], [.19, .505], [.08, .4], [0, .3]], brass)); D.rod([[0, .06, -.3], [0, .06, .05], [0, -.03, .16], [0, -.13, .05], [0, -.13, -.18], [0, -.04, -.28], [0, .06, -.2]], .028, brass); D.ball([0, .06, -.36], [.045, .045, .03], brass); if (it.id === 'golden') { for (let i = 0; i < 4; i++) { const k = D.calm ? .5 : (D.t * .8 + i * .25) % 1; D.ball([Math.sin(i * 2.4) * .2, .16 + k * .2, .3 + Math.cos(i * 3.1) * .2], .02 * Math.sin(k * 3.14), M.light('#fff3b0', 2.4)); } } blow(.6, '#ffd9a0'); }
    if (it.id === 'can') { const tin = bronze ? M.gold('#c98a3c') : M.metal('#cfd8dc'); D.group(all(move(0, .08, .02), rotX(80)), () => { D.turn([0, 0, 0], [[0, -.16], [.12, -.16], [.13, -.15], [.12, -.13], [.12, .15], [.13, .17], [.11, .17], [.1, -.1]], tin, grow(1), true); D.turn([0, 0, 0], [[.123, -.1], [.123, .11]], M.stripes('#ff3348', '#fff6ef', .09), grow(1), true); }); D.rod([[0, .08, -.14], [.02, -.3, -.12], [.2, -.62, .02], [.36, -.52, .1]], .01, M.matt('#efe7d2')); blow(.3, '#ffd9a0'); }
    if (it.id === 'mega') { const w = bronze ? M.gold('#c98a3c') : M.shiny('#f4f1e8'), r = bronze ? M.gold('#a86f2c') : M.shiny('#ff3348'); D.group(all(move(0, .1, .02), rotX(90)), () => { D.turn([0, 0, 0], [[0, -.22], [.07, -.22], [.09, -.18], [.1, -.02]], r, grow(1), true); D.turn([0, 0, 0], [[.1, -.02], [.25, .4]], w, grow(1), true); D.turn([0, 0, 0], [[.25, .39], [.275, .42], [.25, .45], [.22, .4], [.06, .0]], r, grow(1), true); }); D.rod([[0, .02, -.08], [0, -.13, -.06]], .045, r); blow(.5, '#ff8a70'); }
    if (it.id === 'siren') { const y = bronze ? M.gold('#c98a3c') : M.shiny('#ffc400'), k = bronze ? M.gold('#a86f2c') : M.matt('#1c1a15'); D.group(all(move(0, .14, .04), rotZ(D.calm ? 0 : D.t * (140 + win * 900))), () => { for (let i = 0; i < 6; i++) D.group(rotZ(i * 60), () => D.box([.13, 0, 0], [.12, .06, .2], k, grow(1), .01, .01)); D.ball([0, 0, 0], .08, M.metal()); }); D.group(all(move(0, .14, .04), rotX(90)), () => { D.turn([0, 0, 0], [[.2, -.16], [.23, -.14], [.23, -.1], [.2, -.08]], y, grow(1), true); D.turn([0, 0, 0], [[.21, .1], [.3, .28], [.31, .3], [.27, .29], [.17, .1]], y, grow(1), true); }); D.pair((s) => D.rod([[s * .2, .14, -.1], [s * .22, .14, .15]], .024, y)); D.rod([[0, -.04, 0], [0, -.16, 0]], .045, k); D.ball([0, .4, -.02], [.06, .075, .06], M.light('#ff3348', D.calm || Math.sin(D.t * 9) > 0 ? 2.4 : .5)); blow(.36, '#ff6a5a'); }
  }
  /** What stands on the receiver. */
  function aerial(D, { id }, win) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, t = D.calm ? 0 : D.t, wire = M.metal('#c9d2d0'), waves = (p, c, N = rotX(90)) => { for (let i = 0; i < 3; i++) { const k = D.calm ? (i + 1) / 3.5 : (D.t * .55 + i / 3) % 1; D.ring(p, .06 + k * .26, .009, M.light(c, 1.7 * (1 - k * .85)), N); } };
    if (id === 'hanger') { D.rod([[0, 0, 0], [0, .16, 0], [.34, .3, 0], [-.34, .34, 0], [0, .5, 0], [.01, .6, 0]], .014, wire, false); D.rod([[.01, .6, 0], [.07, .66, 0], [.05, .74, 0], [-.03, .74, 0], [-.05, .68, 0]], .014, wire); }
    if (id === 'rabbit') { D.ball([0, .03, 0], [.12, .07, .1], M.shiny('#2a2520')); D.pair((s) => { D.rod([[s * .04, .05, 0], [s * .34, .72, 0]], .012, M.metal()); D.ball([s * .34, .73, 0], .032, M.metal()); }); D.pair((s) => D.ball([s * .26, .5, .0], [.05, .17, .03], M.cloth('#ffb8c8'), rotZ(s * -24))); }
    if (id === 'tap') { D.box([0, .07, 0], [.36, .14, .24], M.shiny('#c22a1f'), grow(1), .05, .03); D.ring([0, .15, .05], .075, .016, M.metal(), rotX(16)); D.rod([[-.25, .2, 0], [-.17, .25, 0], [.17, .25, 0], [.25, .2, 0]], .045, M.shiny('#c22a1f')); D.pair((s) => D.ball([s * .25, .19, 0], [.075, .05, .075], M.shiny('#a32016'))); D.rod([[.16, .1, .1], [.34, .3, .14], [.2, .52, .05], [.33, .64, 0]], .012, M.matt('#ffd23a')); D.box([.36, .67, 0], [.1, .04, .04], M.metal(), rotZ(30)); D.ball([.3, .6, .02], .02, M.light('#ff3348', Math.sin(t * 6) > 0 ? 2.4 : .5)); }
    if (id === 'dish') { D.rod([[0, 0, 0], [0, .24, 0]], .035, M.metal('#7a8a86')); D.group(all(move(0, .4, 0), rotY(Math.sin(t * .8) * 34), rotX(-34)), () => { D.group(rotX(90), () => D.turn([0, 0, 0], [[0, -.1], [.14, -.075], [.26, 0], [.34, .1], [.33, .115], [.25, .02], [.13, -.05], [0, -.07]], M.shiny('#f4f1e8'))); D.pair((s) => D.rod([[s * .24, 0, .02], [0, 0, .3]], .009, M.metal())); D.ball([0, 0, .3], .036, M.light('#ff3348', 1.8)); }); }
    if (id === 'mast') { const m = M.metal('#8a9a96'); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) D.rod([[x * .14, 0, z * .12], [x * .015, .8, z * .015]], .012, m); for (let i = 1; i < 5; i++) D.ring([0, i * .16, 0], .15 - i * .026, .008, m); ['#5ab4ff', '#7dff8a', '#ffb43a', '#ff5fb0'].forEach((c, i) => { const y = .34 + i * .14, a = i * 90 + t * 18; D.group(all(move(0, y, 0), rotY(a)), () => { D.rod([[0, 0, 0], [.22, 0, 0]], .01, m); D.ball([.24, 0, 0], .045, M.light(c, 1.3 + Math.sin(t * 4 + i * 1.6) * .8)); }); }); D.ball([0, .84, 0], .035, M.light('#ff3348', 2.2)); waves([0, .84, 0], '#ff8a70'); }
    if (id === 'pigeon') { const nod = Math.sin(t * 3) * .02, g = M.cloth('#8f9db0'), flap = win > .05 ? Math.sin(t * 22) * 46 : 4; D.group(all(move(0, .26, 0), rotY(-26 + Math.sin(t * .7) * 14)), () => { D.ball([0, 0, 0], [.16, .15, .23], g, rotX(-14)); D.ball([0, .17, .17 + nod], [.095, .105, .1], M.cloth('#6b7a90')); D.ball([0, .09, .14], [.1, .06, .09], M.shiny('#5fb09a')); D.cone([0, .16, .28 + nod], .028, .08, M.shiny('#e8a04a'), rotX(90)); D.pair((s) => { D.ball([s * .07, .2, .23 + nod], .02, M.light('#ff8a3a', .9)); D.group(all(move(s * .13, .05, -.02), rotZ(s * flap)), () => D.ball([s * .02, -.02, -.03], [.045, .11, .21], M.cloth('#75849a'))); D.rod([[s * .05, -.12, .02], [s * .055, -.25, .04]], .014, M.shiny('#ff7a6a')); }); D.box([0, -.02, -.27], [.13, .03, .18], g, rotX(18), .03, .01); D.box([0, .12, -.05], [.17, .13, .16], M.wood('#9a6a3a', '#7a4e26'), grow(1), .03, .02); D.rod([[0, .18, -.08], [.02, .46, -.12]], .007, wire); D.ball([.02, .47, -.12], .024, M.light('#ff3348', Math.sin(t * 6) > 0 ? 2.4 : .5)); }); }
    if (id === 'moon') { D.rod([[0, 0, 0], [0, .14, 0]], .05, M.gold()); const y = .5 + Math.sin(t * 1.2) * .02; D.group(all(move(0, y, 0), rotY(t * 16)), () => { D.ball([0, 0, 0], .2, M.stone('#e6e4da', '#b7b4a6')); for (let i = 0; i < 6; i++) { const a = i * 2.4, h = -.6 + i * .24, q = Math.sqrt(1 - h * h); D.ball([Math.cos(a) * q * .185, h * .185, Math.sin(a) * q * .185], .035 + (i % 3) * .012, M.stone('#c9c6b8', '#a5a294')); } D.rod([[0, .19, 0], [0, .34, 0]], .008, M.metal()); D.box([.05, .31, 0], [.1, .06, .008], M.shiny('#ff3348')); }); D.group(all(move(0, y, 0), rotZ(18)), () => { D.ring([0, 0, 0], .33, .01, M.light('#bfe0ff', 1.6)); const a = t * 1.5; D.ball([Math.cos(a) * .33, 0, Math.sin(a) * .33], .04, M.gold()); }); waves([0, .16, 0], '#bfe0ff', grow(1)); }
  }

  const nice = (n) => Math.round(n).toLocaleString('en-US');
  /** The currency for the top bar: golden intel on a USB stick. */
  function currency(D) {
    const { M, rotX, rotY, rotZ } = D, box = (more, dome, extra) => M.mint(more, { dome, slab: 1, ...extra });
    D.group(D.all(rotZ(-32), D.grow(1.06)), () => {
      D.box([0, .66, 0], [.60, .72, .26], box(.12, .5), undefined, .06, .05); D.box([0, .32, 0], [.78, .16, .40], box(.0, .4), undefined, .07, .06); D.box([0, -.38, 0], [.96, 1.30, .46], box(-.04, .55), undefined, .26, .12);
      for (const a of [0, 180]) D.group(rotY(a), () => {
        for (const x of [-.14, .14]) D.box([x, .74, .12], [.14, .16, .05], M.mint(-.7), undefined, .03, .02);
        D.rod([[-.24, .17, .2], [.24, .17, .2], [.40, .02, .2], [.40, -.78, .2], [.24, -.94, .2], [-.24, -.94, .2], [-.40, -.78, .2], [-.40, .02, .2], [-.24, .17, .2]], .055, M.mint(.12), false);
      });
    });
  }
  root.Hero = {
    money: currency,
    name: 'The Whistleblower', color: '#ff3348', ink: '#fff6ef', night: '#0a1411', low: '#24473a', coin: 'leaks', goal: 'open every file of an edition.', view: { at: [0, .04], zoom: .9 }, small: { zoom: 1.95, at: [0, .62] },
    slots: [{ id: 'coat', name: 'Coats', view: { at: [0, -.3], zoom: 1.35 } }, { id: 'mask', name: 'Masks', view: { at: [0, .66], zoom: 1.9 } }, { id: 'bugle', name: 'Bugles', view: { at: [.72, .2], zoom: 1.8, turn: -18 } }, { id: 'antenna', name: 'Antennas', view: { at: [.36, 1.08], zoom: 1.5, turn: -10 } }],
    items, badges, earned: (s) => L.book(s).points, daily: (s) => L.daily(s), figure, freeze: { name: 'Radio Silence', a: 'a', price: 8000, how: 'Nobody can trace a quiet line.' },
    heat: { name: 'Signal Map', colors: ['#5c1620', '#97202f', '#cf2c40', '#ff5a68'], miss: '#0a1411' },
    facts(s) { const n = Game.wallet(Game.revive(s.game), L.book(s).points).life, r = L.rank(n), g = B.groups(s); return [['Your clearance', r.name], ['Leaked in total', `${nice(n)} leaks`], ...(r.next ? [[`Next: ${r.next[1]}`, `at ${nice(r.next[0])}`]] : [['The hatch', 'Open']]), ['Red strings', nice(B.live(s, 'string').length)], ['Theories', nice(g.filter((x) => x.theory).length)], ['Called it', nice(B.live(s, 'string').filter((x) => x.called).length)]]; },
    day(s, day, q) { const l = s.items.filter((e) => e.day === day && e.answers.length); if (!l.length) return q.kind === 'open' ? 'no file opened yet' : 'no signal'; const n = l.reduce((k, e) => k + L.score(e), 0), all = l.reduce((k, e) => k + e.answers.length, 0), left = l.reduce((k, e) => k + L.left(e), 0); return left && !l.some(L.done) ? `${left} files still closed` : `${n} of ${all} files decoded`; },
  };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Hero;
