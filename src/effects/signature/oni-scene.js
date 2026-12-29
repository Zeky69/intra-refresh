// Oni : la nuit derrière lui, l'arrivée et la bannière.
// L'arrivée : deux yeux s'ouvrent dans le noir ; la lune se lève derrière le masque ; il se fend, et quelqu'un regarde dessous ;
// la nuit prend feu depuis la photo, le masque se pose sur son coin et la crinière s'enroule autour d'elle.
(() => {
  const I42 = globalThis.I42, O = I42.signature.oni, { seg, ease, mix } = I42.signature.tools;

  // La nuit d'encre : un disque de lune en trame, des nuées au pinceau, des braises. v : unités du masque.
  const NUITEE = /* glsl */ `
float points(vec2 q, float g, float pas) { vec2 c = mat2(.7071, .7071, -.7071, .7071) * q / pas, f = fract(c) - .5; float d = length(f) * pas, r = sqrt(clamp(g, 0., 1.) / 3.1416) * pas * 1.12; return smoothstep(.7, -.7, d - r) * step(.004, g); }
float nuee(vec2 v, float y, float n) { float b = noise(vec2(v.x * .55 + n, 1.)) * .55 + noise(vec2(v.x * 1.7 + n, 5.)) * .20 + noise(vec2(v.x * 6. + n, 9.)) * .05; return y + b - v.y; }
vec3 nuit(vec2 v, vec2 q, vec3 lune, float pas) {
  vec2 d = v - lune.xy; float r = length(d) / lune.z, a = atan(d.y, d.x), bord = 1. + .010 * noise(vec2(a * 14., 2.)) + .008 * noise(vec2(a * 50., 4.));
  vec3 c = mix(vec3(.012, .020, .030), feu(.0), clamp(.42 - (r - 1.) * .22, 0., .5)); c = mix(c, feu(.10), points(q, .46 * smoothstep(2.5, 1.0, r), pas));
  float disque = cran(bord - r, 0.); vec3 l = mix(vec3(.800, .665, .390), vec3(.905, .835, .560), cran(-d.y / lune.z + .35 * noise(v * 2.) + .2, .25)); l = mix(l, vec3(.970, .935, .720), points(q, .62 * smoothstep(.9, -.7, d.y / lune.z + .3 * (noise(v * 1.7 + 4.) - .5)), pas));
  l = mix(l, vec3(.700, .500, .270), points(q + pas * .5, .5 * smoothstep(.30, .95, d.y / lune.z), pas)); c = mix(c, l, disque); c = mix(c, vec3(1., .93, .72), smoothstep(.012, .004, abs(r - bord + .008)) * step(.2, noise(vec2(a * 9., 7.))));
  for (int i = 0; i < 3; i++) { float n = float(i), f = nuee(v + vec2(uT * (.05 + .03 * n), 0), -1.35 - .42 * n, n * 7.3); float sec = noise(vec2(v.x * 1.4 + n, v.y * 26.)); vec3 k = mix(feu(.0), NUIT, .30 + .3 * n); c = mix(c, k, cran(f + (sec - .5) * .10, 0.)); c = mix(c, feu(.95 - .25 * n), smoothstep(.020, .008, abs(f + (sec - .5) * .10 - .010)) * step(.35, sec)); }
  return c; }
// Des braises : de petits éclats qui montent.
float braises(vec2 v, float taille, float n) { vec2 g = v / taille; g.y -= uT * (1.1 + .3 * n); g.x += .3 * sin(uT * .8 + g.y * .7 + n); vec2 i = floor(g), f = fract(g) - .5, h = hash2(i + n * 17.); f -= (h - .5) * .6; f = mat2(.8, .6, -.6, .8) * f; float s = .02 + .07 * h.x * h.y; return step(.62, hash(i + n)) * smoothstep(s, s * .55, abs(f.x) * 1.8 + abs(f.y) * .55) * (.5 + .5 * sin(uT * 6. + h.x * 40.)); }
// Traits de vitesse vers un point.
float elan(vec2 d, float n, float r0, float r1, float g) { float a = atan(d.y, d.x) / TAU * n, r = length(d), i = floor(a), h = hash(vec2(i, g)), h2 = hash(vec2(i, g + 3.)); float from = mix(r0, r1, h * h), w = (.06 + .44 * h2) * smoothstep(from, from + (r1 - r0) * 1.1, r), px = r * TAU / n; return smoothstep(.004, -.004, (abs(fract(a) - .5) - w) * px) * step(from, r); }
`;

  const SCENE = /* glsl */ `${O.ENCRE}${O.BRECHE}${O.PEAU}${O.EMPILE}${NUITEE}
uniform sampler2D uEntier; uniform vec4 uBoite2; uniform vec3 uLune; uniform float uCoup, uOnde, uFlash, uNoir, uEclats, uFront, uFar, uPas, uOmbre, uLignes;
vec4 litE(vec2 v) { vec2 u = (v - uBoite2.xy) / uBoite2.zw; if (any(lessThan(u, vec2(0))) || any(greaterThan(u, vec2(1)))) return vec4(0, 0, -9, 0); return texelFetch(uEntier, ivec2(u * vec2(textureSize(uEntier, 0))), 0); }
// Un éclat : la part du masque la plus proche de son centre.
vec2 coeur(int i) { float n = float(i); return vec2(.24 + .22 * mod(n, 3.) + .10 * hash(n + 3.), .36 - .30 * floor(n / 3.) + .12 * hash(n + 8.)); }
vec4 eclats(vec2 v, float px) { float t = uEclats; if (t <= 0. || t >= 1.) return vec4(0); vec4 s = vec4(0); float e = 1. - pow(1. - t, 3.);
  for (int i = 0; i < 9; i++) { float n = float(i); vec2 c = coeur(i), dir = normalize(c - vec2(-.15, .05) + .3 * (hash2(vec2(n, 4.)) - .5)); vec2 o = c + dir * e * (1.2 + 2.4 * hash(n + 1.)) + vec2(0, -1.6 * t * t); float a = (hash(n + 5.) - .5) * 9. * e, k = 1. + 1.1 * e * hash(n + 6.); vec2 w = (v - o) / k; w = mat2(cos(a), sin(a), -sin(a), cos(a)) * w; float plat = cos(e * 5. * (hash(n + 9.) - .3)); w.x /= mix(1., max(abs(plat), .25), .8);
    if (dot(w, w) > .16) continue; vec2 q = w + c; vec4 g = litE(q); if (g.w < .5) continue; vec3 p = tour() * vec3(q, g.z); float cut = breche(p.xy), mine = 1e3, autre = 1e3; for (int j = 0; j < 9; j++) { float d = distance(q + .05 * (noise(q * 9.) - .5), coeur(j)); if (j == i) mine = d; else autre = min(autre, d); }
    float bord = min(cut, (autre - mine) * .5); if (bord < 0.) continue; vec3 col = plat < 0. ? mix(vec3(.17, .05, .09), vec3(.30, .11, .13), cran(noise(q * 6.), .5)) : peint(q, g, px); s = vec4(mix(mix(NUIT, vec3(.95, .70, .32), step(.008, bord)), col, smoothstep(.022, .030, bord)), 1.); }
  return s; }
vec4 render(vec2 p) {
  vec2 q = gl_FragCoord.xy, v0 = (q - uPlaceM.xy) / uPlaceM.z, w = (q - uLune.xy) / uLune.z; float px = 1. / uPlaceM.z, r = length(p);
  // ce qui est derrière lui
  vec3 c = nuit(w, q, vec3(0., .62, 1.62), uPas); c = mix(c, NUIT * .55, uOmbre); float li = elan(w, 150., 1.7, 3.6, floor(uT * 12.)); c = mix(c, uFlash > .5 ? NUIT : feu(1.3), li * uLignes);
  if (uFlash > .5) c = mix(OS, NUIT, elan(w, 130., 1.1, 3.0, floor(uT * 24.)));
  float br = max(braises(w, .55, 1.), braises(w, .34, 2.) * .8); c = mix(c, feu(2.6), clamp(br, 0., 1.) * (1. - uNoir) * step(uFlash, .5));
  // la nuit brûle depuis la photo : un front de langues de feu, dessinées en aplats
  vec4 s = vec4(c, 1.);
  if (uFront > 0.) { float a = atan(p.y, p.x) / TAU, D = r * uSpot.z / uRes.y, R = uFront * uFar / uRes.y, amp = .05 + .15 * smoothstep(0., .4, uFront) , t = uT * 1.3, k = 0.;
    for (int i = 0; i < 2; i++) { float n = i == 0 ? 58. : 131., x = a * n + D * (i == 0 ? 1.6 : -3.) + float(i) * 3., id = floor(x), f = fract(x), h = hash(mod(id, n) + 7. * float(i)), cx = .25 + .5 * hash(mod(id, n) + 3.), y = f < cx ? f / cx : (1. - f) / (1. - cx); k += (i == 0 ? 1. : .42) * pow(y, 2.1) * 1.25 * (.45 + .75 * h) * (.75 + .25 * sin(t * 7. + h * 40.)); }
    float n2 = noise(vec2(a * 150. + D * 9., D * 5. - t * 3.)), f = (D - R) / amp; float z = f - k * .95 + .30 * (n2 - .5);
    vec3 flam = feu(3.); flam = mix(flam, feu(2.2), cran(z, -.62)); flam = mix(flam, feu(1.45), cran(z, -.36)); flam = mix(flam, feu(.95), cran(z, -.15)); flam = mix(flam, NUIT, cran(z, -.035)); float dedans = cran(-z, .0), page = cran(-(f + .55 - .62 * k + .20 * (noise(vec2(a * 120. + 9. - D * 12., D * 4. + t)) - .5)), 0.);
    s.rgb = mix(s.rgb, flam, dedans); s *= 1. - page; }
  s = fil(s, p); s = oni(s, r); s = sur(s, eclats(rotate(v0), px));
  { vec2 n = normalize(vec2(.50, .866)), t = vec2(n.y, -n.x), d = v0 - vec2(.42, .05); float l = dot(d, t), w_ = dot(d, n) + .035 * l * l, tete = mix(-6., 9., uCoup), long_ = smoothstep(tete, tete - .8, l) * smoothstep(tete - 9. + 4. * uCoup, tete - 2., l), e = .085 * long_ * smoothstep(1., .35, uCoup) * (1. + .3 * noise(vec2(l * 3., 2.))); if (e > .004 && uCoup > 0. && uCoup < 1.) { s = mix(s, vec4(NUIT, 1.), smoothstep(px, -px, abs(w_) - e * 2.6)); s = mix(s, vec4(feu(2.), 1.), smoothstep(px, -px, abs(w_ - e * .3) - e * 1.7)); s = mix(s, vec4(1), smoothstep(px, -px, abs(w_) - e)); }
    float ro = length(d), on = uOnde * 6.5, an_ = atan(d.y, d.x), ep = .11 * (1. - uOnde) * max(0., pow(noise(vec2(an_ * 7., 3.)), 1.5) * 1.6 - .25) + .012 * (1. - uOnde), dard = .9 * uOnde * pow(noise(vec2(an_ * 34., 8.)), 5.) * 3.; if (uOnde > 0. && uOnde < 1.) { s.rgb = mix(s.rgb, feu(2.7), smoothstep(px, -px, abs(ro - on) - ep)); s.rgb = mix(s.rgb, feu(2.2), step(on, ro) * smoothstep(px, -px, ro - on - dard) * step(.02, dard)); } }
  if (uFlash > 1.5) s.rgb = mix(NUIT, OS, step(.42, dot(s.rgb, vec3(.3, .5, .2)))) * s.a;
  return vec4(lum(s.rgb / max(s.a, .01)) * s.a, s.a);
}`;

  O.arrival = (G) => {
    const crin = O.crin(G, O.coiffe()), scene = G.shader(SCENE); let F = null, key = "";
    const GROS = [-1.20, -0.62, 2.4, 1.50]; // le gros plan des yeux
    // Trois moulages : le gros plan avant le départ, les deux autres par bandes pendant qu'on ne voit que les yeux.
    let M3 = null;
    function taille(w, h) {
      const now = `${w} ${h}`; if (now === key) return; key = now; if (F) Object.values(F).forEach(G.free);
      const H = Math.min(2000, h * 0.235 * 4.2 * 1.35); F = { gros: G.target(Math.round(h * 0.76 * 2.4), Math.round(h * 0.76 * 1.50), { near: true }), entier: O.feuille(G, H), casse: O.feuille(G, H), a: G.target(w, h), b: G.target(w, h), c: G.target(w, h) };
      M3 = O.moulage(G, [[F.gros, 0, GROS], [F.entier, 0], [F.casse, 1]]);
    }
    // Les dessins sont essayés une fois en tout petit, cachés par la couche : la première vraie image ne s'arrête pas pour les préparer.
    let essai = 0; const petit = G.target(8, 8);
    const ready = () => {
      taille(G.plan.w, G.plan.h); if (M3.reste(1)) { M3.un(); return false; }
      const rien = { uTint: [0, 0, 0, 0], uSpot: [4, 4, 4] };
      if (++essai === 1) { crin({ ...rien, uMasque: [4, 4, 1, 0], uPhoto: [4, 4, 1], uCouche: 0, uGros: 1, uPousse: 1, uTrait: 1 }, petit); return false; }
      if (essai === 2) { scene({ ...rien, uMoule: F.gros, uEntier: F.gros, uArriere: F.a, uAvant: F.b, uFumee: F.c, uBoite: GROS, uBoite2: GROS, uPlaceM: [4, 4, 1, 0], uLune: [4, 4, 4] }, petit); return false; }
      return true;
    };
    const draw = (s) => {
      const { w, h, p, t } = s; taille(w, h); M3.finir(p < 0.12 ? 1 : p < 0.41 ? 2 : 3); M3.un(); const fait = M3.reste(2) ? 1 : M3.reste(3) ? 2 : 3;
      const { x, y: Y, r } = s.spot, y = h - Y, T1 = 0.125, T2 = 0.415, gros = p < T1, casse = p >= T2, choc = Math.exp(-Math.max(0, p - T2) * 22) * (casse ? 1 : 0), choc1 = Math.exp(-Math.max(0, p - T1) * 26) * (gros ? 0 : 1);
      const vol = ease.both(seg(p, 0.60, 0.84)), tourne = seg(p, 0.60, 0.88), C = O.coin([x, y, r], t), secoue = (choc + choc1 * 0.5) * h * 0.022;
      let M;
      if (gros) { const k = h * (0.74 + 0.05 * p / T1); M = [w * 0.5, h * 0.5 - 0.12 * k, k, 0]; }
      else {
        const k = h * (0.205 + 0.055 * ease.out(seg(p, T1, T2)) - 0.012 * seg(p, T2, 0.60) + 0.03 * choc), A = [w * 0.52, h * (0.395 + 0.012 * Math.sin(t * 2)), k, 0.03 * Math.sin(t * 1.3) - 0.05 * choc], arc = Math.sin(vol * Math.PI) * h * 0.10;
        M = [mix(A[0], C[0], vol), mix(A[1], C[1], vol) + arc, Math.exp(mix(Math.log(A[2]), Math.log(C[2]), vol)), mix(A[3], C[3], vol) + Math.sin(vol * Math.PI) * 0.25];
      }
      M[0] += secoue * Math.sin(p * 900); M[1] += secoue * Math.cos(p * 1130);
      const u = { ...s.base({}), uMasque: M, uPhoto: [x, y, r], uTourne: tourne, uVent: 1 + 0.7 * (1 - vol) * seg(p, 0.35, 0.5), uPousse: gros ? 0 : mix(0.35, 1, ease.out(seg(p, T1, 0.36))), uGros: 1, uFeu: mix(mix(0.25, 1, seg(p, 0.30, 0.46)), 1, vol), uTrait: mix(Math.max(2, h / 480), Math.max(1.1, r / 85), vol) };
      crin({ ...u, uCouche: 0 }, F.a); crin({ ...u, uCouche: 1 }, F.b); crin({ ...u, uCouche: 2 }, F.c);
      const L = O.LAMPE(t), leve = gros ? 0 : ease.both(seg(p, T1, 0.26)), flash = p > T1 && p < T1 + 0.012 ? 2 : p > T2 && p < T2 + 0.013 ? 2 : p > T2 && p < T2 + 0.04 ? 1 : 0;
      const lampe = gros ? [1.0, -0.15 + 0.9 * seg(p, 0.05, T1), -0.95 + 0.25 * seg(p, 0.05, T1)] : [mix(1.4, L[0], leve), mix(-0.4, L[1], leve), mix(-0.1, L[2], leve)];
      const entier = !casse, sheet = gros || fait < 2 ? F.gros : entier || fait < 3 ? F.entier : F.casse, boite = sheet === F.gros ? GROS : O.BOITE;
      scene(s.base({ uMoule: sheet, uBoite: boite, uEntier: F.entier, uBoite2: O.BOITE, uTour: O.TOUR0, uLampe: lampe, uOeil: gros ? ease.out(seg(p, 0.02, 0.06)) : 1, uFente: gros ? ease.out(seg(p, 0.018, 0.06)) : 1, uOuvre: ease.back(seg(p, 0.455, 0.505)), uRim: 1, uFin: casse ? 0 : 1, uCasse_: casse ? 1 : 0, uArriere: F.a, uAvant: F.b, uFumee: F.c, uPlaceM: M,
        uLune: [w * 0.52, h * (0.395 - 0.10 * (1 - ease.out(seg(p, T1, 0.40)))), h * 0.235, 0].slice(0, 3), uFlash: flash, uCoup: seg(p, T2 - 0.022, T2 + 0.055), uOnde: ease.out(seg(p, T2 + 0.012, T2 + 0.15)), uNoir: gros ? 1 : 0, uOmbre: gros ? 1 : 0.55 * (1 - leve), uEclats: seg(p, T2, 0.80), uFront: ease.both(seg(p, 0.575, 0.875)) * 1.25, uFar: s.far, uPas: Math.max(5, h / 130), uLignes: Math.max(choc, choc1), uAnneau: seg(p, 0.66, 0.82), uNeon: seg(p, 0.70, 0.84), uJour: gros ? ease.out(seg(p, 0.065, 0.10)) : 1, uCorps: gros ? 0 : 1 - seg(p, 0.60, 0.69) }));
      G.finish({ bloom: 0.05 });
    };
    return Object.assign(draw, { ready });
  };

  // ---------- La bannière ----------
  const TOILE = /* glsl */ `${O.ENCRE}${NUITEE}\nuniform vec3 uLune; uniform float uPas; vec4 render(vec2 p) { vec2 q = gl_FragCoord.xy, w = (q - uLune.xy) / uLune.z; return vec4(nuit(w, q, vec3(0., .55, 1.62), uPas), 1.); }`;
  const BANDE = /* glsl */ `${O.ENCRE}${O.PEAU}${O.EMPILE}${NUITEE}\nuniform sampler2D uFond; uniform vec3 uLune;
vec4 render(vec2 p) { vec2 q = gl_FragCoord.xy, u = q / uRes, w = (q - uLune.xy) / uLune.z; vec4 s = vec4(texture(uFond, u).rgb, 1.); float br = max(braises(w, .62, 1.), braises(w, .40, 2.) * .8); s.rgb = mix(s.rgb, feu(2.6), clamp(br, 0., 1.)); s = oni(s, 9.); float br2 = braises(w * .8 + 3., .8, 5.); s.rgb = mix(s.rgb, feu(2.8), clamp(br2, 0., 1.)); s.rgb = mix(vec3(.012, .020, .030), s.rgb, mix(.16, 1., smoothstep(-5.2, -2.1, w.x))); return vec4(lum(s.rgb), 1.); }`;
  O.banner = (G) => {
    const crin = O.crin(G, O.coiffe()), fond = G.shader(TOILE), tout = G.shader(BANDE); let F = null, key = "";
    // Le moulage, toujours de la même taille : préparé par bandes avant de paraître, jamais refait. ms = 0 : une arrivée se prépare, elle passe d'abord.
    const feuille = O.feuille(G, 760), m = O.moulage(G, [[feuille, 1]], 10), ready = (ms = 8) => { if (ms) m.un(); return !m.reste(); };
    const draw = (s) => {
      const { w, h, unit, t } = s, K = unit * 0.262, cx = Math.min(s.room.x * w, w - unit * 0.72), cy = h * 0.5 - unit * 0.10, now = JSON.stringify([w, h, unit, s.room, s.base({}).uTint]), lune = [cx, cy, K];
      if (now !== key) { key = now; if (F) Object.values(F).forEach(G.free); F = { a: G.target(w, h), b: G.target(w, h), c: G.target(w, h), f: G.target(w, h) }; fond({ ...s.base({}), uT: (s.seed % 97) * 0.7, uLune: lune, uPas: Math.max(4, unit / 95) }, F.f); }
      m.finir();
      const M = [cx, cy + K * 0.025 * Math.sin(t * 0.9), K, 0.025 * Math.sin(t * 0.55) - 0.03 * s.look.x], u = { ...s.base({}), uMasque: M, uPhoto: [0, 0, 1], uTourne: 0, uVent: 0.8, uPousse: 1, uGros: 1, uFeu: 1, uTrait: Math.max(1.5, unit / 330) };
      crin({ ...u, uCouche: 0 }, F.a); crin({ ...u, uCouche: 1 }, F.b); crin({ ...u, uCouche: 2 }, F.c);
      tout(s.base({ uMoule: feuille, uBoite: O.BOITE, uTour: O.TOUR0, uLampe: O.LAMPE(t), uOeil: 1, uFente: 1, uOuvre: 1 - Math.exp(-((((t % 6.1) - 4.6) / 0.07) ** 2)), uRim: 1, uFin: 0, uCasse_: 1, uArriere: F.a, uAvant: F.b, uFumee: F.c, uPlaceM: M, uFond: F.f, uLune: lune, uAnneau: 0, uCorps: 1, uJour: 1 }));
      G.finish({ bloom: 0.04 });
    };
    return Object.assign(draw, { ready });
  };
})();
