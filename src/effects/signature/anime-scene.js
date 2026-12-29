// Anime : la scène entière, partagée par la bannière et l'arrivée : ciel, étoiles, nuages, comète, ville, toit, silhouette, chacun à sa profondeur.
// Tout ce qui ne change pas est peint avant le premier dessin, par petites étapes : la page ne se fige pas.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime;
  A.SCENE = () => /* glsl */ `${A.PAINT}uniform vec4 uBox;${A.SKY}
uniform sampler2D uSky, uBack, uMain, uFar, uMid, uNear, uFig, uFx; uniform vec4 uView, uTown, uRoof, uFigBox; uniform vec3 uCam; uniform float uStars, uFxOn, uGlow; uniform vec4 uBits[6];
vec2 in_(vec2 p, vec4 b) { return (p - b.xy) / b.zw; }
// Un point de l'écran, vu dans une couche à la profondeur k : 0 le ciel, 1 le toit.
vec2 deep(vec2 sp, float k) { vec2 c = uView.xy + uView.zw * .5; return c + (sp - c) / (1. + (uCam.z - 1.) * k) + uCam.xy * k; }
vec3 over(vec3 c, vec4 a) { return c * (1. - a.a) + a.rgb; }
// Un fragment de comète : une aiguille en trois aplats, de a (la tête) vers b.
vec4 needle(vec2 p, vec4 l, float w) { vec2 d = l.zw - l.xy; float k = clamp(dot(p - l.xy, d) / max(dot(d, d), 1e-6), 0., 1.), far = length(p - l.xy - d * k), r = w * (1. - k) * (1. + .25 * sin(k * 40. - uT * 30.)); if (far > w * 1.5 || w <= 0.) return vec4(0); float e = 1.2 / uRes.y * uView.w;
  vec3 c = mix(energy(1.), energy(2.4), smoothstep(e, -e, far - r * .66)); c = mix(c, energy(4.), smoothstep(e, -e, far - r * .34)); return vec4(pose(c), 1.) * smoothstep(e, -e, far - r); }
vec3 scene(vec2 sp, out float ink) {
  vec2 q = deep(sp, .03); vec4 s = texture(uSky, fract(in_(q, uBox))); s /= max(s.a, .01); vec3 sky = dusk(q.y + s.x * .07) + (s.y - .5) * .03; float dark = smoothstep(.42, .80, q.y); vec3 c = pose(sky);
  if (uComet.w > .001) { vec2 d = uComet.xy - sp; float l = uComet.w / (1. + dot(d, d) * 14.) + s.x * .10; c = mix(c, pose(mix(sky, energy(1.), .55)), cut(.36, l, .30) * .60); }
  // Les étoiles : des points de gouache de trois tailles, qui tremblent une image sur deux.
  for (int i = 0; i < 2; i++) { float g = i == 0 ? 34. : 13.; vec2 z = q * g, id = floor(z), o_ = hash2(id + float(i) * 31.) * .7 + .15, d = z - id - o_; float r = hash(id + 5.), size = (i == 0 ? .042 : .034) * (.5 + r), on = step(i == 0 ? .52 : .90, hash(id + 9.)), tw = .55 + .45 * hash(vec2(id.x + id.y * 7., floor(uT * 6. + r * 9.)));
    float dot_ = smoothstep(size, size * .55, length(d)); if (i == 1) dot_ = max(dot_, smoothstep(.012, .0, abs(d.x) * abs(d.y) * 40. + max(abs(d.x), abs(d.y)) * .06 - .004)); c = mix(c, pose(mix(hex(0xfff3d6), hex(0xcfeaff), r)), dot_ * on * tw * dark * uStars); }
  q = deep(sp, .10); c = over(c, cumulus(uBack, in_(q, uBox), q, .0, 1.)); q = deep(sp, .20); c = over(c, cumulus(uMain, in_(q, uBox), q, .05, .1));
  if (uFxOn > .5) { for (int i = 0; i < 6; i++) c = over(c, needle(sp, uBits[i], .0052 + .0022 * float(i % 3))); vec4 fx = texture(uFx, gl_FragCoord.xy / uRes); c = over(c, fx); }
  q = deep(sp, .32); c = over(c, paper(uFar, in_(q, uTown), q, .72)); q = deep(sp, .52); vec4 a = paper(uMid, in_(q, uTown), q, .26 * smoothstep(-.04, .15, q.y)); c = over(c, a);
  q = deep(sp, 1.); a = paper(uNear, in_(q, uRoof), q, 0.); c = over(c, a); vec4 f = paper(uFig, in_(q, uFigBox), q, 0.); c = over(c, f); ink = max(max(a.a, f.a), 0.); return c;
}`;
  // Prépare une scène. plan : { box, size, main, back, town, roof, near, fig: [x, y, taille], sun, seed }.
  // Un premier essai minuscule, avant l'heure : les formes sont calculées et la carte graphique a fini d'assembler le dessin.
  let small = null;
  A.spare = (G) => { small = small?.G === G ? small : { G, t: G.target(8, 8) }; return small.t; };
  A.warm = (G, energy) => energy({ t: 0, base: (u) => u }, { spot: { x: 4, y: 4, r: 1 }, way: [1, 0, 1] }, A.spare(G));
  A.stage = (G, plan, more = []) => {
    const P = A.painter(G, plan.fine), L = {}, U = plan.pixels, F = A.figure, [bw, bh] = plan.size;
    const sheet = A.sheet(plan.figPixels ?? 420), gl = G.gl; let drawn = -1; const rest = new Float32Array(4);
    const steps = [
      () => { L.far = G.picture(A.town.far(plan.town, U, plan.seed, plan.sun[0], plan.low)); }, () => { L.mid = G.picture(A.town.mid(plan.town, U, plan.seed + 3, plan.sun[0], plan.low - 0.03)); },
      () => { L.near = G.picture(A.town.near(plan.roof, U, plan.seed + 5, plan.near)); }, () => { pose(1.1, { wind: 0.6 }); }, () => { L.sky = P.sky(bw, bh); },
      () => { L.back = P.cloud(plan.back, 5, plan.box, bw, bh); }, () => { L.main = P.cloud(plan.main, 3, plan.box, bw, bh); }, () => P.done(), ...more.map((go) => () => go(uniforms())),
    ];
    const [fx, fy, k] = plan.fig, at = [fx + F.x * k, fy + F.y * k, F.w * k, F.h * k];
    const uniforms = () => ({ uSky: L.sky, uBack: L.back, uMain: L.main, uFar: L.far, uMid: L.mid, uNear: L.near, uFig: L.fig, uBox: plan.box, uTown: plan.town, uRoof: plan.roof, uFigBox: at });
    const done = () => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, A.spare(G).fbo); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, rest); }; // attend la carte graphique ici, plutôt qu'au premier dessin
    function* build() { while (!G.ready()) yield; for (const step of steps) { step(); done(); yield; } }
    // Le moteur avance la préparation lui-même (run.ready) ; un moteur plus ancien la laisse avancer seule, avant de se dire prêt.
    const { work } = I42.signature.tools; let ready = null;
    if (work) ready = work(build());
    else { const wait = G.images.anime = { ok: false }, go = build(); (function next() { if (gl.isContextLost()) return; if (go.next().done) wait.ok = true; else setTimeout(next, G.ready() ? 0 : 8); })(); }
    // La silhouette, redessinée douze fois par seconde dans la même texture.
    function pose(t, how) {
      const now = Math.floor(t * 12); if (now === drawn && L.fig) return; drawn = now; A.draw(sheet, plan.figPixels ?? 420, { t: now / 12, ...how });
      if (!L.fig) { L.fig = G.picture(sheet.canvas); return; }
      gl.bindTexture(gl.TEXTURE_2D, L.fig.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, sheet.canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    }
    return { pose, uniforms, ready };
  };
})();
