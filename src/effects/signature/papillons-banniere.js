// Signature « Morpho » : la bannière. Une clairière la nuit, floue comme derrière un objectif (peinte une seule fois), et des papillons bleus :
// quelques-uns posés sur les herbes, d'autres qui passent, au loin et tout près, hors de la mise au point.
(() => {
  const I42 = globalThis.I42;
  const { swarm, vertex, FRAGMENT } = I42.signature.morpho;
  const roll = (n) => { const x = Math.sin(n * 41.7 + 6.3) * 43758.5453; return x - Math.floor(x); };
  const NIGHT = /* glsl */ `uniform float uSeed, uUnit; uniform vec2 uGlow; out vec4 o;
float blade(vec2 p, float x, float tall, float lean, float wide, float blur) { float t = clamp(p.y / tall, 0., 1.); float c = x + lean * t * t, w = wide * (1. - t * .92); return smoothstep(w + blur, w - blur, abs(p.x - c)) * smoothstep(tall + blur, tall - blur * 2., p.y); }
void main() {
  vec2 p = gl_FragCoord.xy / uUnit; float wide = uRes.x / uUnit, tallest = uRes.y / uUnit; vec3 hue = mix(vec3(.030, .16, .42), uTint.rgb * .42 / max(max(uTint.r, max(uTint.g, uTint.b)), .1), uTint.a), cold = mix(vec3(.012, .075, .085), hue * .22, uTint.a);
  // Une lueur derrière les feuillages, et la brume qui la porte.
  vec2 g = p - uGlow; float glow = exp(-dot(g * vec2(.75, 1.15), g * vec2(.75, 1.15)) * 1.5), leaf = noise(p * 1.9 + uSeed) * .7 + noise(p * 4.1 + uSeed) * .3, mist = fbm(p * vec2(1.1, 2.6) + uSeed + 9.);
  vec3 c = mix(vec3(.0016, .0030, .0070), hue * .30, glow * (.45 + .9 * smoothstep(.80, .20, leaf))) + cold * mist * .22 * smoothstep(.9, .0, p.y);
  // Les feuillages : des masses sombres, en deux profondeurs.
  c *= mix(1., .38, smoothstep(.42, .72, noise(p * vec2(3.4, 1.5) + uSeed + 20.) * .75 + noise(p * vec2(7., 3.) + uSeed + 30.) * .25));
  // Les gouttes de lumière, hors du point : des disques nets au bord, comme en photo.
  for (int i = 0; i < 34; i++) { float n = float(i) + uSeed; vec2 at = vec2(hash(n * 1.3) * wide, .12 + hash(n * 2.1 + 5.) * .95 * tallest); float r = mix(.014, .085, pow(hash(n * 3.7), 1.8)), d = length(p - at), near = exp(-dot(at - uGlow, at - uGlow) * .9);
    float disc = smoothstep(r, r * .82, d) * (.60 + .40 * smoothstep(r * .3, r, d)); c += mix(hue, vec3(luma(hue)) * 1.6 + hue * .4, hash(n * 5.)) * disc * (.03 + .19 * near) * (.25 + .75 * hash(n * 7.)) * .8; }
  // Les herbes : floues derrière, nettes et noires devant, ourlées par la lueur.
  for (int i = 0; i < 34; i++) { float n = float(i) * 1.7 + uSeed * 3., x = (float(i) + hash(n)) / 34. * wide, tall = .22 + .42 * hash(n + 2.); float b = blade(p, x, tall, (hash(n + 4.) - .5) * .42, .010 + .008 * hash(n + 6.), .016); c = mix(c, cold * .22 + hue * .05 * glow, b * .75); }
  for (int i = 0; i < 46; i++) { float n = float(i) * 2.3 + uSeed * 5. + 50., x = (float(i) + hash(n)) / 46. * wide, tall = .10 + .44 * pow(hash(n + 2.), 1.6), lean = (hash(n + 4.) - .5) * .36, w = .0045 + .0045 * hash(n + 6.);
    float b = blade(p, x, tall, lean, w, .0022), edge = blade(p + vec2(sign(p.x - uGlow.x) * .0035, 0), x, tall, lean, w, .0025); c = mix(c, vec3(.0012, .0022, .0036), b); c += hue * max(0., b - edge) * .55 * (.25 + glow); }
  o = vec4(c, 1.);
}`;
  // aOne : place de départ (x, y en pixels), taille, direction ; aTwo : hasards ; le signe de aTwo.w dit s'il est posé.
  const POSE = vertex(/* glsl */ `uniform float uPace;
void pose(out vec3 at, out float size, out float head, out float lift, out vec2 tilt) {
  float t = uT * uPace, still_ = step(aTwo.w, 0.); size = aOne.z;
  if (still_ > .5) { float slow = .5 + .5 * sin(t * (.6 + .4 * aTwo.x) + aTwo.x * 40.), beat = pow(max(0., sin(t * .33 + aTwo.y * 70.)), 50.);
    at = vec3(aOne.xy, 0); head = aOne.w + .03 * sin(t * .8 + aTwo.y * 9.); lift = .18 + .62 * slow * slow + beat * .5 * abs(sin(t * 16.)); tilt = vec2(.35 * (aTwo.y - .5), .7 * (aTwo.z - .5)); return; }
  // En vol : une dérive lente qui boucle hors du cadre, avec des battements par rafales, puis un plané.
  float way = aTwo.y > .5 ? 1. : -1., span = uSize.x + size * 6., go = fract(aOne.x / uSize.x + way * t * (.010 + .012 * aTwo.x) + 1.), a = t * (.5 + .4 * aTwo.x) + aTwo.z * 40.;
  vec2 off = vec2(sin(a * .9), sin(a * 1.3 + 1.) + .4 * sin(a * 2.9)) * uSize.y * vec2(.10, .13), rate = vec2(cos(a * .9) * .9 * .10, (cos(a * 1.3 + 1.) * 1.3 + 1.16 * cos(a * 2.9)) * .13) * uSize.y * .45 + vec2(way * span * .016, 0);
  at = vec3(go * span - size * 3. + off.x, aOne.y + off.y, 0); head = atan(rate.y, rate.x) - 1.5708;
  float gust = smoothstep(-.35, .35, sin(a * 1.7)); float beat = sin(t * (17. + 5. * aTwo.x) + aTwo.x * 50.); lift = mix(.32 + .08 * sin(a * 3.), .28 + .85 * beat, gust); at.y += beat * size * .06 * gust; tilt = vec2(.45, .35 * sin(a)); }`);
  const LIVE = /* glsl */ `uniform sampler2D uNight, uClear, uBlur; uniform vec2 uLook;
vec4 soft(vec2 u, float wide) { vec4 sum = vec4(0); float a = hash(gl_FragCoord.xy) * .6; for (int i = 0; i < 16; i++) { float r = sqrt((float(i) + .5) / 16.) * wide; sum += texture(uBlur, u + vec2(cos(a), sin(a)) * r * vec2(uRes.y / uRes.x, 1.)); a += 2.39996; } return sum / 16.; }
vec4 render(vec2 _) { vec2 u = gl_FragCoord.xy / uRes; vec4 c = texture(uNight, (u - .5) * .985 + .5 + uLook * vec2(.004, .006)), f = soft(u, .030), n = texture(uClear, u);
  float under = 0.; for (int i = 0; i < 5; i++) under += texture(uClear, u + vec2(-.010, .030) * (float(i) + .5) / 5. * vec2(uRes.y / uRes.x * 1.6, 1.)).a * .2;
  c.rgb *= 1. - under * .45; c.rgb = f.rgb + c.rgb * (1. - f.a); return vec4(n.rgb + c.rgb * (1. - n.a), 1.); }`;

  I42.signature.morpho.banner = (G, wing) => {
    const night = G.raw(NIGHT), live = G.shader(LIVE);
    let clear = null, blur = null, back = null, near = null, far = null, lists = [], key = "";
    // Les places dépendent de la bannière : les papillons nets restent autour du vide choisi, loin des textes.
    function settle(s) {
      const { w, h, room, seed, unit: u } = s, n = (k) => roll(k + (seed % 53)), [x, y] = [room.x * w, (1 - room.y) * h], sharp = [], loose = [];
      const add = (list, px, py, size, head, flying) => list.push([[px, py, size * u, head], [n(list.length + 1), n(list.length + 20), n(list.length + 40), flying ? 1 : -1]]);
      add(loose, w * 0.12, h * 0.62, 0.085, 0, true); add(loose, w * 0.46, h * 0.74, 0.060, 0, true); add(loose, w * 0.86, h * 0.80, 0.075, 0, true); add(loose, w * 0.66, h * 0.55, 0.050, 0, true); add(loose, w * 0.97, h * 0.20, 0.46, 0.5, false);
      add(sharp, x + u * 0.62, y - u * 0.16, 0.115, -0.4, false); add(sharp, x - u * 0.60, y - u * 0.24, 0.10, 0.7, false); add(sharp, x + u * 0.30, y + u * 0.26, 0.125, -0.9, false); add(sharp, x - u * 0.36, y + u * 0.16, 0.17, 0.95, false); add(sharp, x + u * 0.04, y - u * 0.06, 0.29, -0.45, false);
      add(sharp, w * 0.30, h * 0.60, 0.075, 0, true); add(sharp, w * 0.78, h * 0.72, 0.090, 0, true);
      return [sharp, loose];
    }
    return (s) => {
      const now = JSON.stringify([s.w, s.h, s.unit, s.room, s.seed, s.base({}).uTint]);
      if (now !== key) {
        key = now;
        for (const one of [clear, blur, back]) G.free(one);
        [clear, blur, back] = [G.target(s.w, s.h), G.target(s.w >> 1, s.h >> 1), G.target(s.w, s.h)];
        const [sharp, loose] = settle(s);
        lists = [sharp, loose];
        if (near) { near.refill(); far.refill(); } else [near, far] = [0, 1].map((i) => G.mesh(POSE, FRAGMENT, () => swarm(lists[i]), { solid: true, cut: true }));
        night(s.base({ uSeed: (s.seed % 71) * 0.9, uUnit: s.unit, uGlow: [s.room.x * s.w / s.unit, (1 - s.room.y * 0.8) * s.h / s.unit] }), back);
      }
      const uLook = [s.look.x + Math.sin(s.t * 0.3) * 0.12, s.look.y], more = s.base({ uSize: [s.w, s.h], uArt: wing, uLook, uPace: 1 });
      near({ ...more, uDim: 1 }, clear); far({ ...more, uDim: 0.5 }, blur);
      live(s.base({ uNight: back, uClear: clear, uBlur: blur, uLook }));
      G.finish({ bloom: 0, gain: 1.1 });
    };
  };
})();
