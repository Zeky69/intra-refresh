// Signature « Crumpled paper » : une vraie feuille. À l'arrivée elle couvre l'écran, se chiffonne pli après pli en boule sur la photo, puis
// éclate : ses lambeaux s'enroulent autour de la photo et restent là, c'est le cadre. La feuille et ses plis sont dans feuille.js.
(() => {
  const I42 = globalThis.I42;
  const { seg, mix, ease, clamp } = I42.signature.tools;
  const { LIGHT, sheet } = I42.signature.paper;
  const FOLDS = 34, FLAPS = 10, HINGE = 1.075;

  // ---------- La feuille qui se chiffonne ----------
  // Un pli est un miroir : ce qui dépasse passe de l'autre côté. Aucun étirement, comme du vrai papier, et la boule vient toute seule.
  const FOLD = /* glsl */ `
${I42.gl.common}
in vec2 aAt; uniform vec4 uPlane[${FOLDS}]; uniform vec2 uSize; uniform float uStage, uScale, uSpin, uDepth, uBow;
uniform sampler2D uPleat; uniform vec4 uZone;
out vec3 vAt, vX, vY; out vec2 vSheet;
void main() {
  vec2 q = (aAt * uSize - uSpot.xy) / uSpot.z; vSheet = q;
  vec3 p = vec3(q, textureLod(uPleat, (q - uZone.xy) / uZone.zw, 2.).b * uBow), x = vec3(1, 0, 0), y = vec3(0, 1, 0);
  for (int i = 0; i < ${FOLDS}; i++) {
    float a = clamp((uStage - float(i)) / 4.5, 0., 1.); if (a <= 0.) break;
    a = a * a * (3. - 2. * a); vec3 n = uPlane[i].xyz; float far = dot(p, n), over = far - uPlane[i].w;
    if (over > 0.) { // d'abord écrasé contre le pli, puis rabattu
      p -= 2. * a * over * n; float turn = min(1., a * 1.02); x -= 2. * turn * dot(x, n) * n; y -= 2. * turn * dot(y, n) * n; }
  }
  float c = cos(uSpin), s = sin(uSpin); mat3 m = mat3(c, s * .6, -s * .8, -s * .6, c, 0, s * .8, 0, c);
  p = m * p * uScale; vX = m * x; vY = m * y; vAt = p;
  vec2 to = (uSpot.xy + p.xy * uSpot.z * (1. + p.z / uDepth * .16)) / uSize;
  gl_Position = vec4(to * 2. - 1., -p.z / uDepth * .5, 1.);
}`;
  const FOLDED = /* glsl */ `${LIGHT}
in vec3 vAt, vX, vY; in vec2 vSheet; uniform sampler2D uPleat; uniform vec4 uZone; uniform float uCrease, uReach, uBall; uniform vec2 uLook; uniform vec3 uSkin, uBack; out vec4 o;
void main() {
  vec3 x = normalize(vX), y = normalize(vY), n = normalize(cross(x, y) + vec3(0, 0, 1e-4)); float side = n.z < 0. ? -1. : 1.;
  vec4 f = texture(uPleat, (vSheet - uZone.xy) / uZone.zw); vec4 fine = texture(uPleat, fract(vSheet * .37));
  vec2 slope = f.xy * uCrease + fine.xy * .35 * uBall; n = normalize(n - (x * slope.x + y * slope.y) * .34) * side;
  float deep = mix(1., smoothstep(-.35, .85, vAt.z / uReach) * smoothstep(1.35, .75, length(vAt.xy) / uReach * (1. - .25 * uBall)), uBall * .75);
  float rub = clamp(-f.a * .02 * uCrease, -.12, .10);
  vec3 skin = (side > 0. ? uSkin : uBack) * (1. + grain(vSheet) * .10 + rub);
  o = vec4(paper(n, skin, lamp(uLook), mix(.42, 1., deep) * (1. - .18 * uCrease * smoothstep(.2, -1.2, f.b))), 1.);
}`;

  // ---------- Le trou et ses lambeaux ----------
  const SHAPE = /* glsl */ `
${I42.gl.common}
uniform float uOpen, uForce, uPop; uniform vec2 uSize; uniform vec2 uLean; uniform sampler2D uPleat; uniform vec4 uZone;
float pleat(vec2 q) { return textureLod(uPleat, (q - uZone.xy) / uZone.zw, 1.).b; }
vec4 place(vec3 p) { p.xy += uLean * p.z; p.xy *= uPop; return vec4((uSpot.xy + p.xy * uSpot.z * (1. + p.z * .10)) / uSize * 2. - 1., -p.z * .4, 1.); }
`;
  const RING = /* glsl */ `${SHAPE}
in vec2 aAt; out vec3 vN, vX, vY; out vec2 vSheet; out vec2 vEdge; // aAt : angle, puis 0 au trou et 1 au bord
float border(float a) { vec2 w = vec2(cos(a), sin(a)); return 1.36 + ((noise(w * 1.7 + 4.) - .5) * .20 + (noise(w * 5. + 2.) - .5) * .09) * uForce + .05 * (uForce - 1.); }
vec3 at(vec2 k) { float a = k.x, r = mix(${HINGE - 0.02}, border(a), k.y); vec2 q = vec2(cos(a), sin(a)) * r; return vec3(q, .03 + pleat(q) * .035 + .07 * k.y * k.y * sin(a * 3. + 1.)); }
void main() {
  vec3 p = at(aAt), u = at(aAt + vec2(.01, 0)) - p, v = at(aAt + vec2(0, .04)) - p; vec2 w = normalize(p.xy);
  vX = normalize(v); vY = normalize(u); vN = normalize(cross(vX, vY)); vSheet = p.xy; vEdge = vec2((1. - aAt.y) * (border(aAt.x) - ${HINGE}), length(p.xy) - ${HINGE});
  gl_Position = place(p);
}`;
  const FLAP = /* glsl */ `${SHAPE}
in vec2 aAt; in vec4 aFlap; out vec3 vN, vX, vY; out vec2 vSheet; out vec2 vEdge; // aAt : -1 à 1 en travers, 0 à la charnière et 1 à la pointe
vec3 at(vec2 k, out vec2 q) {
  float seed = aFlap.w, open_ = uOpen * (1. + .05 * sin(uT * 1.1 + seed * 40.) * step(.99, uOpen)), tip = aFlap.z, s = mix(${HINGE}, tip, k.y), a = aFlap.x + k.x * aFlap.y * (1. - pow(k.y, 2. + 5. * fract(seed * 23.)) * .95) + k.y * k.y * (fract(seed * 31.) - .5) * aFlap.y * 1.3;
  a += ((noise(vec2(s * 5., seed * 70. + k.x * 2.)) - .5) * .30 + (noise(vec2(s * 17., seed * 90. + k.x * 3.)) - .5) * .11) * abs(k.x) * smoothstep(0., .2, k.y);
  q = vec2(cos(a), sin(a)) * s;
  // La charnière tourne sur un petit rouleau, puis le lambeau part droit et se recourbe un peu au bout.
  float roll = .07 + .03 * seed, most = (2.25 + .55 * fract(seed * 7.)) * open_, along = ${HINGE} - s, bend = min(along / roll, most), left = max(0., along - most * roll);
  float bent = (1.2 + 6.5 * pow(fract(seed * 13.), 2.)) * open_ + .001, way = most + bent * left;
  float in_ = most > .001 ? roll * sin(bend) : min(along, 0.), up = roll * (1. - cos(bend));
  in_ += (sin(way) - sin(most)) / bent; up += (cos(most) - cos(way)) / bent; // le bout s'enroule sur lui-même
  float r = ${HINGE} - in_, lay = aFlap.x + (a - aFlap.x) * mix(1., s / max(r, .3), smoothstep(0., .6, open_)); // garde sa largeur une fois retourné
  return vec3(vec2(cos(lay), sin(lay)) * r, .05 + max(up, 0.) * (.85 + .3 * uForce) + pleat(q) * .035 * (1. + left) + seed * .02 * k.y); }
void main() {
  vec2 q, w; vec3 p = at(aAt, q), v = at(aAt + vec2(0, .02), w) - p, u = at(aAt + vec2(aAt.x > 0. ? -.05 : .05, 0), w) - p; if (aAt.x <= 0.) u = -u;
  vX = normalize(v + vec3(1e-5)); vY = normalize(u + vec3(0, 1e-5, 0)); vN = normalize(cross(vX, vY)); vSheet = q;
  vEdge = vec2(min((1. - abs(aAt.x)) * aFlap.y * length(q), (1. - aAt.y) * (${HINGE} - aFlap.z)), 9.);
  gl_Position = place(p);
}`;
  const TORN = /* glsl */ `${LIGHT}
in vec3 vN, vX, vY; in vec2 vSheet, vEdge; uniform sampler2D uPleat; uniform vec4 uZone; uniform vec2 uLook; uniform vec3 uSkin, uBack; uniform float uOpen; out vec4 o;
void main() {
  vec3 n = normalize(vN); float side = n.z < 0. ? -1. : 1.; vec4 f = texture(uPleat, (vSheet - uZone.xy) / uZone.zw);
  n = normalize(n - (normalize(vX) * dot(f.xy, normalize(vSheet)) + normalize(vY) * dot(f.xy, vec2(-vSheet.y, vSheet.x) / length(vSheet))) * .30 * side) * side;
  // Le bord déchiré : l'âme blanche du papier, en fibres inégales.
  float rag = noise(vSheet * 38.) * .6 + noise(vSheet * 95.) * .4, edge = vEdge.x, core = smoothstep(.010 + .034 * rag, .004, edge - .006), cut_ = edge - rag * .016;
  vec3 skin = mix((side > 0. ? uSkin : uBack) * (1. + grain(vSheet) * .10 + clamp(-f.a * .012, -.1, .08)), vec3(.93, .91, .87) * (.86 + .28 * rag), core * .85);
  float hidden = mix(1., mix(.50, 1., smoothstep(-.01, .16, vEdge.y)), uOpen); // l'ombre des lambeaux au pied du trou
  o = vec4(paper(n, skin, lamp(uLook), hidden), clamp(cut_ / max(fwidth(cut_), 1e-4) + .5, 0., 1.));
}`;
  // Tout ensemble, avec les ombres : des lambeaux sur la feuille, et de la feuille sur la page.
  const TOGETHER = /* glsl */ `
uniform sampler2D uBallTex, uRingTex, uFlapTex; uniform float uBallOn, uRingOn, uLift, uPhoto, uHole; uniform vec2 uLook;
float shadow(sampler2D t, vec2 u, vec2 way, float wide) { float sum = 0., a = hash(gl_FragCoord.xy) * TAU; for (int i = 0; i < 10; i++) { float r = sqrt((float(i) + .5) / 10.) * wide; vec2 d = vec2(cos(a), sin(a)) * r; a += 2.39996; sum += texture(t, u + (way + d) * uSpot.z / uRes).a; } return sum * .1; }
vec4 render(vec2 p) {
  vec2 u = gl_FragCoord.xy / uRes, way = vec2(.62 - uLook.x * .8, -.60 - uLook.y * .7); vec4 c = vec4(0); way = -way * vec2(1, 1);
  float far = length(p);
  if (uBallOn > 0.) { // la boule reste dessous ; quand la feuille éclate, elle se perce avec elle
    vec4 ball = texture(uBallTex, u); float s = shadow(uBallTex, u, way * uLift, uLift * 1.1) * .55, hole = 1. - smoothstep(-.05, .05, uHole - far + (noise(p * 7.) - .5) * .25);
    c = vec4(0, 0, 0, s); c = (ball + c * (1. - ball.a)) * hole * uBallOn;
  }
  if (uRingOn > 0.) {
    vec4 ring = texture(uRingTex, u), flap = texture(uFlapTex, u);
    float on = shadow(uFlapTex, u, way * .10, .07), page = max(shadow(uRingTex, u, way * .13, .13), shadow(uFlapTex, u, way * .17, .16)) * .62;
    // Sur la photo, l'ombre tombe seulement près du bord.
    page *= mix(1., smoothstep(.55, 1.05, far) * .95, uPhoto) * uRingOn; ring.rgb *= 1. - on * .66; ring *= uRingOn; flap *= uRingOn;
    c = vec4(c.rgb * (1. - page), max(c.a, page)); c = ring + c * (1. - ring.a); c = flap + c * (1. - flap.a);
  }
  return c;
}`;

  const roll = (n) => { const x = Math.sin(n * 127.1 + 9.2) * 43758.5453; return x - Math.floor(x); };
  // Une grille de points et ses triangles.
  function grid(nx, ny, point) {
    const at = new Float32Array((nx + 1) * (ny + 1) * 2), index = new Uint32Array(nx * ny * 6);
    for (let y = 0, k = 0; y <= ny; y++) for (let x = 0; x <= nx; x++, k += 2) at.set(point(x / nx, y / ny), k);
    for (let y = 0, k = 0; y < ny; y++) for (let x = 0; x < nx; x++, k += 6) { const a = y * (nx + 1) + x, b = a + nx + 1; index.set([a, a + 1, b, a + 1, b + 1, b], k); }
    return { at, index };
  }
  const flaps = () => {
    const one = grid(12, 26, (x, y) => [x * 2 - 1, y]), each = one.at.length / 2;
    const at = new Float32Array(FLAPS * each * 2), info = new Float32Array(FLAPS * each * 4), index = new Uint32Array(FLAPS * one.index.length);
    const cuts = Array.from({ length: FLAPS }, (_, i) => ((i + (roll(i) - 0.5) * 0.62) / FLAPS) * Math.PI * 2);
    for (let i = 0; i < FLAPS; i++) {
      const [from, to] = [cuts[i], i + 1 < FLAPS ? cuts[i + 1] : cuts[0] + Math.PI * 2];
      at.set(one.at, i * each * 2);
      for (let k = 0; k < each; k++) info.set([(from + to) / 2, (to - from) / 2, 0.34 + roll(i + 20) * 0.34, roll(i + 50)], (i * each + k) * 4);
      one.index.forEach((n, k) => { index[i * one.index.length + k] = n + i * each; });
    }
    return { aAt: [2, at], aFlap: [4, info], index: [1, index] };
  };
  const ring = () => { const { at, index } = grid(260, 10, (x, y) => [x * Math.PI * 2, y]); return { aAt: [2, at], index: [1, index] }; };

  // Les plis de l'arrivée : chacun rabat le coin le plus lointain. Calculés sur quelques points de la feuille, une seule fois.
  function plan(w, h, spot) {
    const points = [], planes = new Float32Array(FOLDS * 4);
    for (let y = 0; y <= 14; y++) for (let x = 0; x <= 22; x++) points.push([((x / 22) * w - spot.x) / spot.r, ((y / 14) * h - (h - spot.y)) / spot.r, 0]);
    let reach = 0;
    const reaches = [];
    for (let i = 0; i < FOLDS; i++) {
      let far = points[0];
      for (const p of points) if (Math.hypot(...p) > Math.hypot(...far)) far = p;
      reach = Math.hypot(...far);
      reaches.push(reach);
      const lean = 0.34 + i * 0.012, n = [far[0] / reach + (roll(i) - 0.5) * lean, far[1] / reach + (roll(i + 70) - 0.5) * lean, far[2] / reach + (roll(i + 140) - 0.5) * lean * 2.2], long = Math.hypot(...n);
      for (let k = 0; k < 3; k++) n[k] /= long;
      const top = Math.max(...points.map((p) => p[0] * n[0] + p[1] * n[1] + p[2] * n[2])), at = Math.max(0.93, top * (0.60 + roll(i + 9) * 0.12));
      planes.set([...n, at], i * 4);
      for (const p of points) { const over = p[0] * n[0] + p[1] * n[1] + p[2] * n[2] - at; if (over > 0) for (let k = 0; k < 3; k++) p[k] -= 2 * over * n[k]; }
    }
    return { planes, reaches };
  }

  I42.signature.add("papier", {
    time: 1700, colour: "#efe7d8", span: 2.05, fine: 1.25, ground: "#d9d2c5", cover: "#34578f",
    make(G, kind) {
      if (kind === "cover") return I42.signature.paper.banner(G);
      const full = kind === "arrive", bake = sheet(G), draw = G.shader(TOGETHER);
      const drawRing = G.mesh(RING, TORN, ring, { solid: true, cut: true }), drawFlaps = G.mesh(FLAP, TORN, flaps, { solid: true, cut: true });
      const drawBall = full ? G.mesh(FOLD, FOLDED, () => { const { at, index } = grid(300, 190, (x, y) => [x * 1.04 - 0.02, y * 1.04 - 0.02]); return { aAt: [2, at], index: [1, index] }; }, { solid: true }) : null;
      let small = null, big = null, folds = null, key = "", ringTo = null, flapTo = null, ballTo = null;
      const NEAR = [-1.7, -1.7, 3.4, 3.4]; // la zone froissée du cadre, en rayons de photo
      return (s) => {
        const now = `${G.scene.w} ${G.scene.h}`;
        if (now !== key) { key = now; for (const one of [ringTo, flapTo, ballTo]) G.free(one); [ringTo, flapTo, ballTo] = [G.target(s.w, s.h), G.target(s.w, s.h), full ? G.target(s.w, s.h) : null]; }
        small ??= bake(512, 512, [-3.2, -3.2, 6.4, 6.4]);
        const look = [s.look.x, s.look.y], own = s.base({}).uTint, tint = own[3] ? own.slice(0, 3).map((c) => 0.02 + c * 0.95) : null;
        const uSkin = tint ?? [0.80, 0.745, 0.65], uBack = tint ? tint.map((c) => mix(c, 0.86, 0.62)) : [0.90, 0.875, 0.83];
        const common = { uSize: [s.w, s.h], uLook: look, uSkin, uBack };
        let on = 1, ball = 0, open = 1, pop = 1, lift = 0.2;
        if (full) {
          const { plan: first } = G;
          folds ??= plan(first.w, first.h, first.spot);
          big ??= bake(1024, 640, [0, 0, 12.8, 8]);
          const p = s.p, stage = seg(p, 0.06, 0.58) ** 1.1 * (FOLDS + 4.5), land = seg(p, 0.55, 0.65);
          const k = clamp(Math.floor(stage), 0, FOLDS - 1), reach = mix(folds.reaches[k], folds.reaches[Math.min(FOLDS - 1, k + 1)], stage % 1);
          // La boule se tasse, puis gonfle d'un coup : la feuille éclate.
          const squash = 1 + 0.10 * Math.sin(seg(p, 0.58, 0.66) * Math.PI) - 0.24 * seg(p, 0.645, 0.70) - 0.10 * Math.sin(land * Math.PI);
          on = seg(p, 0.625, 0.645); ball = p < 0.72 ? 1 : 0; open = p < 0.64 ? 0 : 1 - Math.exp(-5.2 * seg(p, 0.64, 0.97)) * Math.cos(seg(p, 0.64, 0.97) * 9.5) * (1 - seg(p, 0.9, 0.97));
          pop = p < 0.62 ? 0.92 : 1 + 0.09 * Math.sin(seg(p, 0.62, 0.95) * 14) * Math.exp(-5 * seg(p, 0.62, 0.95)) * (1 - seg(p, 0.85, 0.95));
          lift = mix(0.55, 0.22, seg(p, 0.3, 0.66));
          const [w, h, r] = [s.w / s.spot.r, s.h / s.spot.r, s.spot.r];
          const uZone = [-s.spot.x / r - w * 0.03, -(s.h - s.spot.y) / r - h * 0.03, w * 1.06, h * 1.06];
          if (ball > 0) drawBall({ ...s.base({}), ...common, uPlane: folds.planes, uPleat: big, uZone, uStage: stage, uScale: squash * mix(1, 1.08, land), uSpin: seg(p, 0.18, 0.68) * 1.1, uDepth: (s.far / r) * 1.1, uBow: 0.22 * seg(p, 0, 0.3), uCrease: seg(p, 0, 0.22) * 0.9 + 0.1, uReach: Math.max(1.05, reach), uBall: seg(p, 0.12, 0.55) }, ballTo);
        }
        if (on > 0) {
          const more = { ...s.base({}), ...common, uPleat: small, uZone: NEAR, uOpen: open, uForce: s.force, uPop: pop, uLean: [s.look.x * -0.10, s.look.y * -0.10] };
          drawRing(more, ringTo); drawFlaps(more, flapTo);
        }
        draw(s.base({ uBallTex: ballTo ?? ringTo, uRingTex: ringTo, uFlapTex: flapTo, uBallOn: ball, uRingOn: on, uLift: lift, uPhoto: open, uHole: full ? seg(s.p, 0.645, 0.70) * 1.15 - 0.1 : 0, uLook: look }));
        G.finish({ bloom: 0, gain: 1.05 });
      };
    },
  });
})();
