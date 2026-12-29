// Manga : le cadre et l'arrivée.
(() => {
  const I42 = globalThis.I42, M = I42.signature.manga, { clamp, seg, ease, mix } = I42.signature.tools;
  const { INK } = M;

  // ---------- Le cadre, partagé avec la fin de l'arrivée ----------
  // Un grand geste de pinceau noir sur un geste blanc, tranché de rouge ; le sabreur veille au pied, son écharpe au vent.
  const CERCLE = /* glsl */ `${M.PRESSE}${M.ANNEAU}
uniform sampler2D uTrait; uniform float uPas, uFait, uTemps;
vec4 cercle(vec2 p, vec2 q, vec4 t) {
  float r = length(p), k = uTemps; vec2 bouge = (vec2(noise(vec2(p * 3. + k * 7.)), noise(p.yx * 3. + k * 11.)) - .5) * .010; vec2 g = p + bouge;
  float dehors = smoothstep(.985, .998, r);
  // le blanc : un geste plus large, un peu décalé, déjà sec
  float blanc = max(geste(g + vec2(.020, -.012), 1.285, .340, 2.80, 1.02, 4., .40, .04, uFait * 1.02), smoothstep(1.115, 1.100, r + .03 * noise(p / r * 7. + 9.)) * step(.02, uFait) * smoothstep(0., .02, uFait - mod(2.80 - atan(p.y, p.x), TAU) / TAU * .96));
  float noir = geste(g, 1.215, .225, 2.34, 1.08, 1. + k * .02, .95, .28, uFait);
  // la trame : un croissant d'ombre dans le blanc, sous le noir
  float ombre = smoothstep(.10, .95, dot(normalize(p + 1e-4), normalize(vec2(.55, -.83)))) * smoothstep(1.62, 1.30, r) * .46;
  // le coup de lame : une droite qui tranche l'anneau, un trait rouge jeté dessus
  vec2 n = normalize(vec2(.36, .93)); float d = dot(p - vec2(.80, .905), n), l = dot(p - vec2(.80, .905), vec2(n.y, -n.x)), ouvre = seg_(uFait, .78, .96);
  float large = .017 * smoothstep(-.95, -.25, l) * smoothstep(.72, .20, l), coupe = smoothstep(large, large - .006, abs(d + .006 * sin(l * 9.))) * step(.002, large) * step(.001, ouvre) * smoothstep(0., .1, ouvre * 1.8 - .95 - l);
  float u = (d - .064 - .02 * sin(l * 3.1 + .6)) / (.052 * smoothstep(-.62, -.2, l) * (1. - .55 * smoothstep(-.1, .62, l)) + 1e-4), poil = noise(vec2(u * 9. + 3., l * 2.4 + k)) * .6 + noise(vec2(u * 24., l * 5. + 5.)) * .4;
  float rg = smoothstep(1.06, .90, abs(u) + .10 * noise(vec2(l * 30., 2.))) * smoothstep(-.08, .10, poil - .74 * smoothstep(-.35, .66, l)) * smoothstep(-.62, -.58, l) * smoothstep(0., .08, ouvre * 1.4 - .66 - l);
  vec4 s = vec4(0.); s = mix(s, vec4(ombre, 0, 0, 1), blanc); s = mix(s, vec4(0, 1, 0, 1), noir); s = mix(s, vec4(0, 0, 0, 1), coupe); s = mix(s, vec4(0, 0, 1, 1), rg); s *= dehors;
  s = s * (1. - t.a) + t; return s;
}`.replace("vec4 cercle(", "float seg_(float x, float a, float b) { return clamp((x - a) / (b - a), 0., 1.); }\nvec4 cercle(");
  // Les éclaboussures et le sabreur, dans une feuille : dix dessins par seconde, comme redessinés à chaque fois. Unité : le rayon de la photo.
  function semis() {
    const R = M.hasard(91), ink = [], wash = [], red = [];
    const jet = (a, r0, n, s, list) => { for (let i = 0; i < n; i++) { const b = a + (R() - 0.5) * 0.5 * (1 + i / n), r = r0 + 0.30 * R() ** 1.4, z = s * (0.22 + 1.0 * R() ** 4); if (r + z * 2 < 1.63) M.goutte(Math.cos(b) * r, -Math.sin(b) * r, -b + (R() - 0.5) * 0.7, z, list, z > 0.012 ? 0.25 + 0.5 * R() : 0.5 + 2.2 * R()); } };
    jet(2.42, 1.32, 34, 0.034, ink); jet(1.75, 1.36, 16, 0.018, ink); jet(0.55, 1.38, 20, 0.021, ink); jet(-0.35, 1.36, 12, 0.018, ink); jet(1.02, 1.38, 9, 0.018, red);
    // les coulures : l'encre lourde du départ du geste
    for (const [x, y, l, w] of [[1.375, -0.02, 0.44, 0.026], [1.31, 0.10, 0.26, 0.016], [1.44, -0.10, 0.20, 0.012], [0.30, 1.31, 0.20, 0.018]]) M.plume([[x, y, w * 1.5], [x + 0.004, y + l * 0.4, w * 0.6], [x - 0.003, y + l * 0.8, w * 0.55], [x, y + l * 0.92, w * 1.2], [x, y + l, w * 0.5]], wash);
    return { ink: new Float32Array(ink), red: new Float32Array(red), wash: new Float32Array(wash) };
  }
  function anneau(G) {
    const B = M.pinceau(G), draw = G.shader(`${CERCLE}\nvec4 render(vec2 p) { vec2 q = gl_FragCoord.xy; vec4 s = cercle(p, q, texture(uTrait, q / uRes)); return ecran(presse(s / max(s.a, .001), q, uPas), clamp(s.a, 0., 1.)); }`);
    let set = null, sheet = null, key = "", beat = -1;
    function trait(s, fait = 1, sheetSize = [s.w, s.h]) {
      const now = sheetSize.join(); if (now !== key) { key = now; G.free(sheet); sheet = B.feuille(...sheetSize); beat = -1; }
      if (!set) { const e = semis(); set = { ink: B.traits(e.ink), red: B.traits(e.red), wash: B.traits(e.wash) }; }
      const tick = Math.floor(s.t * 10), stamp = tick + fait * 1000; if (stamp === beat) return sheet; beat = stamp;
      const { x, y, r } = s.spot, o = { at: [x, y], mid: [0, 0], scale: r, least: 1, steps: 5, draw: clamp(fait * 1.3) }, boil = 1 + (tick % 7) * 3.1, big = r * 1.0 / 1000, man = { at: [x - 0.84 * r, y + 0.97 * r], scale: big, turn: -0.02, least: Math.max(0.9, s.w / 1100), boil: r > 200 ? boil : 0, steps: 5 };
      B.open(sheet);
      if (fait > 0.05) { const b = { ...o, gras: r * 0.0085 }, d = { goutte: true }; B.ribs(set.ink, INK.b, { ...b, ...d }); B.ribs(set.red, INK.b, { ...b, ...d }); B.ribs(set.wash, INK.b, b); B.ribs(set.ink, INK.n, { ...o, ...d }); B.ribs(set.wash, INK.n, o); B.ribs(set.red, INK.r, { ...o, ...d }); }
      const born = seg(fait, 0.55, 1); if (born > 0) { B.solid(B.planche("debout").layers[0].fill, INK.P, man, B.planche("debout").w, B.planche("debout").h); B.tire("debout", { ...man, only: "nb", ink: INK.b, gras: r * 0.013, draw: born * 1.2 }); B.tire("debout", { ...man, draw: born * 1.2 }); }
      B.close(); return sheet;
    }
    return { B, draw, trait, free: () => G.free(sheet) };
  }
  const uns = (s, fait = 1) => ({ uFait: fait, uTemps: (Math.floor(s.t * 10) % 7) * 0.37, uPas: Math.max(3, Math.round(s.spot.r / 42)) });
  function frame(G) {
    const A = anneau(G);
    return (s) => { const uTrait = A.trait(s); A.draw(s.base({ uTrait, ...uns(s) })); G.finish({ bloom: 0 }); };
  }

  I42.signature.add("manga", {
    time: 3300, colour: "#b3202a", span: 2.1, fine: 1.25, ground: "#f4f0e6", cover: "#1a191d",
    make(G, kind) { return kind === "cover" ? M.banner(G) : kind === "arrive" ? M.arrivee(G, { anneau, uns, CERCLE }) : frame(G); },
  });
})();
