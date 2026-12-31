// The Whistleblower at the listening post, and everything to wear and to listen with. No page here, so Node can test it.
(function (root) {
  const L = root.Logic, B = root.Board;
  // A thing without a price is won with a streak or an achievement.
  const items = [
    { id: 'trench', slot: 'coat', name: 'Trench Coat', c: '#b8925a', d: '#8a6636' },
    { id: 'gloves', slot: 'coat', name: 'Fingerless Gloves', streak: 10, tier: 'rare', c: '#4a5a48', d: '#2f3a2e' },
    { id: 'paper', slot: 'coat', name: 'Newspaper Coat', price: 10000, c: '#efe7d2', d: '#cfc5ab' },
    { id: 'string', slot: 'coat', name: 'Red String Coat', badge: 'string', tier: 'rare', c: '#2b2f38', d: '#1c1f26' },
    { id: 'baron', slot: 'coat', name: 'Press Baron Velvet', price: 35000, tier: 'rare', c: '#7a1230', d: '#e8b64c' },
    { id: 'statue', slot: 'coat', name: 'Your Statue in the City Square', streak: 1000, tier: 'epic', c: '#c98a3c', d: '#c98a3c' },
    { id: 'fedora', slot: 'mask', name: 'Hat in the Shadows' },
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
    const { M, all, move, rotX, rotY, rotZ, grow } = D, { coat, mask, bugle, antenna } = look, bronze = coat.id === 'statue', wave = Math.sin(D.t * 1.7), hop = win * Math.abs(Math.sin(D.t * 8)) * .16;
    // The statue is cast in one metal, whatever it wears
    const cloth = (c) => (bronze ? M.gold('#c98a3c') : M.cloth(c)), skin = (c) => (bronze ? M.gold('#c98a3c') : M.skin(c)), shiny = (c) => (bronze ? M.gold('#c98a3c') : M.shiny(c)), matt = (c) => (bronze ? M.gold('#a86f2c') : M.matt(c)), print = () => (bronze ? M.gold('#c98a3c') : M.cloth(coat.c));

    // ---- The listening post: a steel desk with a receiver on it, or the plinth in the square ----
    if (bronze) { D.box([0, -1.12, 0], [1.75, .34, 1.1], M.stone('#b9b7ae', '#94928a'), grow(1), .04, .02); D.box([0, -.9, 0], [1.5, .16, .92], M.stone('#cfcdc4', '#a9a79e'), grow(1), .03, .02); D.box([0, -1.12, .57], [.86, .17, .03], M.gold(), grow(1), .02, .01); for (let i = 0; i < 3; i++) D.box([0, -1.08 - i * .04, .59], [.62 - i * .14, .014, .01], M.matt('#6b4612')); }
    D.group(move(.62, -.62, .16), () => {
      const steel = bronze ? M.stone('#b9b7ae', '#94928a') : M.metal('#5c6f68'); if (!bronze) { D.box([0, .02, 0], [.86, .06, .62], steel, grow(1), .03, .015); D.pair((s) => D.rod([[s * .36, 0, .2], [s * .38, -.62, .24]], .035, M.metal('#46564f'))); D.pair((s) => D.rod([[s * .36, 0, -.2], [s * .38, -.62, -.24]], .035, M.metal('#46564f'))); }
      D.box([0, .27, 0], [.7, .42, .44], bronze ? M.gold('#c98a3c') : M.shiny('#31473d'), grow(1), .06, .03); D.box([0, .27, .215], [.6, .33, .03], M.matt('#16211c'), grow(1), .03, .01);
      D.ball([-.14, .3, .23], [.115, .115, .03], M.light('#ffd9a0', .8)); const swing = D.calm ? .4 : Math.sin(D.t * 5.3) * .5 + Math.sin(D.t * 13) * .25 + win * .4; D.rod([[-.14, .24, .262], [-.14 + Math.sin(swing) * .1, .24 + Math.cos(swing) * .11, .262]], .009, M.matt('#c22a1f'));
      for (let i = 0; i < 3; i++) D.ball([.12 + (i % 2) * .12, .35 - Math.floor(i / 2) * .13, .235], [.042, .042, .03], M.metal('#d8c08a')); D.ball([.24, .22, .235], .028, M.light(sad > .3 ? '#41557c' : '#ff3348', D.calm || Math.sin(D.t * 4) > -.3 ? 2 : .4));
      D.group(move(.14, .48, -.08), () => aerial(D, antenna, win));
    });

    // ---- The Whistleblower ----
    D.group(all(move(-.3, bronze ? .06 + hop * .3 : hop, 0), rotY(9), rotZ(wave * .8), rotX(sad * 6)), () => {
      const base = bronze ? -.88 : -1.2; D.pair((s) => { D.rod([[s * .16, -.62, 0], [s * .17, base + .1, 0]], .1, cloth('#2a2d31')); D.ball([s * .18, base + .07, .07], [.13, .09, .2], shiny('#17130f')); });
      D.turn([0, 0, 0], [[.0, -.82], [.47, -.84], [.49, -.78], [.4, -.42], [.33, -.12], [.33, .06], [.26, .2], [.12, .27], [0, .27]], print(), rotY(0), false, .78);
      D.box([0, -.24, 0], [.72, .085, .56], bronze ? M.gold('#a86f2c') : coat.id === 'baron' ? M.gold() : cloth(coat.d), grow(1), .12, .03); D.box([.0, -.24, .275], [.12, .12, .04], M.gold(), grow(1), .02, .015); D.rod([[0, .16, .24], [.015, -.2, .29], [.03, -.8, .38]], .016, bronze ? M.gold('#a86f2c') : cloth(coat.d));
      D.pair((s) => { D.group(all(move(s * .15, .14, .2), rotZ(s * -28), rotX(-14)), () => D.box([0, 0, 0], [.13, .3, .05], bronze ? M.gold('#a86f2c') : cloth(coat.d), grow(1), .03, .02)); if (coat.id === 'baron') D.ball([s * .32, .14, 0], [.13, .06, .13], M.gold()); for (let i = 0; i < 2; i++) D.ball([s * .11, -.08 - i * .3, .29 + i * .03], .028, shiny(coat.id === 'baron' ? '#e8b64c' : '#2b1a0c')); });
      if (coat.id === 'string') { const r = M.shiny('#ff3348'), p = [[-.26, .02, .2], [.2, -.1, .25], [-.18, -.38, .31], [.26, -.52, .3], [-.3, -.68, .3]]; D.rod(p, .012, r, false); D.rod([p[0], [.02, -.4, .33], p[3]], .012, r, false); for (const q of p) { D.ball(q, .032, r); D.box([q[0], q[1] - .06, q[2] + .012], [.1, .08, .012], M.matt('#efe7d2'), rotZ(q[0] * 40)); } }
      // Headlines and columns
      if (coat.id === 'paper') D.pair((s) => { const ink = M.matt('#3a352b'); D.box([s * .2, -.36, .27], [.2, .045, .012], ink, all(rotY(s * 24), rotX(-9))); for (let i = 0; i < 6; i++) D.box([s * (.205 + i * .008), -.43 - i * .05, .285 + i * .011], [i % 3 === 2 ? .13 : .2, .014, .012], ink, all(rotY(s * 24), rotX(-9))); });
      // Left hand on the headphones, right hand on the bugle
      const hand = (p) => { if (coat.id === 'gloves') { D.ball(p, .098, M.matt('#c22a1f')); for (let i = 0; i < 3; i++) D.ball([p[0] - .04 + i * .04, p[1] + .075, p[2] + .035], .033, skin('#f0b48a')); } else D.ball(p, .09, skin('#f0b48a')); };
      const up = .02 + wave * .012; D.rod([[-.29, .1, 0], [-.6, .12, .08], [-.47, .5 + up, .1]], .095, print()); hand([-.44, .56 + up, .13]);
      const lift = win * .2 - sad * .12, H = [.5, .1 + lift, .34]; D.rod([[.28, .1, .02], [.5, -.12 + lift * .5, .12], [.49, .05 + lift, .28]], .095, print()); hand(H);
      D.group(all(move(...H), rotY(24), rotX(-18 - win * 12)), () => horn(D, bugle, win, bronze));
      D.group(all(move(0, .56, .02), rotY(wave * 5 + 6), rotX(sad * 12 - win * 6)), () => head(D, mask, { win, sad, bronze, skin, shiny, matt, cloth }));
    });
  }
  function head(D, { id }, { win, sad, bronze, skin, shiny, matt, cloth }) {
    const { M, all, move, rotX, rotY, rotZ, grow } = D, bare = id !== 'gas' && id !== 'owl';
    D.ball([0, .02, 0], [.35, .36, .33], id === 'owl' ? matt('#7a5a3a') : skin('#f0b48a')); D.rod([[-.35, .02, .02], [-.27, .36, .0], [0, .47, -.02], [.27, .36, .0], [.35, .02, .02]], .034, shiny('#22262a')); D.pair((s) => { D.ball([s * .36, .01, .02], [.075, .13, .12], shiny('#22262a')); D.ball([s * .41, .01, .02], [.03, .07, .07], M.light('#ff3348', bronze ? .3 : 1.3)); });
    if (bare) {
      if (id !== 'shades') D.pair((s) => { const wink = !D.calm && D.t % 4.4 < .12; D.ball([s * .125, .05, .3], [.052, wink ? .008 : sad > .4 ? .035 : .068, .03], matt('#14100d')); D.ball([s * .125 + .018, .075, .327], .016, M.light('#ffffff', 1.2)); });
      if (id !== 'fedora') { D.ball([0, -.05, .345], [.05, .045, .05], skin('#e59d74')); D.rod(Array.from({ length: 7 }, (_, i) => { const k = i / 3 - 1; return [k * .1 + .02, -.17 + (sad > .4 ? -1 : 1) * k * k * .04 + (win > .1 ? .01 : 0), .3 - k * k * .02]; }), .014, matt('#6b2a1e')); }
      D.ball([0, .22, -.07], [.35, .2, .29], matt('#3a2417'));
    }
    if (id === 'fedora') {
      D.group(all(move(0, .27, 0), rotX(-10 + sad * 8), rotZ(-6)), () => { D.turn([0, 0, 0], [[0, .3], [.17, .3], [.25, .22], [.31, .02], [.52, -.02], [.54, .015], [.31, .06]], cloth('#4a4238'), grow(1)); D.turn([0, .045, 0], [[.318, -.03], [.318, .05], [.29, .055], [.29, -.03]], M.shiny(bronze ? '#a86f2c' : '#ff3348'), grow(1), true); });
      D.turn([0, -.2, .02], [[.3, -.1], [.36, -.03], [.355, .06], [.31, .11], [.29, .05]], cloth('#c22a1f')); D.ball([.2, -.3, .27], [.09, .15, .05], cloth('#a92318'), rotZ(18));
    }
    if (id === 'burglar') { D.ball([0, .055, .03], [.36, .12, .325], matt('#14120f')); D.pair((s) => { D.ball([s * .125, .055, .325], [.075, .06, .03], M.matt('#fff6ea')); D.ball([s * .125 + .02, .05, .352], [.03, .036, .012], matt('#14100d')); }); D.turn([0, .2, -.01], [[.37, -.03], [.375, .05], [.33, .2], [.2, .29], [0, .32]], cloth('#14120f')); D.ring([0, .2, -.01], .355, .035, cloth('#2b2822')); }
    if (id === 'gas') { D.ball([0, .02, .035], [.365, .375, .335], M.matt('#39463a')); D.pair((s) => { D.ring([s * .145, .07, .31], .1, .028, M.metal(), all(rotY(s * 16), rotX(90))); D.ball([s * .145, .07, .315], [.092, .092, .04], M.light('#ffb45a', .75)); D.group(all(move(s * .2, -.2, .27), rotY(s * 40), rotX(90)), () => D.turn([0, 0, 0], [[0, .16], [.1, .16], [.1, .02], [.075, 0]], M.metal('#7a8a7c'), grow(1), true)); }); D.group(all(move(0, -.13, .36), rotX(90)), () => D.turn([0, 0, 0], [[0, .07], [.07, .07], [.085, 0]], M.matt('#22291f'), grow(1), true)); D.rod([[-.3, .24, .1], [0, .37, .13], [.3, .24, .1]], .02, M.matt('#22291f')); }
    if (id === 'shades') { D.pair((s) => { D.box([s * .15, .055, .325], [.245, .13, .035], M.shiny('#0b0b0d'), rotY(s * 10), .04, .012); D.rod([[s * .26, .07, .3], [s * .35, .06, .06]], .014, M.gold()); D.box([s * .15 - .03, .075, .347], [.1, .014, .006], M.light('#ffffff', .9), all(rotY(s * 10), rotZ(24))); }); D.rod([[-.05, .08, .335], [.05, .08, .335]], .015, M.gold()); D.ball([0, .3, -.03], [.3, .17, .27], shiny('#2a180e')); D.ball([.08, .4, .12], [.2, .12, .13], shiny('#2a180e'), rotZ(-16)); for (let i = 0; i < 3; i++) { const k = D.calm ? .7 : (D.t * .7 + i * .33) % 1; D.ball([-.24 + i * .24, .13 + k * .06, .36], .018 * Math.sin(k * 3.14), M.light('#ffffff', 2.4)); } }
    if (id === 'tinfoil') { const foil = M.metal('#e4ebf2'); D.group(all(move(0, .2, -.01), rotZ(7)), () => { D.sheet('tinfoil', (u, v) => { const a = u * Math.PI * 2, h = v, crease = 1 + .09 * Math.sin(a * 7 + h * 5) * (1 - h) + .05 * Math.sin(a * 13 + h * 17), r = (.4 * (1 - h) ** .85 + .012) * crease; return [Math.cos(a) * r, -.04 + h * .62 + .02 * Math.sin(a * 5), Math.sin(a) * r]; }, foil); D.turn([0, -.04, 0], [[.36, .02], [.47, -.03], [.48, 0], [.37, .05]], foil, grow(1), true); D.ball([0, .59, 0], .045, foil); }); }
    if (id === 'owl') { const f = M.cloth('#8a6844'), l = M.cloth('#e8d2a8'); D.ball([0, .03, .02], [.39, .4, .35], f); D.pair((s) => { D.ball([s * .15, .08, .25], [.175, .185, .13], l); D.ball([s * .15, .08, .345], [.105, .11, .05], M.light('#ffc23d', 1.1)); D.ball([s * .15, .08, .385], [.052, sad > .4 ? .02 : .062, .025], M.shiny('#0b0906')); D.cone([s * .24, .33, .03], .1, .26, f, rotZ(s * -24)); for (let i = 0; i < 3; i++) D.rod([[s * (.1 + i * .06), .27 - i * .02, .29 - i * .03], [s * (.13 + i * .08), .33 - i * .02, .24 - i * .03]], .022, l); }); D.cone([0, -.01, .4], .055, .15, M.shiny('#e8852a'), rotX(150)); for (let i = 0; i < 7; i++) D.ball([-.18 + (i % 4) * .12 + (i > 3 ? .06 : 0), -.16 - (i > 3 ? .09 : 0), .3 - Math.abs(i % 4 - 1.5) * .03], [.05, .06, .03], l); }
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
  /** The currency as an object, for the top bar. */
  function currency(D) { const { M } = D; D.turn([0, 0, 0], [[0, 1.04], [.1, .8], [.34, .34], [.6, -.12], [.66, -.42], [.5, -.78], [.24, -.95], [0, -.99]], M.lit('#ff3348', .16)); }
  root.Hero = {
    money: currency,
    name: 'The Whistleblower', color: '#ff3348', ink: '#fff6ef', night: '#0a1411', low: '#24473a', coin: 'leaks', goal: 'open every file of an edition.', view: { at: [0, .02], zoom: .95 }, small: { zoom: 1.95, at: [-.28, .72] },
    slots: [{ id: 'coat', name: 'Coats', view: { at: [-.28, -.35], zoom: 1.25 } }, { id: 'mask', name: 'Masks', view: { at: [-.28, .62], zoom: 1.9 } }, { id: 'bugle', name: 'Bugles', view: { at: [.16, .16], zoom: 2, turn: -26 } }, { id: 'antenna', name: 'Antennas', view: { at: [.8, .16], zoom: 1.75, turn: -8 } }],
    items, badges, earned: (s) => L.book(s).points, daily: (s) => L.daily(s), figure, freeze: { name: 'Radio Silence', a: 'a', price: 8000, how: 'Nobody can trace a quiet line.' },
    heat: { name: 'Signal Map', colors: ['#5c1620', '#97202f', '#cf2c40', '#ff5a68'], miss: '#0a1411' },
    facts(s) { const n = Game.wallet(Game.revive(s.game), L.book(s).points).life, r = L.rank(n), g = B.groups(s); return [['Your clearance', r.name], ['Leaked in total', `${nice(n)} leaks`], ...(r.next ? [[`Next: ${r.next[1]}`, `at ${nice(r.next[0])}`]] : [['The hatch', 'Open']]), ['Red strings', nice(B.live(s, 'string').length)], ['Theories', nice(g.filter((x) => x.theory).length)], ['Called it', nice(B.live(s, 'string').filter((x) => x.called).length)]]; },
    day(s, day, q) { const l = s.items.filter((e) => e.day === day && e.answers.length); if (!l.length) return q.kind === 'open' ? 'no file opened yet' : 'no signal'; const n = l.reduce((k, e) => k + L.score(e), 0), all = l.reduce((k, e) => k + e.answers.length, 0), left = l.reduce((k, e) => k + L.left(e), 0); return left && !l.some(L.done) ? `${left} files still closed` : `${n} of ${all} files decoded`; },
  };
})(globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Hero;
