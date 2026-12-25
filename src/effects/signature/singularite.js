// Signature « Singularity » : un trou noir. Chaque rayon de lumière est courbé pas à pas par la gravité (géodésiques de Schwarzschild) :
// l'arc au-dessus de l'ombre, l'anneau de photons et les étoiles déformées sortent du calcul, rien n'est dessiné à la main.
(() => {
  const I42 = globalThis.I42;
  const { clamp, seg, mix, ease } = I42.signature.tools;
  // L'unité est le rayon du trou ; son ombre vue de loin fait 2,598 rayons : c'est le bord de la photo.
  const CODE = /* glsl */ `
uniform float uTilt, uRoll, uOuter, uSpace, uWave, uHeat, uEdge;
const float SHADOW = 2.52, INNER = 2.75;
vec3 heat(float x) { return mix(mix(vec3(.62, .07, .012), vec3(1.6, .42, .07), smoothstep(0., .45, x)), vec3(2.6, 1.75, 1.05), smoothstep(.4, 1.05, x)); }
// Le gaz : des filets étirés par la rotation, plus rapide près du trou. Deux copies décalées se relaient pour ne jamais s'enrouler à l'infini.
float gas(vec3 x, float r) {
  float w = 1.9 * pow(r, -1.5), k = 0.;
  for (int i = 0; i < 2; i++) {
    float life = fract(uT * .055 + float(i) * .5), a = -w * (life * 18. - 9.);
    vec2 q = rot(a) * x.xz / r;
    float big = fbm(vec3(q * 1.6 + float(i) * 9.3, r * 1.5)), thin = noise(vec3(q * 3.4 + float(i) * 4.7, r * 9.5)), fine = noise(vec3(q * 9. + 3.1, r * 26.));
    k += (smoothstep(.28, .72, big) * .95 + thin * .52 + fine * .2) * (1. - abs(life * 2. - 1.));
  }
  return k;
}
vec3 sky(vec3 d) {
  vec3 c = vec3(0);
  for (int i = 0; i < 3; i++) {
    float size = 38. + float(i) * 44.; vec3 g = d * size, id = floor(g), h = hash3(id + float(i) * 17.);
    float far = length(fract(g) - .5 - (h - .5) * .6), big = h.x * h.x * h.x;
    c += mix(vec3(1., .72, .5), vec3(.62, .78, 1.), h.y) * step(.86, h.z) * (.1 + big * 5.) * smoothstep(.13 + big * .1, 0., far);
  }
  float cloud = fbm(d * 2.3 + 4.), dust = fbm(d * 5.1 + 1.);
  c += (vec3(.05, .10, .22) * smoothstep(.42, .85, cloud) + vec3(.20, .07, .05) * smoothstep(.5, .9, dust) * cloud) * .55;
  return c;
}
vec4 render(vec2 p) {
  vec2 b = rot(uRoll) * p * SHADOW; float side = length(b);
  mat2 lean = rot(uTilt);
  vec3 x = vec3(b, -16.), v = vec3(0, 0, 1);
  // Le point de départ avance jusqu'au bord utile : les rayons lointains ne coûtent presque rien.
  float edge = uOuter + 3., depth = sqrt(max(0., edge * edge - side * side));
  x.z = -depth;
  x.yz = lean * x.yz; v.yz = lean * v.yz;
  float h2 = dot(cross(x, v), cross(x, v)), through = 1., jitter = .6 + .8 * hash(gl_FragCoord.xy + fract(uT) * 61.);
  vec3 light = vec3(0); bool fell = false;
  for (int i = 0; i < 150 && side < edge; i++) {
    float r = length(x);
    if (r < 1.02) { fell = true; break; }
    if (r > edge && dot(x, v) > 0.) break;
    float flat_ = length(x.xz), thick = .035 * flat_ + .02;
    float go = min(.14 * r, max(.032 * r, abs(x.y) * .42)) * (i == 0 ? jitter : 1.);
    if (abs(x.y) < thick * 3. && flat_ > INNER && flat_ < uOuter) {
      float t = (flat_ - INNER) / (uOuter - INNER);
      float body = exp(-x.y * x.y / (thick * thick)) * smoothstep(0., .035, t) * pow(1. - t, 1.35);
      if (body > .004) {
        vec3 along = normalize(vec3(x.z, 0, -x.x));
        // Le gaz qui vient vers toi est plus clair et plus chaud, celui qui s'éloigne s'éteint.
        float g = sqrt(1. - 1. / flat_) / (1. + .5 * pow(INNER / flat_, .5) * dot(along, normalize(v)));
        float k = gas(x, flat_), hot = pow(INNER / flat_, .82) * g;
        float d = body * max(0., k * 2.1 - .86 + .5 * (1. - t));
        light += through * heat(hot * .98 - .26 + k * .2) * d * g * g * go * uHeat * (2.5 / (.35 + flat_ * .22));
        through *= exp(-d * go * 2.9);
      }
    }
    v += -1.5 * h2 * x / pow(r, 5.) * go;
    x += v * go;
  }
  // Au ras de l'anneau, un rayon tourne des dizaines de fois : le calcul n'y donne que du grain, l'anneau est posé juste après.
  light = tinted(light * smoothstep(.04, .17, abs(side - 2.598)), .92);
  // L'anneau de photons : la lumière qui a presque fait le tour.
  float ring = abs(side - 2.62);
  light += tinted(vec3(2.4, 1.5, .8), .9) * exp(-ring * ring * 700.) * .55 * through * uHeat;
  float cover = 1. - through;
  if (uSpace > 0.) {
    // La page se découvre derrière une onde qui part du trou.
    vec2 q = p * uSpot.z; float far = length(q); vec2 way = q / max(far, 1.);
    float rough = (noise(vec3(way * 2.6, uT * .8)) - .5 + (noise(vec3(way * 7., uT * 1.1)) - .5) * .3) * 120. * smoothstep(0., 260., uWave);
    float gone = uWave - far + rough, open_ = smoothstep(-1., 1., gone / 3.);
    // La part de courbure que le calcul n'a pas parcourue, puis la perspective : les étoiles glissent quand le trou passe devant.
    float reach = max(edge, side), rest = 2. / side - side * depth * (1. / (reach * reach * reach) + 2. / (side * side * reach));
    v -= vec3(b.x, lean * vec2(b.y, 0)) / side * rest;
    v += vec3((gl_FragCoord.x - uRes.x * .5) / uRes.y, lean * vec2(gl_FragCoord.y / uRes.y - .5, 0)) * 1.1;
    vec3 space = fell ? vec3(0) : tinted(sky(normalize(v)), .5);
    float shade = (1. - open_) * uSpace;
    light += through * space * shade; cover = max(cover, shade);
    // Le front : un fil de lumière, puis des filets de gaz tirés vers l'extérieur.
    float ahead = max(0., -gone), streak = pow(noise(vec3(way * 34., far * .006 - uT * 1.3)), 2.) * 1.6 + pow(noise(vec3(way * 90., far * .012 - uT * 2.1)), 3.) * 1.8;
    float line = exp(-gone * gone * .06) * 1.7 + exp(-abs(gone) * .07) * .5 + step(gone, 0.) * exp(-ahead * .013) * streak * .55;
    light += tinted(mix(vec3(1.6, .5, .12), vec3(2.2, 1.5, .85), exp(-abs(gone) * .05)), .92) * line * uEdge;
  }
  // Sur la photo : seule une ombre douce au bord, comme si elle flottait dans le trou.
  cover = max(cover, smoothstep(1.76, 2.55, side) * (1. - smoothstep(2.6, 2.74, side)) * .94);
  return vec4(light, cover);
}`;

  // Le temps d'une arrivée : approche, passage au ras du disque, puis le trou se pose sur la photo pendant que l'onde découvre la page.
  function path(p, s) {
    const near = ease.both(seg(p, 0, 0.42)), land = ease.both(seg(p, 0.42, 0.86));
    const wide = Math.min(s.w, s.h);
    const big = mix(wide * 0.012, wide * 0.17, near ** 2.2);
    const x = mix(s.w * 0.5, s.spot.x, land), y = mix(s.h * 0.5, s.spot.y, land) - Math.sin(land * Math.PI) * s.h * 0.05;
    const r = mix(big, s.spot.r, land);
    return {
      spot: { x, y, r }, tilt: mix(mix(-0.02, -0.17, near), -0.62, ease.both(seg(p, 0.4, 0.95))), roll: mix(mix(0.9, 0.3, near), 0.2, land),
      outer: mix(8.2, 4.4, land), wave: mix(r, s.far * 1.12, seg(p, 0.56, 0.97) ** 2.1) * (p > 0.56 ? 1 : 0), heat: mix(1.25, 1, land),
    };
  }
  I42.signature.add("singularite", {
    time: 1500, colour: "#e8893a", span: 2.1, fine: 1.2, ground: "#000",
    make(G, kind) {
      const draw = G.shader(CODE);
      return (s) => {
        const at = kind === "arrive" ? path(s.p, s) : { spot: s.spot, tilt: -0.62, roll: 0.2 + Math.sin(s.t * 0.21) * 0.035, outer: 4.4, wave: 0, heat: 1 };
        draw(s.base({
          uTilt: at.tilt + s.look.y * 0.05, uRoll: at.roll + s.look.x * 0.05, uOuter: at.outer, uHeat: at.heat * s.force,
          uSpace: kind === "arrive" ? 1 : 0, uWave: at.wave, uEdge: kind === "arrive" ? seg(s.p, 0.56, 0.64) * (1 - seg(s.p, 0.9, 1)) : 0,
        }, at.spot));
        G.finish({ bloom: kind === "arrive" ? 0.4 : 0.3, gain: 0.95 });
      };
    },
  });
})();
