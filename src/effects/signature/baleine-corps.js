// Baleine céleste : le corps. Une vraie baleine à bosse (profils, nageoires, queue) en maillage, courbée le long d'une épine de vingt-quatre vertèbres,
// puis rendue comme un dessin animé : aplats à bord net, trait d'encre, contre-jour, et une nuit étoilée dans la peau du dos.
(() => {
  const I42 = globalThis.I42, B = I42.signature.baleine, { V } = B, BONES = 24, TAIL = 1.02;

  // ---------- Les formes (longueur du corps : 1, du museau à la queue) ----------
  const top = B.curve([[0, -0.010], [0.012, 0.004], [0.05, 0.016], [0.12, 0.030], [0.17, 0.044], [0.20, 0.050], [0.28, 0.066], [0.38, 0.074], [0.50, 0.068], [0.62, 0.054], [0.75, 0.036], [0.88, 0.022], [1.02, 0.010]]);
  const low = B.curve([[0, -0.018], [0.012, -0.034], [0.05, -0.060], [0.12, -0.086], [0.20, -0.104], [0.29, -0.110], [0.40, -0.098], [0.52, -0.072], [0.64, -0.048], [0.76, -0.031], [0.88, -0.021], [1.02, -0.010]]);
  const wide = B.curve([[0, 0.006], [0.012, 0.022], [0.05, 0.042], [0.12, 0.062], [0.20, 0.078], [0.30, 0.088], [0.42, 0.080], [0.55, 0.060], [0.70, 0.037], [0.85, 0.018], [1.02, 0.007]]);

  // Une surface : point(i, j) sur une grille ; les normales viennent des voisins, tournées vers l'extérieur.
  function sheet(out, nu, nv, point, info) {
    const P = [], N = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(point(i / nu, j / nv));
    const at = (i, j) => P[i * (nv + 1) + (j + nv) % nv];
    let turn = 0;
    for (let i = 0; i <= nu; i++) {
      const mid = [0, 0, 0]; for (let j = 0; j < nv; j++) { const p = at(i, j); mid[0] += p[0] / nv; mid[1] += p[1] / nv; mid[2] += p[2] / nv; }
      for (let j = 0; j <= nv; j++) { const a = V.sub(at(Math.min(nu, i + 1), j), at(Math.max(0, i - 1), j)), b = V.sub(at(i, j + 1), at(i, j - 1)), n = V.unit(V.cross(a, b)); N.push(n); turn += V.dot(n, V.sub(at(i, j), mid)); }
    }
    const flip = turn < 0 ? -1 : 1, start = out.count;
    P.forEach((p, k) => { const i = Math.floor(k / (nv + 1)), j = k % (nv + 1); out.p.push(...p); out.n.push(...N[k].map((v) => v * flip)); out.q.push(...info(i / nu, j / nv, p)); });
    out.count += P.length;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = start + i * (nv + 1) + j, b = a + nv + 1; out.index.push(...(flip > 0 ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b])); }
  }
  // q : [sorte, a, b, racine]. Corps : a = place le long du corps, b = tour (0 le ventre, 1 le dos). Nageoires : a = le long, b = du bord d'attaque à l'arrière.
  let ready = null;
  function build() {
    if (ready) return ready;
    const out = { p: [], n: [], q: [], index: [], count: 0 };
    sheet(out, 110, 56, (u, v) => { const x = TAIL * (u < 0.12 ? u * u / 0.12 * 0.5 + u * 0.5 : u), a = v * Math.PI * 2, c = -Math.cos(a), s = Math.sin(a), t = top(x), l = low(x), m = (t * 0.45 + l * 0.55), y = c > 0 ? m + (t - m) * c : m - (l - m) * c, w = wide(x) * Math.sign(s) * Math.abs(s) ** (c > 0 ? 0.92 : 0.82); return [x, y, w]; },
      (u, v, p) => [0, p[0], v < 0.5 ? v * 2 : 2 - v * 2, p[0]]);
    // Une lame : bord avant, bord arrière et épaisseur le long de l'envergure ; place(le long, corde, épaisseur) la pose dans l'espace.
    const blade = (kind, n, front, back, thick, place, root) => sheet(out, n, 16, (u, v) => { const a = v * Math.PI * 2, c = 0.5 - 0.5 * Math.cos(a), h = Math.sin(a) * thick(u) * (1 - 0.55 * c); return place(u, front(u) + (back(u) - front(u)) * c, h); }, (u, v) => [kind, u, 0.5 - 0.5 * Math.cos(v * Math.PI * 2), root]);
    // Les longues nageoires, au bord bosselé.
    const lead = B.curve([[0, 0], [0.12, 0.002], [0.4, 0.030], [0.7, 0.078], [0.9, 0.124], [1, 0.160]]), trail = B.curve([[0, 0.066], [0.12, 0.074], [0.4, 0.104], [0.7, 0.136], [0.9, 0.158], [1, 0.166]]);
    const knob = (u) => 0.0048 * Math.abs(Math.sin(u * 28)) * Math.min(1, u * 6) * (1 - u * 0.4);
    for (const side of [1, -1]) blade(side > 0 ? 1 : 2, 46, (u) => lead(u) - knob(u), trail, (u) => 0.0125 * (1 - u) ** 0.6 + 0.0012, (u, c, h) => [0.245 + c, -0.052 + h, side * (0.070 + u * 0.315)], 0.27);
    // La queue : deux palmes en croissant, une entaille au milieu, un bord arrière qui ondule.
    const f1 = B.curve([[0, -0.050], [0.15, -0.030], [0.4, 0.014], [0.7, 0.066], [0.9, 0.108], [1, 0.140]]), f2 = B.curve([[0, 0.048], [0.08, 0.068], [0.25, 0.088], [0.5, 0.098], [0.8, 0.118], [1, 0.146]]);
    for (const side of [1, -1]) blade(3, 34, f1, (u) => f2(u) + 0.0035 * Math.sin(u * 34) * (1 - u), (u) => 0.0100 * (1 - u) ** 0.8 + 0.0010, (u, c, h) => [1.0 + c, h + 0.012 * u * u, side * u * 0.205], 1.0);
    // L'aileron, petit et crochu.
    blade(4, 14, B.curve([[0, 0], [0.5, 0.030], [1, 0.066]]), B.curve([[0, 0.092], [0.4, 0.066], [1, 0.072]]), (u) => 0.008 * (1 - u) + 0.0008, (u, c, h) => [0.625 + c, 0.046 + u * 0.040, h], 0.66);
    const n = out.count, twice = (a) => { const b = new Float32Array(a.length * 2); b.set(a); b.set(a, a.length); return b; }, hull = new Float32Array(n * 2).fill(1, n), index = new Uint32Array(out.index.length * 2);
    index.set(out.index); index.set(out.index.map((i) => i + n), out.index.length);
    return ready = { aP: [3, twice(out.p)], aN: [3, twice(out.n)], aQ: [4, twice(out.q)], aHull: [1, hull], index: [1, index] };
  }

  // ---------- L'épine ----------
  // path : par où elle passe ; d : où est son museau, en distance ; long : sa taille ; swim : la force du coup de queue.
  // Rend les vertèbres : la place, puis le haut (le roulis tourne autour du trajet ; à 0, le dos est du côté gauche de la marche).
  const buffer = new Float32Array(BONES * 8);
  B.spine = (path, d, long, { t = 0, swim = 1, beat = 1.6 } = {}) => {
    const P = [], up = [];
    for (let i = 0; i < BONES; i++) {
      const s = i / (BONES - 1) * TAIL, p = path.read(d - s * long), q = path.read(d - s * long + long * 0.02), r = path.read(d - s * long - long * 0.02), T = V.unit(V.sub(q, r)), side = V.unit(V.cross([0, 0, 1], T)), a = p[3] ?? 0;
      const U = V.add([0, 0, 0].map((_, k) => side[k] * Math.cos(a)), V.cross(T, side), Math.sin(a)), w = swim * long * (0.004 + 0.044 * s * s) * Math.sin(t * beat - s * 4.2);
      P.push(V.add(p, U, w)); up.push(U);
    }
    for (let i = 0; i < BONES; i++) { buffer.set(P[i], i * 8); buffer.set(up[i], i * 8 + 4); }
    return buffer.slice();
  };

  // ---------- Le dessin ----------
  const VERT = `in vec3 aP, aN; in vec4 aQ; in float aHull; uniform vec4 uBone[${BONES * 2}], uView; uniform vec4 uFin; uniform float uLong, uEye, uInk, uT, uFluke;
out vec3 vN, vP, vL; out vec4 vQ; flat out float vHull;
void main() { vec3 p = aP, n = aN; float kind = aQ.x;
  if (kind > .5 && kind < 2.5) { float side = kind < 1.5 ? 1. : -1., lift = (kind < 1.5 ? uFin.x : uFin.y), sweep = kind < 1.5 ? uFin.z : uFin.w; vec3 o = vec3(.265, -.052, side * .070); p -= o; p.z *= side; n.z *= side;
    float a = sweep, c = cos(a), s = sin(a); p.xz = vec2(c * p.x + s * p.z, c * p.z - s * p.x); n.xz = vec2(c * n.x + s * n.z, c * n.z - s * n.x);
    a = lift * (.55 + .75 * aQ.y); c = cos(a); s = sin(a); p.yz = vec2(c * p.y + s * p.z, c * p.z - s * p.y); n.yz = vec2(c * n.y + s * n.z, c * n.z - s * n.y); p.z *= side; n.z *= side; p += o; }
  if (kind > 2.5 && kind < 3.5) { float a = uFluke * (1. + .5 * aQ.y), c = cos(a), s = sin(a); vec2 q = vec2(p.x - 1., p.y); p.xy = vec2(1. + c * q.x - s * q.y, s * q.x + c * q.y); n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y); }
  float at = clamp(aQ.w / ${TAIL}, 0., 1.) * ${BONES - 1}., i = min(floor(at), ${BONES - 2}.), f = at - i; int k = int(i) * 2;
  // Entre deux vertèbres, une courbe et pas un segment.
  int a0 = max(k - 2, 0), a3 = min(k + 4, ${BONES * 2 - 2}); vec3 P0 = uBone[a0].xyz, P1 = uBone[k].xyz, P2 = uBone[k + 2].xyz, P3 = uBone[a3].xyz; float f2 = f * f, f3 = f2 * f;
  vec3 b = .5 * (2. * P1 + (P2 - P0) * f + (2. * P0 - 5. * P1 + 4. * P2 - P3) * f2 + (3. * P1 - P0 - 3. * P2 + P3) * f3), T = -normalize((P2 - P0) + (4. * P0 - 10. * P1 + 8. * P2 - 2. * P3) * f + (9. * P1 - 3. * P0 - 9. * P2 + 3. * P3) * f2);
  vec3 U = normalize(mix(uBone[k + 1].xyz, uBone[k + 3].xyz, f)); U = normalize(U - T * dot(U, T)); vec3 S = cross(T, U);
  vec3 w = b + (U * p.y + S * p.z - T * (p.x - aQ.w)) * uLong; vN = normalize(U * n.y + S * n.z - T * n.x); vL = vec3(dot(vN, T), dot(vN, U), dot(vN, S));
  float deep = (uEye - w.z) / uEye; vHull = aHull; if (aHull > .5) w += vN * uInk * max(deep, .12) * (kind > .5 ? .8 : 1.);
  vP = w; vQ = aQ; deep = max((uEye - w.z) / uEye, .06); vec2 c_ = (w.xy / deep - uView.xy) / uView.zw * 2. - 1.; gl_Position = vec4(c_ * deep, clamp(.5 - w.z / uEye * .4, -.99, .99) * deep, deep); }`;

  // La peau. uSun : d'où vient la lumière (et sa force) ; uStar : la grosseur des étoiles ; uGlow : combien elles brillent.
  const FRAG = () => /* glsl */ `${B.PAINT}
in vec3 vN, vP, vL; in vec4 vQ; flat in float vHull; uniform vec4 uSun; uniform float uStar, uGlow, uBack; uniform sampler2D uSkin; out vec4 o;
float seg_(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
void main() {
  if (vHull > .5) { if (!gl_FrontFacing) discard; o = vec4(pose(mix(dye(hex(0x0c0a30), .8), hex(0xffb37a), uBack * smoothstep(.1, .8, dot(normalize(vN.xy + 1e-4), uSun.xy)))), 1.); return; }
  vec3 n = normalize(vN); if (n.z < 0.) n.z = -n.z * .3; float kind = vQ.x, u = vQ.y, b = vQ.z; bool body = kind < .5;
  vec4 skin = texture(uSkin, vec2(u / 1.05, b)); float grain = skin.w, key = dot(n, normalize(uSun.xyz)) + (grain - .5) * .10, up = vL.y;
  // Où finit la nuit du dos, où commence le ventre : une frange irrégulière, tirée vers l'arrière.
  float edge = body ? mix(.50, .24, smoothstep(.30, .72, u)) - .16 * smoothstep(.12, .0, u) + (skin.z - .5) * .20 : .5;
  float pale = body ? cut(b, edge, .012) * smoothstep(.98, .86, u) : kind < 2.5 ? cut(.0, -up + (noise(vec2(u * 12., b * 5.)) - .5) * .9 + .10, .03) : kind < 3.5 ? cut(.0, -up - .1 + (noise(vec2(u * 9., b * 6.)) - .5) * 1.1 * smoothstep(.0, .3, b), .03) : 0.;
  // Le dos : trois bleus à bord net, et des voiles de nébuleuse.
  vec3 c = mix(hex(0x15164a), hex(0x223a92), cut(.16, key, .02)); c = mix(c, hex(0x3b74cf), cut(.60, key, .018));
  float neb = skin.x, veil = skin.y;
  if (body || kind > 2.5) { c = mix(c, mix(c, hex(0x2fb6c9), .62), cut(.60, neb, .012)); c = mix(c, mix(c, hex(0x7ff0e0), .5), cut(.68, neb, .010)); c = mix(c, mix(c, hex(0xb14fc4), .60), cut(.635, veil, .012)); c = mix(c, mix(c, hex(0xff8fb8), .55), cut(.72, veil, .012)); }
  c = dye(c, .94);
  // Le ventre : crème et lilas, rayé de sillons.
  vec3 v = mix(hex(0x5a57ae), hex(0xb3a6e2), cut(-.05, key + .12, .02)); v = mix(v, hex(0xfff1e6), cut(.34, key, .018)); v = mix(v, dye(v, .5), 1.);
  if (body) { float line = abs(fract(b * 17. + .12 * sin(u * 30.)) - .5) * 2., w = .30 * smoothstep(.02, .10, u) * smoothstep(.60, .40, u) * (.7 + .5 * noise(vec2(u * 40., floor(b * 17.)))); v = mix(v, dye(hex(0x3d3787), .7), smoothstep(w, w * .45, line) * step(.02, w)); }
  c = mix(c, v, pale);
  if (body) c = mix(c, dye(hex(0x100f3c), .8), smoothstep(.016, .006, abs(b - edge)) * .55 * smoothstep(.98, .86, u));
  // Des balanes, des cicatrices : de petites taches claires sur le museau et les nageoires.
  { vec2 g = body ? vec2(u * 90., b * 26.) : vec2(u * 40., b * 9.), id = floor(g), d = fract(g) - .25 - .5 * hash2(id); float on = step(body ? .80 : .74, hash(id + 3.)) * (body ? smoothstep(.17, .03, u) + .4 * smoothstep(.0, .06, abs(b - edge) < .07 ? 1. : 0.) : smoothstep(.35, .0, b)); c = mix(c, mix(hex(0xd9d4ff), hex(0xfff6e2), step(.3, key)), step(length(d), .10 + .14 * hash(id + 8.)) * step(.5, on)); }
  // Les étoiles, et une constellation d'or le long du flanc.
  float night = (1. - pale); vec3 gold = mix(hex(0xffe2a1), vec3(1), .15); float shine = 0.;
  if (body) { float ring = .28;
    for (int i = 0; i < 2; i++) { vec2 m = i == 0 ? vec2(58., 58. * ring) : vec2(24., 24. * ring), g = vec2(u, b) * m / mix(1., uStar, .55), id = floor(g), d = (fract(g) - .2 - .6 * hash2(id + float(i) * 17.)); float r = hash(id + 5. + float(i)), size = (i == 0 ? .10 : .12) * (.5 + r) * uStar, tw = .55 + .45 * sin(uT * (1.4 + 2. * r) + r * 40.);
      float s = smoothstep(size, size * .6, length(d)); if (i == 1) s = max(s, spark(d, min(size * 2.6, .32))); s *= step(i == 0 ? .50 : .80, hash(id + 9.)) * tw; c = mix(c, mix(gold, hex(0xd8fbff), r), s * night); shine += s * night; }
    const vec2 K[12] = vec2[12](vec2(.23, .80), vec2(.30, .66), vec2(.37, .74), vec2(.44, .58), vec2(.51, .70), vec2(.585, .60), vec2(.66, .72), vec2(.74, .62), vec2(.41, .92), vec2(.48, .88), vec2(.33, .50), vec2(.55, .44)); const ivec2 J[11] = ivec2[11](ivec2(0, 1), ivec2(1, 2), ivec2(2, 3), ivec2(3, 4), ivec2(4, 5), ivec2(5, 6), ivec2(6, 7), ivec2(2, 8), ivec2(8, 9), ivec2(1, 10), ivec2(3, 11));
    vec2 q = vec2(u, b * ring), sc = vec2(1, ring); float l = 9., s = 9.; for (int i = 0; i < 11; i++) l = min(l, seg_(q, K[J[i].x] * sc, K[J[i].y] * sc)); for (int i = 0; i < 12; i++) { float r = (.0042 + .0028 * hash(float(i))) * mix(1., uStar, .7); s = min(s, length(q - K[i] * sc) / r); shine += spark(q - K[i] * sc, r * 3.4) * night * .8; c = mix(c, vec3(1), min(1., spark(q - K[i] * sc, r * 3.4)) * night); }
    float th = .0011 * mix(1., uStar, .6); c = mix(c, gold, smoothstep(th * 1.5, th * .5, l) * night * .75); c = mix(c, hex(0xfffdf0), smoothstep(1.1, .8, s) * night); shine += smoothstep(1.2, .6, s) * night; }
  // La gueule et l'œil.
  if (body) { float mouth = mix(.50, .335, smoothstep(.0, .175, u)) + .035 * sin(u * 26.), m = abs(b - mouth); c = mix(c, hex(0x0b0930), smoothstep(1., .5, m / (.003 + .013 * smoothstep(.185, .10, u))) * step(u, .183) * smoothstep(.0, .01, u));
    vec2 e = (vec2(u, b) - vec2(.196, .415)) * vec2(1., .30) / .0088; float r = length(e * vec2(.80, 1.15)); c = mix(c, dye(hex(0x2b2f86), .8), step(r, 2.5) * step(2.05, r) * step(.2, e.y)); c = mix(c, hex(0x080622), smoothstep(1.55, 1.40, r)); c = mix(c, mix(hex(0xffc76b), hex(0xff8f6a), smoothstep(-.6, .7, e.y)), smoothstep(1.12, 1.0, r) * step(.70, r)); c = mix(c, vec3(1), smoothstep(.42, .30, length(e - vec2(-.35, .42)))); c = mix(c, hex(0x080622), step(.72, e.y) * step(r, 1.6)); }
  if (!body) c = mix(c, c * .72, smoothstep(.35, .0, abs(fract(b * 5. + u * .6) - .5) - .06) * .30 * step(kind, 3.5)); // les os des nageoires
  // Le contre-jour : un liseré net, du côté du soleil ; et un reflet froid de l'autre.
  float rim = 1. - n.z, side = dot(normalize(n.xy + 1e-4), normalize(uSun.xy)); c = mix(c, mix(hex(0xff8a63), hex(0xffe6b4), cut(.78, rim, .03)), cut(.60 - .20 * uBack, rim * smoothstep(-.1, .55, side) * (body ? 1. : smoothstep(.16, .03, b) * 1.3), .025) * uSun.w);
  c = mix(c, dye(hex(0x59c9e6), .9), cut(.66, rim * smoothstep(.05, .7, -side) * (body ? 1. : .0), .03) * .75);
  o = vec4(pose(c) + pose(gold) * min(shine, 1.) * uGlow, 1.);
}`;
  // Les voiles de la peau et sa frange, calculés une fois : ils ne bougent jamais.
  const SKIN = `out vec4 o; void main() { vec2 q = gl_FragCoord.xy / uRes * vec2(1.05, 1.); float u = q.x, b = q.y; vec2 s = vec2(u * 7., b * 2.6); float z = .62 * noise(vec2(u * 34., 3.)) + .38 * noise(vec2(u * 90. + b * 30., b * 3.)); o = vec4(fbm(s + 3.), fbm(s * vec2(1.7, 2.3) + 11.), z, noise(vec2(u * 60., b * 14.))); }`;
  B.body = (G) => {
    const paint = G.raw(SKIN), draw = G.mesh(VERT, FRAG(), build, { solid: true }); let skin = null;
    return (uniforms, to) => { if (!skin) { skin = G.target(1024, 256); paint({}, skin); } draw({ uSkin: skin, ...uniforms }, to); };
  };
})();
