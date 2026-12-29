// Phénix : l'arrivée. Une plume se consume en tombant dans le noir ; de sa cendre s'ouvrent deux ailes, plume par plume, jusqu'aux bords ; l'oiseau s'élève,
// fait le tour de la photo et sa traîne en dessine l'anneau. Sur son passage, le papier noir brûle et découvre la page.
(() => {
  const I42 = globalThis.I42, P = I42.signature.phenix, { KIND, RAD, mix, soft, blend, roll } = P, { clamp, seg, ease, work } = I42.signature.tools;
  // Le papier : un noir profond, un peu de rouge au cœur.
  const PAPER = /* glsl */ `out vec4 o;
void main() { vec2 p = gl_FragCoord.xy / uRes.y, q = p - vec2(.5 * uRes.x / uRes.y, .46);
  vec3 c = vec3(.0042, .0026, .0032) + tinted(vec3(.0150, .0014, .0018), 1.) * exp(-dot(q, q) * 4.5);
  o = vec4(c, fbm(p * 26. + fbm(p * 60.) * .8)); }`;
  // Où en est le feu : la distance au trou, en hauteurs d'écran (petite image, lisse).
  const FIELD = /* glsl */ `uniform vec4 uDots[30]; out vec4 o;
void main() { vec2 p = gl_FragCoord.xy / uRes * vec2(uSpot.x, uSpot.y); float d = 9.; for (int i = 0; i < 30; i++) { if (uDots[i].z <= 0.) continue; float e = length(p - uDots[i].xy) - uDots[i].z, h = max(.10 - abs(d - e), 0.) / .10; d = min(d, e) - h * h * .025; } o = vec4(d); }`;
  // Le papier troué : un liseré incandescent très fin, une lèvre grise qui se recroqueville, son ombre sur la page.
  const SHEET = /* glsl */ `uniform sampler2D uPaper, uField; uniform float uPx, uFade; out vec4 o;
void main() { vec2 u = gl_FragCoord.xy / uRes; vec4 c = texture(uPaper, u); float d = texture(uField, u).r;
  if (d < -.09) { o = vec4(0); return; }
  float n = c.a, fine = noise(gl_FragCoord.xy * .16) - .5; d += (n - .47) * .060 + fine * .004; float px = d / uPx;
  float paper = smoothstep(-.8, .8, px); vec3 k = c.rgb, fire = mix(vec3(3.2, .74, .10), uTint.rgb / max(luma(uTint.rgb), .05) * .9, uTint.a);
  k = mix(k, vec3(.030, .023, .021) * (.4 + 1.1 * n + fine), smoothstep(13., 1., px) * .9);
  float live = smoothstep(.36, .62, noise(gl_FragCoord.xy * .018 + uT * .35));
  k += fire * (smoothstep(2.4, .4, px) * (.12 + 1.2 * live) + smoothstep(22., 0., px) * .016 * live) + vec3(2.6, 1.9, .9) * smoothstep(1.3, .2, px) * live * .6;
  float under = (1. - paper) * smoothstep(-20., 0., px) * .55; o = vec4(k * paper, paper + under) * uFade; }`;

  const HANG = 15; // autant de points que la traîne du cadre (P.KNOTS)
  // L'oiseau en gloire : b = 1, ailes hautes ; -1, ailes basses. o : de fermées (0) à ouvertes (1). calm : la traîne retombe droite. Origine au milieu du corps.
  function glory(b, o, t, calm = 0) {
    const k = (b + 1) / 2, hinge = (low, high, shut) => mix(shut, mix(low, high, k), o), bone = [hinge(-30, 34, 78), hinge(-12, 54, 92), hinge(-34, 20, 86)], fan = [hinge(-122, -84, 62), hinge(-96, -26, 80), hinge(-66, 44, 92)];
    const flex = -0.10 * Math.cos(k * 3.14) * o, near = [-3, -4, -6], far = [9, 10, 14], tilt = (list, by, e) => list.map((a, i) => (e > 0 ? a : 180 - a) + e * by[i] * o); // de trois quarts : une aile vient vers nous, l'autre s'éloigne
    return { axis: [[0.10, -0.35, 0.050], [0.075, -0.235, 0.096], [0.03, -0.10, 0.140], [-0.02, 0.03, 0.152], [-0.03, 0.15, 0.106], [0.005, 0.25, 0.080], [0.025, 0.345, 0.066], [-0.012, 0.445, 0.058]],
      head: { at: [-0.050, 0.478], a: 178, size: 0.50, lid: 0, crest: 0.5 }, right: { at: [0.075, 0.08], out: 1, bone: tilt(bone, near, 1), fan: tilt(fan, near, 1), size: 1.0, long: 1.04, flex }, left: { at: [-0.10, 0.09], out: -1, bone: tilt(bone, far, -1), fan: tilt(fan, far, -1), size: 0.86, long: 1.04, flex },
      feet: [{ at: [-0.05, -0.42], size: 0.2 }, { at: [0.08, -0.42], size: 0.2 }], hips: [[-0.05, -0.24], [0.07, -0.25]], rump: -72,
      trains: P.TRAIN.map((_, i) => { const f = (i - 2.5) / 2.5, long = 0.95 + 0.25 * Math.cos(f * 1.4) + 0.12 * roll(i); return Array.from({ length: HANG }, (_, n) => { const u = n / (HANG - 1), a = (-80 + f * 15 + (f + 0.35) * 92 * (1 - calm) * u * u) * RAD + 0.10 * u * Math.sin(t * 1.6 - u * 3 + i); return [0.10 + f * 0.03 + Math.cos(a) * long * u, -0.33 + Math.sin(a) * long * u]; }); }) };
  }

  P.arrival = (G) => {
    const Q = P.quill(G), L = P.list(2600), prepare = work(Q.prepare("arrive")), paper = G.raw(PAPER), field = G.raw(FIELD), sheet = G.raw(SHEET);
    let bed = null, map = null, key = "";
    const draw = (s) => {
      prepare(); const { w, h, p, t } = s, S = [s.spot.x, h - s.spot.y], r = s.spot.r, u = s.base({}), px = h / 900, now = `${w} ${h}`;
      if (now !== key) { key = now; G.free(bed); G.free(map); bed = G.target(w, h); map = G.target(Math.round(w / 6), Math.round(h / 6)); paper(s.base({}), bed); }
      const big = Math.min(w * 0.375, h * 0.60) / 0.95;

      // ---- Le vol : où est l'oiseau, vers où il monte, à quelle taille ----
      const T0 = 0.475, T1 = 0.875, keys = [[0.5 * w, 0.52 * h], [0.51 * w, 0.55 * h], [0.51 * w, 0.62 * h], [mix(S[0], 0.5 * w, 0.68), Math.min(0.74 * h, S[1] + 1.3 * r)], [mix(S[0], 0.5 * w, 0.24), Math.min(0.88 * h, S[1] + 1.3 * r)], [S[0] - 1.42 * r, S[1] + 0.55 * r], [S[0] - 0.80 * r, S[1] - 1.45 * r], [S[0] + 0.95 * r, S[1] - 1.40 * r], [S[0] + 1.62 * r, S[1] - 0.05 * r], [S[0] + 0.70 * r, S[1] + 1.25 * r], [S[0] - 0.55 * r, S[1] + 1.18 * r]];
      const where = (q) => P.spline(keys, clamp((q - T0) / (T1 - T0))), way = (q) => { const a = where(q - 0.006), b = where(q + 0.006); return [b[0] - a[0], b[1] - a[1]]; };
      // Le cap, déroulé : il monte, vire à gauche, descend, passe dessous, remonte ; un tour entier.
      const TURN = [0, -5, 16, 62, 112, 186, 256, 316, 352, 366, 360], turn = P.spline(TURN.map((a) => [a]), clamp((p - T0) / (T1 - T0)))[0];
      const size = mix(big, r * 0.85, ease.both(seg(p, 0.50, 0.73))), rise = ease.out(seg(p, 0.13, 0.40));

      // ---- Le papier et le feu ----
      const dots = new Float32Array(120); let n = 0; const dot = (x, y, from, speed = 1) => { const a = p - from; if (n < 30) dots.set([x / h, y / h, a > 0 ? (0.05 + 3.1 * a) * Math.min(1, a * 14) * speed + 5 * a * a : 0, 0], n++ * 4); };
      for (const e of [-1, 1]) for (let i = 0; i < 5; i++) dot(w * 0.5 + e * big * (0.30 + 0.36 * i), h * (0.60 - 0.035 * i * i), 0.505 + 0.018 * (4 - i) + 0.008 * (e + 1), 0.8);
      for (let i = 0; i < 18; i++) { const q = mix(0.53, 0.80, i / 17), [x, y] = where(q); dot(x, y, q + 0.012, 0.55); }
      field(s.base({ uDots: dots, uSpot: [w / h, 1, 1] }), map); sheet(s.base({ uPaper: bed, uField: map, uPx: 1 / 900, uFade: 1 - seg(p, 0.84, 0.90) }), G.scene);

      L.clear();
      // ---- Acte I : la plume tombe et se consume ----
      const f = seg(p, -0.06, 0.24);
      if (p < 0.25) {
        const x = 0.5 * w + 0.055 * w * Math.sin(f * 5.2 + 0.4) * (1 - 0.5 * f), y = h * mix(0.80, 0.33, f ** 1.15), a = -100 * RAD + 0.55 * Math.cos(f * 5.2 + 0.4), long = h * 0.56, burn = ease.both(seg(p, 0.0, 0.215)) * 0.985, pts = Array.from({ length: 13 }, (_, i) => { const v = i / 12 - 0.5, c = a + Math.PI + v * 0.75; return [x + Math.cos(c) * v * long - Math.sin(a) * v * v * long * 0.2, y + Math.sin(c) * v * long]; });
        L.path(pts, long * 0.115, KIND.second, { tone: 0.26, burn, seed: 0.37, shade: 1.05 * Math.min(1, (p + 0.03) * 40) });
        // Des cendres se détachent là où elle brûle.
        for (let i = 0; i < 46; i++) { const b = 0.02 + 0.19 * i / 46, age = (p - b) * s.length; if (age < 0 || age > 0.95) continue; const v = clamp(1.10 - b / 0.215 * 1.15), q = pts[Math.round(clamp(v) * 12)], k = age / 0.95, side = (roll(i) - 0.5); L.plume(q[0] + side * long * 0.16 + Math.sin(age * 5 + i) * 14 * px, q[1] - (30 + 130 * k) * px * (0.4 + roll(i + 0.4)) + 26 * px * k, -1.2 + 2 * roll(i + 0.7) + age * 2, (7 + 13 * roll(i + 0.2)) * px, (2.2 + 2 * roll(i + 0.3)) * px, KIND.spark, { shade: (1 - k) ** 1.5 * (i % 3 ? 0.35 : 1) }); }
      }

      // ---- Acte II : les ailes s'ouvrent, puis battent ; il s'envole ----
      if (p > 0.160) {
        const open = ease.both(seg(p, 0.17, 0.43)), settle = Math.sin(seg(p, 0.40, 0.50) * Math.PI), beat = p < 0.475 ? 1 - 0.10 * settle : (() => { const q = p - 0.475; return q < 0.09 ? mix(1, -0.30, ease.both(q / 0.09)) : 0.35 - 0.65 * Math.cos((q - 0.09) * 27) * mix(1, 0.6, seg(p, 0.70, 0.86)); })();
        const at = where(p), glide = [at[0], at[1] - (1 - rise) * 0.20 * h + 0.012 * h * Math.sin(p * 30) * seg(p, 0.2, 0.4) * (1 - seg(p, 0.45, 0.5))];
        let B = P.moved(glory(beat, open, t, soft(p, 0.455, 0.545)), glide, size * mix(0.62, 1, rise), turn);
        // La traîne suit le chemin parcouru.
        const drag = soft(p, 0.525, 0.61); if (drag > 0) { const slow = 0.555, trace = (q) => { let [x, y] = where(q); if (q < slow) { const e = slow - q; [x, y] = where(slow); x += 0.10 * w * e - 1.4 * w * e * e; y -= 5.2 * h * e; } return [x, y]; }; // avant l'envol, elle pend sous lui
          const mine = (q, i, v) => { const [x, y] = trace(q), a = trace(q - 0.02), b = trace(q + 0.02), d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, k = mix(big, r * 0.85, ease.both(seg(q, 0.50, 0.73))), off = ((i - 2.5) / 2.5) * 0.34 * k * Math.sin(v * 2.4); return [x - d[0] / l * 0.40 * k - d[1] / l * off, y - d[1] / l * 0.40 * k + d[0] / l * off]; };
          B.trains = B.trains.map((line, i) => line.map((e, n) => { const v = n / (HANG - 1), q = p - v * (0.075 + 0.075 * roll(i + 0.5)) * mix(0.85, 1.25, seg(p, 0.6, 0.78)); return blend(e, mine(q, i, v), drag * Math.min(1, v * 5)); }));
          for (let z = 0; z < 4; z++) B.trains = B.trains.map((line) => line.map((e, n) => (n && n < HANG - 1 ? blend(e, blend(line[n - 1], line[n + 1], 0.5), 0.6 * drag) : e))); } // un pli s'arrondit
        const land = ease.both(seg(p, 0.775, 0.905)), C = S;
        if (land > 0) { const F = P.moved(P.perched(t), C, r, 360); 
          // La traîne se referme en tournant autour de la photo, jamais à travers.
          const polar = (line) => { let last = null; return line.map(([x, y]) => { let a = Math.atan2(y - C[1], x - C[0]); if (last === null) { while (a < -1.9) a += 2 * Math.PI; } else { while (a - last > Math.PI) a -= 2 * Math.PI; while (a - last < -Math.PI) a += 2 * Math.PI; } last = a; return [a, Math.hypot(x - C[0], y - C[1])]; }); };
          const trains = F.trains.map((line, i) => { const from = polar(B.trains[i]), to = polar(line); return line.map((e, n) => { const [a, d] = blend(from[n], to[n], land); return [C[0] + Math.cos(a) * d, C[1] + Math.sin(a) * d]; }); }); B = land >= 1 ? F : { ...blend({ ...B, trains: 0 }, { ...F, trains: 0 }, land), trains }; B.right.out = 1; B.left.out = -1; }
        // Chaque plume naît à son tour, du corps vers la pointe, la braise au bord.
        const birth = (q) => seg(p, 0.165 + 0.150 * (q + 0.4) / 1.4, 0.265 + 0.150 * (q + 0.4) / 1.4), grow = (q) => ease.out(birth(q)), warm = (q) => { const k = birth(q); return 1.3 * k * (1 - k) ** 1.2 * 2 + 0.16 * Math.exp(-(((p - 0.455 - 0.05 * q) / 0.02) ** 2)); };
        const lit = 1, unit = mix(size, r, land), k = seg(p, 0.86, 0.93);
        const ember = (e, i) => { const x = ((t * 0.16 + i * 0.37) % 1) * 1.9; return k * (i % 3 === 1 ? 0.55 * Math.exp(-(((e - x) / 0.09) ** 2)) : 0) + (1 - k) * 0.5 * Math.exp(-(((e - (p - 0.30) * 6 + i * 0.05) / 0.10) ** 2)); };
        P.thread(L, S, r, Math.max(0.001, ease.both(seg(p, 0.70, 0.86))));
        if (p < 0.70) L.n -= 32;
        const growTail = ease.out(seg(p, 0.24, 0.44)); if (growTail < 1) B.trains = B.trains.map((line) => line.map((e) => blend(line[0], e, Math.max(0.02, growTail))));
        P.whole(L, B, { t, unit: unit * mix(0.5, 1, growTail), ring: land, wings: p < 0.45 ? { grow, heat: warm, shade: lit } : {}, left: { shade: mix(0.95, 0.76, land) }, feet: seg(p, 0.84, 0.90), glow: 0.7 * (1 - soft(p, 0.26, 0.40)), birth: p < 0.42 ? (q) => ease.out(seg(p, 0.180 + 0.09 * Math.abs(q - 0.62), 0.245 + 0.09 * Math.abs(q - 0.62))) : null, show: soft(p, 0.212, 0.250), ember });
        // La cendre s'embrase : une gerbe de langues hautes, d'où il sort.
        const burst = soft(p, 0.160, 0.200) * (1 - soft(p, 0.235, 0.305)); if (burst > 0.01) for (let i = 0; i < 26; i++) { const v = ((i * 7) % 26) / 25 * 2 - 1, k = 1 - Math.abs(v), up = seg(p, 0.160, 0.27); L.plume(0.5 * w + v * 0.075 * w * (1 + up), h * (0.17 + 0.05 * Math.abs(v) + 0.10 * roll(i)), 1.57 - v * (0.35 + 0.35 * up) + 0.08 * Math.sin(t * 5 + i), h * (0.18 + 0.26 * k * roll(i + 0.3) + 0.26 * k) * (0.35 + 0.85 * up), h * (0.030 + 0.035 * roll(i + 0.6)), KIND.flame, { bend: v * 0.5, tone: -0.22 + 0.12 * roll(i + 0.8), shade: burst, seed: roll(i + 0.9) }); }
        // Des braises, rares : elles montent des ailes qui s'ouvrent, puis tombent du battement.
        for (let i = 0; i < 54; i++) { const b = i < 30 ? 0.19 + 0.24 * roll(i) : 0.48 + 0.25 * roll(i), age = (p - b) * s.length; if (age < 0 || age > 0.9) continue; const e = age / 0.9, [x, y] = where(b), l = big * (i < 30 ? 1.5 : 0.6) * (roll(i + 0.3) - 0.5) * 2 * (b < 0.45 ? seg(b, 0.15, 0.42) : mix(1, 0.3, seg(b, 0.5, 0.75))), rise_ = i < 30 ? 1 : -0.7; L.plume(x + l + 24 * px * Math.sin(age * 4 + i * 2), y + 0.25 * Math.abs(l) + rise_ * 120 * px * e * (0.5 + roll(i + 0.6)), 1.57 * rise_ + Math.sin(age * 5 + i) * 0.7, (7 + 11 * roll(i + 0.1)) * px, (1.2 + 1.3 * roll(i + 0.2)) * px, KIND.spark, { shade: Math.sin(Math.min(1, e * 1.05) * Math.PI) }); }
      }
      Q.draw(L, G.scene, { tint: u.uTint, hole: [...S, r * 0.985 * ease.both(seg(p, 0.80, 0.885))], light: [Math.cos(2.2 + 0.25 * Math.sin(t * 0.4)), Math.sin(2.2 + 0.25 * Math.sin(t * 0.4))], t, clear: false, steps: p < 0.7 ? 14 : 10 });
      G.finish(P.FINISH);
    };
    return Object.assign(draw, { ready: prepare });
  };
})();
