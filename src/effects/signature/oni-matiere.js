// Oni : la matière partagée. Un masque de démon sculpté (volumes calculés une seule fois), puis encré et colorié à chaque image comme un dessin animé.
// « moule » garde pour chaque point : la pente (x, y), la profondeur, et la pièce + son creux. La lumière, l'œil et les fêlures restent donc vivants.
(() => {
  const I42 = globalThis.I42, O = I42.signature.oni ??= {};

  // Couleurs d'écran exactes : l'inverse de la courbe de film du moteur (gain 1).
  O.ENCRE = /* glsl */ `
const vec3 NUIT = vec3(.024, .026, .042), OS = vec3(.975, .945, .915);
float cran(float x, float a) { float w = max(fwidth(x), 1e-4) * .8; return smoothstep(a - w, a + w, x); }
vec3 lum(vec3 c) { vec3 y = pow(clamp(c, 0., .985), vec3(2.2)), A = 2.51 - 2.43 * y, B = .03 - .59 * y; return (-B + sqrt(B * B + .56 * A * y)) / (2. * A); }
// Le feu suit la couleur choisie : même recette, autre teinte ; un gris reste gris.
vec3 feu(float k) { vec3 a = vec3(.020, .150, .110), b = vec3(.050, .660, .385), c = vec3(.380, .970, .600), d = vec3(.930, 1., .900);
  if (uTint.a > .5) { vec3 t = pow(uTint.rgb, vec3(1. / 2.2)); t /= max(max(t.r, max(t.g, t.b)), .05); a = t * .24; b = t * .88; c = mix(t, vec3(1), .48); d = mix(t, vec3(1), .90); }
  return k < 1. ? mix(a, b, clamp(k, 0., 1.)) : k < 2. ? mix(b, c, k - 1.) : mix(c, d, clamp(k - 2., 0., 1.)); }
`;

  const BRECHE = O.BRECHE = /* glsl */ `
// La brèche : positive là où le masque a sauté (l'œil et la joue, à droite).
float dents(float x) { float i = floor(x), f = x - i; return mix(hash(i * 3.7 + 2.), hash(i * 3.7 + 5.7), f); }
float breche(vec2 p) {
  float haut = .47 + .42 * (p.x - .2) + .26 * (dents(p.x * 6.5) - .5), bas = -.34 - .10 * (p.x - .2) + .30 * (dents(p.x * 5.5 + 9.) - .5), gauche = .16 + .20 * (dents(p.y * 6. + 21.) - .5) - .12 * p.y;
  return min(min(haut - p.y, p.y - bas), p.x - gauche);
}
`;
  // ---------- Le masque : volumes ----------
  // x : à droite, y : en haut, z : vers nous ; la demi-largeur du visage vaut 1.
  const FORME = /* glsl */ `
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float ell(vec3 p, vec3 r) { float k = length(p / r), g = length(p / (r * r)); return k * (k - 1.) / max(g, 1e-4); }
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * h) - mix(ra, rb, h); }
${BRECHE}
uniform float uCasse;
vec2 pose(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
// Une barre taillée à facettes, comme du métal ou du bois sculpté au ciseau.
float taille(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.); q = abs(q - d * h); return mix(length(q), (q.x + q.y + q.z) * .70, .82) - mix(ra, rb, h); }
float bloc(vec3 p, vec3 r, float k) { vec3 d = abs(p) - r + k; return length(max(d, 0.)) + min(max(d.x, max(d.y, d.z)), 0.) - k; }
// Une courbe (quatre points) lissée en petits tronçons taillés : distance, et l'endroit de la courbe.
vec2 galbe(vec3 q, vec3 a, vec3 b, vec3 c, vec3 d, float ra, float vif, float rond) { vec3 mi = (a + b + c + d) * .25; float loin = length(q - mi) - max(max(length(a - mi), length(b - mi)), max(length(c - mi), length(d - mi))) - ra * 1.25; if (loin > .12) return vec2(loin, 0.); vec2 m = vec2(9., 0.); vec3 u = a; for (int k = 1; k <= 13; k++) { float t = float(k) / 13., v = 1. - t, e = t - 1. / 13.; vec3 w = v * v * v * a + 3. * v * v * t * b + 3. * v * t * t * c + t * t * t * d, g = w - u, z = q - u; float h = clamp(dot(z, g) / dot(g, g), 0., 1.), r0 = ra * pow(max(1. - mix(e, t, h), 0.), vif) + .002; z -= g * h; float l = length(z); if (rond < .5) { vec3 di = normalize(g); float ax = dot(z, di); vec3 y = abs(z - di * ax); l = length(vec2(mix(length(y), (y.x + y.y + y.z) * .70, .75), ax)); } if (l - r0 < m.x) m = vec2(l - r0, mix(e, t, h)); u = w; } return m; }
float seg2(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float arc2(vec2 p, vec2 a, vec2 b, vec2 c) { float m = 9.; vec2 u = a; for (int k = 1; k <= 7; k++) { float t = float(k) / 7.; vec2 w = mix(mix(a, b, t), mix(b, c, t), t); m = min(m, seg2(p, u, w)); u = w; } return m; }
// Les ornements : négatif dans l'or (x) et dans la laque noire (y). Vus de face, ils épousent les facettes.
vec2 ornements(vec3 q) {
  float o = 9., n = 9., toit = 1.150 - dot(q, vec3(.721, .690, .060)); vec2 v = q.xy;
  if (v.y > .42) {
    o = max(abs(toit - .062) - .019, .98 - v.y);                                                            // le bord du casque
    o = min(o, max(abs(toit - .108) - .006, 1.02 - v.y));                                                   // un second filet, tout fin
    float t = clamp((v.y - .46) / .5, 0., 1.);
    o = min(o, min(arc2(v, vec2(.050, .47), vec2(.105, .80), vec2(.34, .815)), arc2(v, vec2(.34, .815), vec2(.55, .83), vec2(.62, 1.02))) - .019);   // la rinceau au-dessus de l'arcade
    o = min(o, arc2(v, vec2(.165, .775), vec2(.17, .90), vec2(.265, .935)) - .011 * smoothstep(.29, .18, v.x) - .002);                                // sa volute
    vec2 c = v - vec2(0, 1.035); o = min(o, max(length(c) - .118, .108 - length(c - vec2(0, .062))));        // le croissant
    o = min(o, max(abs(v.x) * 1.9 + abs(v.y - .845) - .052, -9.));                                          // une goutte dessous
    n = min(n, arc2(v, vec2(.215, 1.02), vec2(.225, 1.20), vec2(.135, 1.40)) - .030 * smoothstep(1.40, 1.12, v.y) * smoothstep(.98, 1.08, v.y));      // les flammes noires
    n = min(n, arc2(v, vec2(.330, .96), vec2(.355, 1.08), vec2(.290, 1.21)) - .020 * smoothstep(1.21, 1.04, v.y) * smoothstep(.93, 1.00, v.y));
  } else if (v.y > -.35) { o = arc2(v, vec2(.33, -.150), vec2(.60, -.110), vec2(.84, .085)) - .011 * smoothstep(.30, .42, v.x) * smoothstep(.86, .70, v.x); n = arc2(v, vec2(.42, -.075), vec2(.66, -.02), vec2(.92, .17)) - .022 * smoothstep(.95, .55, v.x) * smoothstep(.38, .50, v.x); }
  else { float b = .840 - dot(q, vec3(.800, -.520, .300)); o = max(abs(b - .050) - .014, v.y + .70); o = min(o, max(abs(v.x) - .055 * smoothstep(-1.08, -.80, v.y) , max(v.y + .80, -1.2 - v.y)));  }
  return vec2(o, n);
}
vec2 forme(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); vec2 r = vec2(9., 0.); float K = .018;
  // le casque : facettes qui montent en pointe, une quille au milieu
  float c = dot(q, vec3(.423, .302, .855)) - .895; c = smax(c, dot(q, vec3(.932, .200, .301)) - .800, K); c = smax(c, dot(q, vec3(.721, .690, .060)) - 1.150, .008); c = smax(c, dot(q, vec3(.330, .520, .788)) - 1.095, K); c = smax(c, max(.30 - q.y, .10 - q.z), K);
  c = smax(c, dot(q, vec3(0., .640, -.768)) - .955, .01);
  // le visage : étroit, tiré vers le menton
  float f = dot(q, vec3(.351, -.050, .935)) - .765; f = smax(f, dot(q, vec3(.900, -.120, .420)) - .800, K); f = smax(f, dot(q, vec3(.782, -.552, .290)) - .745, K); f = smax(f, max(q.y - .60, max(-.60 - q.y, .40 - q.z)), K); f = min(f, c);
  // arcades : des lames qui plongent vers le nez et finissent en pointe
  f = smin(f, galbe(q, vec3(.09, .29, .95), vec3(.42, .36, .92), vec3(.72, .58, .74), vec3(1.02, .96, .38), .142, .55, 0.).x, .025);
  vec3 e = q - vec3(.42, .185, .86); e.xy = mat2(.94, -.34, .34, .94) * e.xy; f = smax(f, -ell(e, vec3(.265, .098, .30)), .02);
  // pommettes : une lame plus courte, sous l'œil
  f = smin(f, galbe(q, vec3(.24, -.07, .90), vec3(.50, -.06, .84), vec3(.76, .07, .62), vec3(1.02, .38, .30), .140, .55, 0.).x, .025);
  // nez : une arête nette, des ailes relevées
  f = smin(f, taille(q, vec3(0, .36, .93), vec3(0, -.11, 1.15), .062, .118), .03); f = smin(f, galbe(q, vec3(.04, -.15, 1.10), vec3(.16, -.20, 1.06), vec3(.24, -.12, .98), vec3(.27, -.02, .90), .098, .5, 1.).x, .03); f = smax(f, -ell(q - vec3(.085, -.225, 1.14), vec3(.045, .026, .08)), .012);
  // la lèvre du haut, retroussée
  f = smin(f, galbe(q, vec3(0, -.295, .97), vec3(.24, -.25, .94), vec3(.44, -.28, .78), vec3(.66, -.44, .54), .082, .35, 0.).x, .02);
  float gueule = bloc(q - vec3(0, -.460, .80), vec3(.53, .110, .34), .05); f = smax(f, -gueule, .015);
  // menton : effilé
  float m = dot(q, vec3(.300, -.170, .939)) - .845; m = smax(m, dot(q, vec3(.800, -.520, .300)) - .840, K); m = smax(m, max(-1.12 - q.y, max(q.y + .58, .46 - q.z - .25 * (q.y + 1.1))), K); f = min(f, m);
  // l'or est posé en relief, la laque noire est creusée
  vec2 orn = f < .06 ? ornements(q) : vec2(9.); f -= .016 * smoothstep(.007, -.007, orn.x) - .007 * smoothstep(.006, -.006, orn.y);
  r = pose(r, vec2(f * .9, orn.x < 0. ? 8. : orn.y < 0. ? 7. : 1.));
  // laque noire : la lèvre du bas, les joues arrière, la douille des défenses
  float n = galbe(q, vec3(-.02, -.635, .96), vec3(.24, -.655, .92), vec3(.44, -.60, .76), vec3(.62, -.44, .54), .080, .30, 0.).x; n = min(n, taille(q, vec3(.76, .08, .32), vec3(.50, -.74, .46), .095, .040)); n = min(n, taille(q, vec3(.45, -.46, .72), vec3(.55, -.48, .76), .095, .098)); r = pose(r, vec2(n, 7.));
  float cut = breche(p.xy); if (uCasse > .5) r.x = max(r.x, cut * .7);
  // dents serrées, crocs aux coins
  float pas = .112, i = clamp(floor(q.x / pas), 0., 3.), cx = (i + .5) * pas, zz = .890 - .62 * cx * cx; float d = min(bloc(q - vec3(cx, -.405 - .008 * i, zz), vec3(.051, .062, .06), .030), bloc(q - vec3(cx, -.520 + .008 * i, zz - .015), vec3(.050, .052, .06), .028)); d = min(d, galbe(q, vec3(.285, -.36, .87), vec3(.30, -.45, .95), vec3(.30, -.54, .95), vec3(.28, -.66, .93), .056, .7, 1.).x);
  // défenses : fines, elles partent sur les côtés puis se redressent
  d = min(d, galbe(q, vec3(.55, -.485, .80), vec3(.92, -.60, .92), vec3(1.10, -.42, .82), vec3(1.10, .08, .70), .088, .62, 1.).x); r = pose(r, vec2(d, 3.));
  r = pose(r, vec2(max(gueule + .02, q.z - .66), 4.));
  // oreilles : deux lames, à pointe et bague d'or
  vec3 o = q - vec3(.86, .28, .0); o.z *= 2.; vec2 l = galbe(o, vec3(0), vec3(.12, .28, 0), vec3(.24, .54, -.06), vec3(.42, .98, -.12), .098, .60, 0.); float bague = step(abs(l.y - .30), .030); if (uCasse < .5 || p.x < 0.) r = pose(r, vec2((l.x - .010 * bague) * .55, l.y > .66 || bague > .5 ? 8. : 7.));
  // cornes noires : un seul galbe, deux bagues d'or, la pointe rentrée
  vec2 h = galbe(q, vec3(.50, .90, .44), vec3(1.30, .93, .52), vec3(1.26, 1.74, .50), vec3(.70, 2.32, .46), .150, .58, 0.); float an = max(step(abs(h.y - .175), .026), step(abs(h.y - .245), .010)); h.x -= .016 * an; r = pose(r, vec2(h.x * .9, an > .5 ? 8. : 2.));
  // ce qui a sauté : dessous, un visage
  if (uCasse > .5) {
    vec3 v = p - vec3(.02, 0, 0); float s = ell(v - vec3(0, .20, -.12), vec3(.76, .88, .78)); s = smin(s, ell(v - vec3(0, -.45, .10), vec3(.50, .55, .50)), .30); s = smin(s, ell(vec3(abs(v.x), v.yz) - vec3(.40, -.10, .42), vec3(.26, .22, .20)), .2);
    vec3 o_ = vec3(abs(v.x), v.yz) - vec3(.40, .15, .74); s = smax(s, -ell(o_, vec3(.24, .11, .10)), .10); s = smin(s, cone(v, vec3(.15, .46, .60), vec3(.62, .56, .40), .04, .02), .10);
    s = max(s, -cut - .10); r = pose(r, vec2(s, 6.));
  }
  return r;
}`;
  // Une vue droite (sans fuite) : la profondeur suffit à retrouver l'endroit exact du masque.
  O.TOUR = /* glsl */ `uniform vec3 uTour;
mat3 tour() { float a = uTour.x, b = uTour.y, c = uTour.z; mat3 X = mat3(1, 0, 0, 0, cos(b), sin(b), 0, -sin(b), cos(b)), Y = mat3(cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)), Z = mat3(cos(c), sin(c), 0, -sin(c), cos(c), 0, 0, 0, 1); return Y * X * Z; }`;
  // La feuille du moule couvre x de -1.5 à 1.5 et y de -1.6 à 2.6.
  O.BOITE = [-1.55, -1.60, 3.1, 4.2];
  const MOULE = /* glsl */ `${FORME}\n${O.TOUR}\nuniform vec4 uBoite; out vec4 o;
void main() { vec2 v = uBoite.xy + gl_FragCoord.xy / uRes * uBoite.zw; mat3 M = tour(); vec3 d = M * vec3(0, 0, -1); float z = 2.; vec2 r = vec2(1, 0); bool ok = false;
  for (int i = 0; i < 110; i++) { vec3 p = M * vec3(v, z); r = forme(p); if (r.x < .0012) { ok = true; break; } z -= r.x * .75; if (z < -1.4) break; }
  if (!ok) { o = vec4(0, 0, -9., 0); return; }
  vec3 p = M * vec3(v, z), n = vec3(0); for (int i = 0; i < 4; i++) { vec3 e = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.); n += e * forme(p + e * .0012).x; } n = normalize(n);
  float ao = 0., w = 1.; for (int i = 1; i < 6; i++) { float h = .035 * float(i) + .01; ao += (h - forme(p + n * h).x) * w; w *= .72; } ao = clamp(1. - 2.6 * ao, 0., 1.);
  n = transpose(M) * n; o = vec4(n.xy, z, r.y + .9 * ao); }`;

  // ---------- Le masque : l'encre et la couleur ----------
  // moule(v) lit la feuille ; masque(v) rend la couleur d'écran et la couverture. v : unités du masque, dans le plan de l'image.
  O.PEAU = /* glsl */ `${O.TOUR}
uniform sampler2D uMoule; uniform vec3 uLampe; uniform float uJour, uOeil, uOuvre, uFente, uRim, uFin;
uniform vec4 uBoite;
vec4 lit(vec2 v) { vec2 u = (v - uBoite.xy) / uBoite.zw; if (any(lessThan(u, vec2(0))) || any(greaterThan(u, vec2(1)))) return vec4(0, 0, -9, 0); return texelFetch(uMoule, ivec2(u * vec2(textureSize(uMoule, 0))), 0); }
float trait(float d, float w) { return smoothstep(w, w * .35, abs(d)); }
float segm(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float allume; uniform float uNeon;
vec3 peint(vec2 v, vec4 g, float px) { allume = 0.;
  float id = floor(g.w), ao = (g.w - id) / .9; vec3 n = vec3(g.xy, sqrt(max(0., 1. - dot(g.xy, g.xy)))), p = tour() * vec3(v, g.z), q = vec3(abs(p.x), p.yz);
  float l = dot(n, normalize(uLampe)) * .5 + .5; l = l * mix(.55, 1., ao); float rim = dot(n, normalize(vec3(-uLampe.x * 1.1, .25, -.38)));
  // des hachures de plume dans la bascule de l'ombre : elles suivent la forme
  float h = sin((p.y * 1.0 + p.x * .55 + p.z * .8) * 150. + 3. * noise(p.xy * 7.)), hach = smoothstep(.15, .75, h * .5 + .5 + .25 * noise(p.xy * 40.) - .25);
  float seuil = l + (hach - .5) * .085; vec3 c;
  float brosse = noise(vec2(p.x * 9. + p.z * 5., p.y * 3.)) * .6 + noise(vec2(p.x * 31., p.y * 8. + p.z * 9.)) * .4; // la main du peintre : des touches larges
  vec3 r = reflect(vec3(0, 0, -1), n); float s = dot(r, normalize(uLampe + vec3(-.1, .25, .2))), ll = l + (brosse - .5) * .10;
  vec3 or_ = mix(vec3(.36, .19, .08), vec3(.78, .56, .22), smoothstep(.46, .48, ll)); or_ = mix(or_, vec3(.98, .86, .52), smoothstep(.76, .78, ll));
  vec3 noire = mix(vec3(.030, .028, .040), vec3(.090, .088, .115), smoothstep(.42, .44, ll)); noire = mix(noire, vec3(.190, .195, .240), smoothstep(.70, .72, ll)); noire = mix(noire, vec3(.62, .68, .72), smoothstep(.955, .965, s));
  if (id < 1.5) { // la laque rouge, mate, posée facette par facette
    float a = smoothstep(.55, .565, ll + (hach - .5) * .05), b = smoothstep(.35, .365, ll + (hach - .5) * .06), haut = smoothstep(.80, .815, ll);
    c = mix(vec3(.105, .014, .032), vec3(.300, .034, .054), b); c = mix(c, vec3(.545, .074, .088), a); c = mix(c, vec3(.745, .180, .160), haut); c *= .92 + .16 * brosse; c = mix(c, vec3(.96, .52, .42), smoothstep(.975, .985, s) * .45); c *= mix(.72, 1.06, smoothstep(-.2, 1.5, p.y)) * mix(.80, 1., ao);
    // sous l'arcade : une ligne d'os en dents de scie
    float x = clamp((q.x - .13) / .78, 0., 1.), bas = .225 + .30 * x + .22 * x * x + .040 * abs(fract(x * 5.) - .5); float os = smoothstep(.021, .015, abs(q.y - bas) + .016 * x) * step(.13, q.x) * step(q.x, .92) * step(.15, q.z); c = mix(c, mix(vec3(.46, .38, .36), vec3(.90, .85, .76), smoothstep(.42, .44, ll)), os);
    // orbite d'encre
    c = mix(c, vec3(.030, .012, .026), smoothstep(1.16, 1.02, ell2(q.xy)) * step(.4, q.z));
    vec2 u = p.xy * 5.; float ve = abs(noise(u) - .5) + abs(noise(u * 2.3 + 4.) - .5) * .5; c = mix(c, vec3(.07, .01, .03), smoothstep(.020, .006, ve) * .55 * uFin);
  } else if (id < 2.5) { // la corne : de l'os brûlé à la pointe
    c = noire * mix(1.15, .85, clamp((p.y - 1.) / 1.2, 0., 1.));  c = mix(c, feu(1.05), smoothstep(.34, .28, n.z) * uRim * .85);
  } else if (id < 3.5) { if (q.x < .47 && q.y > -.72) ll = mix(.60, ll, .22); c = mix(vec3(.30, .26, .27), vec3(.640, .600, .550), smoothstep(.34, .355, ll)); c = mix(c, vec3(.900, .865, .770), smoothstep(.55, .565, ll)); c = mix(c * mix(vec3(1), vec3(.70, .60, .52), smoothstep(.92, .66, q.x + .05 * (brosse - .5))), c * vec3(.80, .77, .68), step(q.x, .50)); c = mix(c, vec3(1), smoothstep(.84, .85, l)); }
  else if (id < 4.5) c = mix(vec3(.05, .008, .035), feu(1.) * .55, smoothstep(-.42, -.82, p.y) * .35 * uOeil);
  else if (id < 5.5) { c = mix(vec3(.36, .16, .10), vec3(.90, .62, .26), smoothstep(.46, .48, seuil)); c = mix(c, vec3(1., .94, .70), smoothstep(.77, .79, l)); }
  else if (id > 7.5) { c = mix(or_, or_ * .55, smoothstep(.62, .30, ao)); c = mix(c, vec3(1., .97, .80), smoothstep(.93, .95, s)); }
  else if (id > 6.5) c = noire;
  else { // le visage dessous
    float a = smoothstep(.70, .712, l * mix(.6, 1., smoothstep(.2, .8, ao)) + (hach - .5) * .03); c = mix(vec3(.315, .330, .470), vec3(.93, .80, .80), a); c = mix(c, vec3(.205, .215, .340), smoothstep(.40, .28, ao)); vec2 e = p.xy - vec2(.425, .125); e = mat2(.975, -.222, .222, .975) * e;
    float x = e.x / .225, haut = .074 * uOuvre * (1. - pow(abs(x - .10), 2.4)) - .010 * x, bas = -.064 * uOuvre * (1. - pow(abs(x - .12), 2.6)) + .014 * x; float dedans = min(haut - e.y, e.y - bas); float in_ = smoothstep(-.002, .004, dedans) * step(abs(x), 1.);
    vec3 blanc = mix(vec3(.93, .92, .98), vec3(.56, .48, .74), smoothstep(.030, .020, haut - e.y)); vec2 i = e - vec2(.0, .016); float d = length(i * vec2(1.12, 1.)); vec3 iris = mix(feu(.5), feu(2.1), smoothstep(.055, -.065, i.y)); iris = mix(iris, feu(2.9), smoothstep(.55, .9, sin(atan(i.y, i.x) * 17.) * .5 + .5) * smoothstep(.03, .07, d) * .5); iris = mix(iris, NUIT, smoothstep(.036, .030, length(i * vec2(1.7, .92)))); iris = mix(iris, NUIT, smoothstep(.066, .074, d)); iris = mix(iris, vec3(1), smoothstep(.022, .016, length(i - vec2(-.030, .034)))); iris = mix(iris, vec3(1), smoothstep(.011, .007, length(i - vec2(.030, -.030))));
    blanc = mix(blanc, iris, smoothstep(.085, .079, d)); c = mix(c, blanc, in_);
    float cil = (e.y - haut) / (.026 + .030 * smoothstep(-1., 1., x)); float so = (e.y - .165 - .035 * x + .05 * x * x) / (.034 * smoothstep(1.35, .2, x) * smoothstep(-1.35, -.9, x) + 1e-4); c = mix(c, vec3(.86, .82, .93), smoothstep(1.1, .9, abs(so + .25 * sin(x * 26. + e.y * 60.))) * step(-1.3, x) * step(x, 1.3)); c = mix(c, NUIT, smoothstep(-.25, .0, cil) * smoothstep(1.05, .85, cil) * smoothstep(1.32, 1.18, abs(x)) * smoothstep(-1.12, -.95, x)); c = mix(c, NUIT, smoothstep(.008, .003, abs(e.y - bas + .004)) * smoothstep(-.4, .2, x) * step(x, 1.));
    c = mix(c, vec3(.26, .12, .30), smoothstep(.007, .002, abs(e.y - haut - .062 + .02 * x)) * smoothstep(1., .5, abs(x)) * .8);
    // une goutte de sang sous l'œil
    float sang = segm(p.xy, vec2(.40, .02), vec2(.37, -.22)); c = mix(c, vec3(.72, .03, .09), smoothstep(.016, .009, sang * (1. + .6 * sin(p.y * 22.))));
  }
  c = mix(NUIT * .5, c, uJour);
  // l'œil du masque : une braise dans l'orbite
  if (id < 1.5 && (p.x < 0. || uCasse_ < .5)) { vec2 e = q.xy - vec2(.435, .172); e = mat2(.93, -.37, .37, .93) * e; float x = e.x / .20, f = .050 * uFente * (1. - x * x), fente = smoothstep(.004, -.004, abs(e.y) - f); float d = length(e * vec2(1., 1.05)); vec3 br = mix(feu(1.6), feu(2.95), smoothstep(.13, .05, d + .4 * abs(e.y)));  br = mix(br, feu(1.), smoothstep(.10, .19, abs(e.x))); c = mix(c, br, fente * uOeil); allume = fente * uOeil; }
  // contre-jour violet : un liseré net
  c = mix(c, feu(1.75), smoothstep(.0, .03, rim - (id < 1.5 ? .40 + .5 * max(n.y, 0.) : .20) - .62 * n.z) * uRim * (id > 3.5 && id < 4.5 ? 0. : id > 5.5 && id < 6.5 ? 0. : id > 1.5 && id < 2.5 ? 0. : .92) * uJour);
  return c;
}`.replace("float trait(float d", "uniform float uCasse_;\nfloat ell2(vec2 q) { vec2 e = q - vec2(.435, .172); e = mat2(.93, -.37, .37, .93) * e; return length(e / vec2(.255, .092)); }\nfloat trait(float d") + /* glsl */ `
// Le trait d'encre : là où la profondeur saute, où la pièce change, où la pente casse.
vec4 masque(vec2 v, float px, out float corne) {
  vec4 s = vec4(0); corne = 0.;
  for (int i = 0; i < 4; i++) { vec2 w = v + (vec2(float(i & 1), float(i >> 1)) - .5) * px * .5 + (i == 1 || i == 2 ? .08 : -.08) * px; vec4 g = lit(w); float e = 0., out_ = 0., vive = 0.; float large = max(.0115, px * .9), ig = floor(g.w);
    for (int k = 0; k < 6; k++) { float a = float(k) * 1.0472 + .3; vec2 di = vec2(cos(a), sin(a)); vec4 b = lit(w + large * di); if (g.w < .5) { out_ = max(out_, step(.5, b.w)); continue; } if (b.w < .5) { e = 1.; continue; } float saut = b.z - g.z, ib = floor(b.w); e = max(e, smoothstep(.055, .11, saut));
      bool pose_ = abs(saut) < .055 && (ig == 1. || ig > 6.5 || ig == 2.) && (ib == 1. || ib > 6.5 || ib == 2.); if (ib != ig) { if (!pose_) e = max(e, step(g.z, b.z + .002)); else if (ig != 8.) e = max(e, floor(lit(w + large * .55 * di).w) == 8. ? .92 : 0.); }
      else { float pli = dot(b.xy - g.xy, di); e = max(e, smoothstep(.45, .85, -pli) * .85); vive = max(vive, smoothstep(.30, .62, pli)); } }
    float hc = step(2., g.w) * step(g.w, 2.95) + step(5., g.w) * step(g.w, 5.95); if (g.w < .5) { for (int k = 0; k < 6; k++) { float a = float(k) * 1.0472 + .3; float b = lit(w + large * vec2(cos(a), sin(a))).w; hc = max(hc, step(2., b) * step(b, 2.95) + step(7., b) * step(b, 7.95)); } corne += hc * .25 * out_; s += vec4(mix(NUIT, feu(.95), hc * uNeon), 1.) * out_; continue; } corne += hc * .25; vec3 pe = peint(w, g, px); if (ig < 2.5 || ig > 6.5) pe = mix(pe, pe * 1.55 + vec3(.055, .045, .05), vive * .8 * (1. - allume)); s += vec4(mix(pe, NUIT, e * (1. - allume)), 1.); }
  return s * .25;
}`;
  O.moule = (G) => { const draw = G.raw(MOULE); return (to, casse, tour, boite = O.BOITE) => draw({ uBoite: boite, uCasse: casse, uTour: tour, uSpot: [0, 0, 1], uTint: [0, 0, 0, 0] }, to); };
  // Un moulage coûte cher : par bandes, une à chaque appel. plan : [[feuille, cassé, boîte], …] ; un() en fait une, reste() dit combien il en manque avant la fin de la pièce n.
  O.moulage = (G, plan, bandes = 8) => {
    const { gl } = G, moule = O.moule(G); let fait = 0;
    const un = () => { if (fait >= plan.length * bandes) return; const [f, casse, boite] = plan[Math.floor(fait / bandes)], b = fait++ % bandes, y = Math.round(f.h * b / bandes); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y, f.w, Math.round(f.h * (b + 1) / bandes) - y); moule(f, casse, O.TOUR0, boite); gl.disable(gl.SCISSOR_TEST); };
    const reste = (n = plan.length) => Math.max(0, n * bandes - fait);
    return { un, reste, finir(n) { while (reste(n)) un(); } };
  };
  O.feuille = (G, haut) => G.target(Math.round(haut * O.BOITE[2] / O.BOITE[3]), Math.round(haut), { near: true });
})();
