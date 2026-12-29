// Oni : ce que les trois pièces partagent. La place du masque au coin de la photo, sa lampe, et l'ordre d'empilement.
(() => {
  const I42 = globalThis.I42, O = I42.signature.oni;
  O.TOUR0 = [0.26, 0.05, 0]; // il se tourne un peu : on voit la brèche
  // Le masque au coin de la photo : place, taille, penché (en pixels).
  O.coin = ([x, y, r], t) => [x - 0.80 * r, y + 0.92 * r, 0.31 * r, 0.10 + 0.02 * Math.sin(t * 0.7)];
  O.LAMPE = (t) => { const f = 0.06 * Math.sin(t * 7.1) + 0.05 * Math.sin(t * 11.3 + 1); return [-0.55 + 0.10 * Math.sin(t * 0.6), 0.62 + f * 0.6, 0.72 + f]; };
  // Crinière, masque, mèches du front, puis les cornes par-dessus. r : distance à la photo, qui reste dégagée une fois l'anneau posé.
  O.EMPILE = /* glsl */ `uniform sampler2D uArriere, uAvant, uFumee; uniform vec4 uPlaceM; uniform float uAnneau;
vec4 sur(vec4 a, vec4 b) { return b + a * (1. - b.a); }
vec2 rotate(vec2 d) { float c = cos(uPlaceM.w), k = sin(uPlaceM.w); return vec2(d.x * c + d.y * k, -d.x * k + d.y * c); }
vec4 fil(vec4 s, vec2 p) { float a = atan(p.y, p.x), f = smoothstep(.018, .012, abs(length(p) - 1.008)) * step(fract((2.4 - a) / TAU), uAnneau); return sur(s, vec4(mix(feu(1.4), feu(2.4), .5 + .5 * sin(a * 2. + uT * .8)), 1.) * f); }
// Le buste : un col croisé, l'encre des plis ; il se défait par le bas quand le masque s'envole.
uniform float uCorps;
float bord(float x, float a) { float w = 1.2 / uPlaceM.z; return smoothstep(a - w, a + w, x); }
vec4 buste(vec2 v) { float ax = abs(v.x + .05); if (uCorps <= 0. || v.y > -.75) return vec4(0); float n = noise(v * vec2(2.2, 1.1) + 3.), haut = -1.22 - .13 * ax - .34 * smoothstep(1.3, 3.2, ax) + .03 * (n - .5), e = min(haut - v.y, 3.6 - ax + .12 * v.y); vec4 s = vec4(0);
  float cou = min(.36 + .10 * smoothstep(-1.1, -1.5, v.y) - ax, -.75 - v.y); if (cou > 0.) s = vec4(mix(NUIT, mix(vec3(.17, .18, .29), vec3(.315, .330, .470), bord(v.x + .1 * n, .16)), bord(cou, .018)), 1.);
  if (e > 0.) { float pli = noise(vec2(v.x * 5. + v.y * 2.2 * sign(v.x), v.y * .8)) * .65 + noise(vec2(v.x * 17. + v.y * 7. * sign(v.x), v.y * 1.6)) * .35; vec3 c = mix(vec3(.030, .032, .052), vec3(.085, .088, .130), bord(pli, .50)); c = mix(c, feu(.75), bord(pli + .30 * smoothstep(.5, 2.2, v.x) - .10, .74)); c = mix(c, feu(1.7), smoothstep(.040, .030, e) * step(.022, e) * step(.1, v.x)); s = vec4(mix(NUIT, c, bord(e, .022)), 1.); }
  // le col : deux bandes rouges croisées, bordées d'os
  for (int i = 0; i < 2; i++) { float g = i == 0 ? -1. : 1.; vec2 a = vec2(.56 * g - .05, -1.02), b = vec2(-.30 * g - .05, -2.7), d = normalize(b - a), q = v - a; float l = dot(q, d), w = dot(q, vec2(-d.y, d.x)) * g; float bande = min(.15 - abs(w), min(l + .02 * n, 2.)); if (bande > 0.) { vec3 c = mix(vec3(.36, .020, .080), vec3(.70, .050, .085), bord(w + .25 * (noise(vec2(w * 22., l * 1.6)) - .5), -.02)); c = mix(c, vec3(.93, .66, .28), step(.092, w)); s = vec4(mix(NUIT, c, bord(min(bande, abs(w - .092)), .012)), 1.); } }
  return s * step(noise(v * 3.) * .8 + noise(v * 9.) * .2, uCorps * 1.2 - .1 + (uCorps > .99 ? 1. : 0.)); }
vec4 oni(vec4 s, float r) { vec2 q = gl_FragCoord.xy, u = q / uRes; float corne = 0., libre = mix(1., smoothstep(.985, .995, r), clamp(uAnneau * 2., 0., 1.)); s = sur(s, texture(uArriere, u) * libre); s = sur(s, buste(rotate((q - uPlaceM.xy) / uPlaceM.z))); vec4 m = masque(rotate((q - uPlaceM.xy) / uPlaceM.z), 1. / uPlaceM.z, corne); s = sur(s, m); s = sur(s, texture(uAvant, u) * (1. - corne) * libre); return sur(s, texture(uFumee, u) * .94 * libre); }`;
})();
