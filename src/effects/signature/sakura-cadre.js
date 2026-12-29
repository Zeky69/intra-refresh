// Sakura : le cadre. Une branche noueuse naît en bas à gauche et s'enroule autour de la photo ; à son pied, la silhouette à l'ombrelle regarde tomber les pétales. Unité : la photo a un rayon de 100, y vers le bas.
(() => {
  const I42 = globalThis.I42, S = I42.signature.sakura, { mix, clamp, wood, twigs, bunch } = S;
  const SPAN = S.SPAN = 1.80, R = 100 * SPAN, MOON = [-190, 30];
  const LIMB = [[-62, 132, 21], [-46, 122, 18.5], [-16, 121, 15], [16, 125, 14.5], [48, 112, 14.5], [76, 88, 12], [103, 62, 12], [115, 28, 10.5], [114, -10, 9], [107, -52, 8], [78, -88, 6.5], [40, -110, 5.2], [-5, -119, 3.8], [-46, -114, 2.4], [-78, -97, 0.6]];
  // Les racines partent toutes du pied, en bas à gauche ; les branches montent à droite et en haut.
  const ROOTS = [[[-34, 128, 11], [-20, 142, 8], [4, 148, 5], [22, 158, 0.6]], [[-24, 122, 9], [4, 137, 6.5], [30, 137, 4], [52, 146, 0.5]], [[-50, 126, 15], [-78, 113, 10], [-100, 113, 7], [-120, 108, 4.5], [-132, 113, 0.8]], [[-56, 130, 14], [-82, 134, 9], [-98, 146, 6], [-126, 149, 0.6]], [[-52, 134, 13], [-58, 146, 8.5], [-50, 154, 5], [-62, 161, 0.6]]];
  const SIDE = [{ pts: [[84, 82, 10], [116, 70, 7], [136, 44, 5], [146, 14, 2.6], [148, -8, 0.5]], seed: 4, count: 5, long: 20 }, { pts: [[80, -86, 7], [96, -112, 5], [100, -134, 2.6], [112, -152, 0.5]], seed: 7, count: 4, long: 20 },
    { pts: [[52, 108, 7], [72, 118, 5], [92, 121, 3.6], [110, 112, 2], [118, 100, 0.5]], seed: 8, count: 3, long: 13, rim: 1.3 }]; // le rameau bas : il porte le bouquet à découvert
  // Le long de l'anneau, depuis la racine : 0 à 1. C'est l'ordre où tout pousse et fleurit.
  const along = S.along = (x, y) => { const a = (Math.atan2(-y, x) + 2.62) / 6.2831853; return a - Math.floor(a); };
  const FEET = S.FEET = [-105, 104], TALL = S.TALL = 57;
  const CLOUDS = [[70, -112, 50, 25, 0.5], [104, -84, 32, 22, 0.6], [24, -132, 42, 20, 0.4], [-32, -127, 28, 13, 0.6], [-72, -106, 15, 9, 0.6], [128, -46, 21, 20, 0.7], [142, -4, 13, 13, 0.7], [139, 34, 9, 7, 0.8], [108, 108, 12, 9, 0.8], [-91, -86, 6, 8, 0.6], [104, -142, 20, 11, 0.4]];
  S.frame = (G, quill) => {
    const Q = quill ?? S.quill(G, ["drift"]); let P = null;
    // px : la photo en pixels, pour la finesse du dessin.
    function* build(px, shared, seats) {
      const old = P, side = Math.min(2048, Math.ceil(px * 2 * SPAN)), c = document.createElement("canvas"); c.width = c.height = side; const x = c.getContext("2d"); x.scale(side / 2 / R, side / 2 / R); x.translate(R, R);
      yield* Q.stock(); yield;
      // Le côté ouvert : un croissant de lune, à peine.
      x.beginPath(); x.arc(0, 0, 101.4, Math.PI * 0.72, Math.PI * 1.42); x.arc(-1.9, 0, 101.9, Math.PI * 1.42, Math.PI * 0.72, true); x.closePath(); x.strokeStyle = "rgba(120,130,190,.8)"; x.lineWidth = 0.9; x.stroke(); x.fillStyle = "#f7f1ee"; x.fill();
      const ends = []; for (const b of SIDE) { twigs(x, b.pts, { ...b, side: 0, depth: 1 }, ends); wood(x, b.pts, { veins: 8, twist: 0.5, seed: b.seed, rim: b.rim ?? 0.7 }); } yield;
      twigs(x, LIMB.slice(7), { seed: 21, count: 9, long: 26, depth: 1, side: -1, from: 0.05 }, ends); yield;
      ROOTS.slice(0, 2).forEach((p, i) => wood(x, p, { veins: 8, twist: 0.4, seed: 30 + i, rim: 0.6, gnarl: 1.5 })); wood(x, LIMB, { veins: 19, twist: 1.5, seed: 2, rim: 1.0, gnarl: 1.7 }); ROOTS.slice(2).forEach((p, i) => wood(x, p, { veins: 9, twist: 0.4, seed: 34 + i, rim: 0.8, gnarl: 1.5 })); S.hollow(x, 52, 111, 5.5, 0.9); yield;
      x.globalCompositeOperation = "destination-out"; x.beginPath(); x.arc(0, 0, 98.5, 0, 7); x.fill();
      const list = [], keep = (X, Y) => Math.hypot(X, Y) > 99 && X > -131 && Math.abs(Y) < 160 && X < 158, born = (X, Y) => clamp((along(X, Y) - 0.15) / 0.80), stiff = (X, Y) => mix(0.5, 1.6, clamp((Math.hypot(X, Y) - 105) / 45));
      yield* S.cloud(list, [...ends.filter((_, i) => i % 3).map(([X, Y], i) => [X, Y, 4 + 3 * S.roll(i), 3.5 + 2 * S.roll(i + 5), 0.2]), ...CLOUDS], { moon: MOON, seed: 5, size: 1.10, keep, born, stiff });
      const r = S.dice(3); for (const [X, Y, n, size, lit = 1] of [[86, -104, 6, 13.5], [18, -127, 5, 12], [-66, -107, 4, 10], [130, -30, 4, 11.5, 0.9], [110, 107, 4, 11, 0.9], [122, -76, 3, 10, 0.7]]) bunch(list, r, X, Y, n, size, { lit, born: born(X, Y), wide: 1.05 });
      for (const [X, Y, a] of [[-86, -90, 2.4], [140, 20, 1.8], [122, 92, 0.6], [40, -150, 0.2]]) list.push(X, Y, 6, a, 1, 14, 0, born(X, Y), 1, 0.3, 0, 0); yield;
      if (seats) for (let i = 0; i < list.length; i += S.SIZE) seats.push([list[i], list[i + 1]]); // où les derniers pétales se posent
      const q = S.dice(12), drift = []; for (let i = 0; i < 30; i++) { const left = i % 4 ? 1 : 0; drift.push(i / 30 + q() * 0.02, left, left ? q.in(107, 126) : q.in(126, 146), q.in(2.8, 5), q(), q(), q(), q()); }
      const girl = shared ? null : yield* S.girl(Math.min(420, Math.max(120, px * TALL / 100 * 1.4)));
      P = { bark: Q.paint(c), flowers: Q.store(list), drift: Q.swarm(drift), girl: shared ?? Q.paint(girl) }; if (!shared && !old) yield* Q.warm({ flowers: P.flowers, drift: P.drift }, P.girl); if (old) Q.drop(...Object.entries(old).filter(([k]) => !shared || k !== "girl").map(([, v]) => v));
    }
    // at : le centre et le rayon, en pixels de la toile. L'arrivée s'en sert aussi, avec grow et bloom.
    function draw({ x, y, r }, H, { grow = 9, bloom = 9, girl = true, gone = 0, wind = 1, t } = {}) {
      Q.set({ uView: [-x / r * 100, -y / r * 100, r / 100], uHole: [x, H - y, r * 0.985, 0], uWind: 1.5 * wind, uT: t });
      Q.picture(P.bark, [-R, -R, 2 * R, 2 * R], { uGrow: grow }); if (girl) S.stand(Q, P.girl, t); Q.flowers(P.flowers, { uBloom: bloom }); if (gone < 1) Q.petals("drift", P.drift, { uGone: gone });
    }
    return { Q, build, draw, get parts() { return P; } };
  };
  S.stand = (Q, tex, t) => Q.girl(tex, FEET, TALL, { uWind: 1, uHole: [0, 0, 0, 0], turn: 0.04 * Math.sin(t * 0.7), lean: 0 });
  S.FINISH = { bloom: 0.05, spread: 0.5, soft: false };
  S.ring = (G) => {
    const F = S.frame(G), shop = S.workshop((r) => F.build(r), (a, b) => a < b * 1.15 && a > b * 0.6);
    // Avant le premier dessin, la toile n'a pas encore sa taille : on la déduit de la photo.
    const guess = () => { const photo = G.canvas.parentElement?.querySelector(".f-photo")?.offsetWidth; return photo ? photo / 2 * Math.min(2, devicePixelRatio || 1) * 1.2 : 120; };
    return Object.assign((s) => { shop.want(s.spot.r, I42.fx?.still?.("frame")); F.Q.dye(s.base({}).uTint); F.Q.begin(s.w, s.h, {}); F.draw(s.spot, s.h, { t: s.t }); F.Q.end(); G.finish(S.FINISH); }, { ready: (ms) => shop.ready(ms, guess) });
  };
})();
