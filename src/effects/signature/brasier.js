// Signature « Blaze » : un vrai feu. L'air, la chaleur et le combustible sont simulés sur une grille (fluide incompressible, tourbillons,
// refroidissement), puis coloriés comme un corps chaud. La page brûle : un bord de braise la ronge et le feu vit dessus.
(() => {
  const I42 = globalThis.I42;
  const { seg, mix, ease, clamp } = I42.signature.tools;
  // Ce qui brûle, partagé par la simulation et l'image : le bord d'un trou qui grandit depuis la photo, ou l'anneau autour d'elle.
  const SHARED = /* glsl */ `
uniform float uHole, uFull, uForce, uDt, uKeep;
// Distance au bord brûlé, en rayons de photo : négative là où la page est déjà dégagée.
float burn(vec2 p) {
  float big = min(1., uHole * .22), far = length(p);
  float torn = (fbm(p * .55 + 3.) - .5) * 5.2 + (fbm(p * 2.3) - .5) * 1.5 + (noise(p * 14.) - .5) * .16;
  return far - uHole + torn * big;
}`;
  // Champ : rg = vitesse (rayons par seconde), b = chaleur, a = fumée.
  const MOVE = /* glsl */ `${SHARED}
uniform sampler2D uField, uCurl; uniform vec2 uCell; uniform float uUnit; out vec4 o;
vec4 read(vec2 u) { return texture(uField, u); }
void main() {
  vec2 u = gl_FragCoord.xy / uRes, p = (gl_FragCoord.xy - uSpot.xy) / uSpot.z;
  vec2 v = read(u).xy, back = u - v * uDt * uUnit * uCell;
  // Transport en deux temps (MacCormack) : les volutes restent nettes au lieu de se diluer.
  vec4 a = read(back), again = read(back + a.xy * uDt * uUnit * uCell), here = read(u);
  vec4 c = a + .5 * (here - again);
  vec4 l = read(back + vec2(uCell.x, 0)), r = read(back - vec2(uCell.x, 0)), t = read(back + vec2(0, uCell.y)), d = read(back - vec2(0, uCell.y));
  c = clamp(c, min(a, min(min(l, r), min(t, d))), max(a, max(max(l, r), max(t, d))));
  vec2 k = vec2(abs(texture(uCurl, u + vec2(0, uCell.y)).x) - abs(texture(uCurl, u - vec2(0, uCell.y)).x), abs(texture(uCurl, u - vec2(uCell.x, 0)).x) - abs(texture(uCurl, u + vec2(uCell.x, 0)).x));
  float w = texture(uCurl, u).x;
  c.xy += k / (length(k) + 1e-3) * w * uDt * mix(.30, .34, uFull) * clamp(length(k), 0., 1.);
  float heat = c.b;
  c.y += heat * uDt * mix(11., 34., uFull);
  // De l'air agité à deux tailles : les langues de feu se tordent et se séparent au lieu de monter en colonne.
  vec2 q = p * mix(3.4, 1.1, uFull) - vec2(0, uT * mix(1.6, 3., uFull));
  vec2 gust = vec2(noise(vec3(q, uT * 1.7)), noise(vec3(q + 31., uT * 1.7))) - .5 + .8 * (vec2(noise(vec3(q * 2.7, uT * 3.)), noise(vec3(q * 2.7 + 17., uT * 3.))) - .5);
  c.xy += gust * uDt * mix(26., 60., uFull) * smoothstep(0., .25, heat);
  c.xy *= exp(-uDt * mix(2.6, 1.3, uFull));
  // Le feu se refroidit d'autant plus vite qu'il est déjà tiède : les pointes des flammes se coupent net.
  c.b = max(0., heat - uDt * (uKeep + 1.1 * (1. - smoothstep(0., .6, heat))));
  c.a = max(c.a * exp(-uDt * 1.5), smoothstep(.02, .3, heat) * .35);
  float source;
  if (uFull > .5) {
    float b = burn(p);
    source = smoothstep(-.16, .0, b) * smoothstep(.34, .10, b) * mix(.40, .86, smoothstep(.3, .65, noise(vec3(p * 1.1, uT * 2.)))) * uForce;
    float ring = length(p) - 1.03; source = max(source, exp(-ring * ring * 260.) * step(1.2, uHole) * (.5 + .5 * noise(vec3(p * 3., uT * 2.))));
  } else {
    float far = length(p), a0 = atan(p.y, p.x);
    float lick = smoothstep(.30, .64, noise(vec3(cos(a0) * 5., sin(a0) * 5., uT * 2.1)) * .6 + noise(vec3(cos(a0) * 11., sin(a0) * 11., uT * 4. + 5.)) * .4);
    source = exp(-pow((far - 1.04) / .066, 2.)) * (.40 + .62 * lick) * uForce;
  }
  // Les flammes contournent la photo au lieu de la traverser.
  float from = length(p), in_ = smoothstep(1., .88, from) * step(1.2, uHole + 9. * (1. - uFull)); vec2 out_ = p / max(from, .01);
  c.xy -= out_ * min(0., dot(c.xy, out_)) * smoothstep(1.08, .98, from) * step(1.2, uHole + 9. * (1. - uFull)); c.xy *= 1. - in_ * .5; c.b *= 1. - in_ * min(1., uDt * 14.);
  c.b = max(c.b, source);
  vec2 side = min(u, 1. - u) * uRes; c *= smoothstep(0., 3., min(side.x, side.y)); // rien n'entre par les bords
  o = c;
}`;
  const CURL = `uniform sampler2D uField; uniform vec2 uCell; out vec4 o; void main() { vec2 u = gl_FragCoord.xy / uRes;
    o = vec4(texture(uField, u + vec2(uCell.x, 0)).y - texture(uField, u - vec2(uCell.x, 0)).y - texture(uField, u + vec2(0, uCell.y)).x + texture(uField, u - vec2(0, uCell.y)).x, 0, 0, 1); }`;
  const SPREAD = `uniform sampler2D uField; uniform vec2 uCell; out vec4 o; void main() { vec2 u = gl_FragCoord.xy / uRes;
    o = vec4(.5 * (texture(uField, u + vec2(uCell.x, 0)).x - texture(uField, u - vec2(uCell.x, 0)).x + texture(uField, u + vec2(0, uCell.y)).y - texture(uField, u - vec2(0, uCell.y)).y), 0, 0, 1); }`;
  const PRESS = `uniform sampler2D uPush, uSpread; uniform vec2 uCell; out vec4 o; void main() { vec2 u = gl_FragCoord.xy / uRes;
    o = vec4((texture(uPush, u + vec2(uCell.x, 0)).x + texture(uPush, u - vec2(uCell.x, 0)).x + texture(uPush, u + vec2(0, uCell.y)).x + texture(uPush, u - vec2(0, uCell.y)).x - texture(uSpread, u).x) * .25, 0, 0, 1); }`;
  const SOLVE = `uniform sampler2D uField, uPush; uniform vec2 uCell; out vec4 o; void main() { vec2 u = gl_FragCoord.xy / uRes; vec4 c = texture(uField, u);
    c.xy -= .5 * vec2(texture(uPush, u + vec2(uCell.x, 0)).x - texture(uPush, u - vec2(uCell.x, 0)).x, texture(uPush, u + vec2(0, uCell.y)).x - texture(uPush, u - vec2(0, uCell.y)).x); o = c; }`;
  const LOOK = /* glsl */ `${SHARED}
uniform sampler2D uField; uniform float uSparks;
vec3 fire(float x) { // rouge sombre, orange, jaune, presque blanc
  x = max(x, 0.);
  return vec3(2.7, 1.5, .85) * vec3(pow(x, 1.55), pow(x, 3.3), pow(x, 7.));
}
vec4 render(vec2 p) {
  vec2 u = gl_FragCoord.xy / uRes, cell = 1. / vec2(textureSize(uField, 0));
  vec4 f = texture(uField, u);
  // Un détail plus fin que la grille, porté par la pente de la chaleur.
  vec2 g = vec2(texture(uField, u + vec2(cell.x, 0)).b - texture(uField, u - vec2(cell.x, 0)).b, texture(uField, u + vec2(0, cell.y)).b - texture(uField, u - vec2(0, cell.y)).b);
  float fine = noise(vec3(p * vec2(9., 5.) - vec2(0, uT * 7.), uT * 1.4)) * .6 + noise(vec3(p * vec2(21., 12.) - vec2(0, uT * 11.), uT * 2.)) * .4;
  float heat = max(0., f.b + (fine - .5) * min(length(g), .3) * 1.7), far = length(p);
  heat = heat / (1. + pow(heat * .95, 6.) * .25);
  vec3 c = tinted(fire(heat), .9);
  float cover = clamp(f.a * .55 + smoothstep(.1, .8, heat) * .5, 0., .85);
  vec3 bed = vec3(0); float shut = 0.;
  if (uFull > .5) {
    // Ce qui reste à brûler : du charbon craquelé, rouge près du bord, noir plus loin.
    float b = burn(p);
    shut = smoothstep(-.012, .012, b);
    vec2 q = p * 2.2 + (vec2(noise(p * 1.3), noise(p * 1.3 + 9.)) - .5) * 1.6; vec2 id = floor(q), w = fract(q); float near = 9., next = 9.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o_ = vec2(x, y); float d = length(o_ + hash2(id + o_) - w); if (d < near) { next = near; near = d; } else next = min(next, d); }
    float crack = smoothstep(.13, .0, next - near), glow = exp(-max(b, 0.) * .8), pulse = .55 + .75 * noise(vec3(p * 1.7, uT * 1.6));
    float ash = fbm(p * 7.);
    bed = vec3(.0065, .0052, .0046) * (.3 + ash * 1.2) + tinted(vec3(2.6, .42, .05) * (crack * glow * 1.5 + pow(glow, 5.) * ash * 2.2) * pulse, .9);
    bed += tinted(vec3(3.6, 1.35, .28), .9) * exp(-abs(b) * 26.) * (.7 + pulse);
  } else {
    // Le bord de la photo rougeoie comme une braise.
    float rim = exp(-pow((far - 1.012) / .017, 2.)), ember = .35 + 1.1 * noise(vec3(p * 9., uT * .9));
    c += tinted(vec3(2.4, .55, .08), .9) * rim * ember; cover = max(cover, rim * .9);
    c *= 1. - smoothstep(1., .72, far) * .55;
  }
  // Des étincelles, chacune sur sa propre trajectoire.
  for (int i = 0; i < 26; i++) {
    if (float(i) >= uSparks) break;
    float n = float(i), pace = .45 + .5 * hash(n + 3.), life = uT * pace + hash(n), turn = floor(life), k = fract(life);
    float seed = n * 7.3 + turn * 3.1, a = hash(seed) * TAU;
    vec2 from = vec2(cos(a), sin(a)) * (uFull > .5 ? max(1., uHole) : 1.02);
    float up = uFull > .5 ? 7. : 1.15;
    vec2 at = from + vec2(sin(k * 9. + seed) * .10 + (hash(seed + 5.) - .5) * .7 * k, k * (.35 + hash(seed + 1.)) * up * (1. - k * .3));
    float d = length((p - at) * vec2(1., .55)), size = (.007 + .010 * hash(seed + 2.)) * (uFull > .5 ? 3.4 : 1.) * (1. - k);
    c += tinted(vec3(3.2, 1.1, .2), .9) * size * size / (d * d + size * size * .25) * smoothstep(0., .08, k) * (1. - k) * step(d, size * 14.) * .7;
  }
  // La fumée ombre un peu le fond, la lumière s'y ajoute.
  vec3 light = mix(bed * shut * (1. - f.a * .3) + c, vec3(0), 0.);
  return vec4(light, max(shut, cover));
}`;

  I42.signature.add("brasier", {
    time: 1600, colour: "#f26a1b", span: 2, ground: "#050302", warm: 2,
    make(G, kind) {
      const { gl } = G, full = kind === "arrive";
      const move = G.raw(MOVE), curl = G.raw(CURL), spread = G.raw(SPREAD), press = G.raw(PRESS), solve = G.raw(SOLVE), look = G.shader(LOOK);
      let a, b, w, d, p, q, size = "";
      function grid(s) {
        if (full && a) return; // l'arrivée garde sa grille, même si la netteté change
        const k = Math.min(1, (full ? 560 : 240) / Math.max(s.w, s.h)), gw = Math.round(s.w * k), gh = Math.round(s.h * k);
        if (size === `${gw} ${gh}`) return;
        size = `${gw} ${gh}`;
        [a, b, w, d, p, q].forEach(G.free);
        [a, b, w, d, p, q] = Array.from({ length: 6 }, () => G.target(gw, gh, { wrap: gl.CLAMP_TO_EDGE }));
      }
      function tick(s, dt, extra) {
        const k = a.w / s.w, cell = [1 / a.w, 1 / a.h], unit = s.spot.r * k;
        const base = { ...s.base(extra), uSpot: [s.spot.x * k, (s.h - s.spot.y) * k, unit] };
        curl({ uField: a, uCell: cell }, w);
        move({ ...base, uField: a, uCurl: w, uCell: cell, uUnit: unit, uDt: dt }, b); [a, b] = [b, a];
        spread({ uField: a, uCell: cell }, d);
        for (let i = 0; i < (full ? 14 : 18); i++) { press({ uPush: p, uSpread: d, uCell: cell }, q); [p, q] = [q, p]; }
        solve({ uField: a, uPush: p, uCell: cell }, b); [a, b] = [b, a];
      }
      return (s) => {
        grid(s);
        const far = s.far / s.spot.r, hole = full ? mix(0, far * 1.5, seg(s.p, 0.08, 0.95) ** 2.1) + 1.25 * ease.out(seg(s.p, 0.08, 0.3)) : 0;
        const extra = { uHole: hole, uFull: full ? 1 : 0, uForce: full ? 1 - seg(s.p, 0.86, 0.94) : s.force, uKeep: full ? 1.35 : 1.15 };
        const dt = clamp(s.dt, 0.004, 0.033), n = dt > 0.02 ? 2 : 1;
        for (let i = 0; i < n; i++) tick(s, dt / n, extra);
        look(s.base({ ...extra, uField: a, uSparks: full ? 26 * (1 - seg(s.p, 0.85, 1)) : 12 }));
        G.finish({ bloom: full ? 0.38 : 0.34, gain: 0.95 });
      };
    },
  });
})();
