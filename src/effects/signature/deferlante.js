// Signature « Breaker » : le cadre et l'arrivée. Une vague qui poursuit sa propre queue autour de la photo : le dos monte, la crête s'amincit,
// s'allume, se jette en avant, et son écume file derrière elle.
(() => {
  const I42 = globalThis.I42, D = I42.signature.deferlante;
  const { seg, mix, ease, clamp } = I42.signature.tools;
  const roll = (n) => { const x = Math.sin(n * 78.23 + 4.1) * 43758.5453; return x - Math.floor(x); };

  // ---------- L'anneau d'eau ----------
  // aA : (0, place sur la courbe, tour du tube, 0) pour l'anneau ; (1, direction sur la goutte) et aB (hasards) pour les gouttes.
  const [COLS, TOUR] = [640, 90], GOUTTES = 230;
  function anneau() {
    const a = [], b = [], index = [];
    for (let j = 0; j <= TOUR; j++) for (let i = 0; i <= COLS; i++) {
      const u = i / COLS, v = u < 0.3 ? (u / 0.3) * 0.13 : u > 0.70 ? 0.80 + ((u - 0.70) / 0.30) * 0.20 : 0.13 + ((u - 0.3) / 0.4) * 0.67; // plus de points près de la lèvre
      a.push(0, v, (j / TOUR) * Math.PI * 2 - Math.PI, 0); b.push(0, 0, 0, 0);
      if (i < COLS && j < TOUR) { const k = j * (COLS + 1) + i, l = k + COLS + 1; index.push(k, k + 1, l, k + 1, l + 1, l); }
    }
    const [M, N] = [6, 8];
    for (let n = 0; n < GOUTTES; n++) {
      const base = a.length / 4;
      for (let y = 0; y <= M; y++) for (let x = 0; x <= N; x++) { const p = (y / M) * Math.PI, t = (x / N) * Math.PI * 2; a.push(1, Math.sin(p) * Math.cos(t), Math.cos(p), Math.sin(p) * Math.sin(t)); b.push(roll(n + 0.1), roll(n + 0.37), roll(n + 0.61), roll(n + 0.83)); }
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { const k = base + y * (N + 1) + x, l = k + N + 1; index.push(k, k + 1, l, k + 1, l + 1, l); }
    }
    return { aA: [4, new Float32Array(a)], aB: [4, new Float32Array(b)], index: [1, new Uint32Array(index)] };
  }
  const POSE = /* glsl */ `${I42.gl.common}${D.VAGUE}
in vec4 aA, aB; uniform vec2 uLook, uCanvas; uniform float uHead, uSpin, uPhase, uHaut, uTube, uDrops;
out vec3 vPos, vN; out vec4 vEau; out vec4 vOu; // vEau : épaisseur, ciel vu, sorte, hauteur ; vOu : v, tour, avance le long de l'anneau, hasard
const float R = 1.12;
// La houle qui court devant : des bosses pincées, comme de petites vagues qui suivent la grande.
float hump(float x) { return exp((cos(x) - 1.) * 1.3); }
float swell(float a, float t) { return .9 * hump(a * 3. + t * .55 + 1.) + .55 * hump(a * 5. + t * .95 + 2.2 + .5 * sin(a * 2.)) + .20 * hump(a * 11. + t * 1.6 + 1.6 * sin(a * 2. - t * .4)) + .07 * hump(a * 19. - t * 1.3 + 2. * sin(a * 4.)); }
vec3 bend(float r, float a, float z) { return vec3(cos(a) * r, sin(a) * r, z); }
// Un point de l'eau : la courbe de la vague enroulée sur un tore. La crête est plus haute vers toi, et de biais : on voit dans le creux.
vec3 water(float v, float w, out vec4 q) {
  float c = cos(w), s = sin(w), near = w - .35, g = exp(-near * near * .62), ph = uPhase * mix(.30, 1., g);
  q = prof(v, ph); float lip = exp(-pow((v - LEVRE) / .026, 2.)) * g, finger = noise(vec2(w * 5. + 3., uT * 1.3)) * .6 + noise(vec2(w * 13., uT * 2.1 + 9.)) * .4;
  float A = uHaut, x = q.x * mix(.5, .57, g), y = q.y * A * g; x += lip * (finger - .42) * .10; y -= lip * (finger - .36) * .34 * A;
  float around = x / R; around = mix(around, (v - .5) * TAU, smoothstep(2.2, 5.9, abs(q.x))); // les deux bouts se rejoignent
  float a = uHead - around + .20 * s * g * smoothstep(3., .5, abs(q.x)), back = smoothstep(-5., -.6, q.x) * smoothstep(2.6, .6, q.x);
  float hills = swell(a, uT) * (1. - .75 * smoothstep(-3.2, -.8, q.x) * smoothstep(2.6, .6, q.x)), rho = uTube * (.80 + .30 * back), out_ = smoothstep(-1., 1., c);
  float r = .985 + rho * (1. + c) + y + uTube * .62 * hills * out_ * out_; r += (noise(vec3(vec2(cos(a), sin(a)) * 3.5 + uT * .3, w * 1.3 + uT * .4)) - .5) * .30 * uTube * smoothstep(-1., .2, c);
  return bend(r, a, s * (rho + .16 * q.y * g * A));
}
vec4 place(vec3 p) { float zoom = 1. / (1. - p.z * .16); vec2 at = (uSpot.xy + p.xy * uSpot.z * zoom) / uCanvas * 2. - 1.; return vec4(at, -p.z * .35, 1.); }
mat3 tilt() { float a = uLook.x * .10, b = -uLook.y * .10; return mat3(cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)) * mat3(1, 0, 0, 0, cos(b), sin(b), 0, -sin(b), cos(b)); }
void main() {
  vec4 q, z; vec3 p, n;
  if (aA.x < .5) {
    p = water(aA.y, aA.z, q); float e = .0022, f = .035; n = cross(water(aA.y + e, aA.z, z) - water(aA.y - e, aA.z, z), water(aA.y, aA.z + f, z) - water(aA.y, aA.z - f, z)); n = normalize(n);
    vEau = vec4(q.z * uHaut, q.w, 0., q.y * exp(-pow(aA.z - .35, 2.) * .62) + .16 * swell(atan(p.y, p.x), uT) * smoothstep(-.2, .9, cos(aA.z))); vOu = vec4(aA.y, aA.z, q.x, 0.);
  } else {
    // Une goutte arrachée à la lèvre ou à la crête : elle part avec la vague, ralentit, s'écarte.
    float rate = .55 + .5 * aB.x, k = uT * rate + aB.y * 7., n0 = floor(k), life = k - n0, age = life / rate; vec3 h = hash3(vec3(aB.xy * 91., mod(n0, 97.))); float crest = step(.42, aB.z);
    float v = mix(LEVRE + (h.x - .5) * .05, mix(.27, .40, h.x), crest), w = .35 + (h.y - .5) * 2.4; vec3 at = water(v, w, q); float a = atan(at.y, at.x) + uSpin * age;
    vec2 out_ = vec2(cos(a), sin(a)), way = vec2(out_.y, -out_.x); float drag = (1. - exp(-age * 1.9)) / 1.9;
    vec2 speed = mix(way * (.55 + .5 * h.z) + out_ * (.02 + .30 * h.x), way * (.10 + .35 * h.z) + out_ * (.18 + .45 * h.x), crest);
    at.xy = out_ * length(at.xy) + speed * drag; at.z += (h.y - .3) * .30 * drag;
    float size = (.007 + .030 * pow(aB.w, 5.)) * smoothstep(0., .10, life) * smoothstep(1., .62, life) * uDrops; vec2 dir = normalize(speed); vec3 b = aA.yzw; float pull = 1. + .9 * exp(-age * 2.4);
    vec3 local = vec3(dir * b.y * pull + vec2(-dir.y, dir.x) * b.x / sqrt(pull), b.z) * size; p = at + local; n = normalize(vec3(dir * b.y / pull + vec2(-dir.y, dir.x) * b.x * sqrt(pull), b.z));
    vEau = vec4(size * 3., 1., 1., 0.); vOu = vec4(b.xy, h.z, aB.x);
  }
  mat3 m = tilt(); p = m * p; vPos = p; vN = m * n; gl_Position = place(p);
}`;
  const PEAU = /* glsl */ `${D.EAU}
in vec3 vPos, vN; in vec4 vEau, vOu; uniform vec2 uLook; uniform float uLevel; out vec4 o;
vec3 env(vec3 d, float rough) { vec3 s = studio(normalize(vec3(d.x, d.y, d.z)), rough); return s * vec3(.72, .92, 1.) * .85 + ciel(d, normalize(vec3(-.45, .75, .35))) * .8; }
void main() {
  vec3 n = normalize(vN), eye = normalize(vec3(-vPos.xy * .16, 1.)); bool inside = false; if (dot(n, eye) < 0.) { n = -n; inside = true; } bool drop = vEau.z > .5;
  float v = vOu.x, w = vOu.y, d = max(vEau.x, .012), foam = 0., lit = 0., high = vEau.w; vec2 slope = vec2(0); vec3 smooth_ = n;
  vec3 lamp = normalize(vec3(-.42 + uLook.x * .5, .78 + uLook.y * .4, .48));
  if (!drop) {
    // L'eau remonte la face en stries, passe la lèvre et retombe : la matière défile le long de la courbe.
    float flow = uT * .10; vec4 r = texture(uRides, vec2(w * .48, v * 2. + flow)), r2 = texture(uRides, vec2(w * 1.11 + .3, v * 5. + flow * 2.2)), r3 = texture(uRides, vPos.xy * .62 + vec2(uT * .03, -uT * .02)), r4 = texture(uRides, vec2(w * .32, v * 9. - flow));
    slope = r.rg * vec2(1.1, .5) + r2.rg * vec2(.8, .4) + r3.rg * .7 + r4.rg * .45;
    vec3 side = normalize(cross(n, normalize(vec3(-vPos.y, vPos.x, .001)))), along = cross(side, n); n = normalize(n - side * slope.x * .55 - along * slope.y * .55); if (dot(n, eye) < .02) n = normalize(n + eye * (.04 - dot(n, eye)));
    d *= .8 + .7 * r.b;
    // L'écume : dense au bout de la lèvre et sur la crête, en dentelle étirée dans le sillage, en bouillon là où la lèvre retombe.
    float tip = exp(-pow((v - LEVRE) / .034, 2.)), crest = smoothstep(.20, .33, v) * smoothstep(.47, .40, v), wake = smoothstep(.015, .20, v) * smoothstep(.36, .26, v), pit = exp(-pow((vOu.z - 1.35) / .42, 2.)) * step(.72, v), hill = smoothstep(.12, .6, high);
    float near = exp(-pow((w - .3) / 1.35, 2.)), cloud = texture(uMousse, vec2(w * .10, v * 2. + flow)).b - .5; foam = max(tip * .92, max(crest * (.16 + .42 * hill), wake * .44)) * near; foam = max(foam, pit * .70 * near); foam = max(foam, smoothstep(.12, .24, high) * smoothstep(.45, 1.2, w) * (1. - hill) * .34 * step(abs(v - .45), .5)); foam += cloud * 1.1 * smoothstep(0., .2, foam);
    vec2 warp = slope * .012, lace = dentelle(vec2(w * .21 + .3, v * 3. + uT * .08) + warp, clamp(foam, 0., 1.)), fine = dentelle(vec2(w * .53, v * 7. + uT * .17) + warp * 2., clamp(foam * 1.3 - .10, 0., 1.)); 
    vec2 froth = texture(uMousse, vec2(w * .9, v * 11. + uT * .2)).ga; foam = max(lace.x * (.72 + .28 * froth.x), fine.x * .9); lit = max(lace.y, fine.y * .9) * (.62 + .75 * froth.y * (.5 + froth.x));
  }
  float nv = clamp(dot(n, eye), 0., 1.), F = .02 + .98 * pow(1. - nv, 5.); vec3 r = reflect(-eye, n), t = refract(-eye, n, .75);
  // Ce qui traverse : le monde vu à travers l'eau, tordu par les rides et filtré par l'épaisseur.
  float far = d / max(nv, .35); vec3 through = env(normalize(vec3(t.xy * 2.6, -t.z)), .30), low = absorbe(1.55) * vec3(.10, .14, .17), pass_ = absorbe(far * 2.1);
  vec2 c = vPos.xy + t.xy * d * 1.6; float a = textureLod(uMousse, c * .62 + vec2(uT * .011, 0), 3.5).r, b = textureLod(uMousse, c.yx * .57 - vec2(0, uT * .013) + .4, 3.5).r, net = pow(clamp(1.1 - min(a, b) * 2.1, 0., 1.), 2.2);
  float sky = .22 + .78 * smoothstep(-.9, .9, dot(smooth_, lamp)); through = through / (1. + through * .55); vec3 col = (through * 1.15 + .05) * pass_ + low * (1. - exp(-d * 6.)) * sky + absorbe(.62) * net * .20 * sky * smoothstep(.03, .25, d);
  // La crête s'allume par transparence : plus l'eau est mince, plus elle laisse passer la lampe.
  float thin = exp(-d * 4.6) * smoothstep(.22, .85, high); col += absorbe(.26 + d * .8) * vec3(.46, .62, .57) * thin * (.40 + .75 * max(dot(-smooth_, lamp) * .5 + .5, 0.)) * (.6 + .8 * net);
  col *= mix(.16, 1., vEau.y); if (inside) col *= .75;
  vec3 h = normalize(lamp + eye); float nh = max(dot(n, h), 0.); vec3 shine = min(env(r, .04 + .35 * (1. - nv)), vec3(4.)) * (F * 1.2 + .012) * mix(.25, 1., vEau.y) + vec3(.95, 1., 1.) * (GGX(nh, .13) * .035 + GGX(nh, .32) * .02) * mix(.15, 1., vEau.y);
  float alpha = clamp(.66 + .34 * smoothstep(0., .2, d) + F, 0., 1.);
  if (drop) { col = absorbe(.30) * (.06 + .95 * pow(smoothstep(.3, -.9, n.y + n.x * -.4), 1.6)) * vec3(.70, .85, .9); shine = env(r, .02) * (F + .05) * 1.4 + vec3(1.) * smoothstep(.93, .985, dot(n, normalize(lamp + vec3(0, 0, .6)))) * 2.6; alpha = .92; }
  col += shine;
  // L'écume : mate, éclairée du dessus, un peu bleue dans l'ombre.
  float sun = clamp(dot(normalize(vN * (inside ? -1. : 1.)), lamp) * .5 + .5, 0., 1.); vec3 white = mix(vec3(.16, .25, .30), vec3(.86, .93, .95), sun * sun) * (.35 + .85 * lit) * mix(.35, 1., vEau.y);
  col = mix(col, white, foam * .96); alpha = max(alpha, foam);
  col = min(col, vec3(3.2)); o = vec4(col * alpha, alpha) * uLevel;
}`;

  // ---------- Les embruns ----------
  // Des centaines de poussières d'eau, soufflées de la crête vers l'arrière, et un voile là où la lèvre frappe.
  const POUSSIERES = 1500;
  function nuage() {
    const a = [], b = [];
    for (let n = 0; n < POUSSIERES; n++) for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) { a.push(x, y, 0, 0); b.push(roll(n + 0.13), roll(n + 0.41), roll(n + 0.67), roll(n + 0.89)); }
    return { aA: [4, new Float32Array(a)], aB: [4, new Float32Array(b)] };
  }
  const SOUFFLE = POSE.slice(0, POSE.indexOf("void main()")) + /* glsl */ `
void main() {
  float rate = .7 + .7 * aB.x, k = uT * rate + aB.y * 7., n0 = floor(k), life = k - n0, age = life / rate; vec3 h = hash3(vec3(aB.xy * 73., mod(n0, 89.))); float where = aB.z, veil = step(.86, aB.w); vec4 q;
  float v = where < .62 ? mix(.25, .43, h.x) : where < .86 ? LEVRE + (h.x - .5) * .04 : mix(.80, .87, h.x), w = .3 + (h.y - .5) * 2.7; vec3 at = water(v, w, q); float a = atan(at.y, at.x) + uSpin * age;
  vec2 out_ = vec2(cos(a), sin(a)), way = vec2(out_.y, -out_.x); float drag = (1. - exp(-age * 2.6)) / 2.6; vec2 speed = where < .62 ? way * (-.15 - .5 * h.z) + out_ * (.10 + .50 * h.x * h.x) : where < .86 ? way * (.35 + .4 * h.z) + out_ * (.25 * h.x - .02) : way * (.2 + .7 * h.z) + out_ * (.10 + .55 * h.x);
  at.xy = out_ * length(at.xy) + speed * drag + (vec2(noise(vec2(at.x * 6. + uT, aB.x * 40.)), noise(vec2(at.y * 6. - uT, aB.y * 40.))) - .5) * .10 * age; at.z += (h.y - .3) * .25 * drag; at = tilt() * at;
  float size = mix(.0016 + .0032 * pow(h.z, 4.), .045 + .07 * h.z, veil) * (1. + age * .8), px = 1.1 / uSpot.z, wide = max(size, px); vec4 g = place(at); g.xy += aA.xy * wide * uSpot.z / uCanvas * 2.; gl_Position = g;
  vPos = vec3(aA.xy, veil); vN = vec3(0); vEau = vec4(smoothstep(0., .12, life) * smoothstep(1., .35, life) * mix(.85 * min(1., size * size / (px * px)), .035, veil) * smoothstep(.25, .6, q.y + .5 * step(.86, where)) * uDrops); vOu = vec4(0);
}`;
  const GRAIN = /* glsl */ `in vec3 vPos; in vec4 vEau; out vec4 o; void main() { float r = dot(vPos.xy, vPos.xy), a = (vPos.z > .5 ? pow(max(0., 1. - r), 2.) : smoothstep(1., .0, r)) * vEau.x; o = vec4(vec3(.72, .84, .88) * a, a); }`;

  // ---------- L'image ----------
  const ENSEMBLE = /* glsl */ `${D.EAU}${D.POSER}
vec4 render(vec2 p) { return poser(vec4(0)); }`;

  const TOUR_S = 0.46; // vitesse : un tour en un peu moins de quatorze secondes
  I42.signature.add("deferlante", {
    time: 3300, colour: "#1c7f94", span: 2.1, fine: 1.3, ground: "#02060a", cover: "#0c2a38",
    make(G, kind) {
      G.image("studio", I42.studio);
      if (kind === "cover") return D.banner(G);
      const full = kind === "arrive", textures = D.textures(G, { ciel: full }), ring = G.mesh(POSE, PEAU, anneau, { solid: true }), spray = G.mesh(SOUFFLE, GRAIN, nuage), draw = G.shader(ENSEMBLE), arrive = full ? D.arrive(G) : null;
      let near = null, mist = null, key = "";
      return (s) => {
        const now = `${s.w} ${s.h}`, tex = textures(s);
        if (now !== key) { key = now; G.free(near); G.free(mist); const k = !full && s.w > 1200 ? 0.82 : 1; near = G.target(Math.round(s.w * k), Math.round(s.h * k)); mist = G.target(s.w >> 1, s.h >> 1); }
        // Pendant l'arrivée, l'anneau se lève de l'eau restée autour de la photo : il tourne vite, puis prend son allure.
        const born = full ? seg(s.p, 0.60, 0.88) : 1, grow = ease.out(born), late = (1 - ease.both(born)) * 2.4, uLook = [s.look.x, s.look.y], more = { ...tex, uLook, uCanvas: [s.w, s.h] };
        // Elle se tasse un peu en passant à droite, où le nom est écrit.
        const head = 0.95 - s.t * TOUR_S + late, tall = 0.55 - 0.09 * Math.max(0, Math.cos(head - 0.35));
        const all = s.base({ ...more, uHead: head, uSpin: TOUR_S, uPhase: mix(0.25, 1, grow) * (0.76 + 0.05 * Math.sin(s.t * 0.9)), uHaut: tall * (0.8 + 0.2 * s.force) * grow, uTube: 0.100 * mix(0.35, 1, ease.out(seg(born, 0, 0.6))), uDrops: seg(born, 0.3, 0.8), uLevel: seg(born, 0, 0.12) });
        if (born > 0) { ring(all, near); spray(all, mist); }
        if (full && s.p < 0.995) arrive(s, tex, born > 0 ? { near, mist } : null); else draw(s.base({ ...more, uAnneau: near, uBrume: mist }));
        G.finish({ bloom: 0.10, gain: 1.05, spread: 0.5 });
      };
    },
  });
})();
