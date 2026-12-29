// Phénix : le cadre. Il se tient en haut de la photo, ailes à demi ouvertes ; sa traîne d'ocelles s'enroule autour d'elle. L'arrivée et la bannière sont dans leurs fichiers.
(() => {
  const I42 = globalThis.I42, P = I42.signature.phenix, { mix, RAD } = P, { work } = I42.signature.tools;
  const FINISH = { bloom: 0.10, gain: 1.12, spread: 0.5, soft: false };

  // [angle d'arrivée, distance à mi-course, au bout, demi-largeur, enroulement de la pointe] en rayons de photo ; la traîne descend à droite, passe dessous et remonte à gauche.
  const TRAIN = [[-208, 1.085, 1.26, 0.100, 0.4], [-180, 1.255, 1.46, 0.118, 0.9], [-148, 1.095, 1.46, 0.108, 0.8], [-114, 1.265, 1.56, 0.118, 0.9], [-80, 1.375, 1.54, 0.110, 0.8], [-44, 1.385, 1.50, 0.092, 0.4]]; // trois voies de deux plumes
  // À droite, le texte de la page commence à 1,25 rayon : les plumes s'y resserrent et s'affinent, un filet de nuit entre elles.
  const tight = (a) => Math.exp(-(((a - 2 * RAD) / (56 * RAD)) ** 2));
  const KNOTS = 15, FROM = 104, turned = (i, u) => (FROM + (TRAIN[i][0] - FROM) * (1 - (1 - u) ** (1.12 + TRAIN[i][4] * 0.35))) * RAD; // l'angle où en est la plume i
  function tail(i, t) {
    const [, half, tip] = TRAIN[i], pts = [];
    for (let k = 0; k < KNOTS; k++) {
      const u = k / (KNOTS - 1), late = Math.max(0, (u - 0.62) / 0.38), a = turned(i, u), narrow = tight(a), sway = u * u * (0.030 * Math.sin(t * 0.75 - u * 3.2 + i * 1.3) + 0.014 * Math.sin(t * 1.5 - u * 6 + i * 2.7));
      const d = 1 + (mix(1.09, half, Math.min(1, u * 4)) - 1 + (tip - half) * late ** 1.7) * (1 - 0.46 * narrow) + (sway + 0.012 * Math.sin(u * 9 + i * 2)) * (1 - 0.95 * narrow);
      pts.push([Math.cos(a) * d, Math.sin(a) * d]);
    }
    return pts;
  }
  const PERCH = [-0.545, 0.850 - 0.80]; // il se tient en haut à gauche : au-dessus de la photo, la page n'a pas la place pour un grand oiseau
  // La pose du cadre, en rayons de photo depuis son centre.
  function perched(t, look = { x: 0, y: 0 }) {
    const breath = Math.sin(t * 1.25), slow = Math.sin(t * 0.5), nod = 3 * Math.sin(t * 0.37) + 1.5 * Math.sin(t * 0.83), lift = 2.2 * Math.sin(t * 0.62);
    const blink = Math.exp(-((((t % 5.3) - 4.1) / 0.07) ** 2));
    const S = moved({
      axis: [[0.20, 1.10, 0.075], [0.115, 1.19, 0.128], [0.010, 1.31, 0.160 + 0.003 * breath], [-0.095, 1.430, 0.148 + 0.004 * breath], [-0.120, 1.545, 0.100], [-0.095, 1.620, 0.082], [-0.060, 1.695, 0.072], [-0.092 + 0.006 * slow, 1.775, 0.066]],
      head: { at: [-0.135 + 0.008 * slow, 1.785], a: 180 + 3 - nod - 5 * look.y, size: 0.70, lid: blink, crest: -0.85 + 0.15 * slow },
      right: { at: [0.03, 1.47], out: 1, bone: [24 + lift, 48 + lift, -4 + lift], fan: [-80, -52 + lift, -22 + lift * 1.4], size: 1.12, long: 1, flex: 0.03 * Math.sin(t * 0.62 - 0.8) },
      left: { at: [-0.13, 1.42], out: -1, bone: [204 - lift, 184 - lift, 214 - lift], fan: [274, 262 - lift, 238 - lift * 1.4], size: 0.84, long: 1, flex: 0.03 * Math.sin(t * 0.62 - 1.1) },
      feet: [{ at: [-0.075, 0.935], size: 0.27 }, { at: [0.075, 1.03], size: 0.25 }], hips: [[-0.02, 1.24], [0.09, 1.21]],
      rump: -17, trains: [],
    }, PERCH, 0.80);
    S.trains = TRAIN.map((_, i) => tail(i, t)); return S;
  }
  // D'un repère à l'autre : tout ce qui est un point, une taille ou un angle.
  function moved(S, [ox, oy], k, turn = 0) {
    const c = Math.cos(turn * RAD) * k, d = Math.sin(turn * RAD) * k, p = ([x, y, r]) => { const v = [ox + x * c - y * d, oy + x * d + y * c]; if (r !== undefined) v.push(r * k); return v; }, a = (list) => list.map((v) => v + turn);
    const w = (one) => ({ ...one, at: p(one.at), size: one.size * k, bone: a(one.bone), fan: a(one.fan) });
    return { ...S, axis: S.axis.map(p), head: { ...S.head, at: p(S.head.at), a: S.head.a + turn, size: S.head.size * k }, right: w(S.right), left: w(S.left), feet: S.feet.map((f) => ({ ...f, at: p(f.at), size: f.size * k })), hips: S.hips.map(p), rump: S.rump + turn, trains: S.trains.map((l) => l.map(p)) };
  }
  // Tout l'oiseau, dans l'ordre. ember(q) : la braise qui passe.
  function whole(L, S, { t = 0, unit, back = 1, wings = {}, left = {}, feet = 1, ember = null, glow = 0, shade = 1, birth = null, show = 1, ring = 1, order = [5, 3, 4, 1, 2, 0] } = {}) {
    for (const i of order) P.train(L, S.trains[i], TRAIN[i][3] * unit, { back, seed: i, fire: i > 4 ? 0.6 : 1, slim: (q) => 1 - 0.60 * ring * tight(turned(i, q)), calm: (q) => ring > 0.5 && tight(turned(i, q)) > 0.25, side: i % 2 ? 1 : -1, shade: shade * mix(0.86, 1.06, P.roll(i)), heat: ember && ((k) => ember(k, i)) });
    P.wing(L, S.left, { back, ...wings, shade: 0.76, ...left }); P.wing(L, S.right, { back, ...wings });
    P.rump(L, S.axis[0], S.rump * RAD, S.axis[2][2] * 1.6, { t, back, shade, grow: birth ? birth(-0.1) : 1 });
    P.leg(L, S.feet[1], S.hips[1], { show: feet, shade: 0.8 }); P.leg(L, S.feet[0], S.hips[0], { show: feet });
    P.body(L, S.axis, { shade, back, ...(birth ? { grow: birth } : {}), heat: () => glow }); if (show > 0.01) P.head(L, S.head, { t, shade, heat: glow, show });
  }
  // Le fil d'or au bord de la photo : un trait de plume, plein puis délié.
  function thread(L, [x, y], r, k = 1) {
    const n = 32; for (const [from, turn, wide] of [[128, -360, 0.011]]) L.path(Array.from({ length: n + 1 }, (_, i) => { const a = (from + turn * k * i / n) * RAD; return [x + Math.cos(a) * r * 1.008, y + Math.sin(a) * r * 1.008]; }), wide * r, P.KIND.solid, { tone: 0.70, shade: 0.80, taper: (q) => 0.62 + 0.38 * Math.sin(q * 6.28 + 1) });
  }
  Object.assign(P, { FINISH, TRAIN, KNOTS, tail, perched, moved, whole, thread });

  function frame(G) {
    const Q = P.quill(G), L = P.list(), prepare = work(Q.prepare("frame"));
    const draw = (s) => {
      prepare(); const C = [s.spot.x, s.h - s.spot.y], r = s.spot.r, { t } = s; L.clear();
      // De temps en temps, une braise remonte la traîne.
      const ember = (k, i) => { const x = ((t * 0.16 + i * 0.37) % 1) * 1.9; return i % 3 === 1 ? 0.55 * Math.exp(-(((k - x) / 0.09) ** 2)) : 0; };
      thread(L, C, r); whole(L, moved(perched(t, s.look), C, r), { t, unit: r, ember });
      Q.draw(L, G.scene, { tint: s.base({}).uTint, hole: [...C, r * 0.985], light: [Math.cos(2.2 + 0.25 * Math.sin(t * 0.4)), Math.sin(2.2 + 0.25 * Math.sin(t * 0.4))], t });
      G.finish(FINISH);
    };
    return Object.assign(draw, { ready: prepare });
  }
  I42.signature.add("phenix", {
    time: 3300, colour: "#e2a14a", span: 1.84, fine: 1.2, ground: "#030203", cover: "#1a0a0a",
    make: (G, kind) => (kind === "cover" ? P.banner(G) : kind === "arrive" ? P.arrival(G) : frame(G)),
  });
})();
