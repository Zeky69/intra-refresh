// Manga : la bannière. Une planche en trois cases biseautées : les toits sous la pluie, le sabreur debout, et la lame où passe son regard.
// Les dessins sont tirés une fois ; ensuite la pluie tombe, l'éclat glisse sur la lame, les cases respirent un peu avec la souris.
(() => {
  const I42 = globalThis.I42, M = I42.signature.manga;
  const PLANCHE = /* glsl */ `${M.PRESSE}
uniform sampler2D uToits, uLui, uLame; uniform vec4 uCases; uniform float uPas, uUnit; uniform vec2 uLook; uniform vec3 uCou;
vec4 pose(vec4 s, sampler2D t, vec2 q) { vec2 u = vec2(q.x, uRes.y - q.y) / uRes; if (any(lessThan(u, vec2(0.))) || any(greaterThan(u, vec2(1.)))) return s; vec4 c = texture(t, u); return s * (1. - c.a) + c; }
vec4 sur(vec4 s, vec4 c, float a) { return mix(s, c, clamp(a, 0., 1.)); }
const vec4 N_ = vec4(0, 1, 0, 1), B_ = vec4(0, 0, 0, 1);
float bord(vec2 q, float x, float pente, float n) { return (q.x - x + (q.y - uRes.y * .5) * pente) / sqrt(1. + pente * pente) + (noise(vec2(q.y / uUnit * 9., n)) - .5) * uUnit * .010; }
vec4 render(vec2 _) {
  vec2 q = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), u = q / uUnit; float U = uUnit, m = U * .020, e = U * .0085; const float P = .30;
  vec4 s = B_;                                                                       // le papier, entre les cases
  float a = bord(q, uCases.x, P, 1.), b = bord(q, uCases.y, P, 2.), c = bord(q, uCases.z, P, 3.);
  // à gauche : le noir, qui s'ouvre en trame puis sur les toits
  { float d = -a - m; if (d > -1.) { float x = q.x / uCases.x; vec4 t = vec4(1.); t = vec4(0, 0, 0, 1); t.r = .10 + .42 * smoothstep(.62, .10, q.y / uRes.y) ; vec2 z = q + uLook * vec2(-.010, .006) * U; t = pose(t, uToits, z);
      t = sur(t, B_, pluie(q, vec2(.050, .62) * U, .20, 2.0, U * .0021, 1.) * smoothstep(.45, .8, x)); t = sur(t, N_, pluie(q, vec2(.042, .50) * U, .20, 1.7, U * .0017, 4.) * step(q.y / U, .55) * smoothstep(.55, .8, x) * .9);
      // l'encre lavée : du noir plein sous le texte, puis des poils de pinceau, puis rien
      float poil = noise(vec2(u.x * 1.3, u.y * 34.)) * .55 + noise(vec2(u.x * 2.6, u.y * 90.)) * .45; t = sur(t, N_, smoothstep(-.07, .07, smoothstep(.93, .60, x + .05 * noise(vec2(u.y * 7., 2.))) * 1.25 - .12 - poil * .85)); t = sur(t, N_, smoothstep(e + 1., e - 1., d)); s = sur(s, t, smoothstep(-1., 1., d)); } }
  // au milieu : lui, sur un gris de pluie
  { float d = min(a - m, -b - m); if (d > -1.) { vec2 k = vec2((uCases.x + uCases.y) * .5, uRes.y * .46); vec4 t = vec4(.62 - .50 * smoothstep(.62, .08, length((q - k) / U * vec2(1.1, .75))), 0, 0, 1); t = sur(t, N_, smoothstep(.0, .012, u.y - uRes.y / U + .085 + .012 * noise(vec2(u.x * 14., 1.)))); t = sur(t, B_, step(.62, noise(vec2(u.x * 5., u.y * 110.))) * smoothstep(-.075, -.06, u.y - uRes.y / U)); t = sur(t, B_, pluie(q, vec2(.034, .52) * U, .20, 2.1, U * .0017, 3.));
 t = sur(t, N_, smoothstep(e + 1., e - 1., d)); s = sur(s, t, smoothstep(-1., 1., d)); } }
  // à droite : la lame, et l'éclat qui la remonte
  { float d = min(b - m, -c - m); if (d > -1.) { vec4 t = pose(N_, uLame, q + uLook * vec2(-.016, .010) * U); float x = fract(uT * .13 + .5) * 4.4 - .9, w = (q.x - uCases.y) / U - x + (q.y - uRes.y * .5) / U * .55; float g = smoothstep(.034, .028, abs(w)) + smoothstep(.010, .006, abs(w - .062)); float ye = q.y / U - uRes.y / U * .335 + (q.x - uCases.w) / U * .235; t.g *= 1. - g * step(ye, .155) * step(-.205, ye); t = sur(t, B_, pluie(q, vec2(.085, .80) * U, .20, 2.8, U * .0026, 6.) * .9); t = sur(t, N_, smoothstep(e + 1., e - 1., d)); s = sur(s, t, smoothstep(-1., 1., d)); } }
  { float d = c - m; if (d > -1.) { vec4 t = N_; t = sur(t, B_, pluie(q, vec2(.05, .62) * U, .20, 2.2, U * .002, 5.)); s = sur(s, t, smoothstep(-1., 1., d)); } }
  // lui sort de sa case : l'écharpe et le sabre passent par-dessus les blancs
  s = pose(s, uLui, vent(q + uLook * vec2(.012, -.004) * U, uCou)); s = sur(s, B_, pluie(q, vec2(.090, .74) * U, .20, 2.6, U * .0024, 9.) * smoothstep(-1., 1., a) * smoothstep(1., -1., b));
  return ecran(presse(s, gl_FragCoord.xy, uPas), 1.);
}`;
  M.banner = (G) => {
    const B = M.pinceau(G), draw = G.shader(PLANCHE); let sheets = null, key = "", cases = null, cou = [0, 0, 1];
    return (s) => {
      const { w, h, unit: U, room } = s, now = JSON.stringify([w, h, U, room]);
      if (now !== key) {
        key = now; for (const f of sheets ?? []) G.free(f); sheets = [B.feuille(w, h), B.feuille(w, h), B.feuille(w, h)];
        // les cases se rangent à droite ; sur une bannière étroite, la lame passe hors champ
        const right = w + U * 0.10, lame = Math.min(U * 0.86, w * 0.21), lui = Math.min(U * 0.86, w * 0.24), b = right - lame, a = b - lui; cases = [a, b, right + U, b + lame * 0.53];
        const k = Math.max(h, U) / 1000;
        B.open(sheets[0]); B.tire("toits", { at: [a - U * 0.52, h * 0.54], scale: Math.max(U * 1.62 / 1100, h * 1.12 / 760), steps: 6 }); B.close();
        const o = { at: [a + lui * 0.50 - U * 0.045, h * 0.515], scale: Math.min(k * 0.99, lui * 1.30 / 1000), steps: 7 }; cou = [o.at[0] + (482 - 490) * o.scale, o.at[1] + (173 - 500) * o.scale, o.scale]; B.open(sheets[1]); B.tire("debout", { ...o, only: "nb", ink: M.INK.b, gras: U * 0.007 }); B.tire("debout", o); B.close();
        const kl = Math.max(U * 0.98 / 1100, lame * 1.62 / 1100); B.open(sheets[2]); B.tire("lame", { at: [b + lame * 0.53, h * 0.335], scale: kl, turn: -0.17, mid: [575, 262], steps: 7 }); B.close();
      }
      draw(s.base({ uToits: sheets[0], uLui: sheets[1], uLame: sheets[2], uCases: cases, uPas: Math.max(4, Math.round(U / 105)), uUnit: U, uCou: cou, uLook: [s.look.x, s.look.y] })); G.finish({ bloom: 0 });
    };
  };
})();
