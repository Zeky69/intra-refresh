// Signature « Golden repair » : les matières. Une céramique noire émaillée, cassée puis recollée à l'or, comme le veut le kintsugi.
// Partagé par le cadre, l'arrivée (kintsugi.js) et la bannière (kintsugi-banniere.js).
(() => {
  const I42 = globalThis.I42;
  const MATTER = /* glsl */ `
uniform vec2 uLook;
vec3 room(vec3 r, float rough) { r.xz = rot(.45 + uLook.x * .8) * r.xz; r.yz = rot(-.25 + uLook.y * .5) * r.yz; return studio(r, rough); }
// Les points de fer qui percent l'émail : des grains ronds, rares, de tailles inégales.
float grains(vec2 q) { vec2 g = q * 17., i = floor(g), h = hash2(i + 3.1); float r = .04 + .20 * h.x * h.x * h.x; vec2 d = g - i - .5 - (hash2(i + 9.7) - .5) * .5; return smoothstep(r, r * .45, length(d)) * step(.52, h.y) * smoothstep(.38, .7, noise(q * 1.7 + 3.)); }
// L'émail : une couche de verre sur une terre sombre. Là où il est mince (thin), la terre rousse remonte.
vec3 glaze(vec3 n, vec3 eye, vec2 q, float thin, float tone, float soft) { // soft : un grand plat reflète une lumière diffuse, un bord galbé la vraie fenêtre
  float cloud = fbm(q * mix(2.1, 1.2, soft)), speck = grains(q);
  vec3 body = mix(vec3(.0022, .0045, .011), vec3(.006, .017, .036), cloud * cloud * 1.6 + tone * .5);
  body = mix(body, uTint.rgb * mix(.10 + .62 * cloud * cloud + .10 * tone, .02 + .14 * cloud * cloud + .03 * tone, soft) + .002, uTint.a);
  vec3 iron = mix(vec3(.105, .036, .012), uTint.rgb * .30 + .02, uTint.a * .7);
  body = mix(body, iron, clamp(thin, 0., 1.) * .85); body += iron * speck * .8;
  vec3 r = reflect(eye, n); float f = .045 + .955 * pow(1. - clamp(dot(-eye, n), 0., 1.), 5.); f = min(f, .20);
  vec3 sun = normalize(vec3(-.5 + uLook.x * .7, .7 + uLook.y * .4, .65)); float d = max(dot(n, sun), 0.);
  return body * (.35 + 1.5 * d) + room(r, mix(.045, .62, soft)) * f * mix(1.5, .30, soft) + vec3(1., .97, .92) * pow(max(dot(r, sun), 0.), 260.) * 1.6 * (1. - soft); }
// L'or : une laque épaisse saupoudrée, bosselée, qui accroche la lumière par grains.
vec3 gold(vec3 n, vec3 eye, vec2 q) {
  vec2 b = vec2(noise(q * 26.), noise(q * 26. + 7.)) - .5, g = vec2(noise(q * 110.), noise(q * 110. + 5.)) - .5; n = normalize(n + vec3(b * .32 + g * .34, 0));
  vec3 r = reflect(eye, n), c = room(r, .24) * 1.15 + .055 + .36 * max(0., dot(n, normalize(vec3(-.5 + uLook.x * .7, .7 + uLook.y * .4, .55))));
  vec3 sun = normalize(vec3(-.5 + uLook.x * .7, .7 + uLook.y * .4, .65)); float spark = pow(max(dot(r, sun), 0.), 40.) * 2.6;
  c = c / (1. + c * .35); return c * mix(vec3(1., .50, .105), vec3(1., .74, .34), smoothstep(.25, 1.3, luma(c))) + vec3(1.2, .82, .36) * spark; }
// L'or encore liquide, juste coulé.
vec3 molten(float heat) { return mix(vec3(1.5, .38, .04), vec3(3.2, 1.9, .62), heat) * heat; }
`;
  // Les fêlures : chaque éclat est la région la plus proche de son point. Rend la distance à la fêlure et le numéro de l'éclat.
  const CRACKS = (count) => /* glsl */ `
uniform vec4 uSeat[${count}];
vec2 crack(vec2 p, float rough) {
  p += (vec2(noise(p * 3.1), noise(p * 3.1 + 8.)) - .5) * .20 * rough + (vec2(noise(p * 11.), noise(p * 11. + 8.)) - .5) * .045 * rough;
  float best = 1e9, edge = 1e9; int who = 0; vec2 near;
  for (int i = 0; i < ${count}; i++) { vec2 d = uSeat[i].xy - p; float k = dot(d, d); if (k < best) { best = k; who = i; near = d; } }
  for (int i = 0; i < ${count}; i++) { if (i == who) continue; vec2 d = uSeat[i].xy - p, w = d - near; if (dot(w, w) > 1e-5) edge = min(edge, dot(.5 * (near + d), normalize(w))); }
  return vec2(edge, float(who)); }
`;
  I42.signature.kintsugi = { MATTER, CRACKS };
})();
