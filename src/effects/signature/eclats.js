// Signature « Frozen time » : le cadre et l'arrivée.
(() => {
  const I42 = globalThis.I42;
  const { seg, ease, work } = I42.signature.tools;
  const E = I42.signature.eclats, TURN = Math.PI * 2;

  // ---------- L'anneau brisé ----------
  // Une bague de verre noir, taillée à plat (le long, vers dehors, vers toi) puis enroulée. Elle a éclaté en haut à droite ; en face, elle tient encore.
  const MID = 1.165, HALF = 0.175, THICK = 0.155, BURST = 1.12, BLAST = [Math.cos(1.12) * MID, Math.sin(1.12) * MID, -0.05];
  const near = (a) => 1 - Math.abs(((a - BURST) % TURN + TURN * 1.5) % TURN - Math.PI) / Math.PI; // 1 au point d'éclat, 0 en face
  const loose = (a) => 0.022 + 0.978 * E.smooth(0.34, 0.96, near(a)) ** 1.5;
  const roll3 = ([s, u, v]) => { const a = s / MID, r = MID + u; return [Math.cos(a) * r, Math.sin(a) * r, v]; };
  // La section : un galet plat, bien poli.
  const ROUND = 2.7, side = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  const SECTION = Array.from({ length: 18 }, (_, k) => { const a = (k + 0.5) / 18 * TURN, c = Math.cos(a), s = Math.sin(a), at = [side(c, 2 / ROUND) * HALF, side(s, 2 / ROUND) * THICK], n = E.unit([0, side(c, 2 - 2 / ROUND) / HALF, side(s, 2 - 2 / ROUND) / THICK]); return [n, n[1] * at[0] + n[2] * at[1]]; });
  const polish = ([s, u, v]) => { const a = s / MID, n = E.unit([side(u / HALF, ROUND - 1) / HALF, side(v / THICK, ROUND - 1) / THICK, 0]); return [Math.cos(a) * n[0], Math.sin(a) * n[0], n[1]]; };
  function* ring() {
    const roll = E.dice(77), seeds = [], around = MID * TURN;
    for (let a = 0; a < TURN;) { // des blocs longs là où ça tient, des morceaux courts là où ça éclate
      const k = E.smooth(0.3, 0.95, near(a)), wide = 0.42 - 0.30 * k, many = k > 0.6 ? 4 : k > 0.25 ? 3 : 1 + (roll() > 0.35);
      for (let j = 0; j < many; j++) seeds.push([(a + (roll() - 0.2) * wide * 0.8) * MID, ((j + 0.5 + (roll() - 0.5) * 0.8) / many - 0.5) * HALF * 1.8, (roll() - 0.5) * THICK * 1.5]);
      a += wide;
    }
    // Chaque morceau fuit le point d'éclat, jamais vers la photo.
    const go = (c, k, kick) => { const from = E.sub(c, E.add([0, 0, 0], BLAST, 0.86)), way = E.unit([from[0], from[1], from[2] * 1.6]), out = E.unit([c[0], c[1], 0]), v = way.map((x) => x * k * kick), in_ = Math.min(0, E.dot(v, out) - 0.10 * k); return E.add(v, out, -in_); };
    // À droite commence le texte de la bannière : rien ne dépasse 1,6 rayon ; en haut, 1,75. Chaque éclat a sa limite, pour ne pas s'aligner.
    const hold = (x, max, soft) => (x > max - soft ? max - soft * Math.exp((max - soft - x) / soft) : x), stay = (c, v) => { const k = Math.abs(Math.sin(c[0] * 91 + c[1] * 47 + c[2] * 173)) ** 0.7; return [hold(c[0] + v[0], 1.28 + 0.29 * k, 0.12) - c[0], hold(c[1] + v[1], 1.42 + 0.30 * k, 0.12) - c[1], v[2]]; };
    const mesh = E.build(), more = (c, wide) => {
      const a = Math.atan2(c[1], c[0]), k = loose(a), w = [roll(), roll(), roll()];
      return [[...stay(c, go([c[0], c[1], c[2] + (w[1] - 0.45) * 0.10], k, 0.10 + 0.56 * w[0] ** 1.5 * (1.35 - wide * 2))), k], [...E.unit([w[1] - 0.5, w[2] - 0.5, w[0] - 0.5]), k * (0.25 + 1.3 * w[2])]];
    };
    for (const cell of yield* E.cells(seeds, 0.75, () => SECTION, (s) => [s, [s[0] - around, s[1], s[2]], [s[0] + around, s[1], s[2]]]))
      mesh.piece(cell, more, { step: 0.06, wave: 0.008, size: 0.16, bowl: 0.42, warp: (p) => roll3(p), polish, slice: 0.075, hold: (p) => Math.min(1, Math.max(0, ...[Math.min(...SECTION.map(([n, d]) => d - E.dot(n, p)))]) / 0.03) }), yield;
    // Les esquilles : parties du même endroit, plus loin.
    for (let i = 0; i < 190; i++) {
      const main = i < 170, a = main ? BURST + (roll() + roll() + roll() - 1.5) * 1.0 : roll() * TURN, size = 0.010 + 0.05 * roll() ** 3.4, far = main ? 0.06 + 0.62 * roll() ** 1.2 : 0.03 + 0.12 * roll(), at = roll3([a * MID, HALF * (roll() - 0.3), (roll() - 0.5) * THICK]), kind = roll();
      const shape = kind < 0.3 ? [2.6, 0.55, 0.3] : kind < 0.7 ? [1.2, 0.95, 0.28] : [1, 0.8, 0.7];
      mesh.piece(E.splinter(roll, at, size, shape, i + 500), () => [[...stay(at, go([at[0], at[1], at[2] + (roll() - 0.4) * 0.5], 1, far)), 1], [...E.unit([roll() - 0.5, roll() - 0.5, roll() - 0.5]), 1 + roll() * 3]], { step: size * 0.9, rings: [1], bowl: 0.3 });
    }
    return mesh;
  }
  let cut = null; // le cadre et l'arrivée portent le même anneau : taillé une seule fois
  const ringOnce = () => { if (!cut) { const one = cut = { ready: work((function* () { const m = yield* ring(), a = m.arrays(); one.table = m.table; one.arrays = () => a; })()) }; } return cut; };
  const FRAME_EYE = 6.5;
  const FLY = E.VERTEX(/* glsl */ `uniform float uOpen, uForce, uBlow; uniform vec2 uSway;
vec3 lean(vec3 p) { p.xz = mat2(cos(uSway.x), sin(uSway.x), -sin(uSway.x), cos(uSway.x)) * p.xz; p.yz = mat2(cos(uSway.y), sin(uSway.y), -sin(uSway.y), cos(uSway.y)) * p.yz; return p; }
void fly(vec4 a, vec4 b, vec4 c, out vec3 at, out vec3 axis, out float angle, inout float grow, inout vec4 more) {
  float n = a.x * 37. + a.y * 91., hang = sin(uT * .42 + n) * .5 + sin(uT * .27 + n * 1.7) * .5; // suspendus : ils dérivent à peine, sans tomber
  at = a.xyz + b.xyz * uOpen * uForce * (1. + .05 * hang) + vec3(0, hang * .012, hang * .02) * b.w * uOpen; axis = normalize(c.xyz); angle = c.w * uOpen * (1. + .10 * sin(uT * .31 + n)) + b.w * .05 * hang * uOpen; more = vec4(b.w * uOpen, a.w, 0, 0);
  // Pendant l'arrivée : les morceaux reviennent de loin, et tournent encore.
  if (uBlow > 0.) { vec3 far = normalize(vec3(a.xy + vec2(sin(n * 5.), cos(n * 7.)) * .8, sin(n * 3.) * .8 + .5)); at += far * uBlow * (3. + 9. * fract(n * 1.37)); angle += uBlow * (3. + 6. * fract(n * 2.7)); grow = smoothstep(1., .55, uBlow); more.x = max(more.x, min(1., uBlow * 6.)); }
}
void look(inout vec3 p, inout vec3 n, inout vec3 r, out vec4 clip) {
  p = lean(p); n = lean(n); r = lean(r); float z = ${FRAME_EYE.toFixed(1)} - p.z; vec2 at = uSpot.xy + p.xy * uSpot.z * ${FRAME_EYE.toFixed(1)} / z; clip = vec4((at / uRes * 2. - 1.) * z, (z - ${FRAME_EYE.toFixed(1)}) * .2 * z, z);
}`);
  const SKIN = /* glsl */ `${E.GLASS}
uniform float uPower;
void main() {
  // Le cœur : un fil de lumière qui courait au milieu de l'anneau.
  float far = length(vHome.xy), a = far > 0. ? atan(vHome.y, vHome.x) : 0.; vec2 cross_ = vec2(far - ${MID}, vHome.z); float deep = length(cross_ / vec2(${HALF}, ${THICK})) * 2.6;
  vec3 eye = normalize(vAt - vec3(0, 0, ${FRAME_EYE.toFixed(1)})), heart = vec3(vAt.xy / max(length(vAt.xy), 1e-4) * ${MID}, 0.);
  o = vec4(glass(eye, heart, uPower * (.24 + .10 * sin(a * 2. - uT * .8) + 1.05 * vMore.x), deep, .16, clamp(vMore.x * 3., 0., 1.), 1.), 1.);
}`;
  // L'anneau posé sur la page : son ombre, et ce qui reste du cœur là où il s'est ouvert, un arc figé.
  const FINISH = { bloom: 0.16, gain: 1.1, spread: 0.55 };
  // La caméra du cadre : elle glisse à peine, et suit la souris.
  const held = (s) => { const uLook = [s.look.x + Math.sin(s.t * 0.23) * 0.5, s.look.y + Math.sin(s.t * 0.31 + 1) * 0.3]; return { uLook, uSway: [uLook[0] * 0.13, uLook[1] * 0.12] }; };
  const turned = ([x, y, z], { yaw, pitch }) => { const a = x * Math.cos(yaw) - z * Math.sin(yaw), b = x * Math.sin(yaw) + z * Math.cos(yaw); return [a, y * Math.cos(pitch) - b * Math.sin(pitch), y * Math.sin(pitch) + b * Math.cos(pitch)]; };
  const LAID = /* glsl */ `uniform sampler2D uRing; uniform float uPower; uniform vec2 uLook; uniform vec4 uBox; // uBox : la part de l'image que couvre uRing
vec4 ring(vec2 u) { return texture(uRing, (u - uBox.xy) * uBox.zw); }
${E.LIGHT}
vec4 laid(vec2 p, vec2 u) { vec4 b = ring(u); float far = length(p); if (far > 2.1) return b;
  float dark = 0., a = hash(gl_FragCoord.xy) * TAU; for (int i = 0; i < 12; i++) { float r = sqrt((float(i) + .5) / 12.) * .10; dark += ring(u + (vec2(-.03, .07) + vec2(cos(a), sin(a)) * r) * uSpot.z / uRes).a / 12.; a += 2.39996; }
  float turn = atan(p.y, abs(p.x) + abs(p.y) < 1e-4 ? 1. : p.x), off = abs(mod(turn - ${BURST} + 9.42478, TAU) - 3.14159), open_ = smoothstep(1.15, .25, off) * uPower;
  float wander = (noise(vec2(turn * 7., uT * .10)) - .5) * .09 + (noise(vec2(turn * 23., uT * .16 + 9.)) - .5) * .035, d = abs(far - ${MID} - wander);
  float wire = exp(-d * 150.) * (.4 + .9 * noise(vec2(turn * 11., uT * .3))), halo = exp(-d * 13.) * .16;
  vec4 c = vec4((mix(vec3(1.5, 1.35, 1.2), through(.25) * 1.5, uTint.a) * wire * 2.2 + through(.8) * halo) * open_, clamp(max(dark * .62, wire * open_), 0., 1.)); return b + c * (1. - b.a); }`;

  // ---------- L'arrivée ----------
  // L'écran est un mur de verre noir. Il éclate depuis la photo, le temps s'arrête, la caméra tourne autour ; puis tout revient en arrière.
  // Unité : la hauteur de l'écran, depuis le centre de la photo.
  const DEEP = 0.17, BOOM = 0.075, STOP = 0.142, BACK = 0.55, SHUT = 0.80, SPEED = 2.3; // moments, en parts de l'arrivée
  const START = [0, 0, -0.10];
  function* wall(plan) {
    const roll = E.dice(41), { w, h, spot } = plan, left = -spot.x / h - 0.14, right = (w - spot.x) / h + 0.14, top = spot.y / h + 0.14, low = top - 1.28, far = Math.hypot(Math.max(-left, right), Math.max(top, -low)), seeds = [];
    for (let r = 0.028; r < far;) {
      const gap = 0.046 + r * 0.17, many = Math.max(5, Math.round((TURN * r) / (gap * 0.74))), first = roll();
      for (let k = 0; k < many; k++) for (let layer = 0; layer < 2; layer++) { const a = ((k + first + layer * 0.5 + (roll() - 0.5) * 1.5) / many) * TURN, d = r + (roll() - 0.5) * gap * 1.7, x = Math.cos(a) * d, y = Math.sin(a) * d; if (roll() > 0.2 && x > left && x < right && y > low && y < top) seeds.push([x, y, -DEEP * (layer ? 0.62 + roll() * 0.3 : 0.08 + roll() * 0.3)]); }
      r += gap * 0.88;
    }
    const late = (at) => (Math.hypot(at[0], at[1]) / far) * 0.62, planes = [[[0, 0, 1], 0], [[0, 0, -1], DEEP], [[1, 0, 0], right], [[-1, 0, 0], -left], [[0, 1, 0], top], [[0, -1, 0], -low]];
    const body = E.build(), front = E.build(), list = yield* E.cells(seeds, 0.42, () => planes), shape = { wave: 0.0035, size: 0.09, bowl: 0.5, hold: (p) => Math.min(1, Math.max(0, Math.min(-p[2], DEEP + p[2])) / 0.02) };
    for (const cell of list) {
      yield;
      const from = E.sub(cell.seed, START), r = Math.hypot(from[0], from[1]), step = 0.03 + r * 0.06;
      body.piece(cell, (c, wide) => {
        const w1 = roll(), w2 = roll(), w3 = roll(), up = (c[2] > -DEEP * 0.5 ? 0.1 + 1.2 * w2 : -1.3 + 1.2 * w2) * (0.62 + 0.10 / (0.12 + r)), way = E.unit([from[0] / (r + 0.05) + (w1 - 0.5) * 0.5, from[1] / (r + 0.05) + (w3 - 0.5) * 0.5, up]), push = (0.14 + 0.80 * w1 ** 1.4) * (0.62 + 0.30 / (0.30 + r)) * (1.2 - Math.min(0.7, wide * 2.5));
        return [[...way.map((v) => v * push), late(cell.seed)], [...E.unit([w2 - 0.5, w3 - 0.5, w1 - 0.5]), (0.5 + 2.6 * w3) * (0.45 + 0.25 / (0.3 + r))]];
      }, { ...shape, step, rings: r < 0.6 ? [1, 0.8, 0.4] : [1, 0.6] });
      const face = cell.faces.filter((f) => !f.kind && f.n[2] > 0.5);
      if (face.length) front.piece({ ...cell, faces: face }, () => [[0, 0, 0, late(cell.seed)], [0, 0, 1, 0]], { ...shape, step, all: cell.faces });
    }
    return { body: rubble(body), front };
  }
  // La mitraille : quarante formes, répétées partout avec leur taille et leur trajet.
  function rubble(out = E.build(), many = 1500) {
    const roll = E.dice(97);
    const forms = Array.from({ length: 40 }, (_, i) => { const one = E.build(), kind = i % 4; one.piece(E.splinter(roll, [0, 0, 0], 1, kind === 0 ? [2.6, 0.5, 0.3] : kind === 1 ? [1.3, 1, 0.24] : [1, 0.85, 0.65], i), () => [[0, 0, 0, 0], [0, 0, 0, 0]], { step: 9, rings: [1], bowl: 0.35 }); return one; });
    return out.scatter(forms, many, (i) => {
      const a = roll() * TURN, up = roll() * 2 - 1, flat = Math.sqrt(1 - up * up), far = 0.07 + 0.98 * roll() ** 1.4, size = (0.0022 + 0.030 * roll() ** 6) * (0.75 + far * 0.5), way = [Math.cos(a) * flat * 1.25, Math.sin(a) * flat, up * 0.95];
      return { at: [way[0] * 0.03, way[1] * 0.03, -0.09 + up * 0.03], size, go: [...way.map((v) => v * far), 0.02 + 0.25 * roll()], turn: [...E.unit([roll() - 0.5, roll() - 0.5, roll() - 0.5]), 3 + roll() * 9] };
    });
  }
  // Tout près de l'objectif, flous : quelques gros blocs.
  function close() {
    const roll = E.dice(23), out = E.build();
    [[-0.50, -0.34, 0.86, 0.15], [0.66, 0.30, 0.92, 0.13], [0.98, -0.40, 0.45, 0.13], [-0.98, 0.40, 0.42, 0.12], [0.16, -0.52, 0.80, 0.06], [-0.20, 0.50, 0.74, 0.05], [-0.36, -0.12, 0.95, 0.016]].forEach(([x, y, z, size], i) =>
      out.piece(E.splinter(roll, [x * 0.05, y * 0.05, -0.08], size, i % 3 ? [1.25, 0.9, 0.6] : [1.6, 0.8, 0.4], i + 60), () => [[x, y, z, 0.03], [...E.unit([roll() - 0.5, roll() - 0.5, roll() - 0.5]), 2 + roll() * 4]], { step: size * 0.3, rings: [1, 0.8, 0.4], bowl: 0.5, wave: size * 0.02, size }));
    return out;
  }
  const CAMERA = /* glsl */ `uniform vec4 uCam; uniform vec2 uShift; uniform float uHigh; // lacet, tangage, recul, focale ; où tombe le centre de la photo ; hauteur de l'écran
vec3 lean(vec3 p) { p.xz = mat2(cos(uCam.x), sin(uCam.x), -sin(uCam.x), cos(uCam.x)) * p.xz; p.yz = mat2(cos(uCam.y), sin(uCam.y), -sin(uCam.y), cos(uCam.y)) * p.yz; return p; }
vec4 lens(vec3 p) { float z = uCam.z - p.z; vec2 at = uShift + p.xy * uHigh * uCam.w / max(z, .02); return vec4((at / uRes * 2. - 1.) * z, ((z - .10) / 7.9 * 2. - 1.) * z, z); }`;
  // Le temps d'un éclat : il part quand l'onde l'atteint, et s'arrête net.
  const HOUR = /* glsl */ `uniform float uTime; float gone(float late) { float k = clamp((uTime - late) / (1.02 - .62), 0., 1.); return 1. - pow(1. - k, 1.7) + max(0., uTime - 1.) * .9; }
float landed(float late) { float q = pow(clamp(1. - late / 1.02, 0., 1.), ${(1 / SPEED).toFixed(4)}); return uP - mix(${BACK.toFixed(3)}, ${SHUT.toFixed(3)}, q); }`;
  const THROW = E.VERTEX(/* glsl */ `${CAMERA}
uniform float uFront;
${HOUR}
void fly(vec4 a, vec4 b, vec4 c, out vec3 at, out vec3 axis, out float angle, inout float grow, inout vec4 more) { float k = gone(b.w); at = a.xyz + b.xyz * k; axis = normalize(c.xyz + 1e-5); angle = c.w * k; more = vec4(k, a.w, uP > ${BACK.toFixed(3)} ? landed(b.w) : -1., length(b.xyz));
  // Pas encore né, ou déjà redevenu la page : réduit à rien. Sans « discard », la carte graphique ne peint que l'éclat du dessus.
  if (uFront > .5 ? more.z < 0. : a.w < 0. ? k < .01 : more.z > .022) grow = 0.; }
void look(inout vec3 p, inout vec3 n, inout vec3 r, out vec4 clip) { p = lean(p); n = lean(n); r = lean(r); clip = lens(p); }`);
  const WALL = /* glsl */ `${E.GLASS}
uniform vec3 uHeart; uniform vec4 uCam; uniform float uCrack, uPower;
void main() {
  bool free = vMore.y < 0.;
  float size = max(abs(vMore.y), .02), open_ = smoothstep(0., .12, vMore.x), away = length(vHome.xy);
  vec3 eye = normalize(vAt - vec3(0, 0, uCam.z)), c = glass(eye, uHeart, uPower, .25 + vInfo.w * .5, size, open_, 0.);
  // Avant l'éclat : le mur est lisse, puis les fentes courent depuis la photo et la lumière les ouvre, l'une plus que l'autre.
  if (!free && vInfo.x < .5) { float run = smoothstep(0., .30, uCrack - away * (.7 + .6 * noise(vHome.xy * 9.))) * (1. - open_), near = exp(-away * 3.6), vein = smoothstep(.30, .72, noise(vHome.xy * 13. + 3.)) + near;
    c = mix(min(c, vec3(1.2)), c, open_) + (through(.1) * exp(-max(vInfo.y, 0.) * 1500.) * 2.6 + through(1.0) * exp(-max(vInfo.y, 0.) * 95.) * .20) * run * vein * (.12 + 1.5 * near); }
  // De retour à sa place, il devient la page.
  float melt = free ? 1. : 1. - smoothstep(0., .022, vMore.z);
  o = vec4(sane(c) * melt, sane(melt));
}`;
  // Les places déjà refermées : la page s'y voit, et leurs joints brillent encore un instant.
  const HOLE = /* glsl */ `in vec4 vInfo; in vec4 vMore; in vec3 vHome; in vec3 vAt, vNormal, vRip; out vec4 o; ${E.LIGHT}
void main() { float age = max(vMore.z, 0.); float cool = exp(-age * 105.), w = fwidth(vInfo.y), vein = .25 + smoothstep(.25, .75, noise(vHome.xy * 15.));
  o = vec4(through(.1 + age * 30.) * (exp(-max(vInfo.y, 0.) / (w * .9 + .0004)) * 2.4 + exp(-max(vInfo.y, 0.) * 90.) * .16) * vein * cool + through(.5) * .16 * exp(-age * 120.), 1.); }`;
  // La poussière : des points et des traînées, plus larges et plus pâles hors du point.
  const DUST = /* glsl */ `in vec4 aOne, aTwo; uniform vec2 uRes; uniform float uP, uT; out vec4 vDust; ${CAMERA}
${HOUR}
void main() { float k = gone(.02 + .3 * aTwo.w), far = length(aOne.xyz); vec3 way = aOne.xyz / far, p = lean(way * far * k + vec3(0, 0, -.08)), q = lean(way * (far * k + .02) + vec3(0, 0, -.08)); vec4 c = lens(p), d = lens(q);
  vec2 along = d.xy / d.w * uRes - c.xy / c.w * uRes; along /= max(length(along), 1e-3); float z = c.w, blur = abs(1. / z - 1. / uCam.z) * uHigh * .028; blur = min(blur, uHigh * .009); float size = aOne.w * uHigh * uCam.w / max(z, .1), streak = aTwo.z * (.5 + far) * uHigh * .055 * k, r = size + blur;
  vec2 corner = aTwo.xy * (r + 1.4); corner.x *= 1. + streak / (r + 1.4); vec2 off = along * corner.x + vec2(-along.y, along.x) * corner.y; c.xy += off / uRes * 2. * c.w; gl_Position = c; if (z < .45 || k < .01) gl_Position = vec4(2., 2., 2., 1.);
  vDust = vec4(aTwo.xy, blur / (r + .001), min(1., size * size / (r * r)) * (.9 + 1.4 * fract(aTwo.w * 17.)) / (.25 + far * far * 2.4) * smoothstep(0., .1, k)); }`;
  const SPECK = /* glsl */ `in vec4 vDust; out vec4 o; uniform float uPower; ${E.LIGHT} void main() { float d = length(vDust.xy); float disc = mix(exp(-d * d * 5.), smoothstep(1., .85, d) * (.7 + .5 * smoothstep(.5, .9, d)), clamp(vDust.z, 0., 1.)); o = vec4(through(.45 + d * .5) * disc * vDust.w * uPower, 0.); }`;
  function motes(many = 2600) {
    const roll = E.dice(5), one = [], two = [];
    for (let i = 0; i < many; i++) { const a = roll() * TURN, up = roll() * 2 - 1, flat = Math.sqrt(1 - up * up), far = 0.06 + 1.5 * roll() ** 1.3, size = 0.0007 + 0.0016 * roll() ** 3, trail = i % 3 ? 0 : 0.2 + roll(), w = roll();
      for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { one.push(Math.cos(a) * flat * far * 1.2, Math.sin(a) * flat * far, up * far * 0.9, size); two.push(x, y, trail, w); } }
    return { aOne: [4, new Float32Array(one)], aTwo: [4, new Float32Array(two)] };
  }
  // La lumière dans la fumée : elle part du cœur, et chaque éclat y jette son ombre.
  const SMOKE = /* glsl */ `uniform sampler2D uCloud, uNear; uniform vec2 uCore; uniform vec4 uCam; uniform float uPower, uBurst; ${E.LIGHT}
vec4 render(vec2 _) { vec2 px = gl_FragCoord.xy, to = uCore - px / uRes; float ratio = uRes.x / uRes.y, far = length(to * vec2(ratio, 1.)), lit = 0., total = 0.;
  for (int i = 0; i < 32; i++) { float k = (float(i) + .5) / 32., w = 1. - k * .5; vec4 v = texture(uCloud, px / uRes + to * k * .97); lit += (1. - v.a * .97) * w; total += w; }
  lit /= total; vec2 q = (px / uRes - uCore) * vec2(ratio, 1.) / uCam.w * uCam.z + uCam.xy * vec2(.5, -.5); float veil = fbm(q * 2.6 + fbm(q * 3.4 + 4.) * 1.5), wisps = smoothstep(.30, .80, veil);
  vec3 c = through(far * 2.7 + .20) * vec3(1., .84, .80) * lit * lit * lit * (.22 + 2.1 * wisps) * 1.7 * exp(-far * 2.9); c += through(1.2 + far) * wisps * .05 * exp(-far * 2.);
  c += vec3(.0045, .0075, .0150) * (.15 + wisps * 1.8) * smoothstep(1.4, .2, far); // un bleu de nuit au loin, contre la braise
  c += through(.02) * exp(-far * far * 1500.) * 9. + through(.30) * exp(-far * 30.) * 1.4;
  return vec4(c * uPower, 1.); }`;
  // Le flou d'un objectif : un disque, plus dense au bord.
  const LENS = /* glsl */ `uniform sampler2D uNear; uniform float uBlur;
vec4 render(vec2 _) { vec2 u = gl_FragCoord.xy / uRes; vec4 s = vec4(0); float a = 0., total = 0.; for (int i = 0; i < 30; i++) { float r = sqrt((float(i) + .5) / 30.); vec4 v = texture(uNear, u + vec2(cos(a), sin(a) * uRes.x / uRes.y) * r * uBlur); float w = .6 + .6 * r + min(2., luma(v.rgb)) * 1.5; s += v * w; total += w; a += 2.39996; } return s / total; }`;
  const FILM = /* glsl */ `${LAID}
uniform sampler2D uCloud, uSoft, uDust, uHoles, uSmoke; uniform vec2 uCore; uniform float uBack, uRush, uBlur, uFlash, uWave, uClack, uStage, uWall, uRingOn; uniform vec4 uCam;
vec4 streak(sampler2D t, vec2 u, float amount) { if (amount < .001) return texture(t, u); vec4 s = vec4(0); float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; for (int i = 0; i < 12; i++) s += texture(t, u + (uCore - u) * (float(i) + a - 5.5) / 12. * amount); return s / 12.; }
vec4 render(vec2 p) {
  vec2 u = gl_FragCoord.xy / uRes; float far = length(p); vec4 c = vec4(0);
  if (uStage > .5) {
    vec4 hole = texture(uHoles, u) * uBack; c = vec4(texture(uSmoke, u).rgb * uWall, 1.) * (1. - hole.a) + vec4(hole.rgb, 0.);
    if (uBlur > 0.) c.rgb += streak(uDust, u, uRush * .7).rgb * (1. - hole.a * .7);
    if (uWall > .5) { vec4 b = streak(uCloud, u, uRush); c = b + c * (1. - b.a); }
    if (uBlur > 0.) { vec4 n = texture(uSoft, u); c = n + c * (1. - n.a); }
    float d = length((u - uCore) * vec2(uRes.x / uRes.y, 1.)); c.rgb += through(.15 + d * 1.9) * exp(-d * 1.5) * uFlash;
  }
  if (uRingOn > .5) { vec4 r = laid(p, u); c = r + c * (1. - r.a); }
  // L'anneau claque : une onde de lumière court sur la page.
  if (uClack > 0.) { float d = far - uWave; c.rgb += through(.5 + far * .10) * uClack * ((exp(-abs(d) * 22.) + smoothstep(-2.5, 0., d) * step(d, 0.) * .10) * .11 + exp(-abs(far - ${MID}) * 6.) * .45); }
  return vec4(sane(c.rgb), sane(c.a));
}`;

  Object.assign(E, { THROW, WALL, SMOKE, LENS, DUST, SPECK, rubble, motes, turned }); // pour la bannière
  function scene(p) {
    const boom = seg(p, BOOM, STOP), q = seg(p, BACK, SHUT), creep = 0.02 * seg(p, STOP, BACK), time = p < BACK ? 1 - (1 - boom) ** 1.25 + creep : 1.02 * (1 - q ** SPEED);
    const k = (0.80 * ease.out(seg(p, BOOM, 0.165)) + 0.20 * seg(p, 0.12, BACK)) * (1 - ease.both(seg(p, 0.52, 0.715))), orbit = seg(p, BOOM, 0.68), bang = seg(p, BOOM - 0.004, BOOM + 0.012);
    const shake = p < STOP ? boom * (1 - boom) * 4 : 0;
    return { time, k, yaw: k * (-0.62 + 1.42 * orbit), pitch: k * (0.34 - 0.52 * orbit), back: 1 + 0.72 * k, shake, power: p < BOOM ? 0.25 + 0.5 * seg(p, 0.02, BOOM) : (1 + 1.0 * (1 - seg(p, BOOM, 0.17)) ** 2) * (1 - 0.6 * seg(p, 0.74, SHUT)),
      flash: 3 * bang * (1 - seg(p, BOOM + 0.006, 0.112)) ** 2, rush: 0.22 * shake + 0.30 * seg(p, BACK + 0.08, SHUT) ** 2 * (p < SHUT ? 1 : 0), crack: seg(p, 0.012, BOOM) ** 1.7 * 2.6 };
  }

  I42.signature.add("eclats", { time: 3300, colour: "#ff7a35", span: 2.1, fine: 1.3, ground: "#020203", cover: "#ff7a35",
    make(G, kind) {
      if (kind === "cover") return E.banner(G);
      const full = kind === "arrive", body = ringOnce(), pieces = G.mesh(FLY, SKIN, () => body.arrays(), { solid: true });
      let table = null;
      if (!full) {
        const draw = G.shader(`${LAID}\nvec4 render(vec2 p) { vec4 c = laid(p, gl_FragCoord.xy / uRes); return vec4(sane(c.rgb), sane(c.a)); }`);
        let near = null, key = "";
        return Object.assign((s) => {
          body.ready(); table ??= E.sheet(G, body.table);
          const now = `${s.w} ${s.h}`; if (now !== key) { key = now; G.free(near); near = G.target(s.w, s.h); }
          pieces(s.base({ ...held(s), uTable: table, uOpen: 1, uBlow: 0, uForce: s.force, uPower: 1 }), near);
          draw(s.base({ ...held(s), uRing: near, uBox: [0, 0, 1, 1], uPower: 1 }));
          G.finish(FINISH);
        }, { ready: body.ready });
      }
      const big = close(), bigTable = E.sheet(G, big.table);
      let glass = null, sharp = null; const wallOf = () => glass;
      const build = work((function* () { glass = yield* wall(G.plan); sharp = { body: glass.body.arrays() }; yield; sharp.front = glass.front.arrays(); })()), ready = (ms) => body.ready(ms) && build(ms);
      const cells = G.mesh(THROW, WALL, () => sharp.body, { solid: true }), holes = G.mesh(THROW, HOLE, () => sharp.front, { solid: true }), huge = G.mesh(THROW, WALL, big.arrays, { solid: true }), dust = G.mesh(DUST, SPECK, motes);
      const smoke = G.shader(SMOKE), film = G.shader(FILM), blur = G.shader(LENS);
      let at = null, key = "", box = null, cellTable = null, frontTable = null;
      const run = (s) => {
        ready(); table ??= E.sheet(G, body.table);
        const now = `${s.w} ${s.h}`, { w, h, p } = s;
        if (now !== key) { key = now; for (const one of Object.values(at ?? {})) G.free(one); const q = (v) => Math.round(v * 0.7), r = Math.ceil(s.spot.r * 2.3), left = Math.round(s.spot.x) - r, low = Math.round(h - s.spot.y) - r; box = { left, low, side: 2 * r };
          at = { ring: G.target(q(w), q(h)), laid: G.target(2 * r, 2 * r), cloud: G.target(q(w), q(h)), fast: G.target(w >> 1, h >> 1), holes: G.target(q(w), q(h)), near: G.target(w / 3 | 0, h / 3 | 0), dust: G.target(q(w), q(h)), soft: G.target(w / 3 | 0, h / 3 | 0), smoke: G.target(w >> 2, h >> 2) }; }
        cellTable ??= E.sheet(G, wallOf().body.table); frontTable ??= E.sheet(G, wallOf().front.table);
        const c = scene(p), cloud = c.rush > 0.05 ? at.fast : at.cloud, focal = 1.45, x = s.spot.x + (w * 0.53 - s.spot.x) * c.k + Math.sin(p * 900) * c.shake * h * 0.012, y = h - s.spot.y + (h * 0.5 - h + s.spot.y) * c.k + Math.cos(p * 1100) * c.shake * h * 0.012;
        const cam = { uCam: [c.yaw, c.pitch, focal * c.back, focal], uShift: [x, y], uHigh: h, uTime: c.time, uLook: [c.yaw * 0.8, c.pitch * 0.8], uPower: c.power, uCrack: c.crack };
        const heart = turned(START, c), core = [(x + heart[0] * h * focal / (focal * c.back - heart[2])) / w, (y + heart[1] * h * focal / (focal * c.back - heart[2])) / h], stage = p < 0.93, wallOn = p < SHUT + 0.024, flying = p < SHUT, open = p >= BOOM;
        const half = (one) => ({ ...cam, uShift: [x * one.w / w, y * one.h / h], uHigh: one.h });
        if (stage) {
          if (wallOn) cells(s.base({ ...half(cloud), uFront: 0, uTable: cellTable, uHeart: heart }), cloud); // dans l'élan, tout est flou : une image plus petite suffit
          if (open && flying) { huge(s.base({ ...half(at.near), uFront: 0, uTable: bigTable, uHeart: heart }), at.near); blur(s.base({ uNear: at.near, uBlur: 0.0085 }), at.soft); dust(s.base(half(at.dust)), at.dust); }
          if (p > BACK) holes(s.base({ ...half(at.holes), uFront: 1, uTable: frontTable }), at.holes);
          if (wallOn) smoke(s.base({ uCloud: cloud, uCore: core, uCam: cam.uCam, uPower: open ? c.power * seg(c.time, 0, 0.15) : 0 }), at.smoke);
        }
        const ringOn = p > 0.60, shut = seg(p, SHUT, 0.925), open_ = p < SHUT ? 0 : shut >= 1 ? 1 : 1 - Math.exp(-7 * shut) * Math.cos(shut * 9) * (1 - shut);
        // Une fois refermé, l'anneau ne sort plus de sa place : une petite image suffit, au pixel près.
        const set = p >= SHUT, to = set ? at.laid : at.ring, spot = set ? [s.spot.x - box.left, h - s.spot.y - box.low, s.spot.r] : [s.spot.x * to.w / w, (h - s.spot.y) * to.h / h, s.spot.r * to.h / h];
        if (ringOn) pieces(s.base({ ...held(s), uSpot: spot, uTable: table, uOpen: open_, uBlow: Math.max(0, c.time), uForce: 1, uPower: 1 + 1.4 * (1 - seg(p, SHUT, 0.9)) * seg(p, 0.7, SHUT) }), to);
        film(s.base({ ...held(s), uRing: to, uBox: set ? [box.left / w, box.low / h, w / box.side, h / box.side] : [0, 0, 1, 1], uPower: open_, uCloud: cloud, uSoft: at.soft, uDust: at.dust, uHoles: at.holes, uSmoke: at.smoke, uCore: core, uRush: c.rush, uBlur: open && flying ? 1 : 0, uBack: p > BACK ? 1 : 0, uFlash: c.flash, uWave: 1 + 16 * ease.out(seg(p, SHUT, 0.93)), uClack: p < SHUT ? 0 : (1 - seg(p, SHUT, 0.92)) ** 2 * 1.6, uStage: stage ? 1 : 0, uWall: wallOn ? 1 : 0, uRingOn: ringOn ? 1 : 0, uCam: cam.uCam }));
        G.finish(FINISH);
      };
      return Object.assign(run, { ready });
    } });
})();
