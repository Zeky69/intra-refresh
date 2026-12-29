// Baleine céleste : la bannière. Le soir, la mer miroir ; à droite, la baleine passe devant le soleil, l'eau ruisselle d'elle ; la fille lève sa lanterne.
(() => {
  const I42 = globalThis.I42, B = I42.signature.baleine;
  const X = 0.55, EYE = 3.2, LONG = 1.02;
  const PLAN = {
    box: [-2.4, B.SEA, 4.8, 0.76], size: [3000, 475], fine: 0.62, seed: 4, sun: [X, B.SEA + 0.20, 0.235], girl: 300,
    back: [{ x: -2.1, low: 0.30, high: 0.50, wide: 0.16, n: 9 }, { x: -1.35, low: 0.30, high: 0.42, wide: 0.17, n: 9 }, { x: -0.98, low: 0.30, high: 0.47, wide: 0.14, n: 9 }, { x: -0.30, low: 0.30, high: 0.40, wide: 0.15, n: 9 }, { x: 0.02, low: 0.30, high: 0.37, wide: 0.12, n: 8 }, { x: 1.02, low: 0.30, high: 0.42, wide: 0.13, n: 8 }, { x: 2.2, low: 0.30, high: 0.5, wide: 0.16, n: 9 }],
    main: [{ x: 1.50, low: 0.28, high: 0.93, wide: 0.23, n: 20, lean: 0.10 }, { x: 1.22, low: 0.28, high: 0.60, wide: 0.15, n: 13, z: 0.1 }, { x: 1.88, low: 0.28, high: 0.74, wide: 0.20, n: 14 }, { x: 1.02, low: 0.28, high: 0.42, wide: 0.10, n: 9, z: 0.2 },
      { x: -0.72, low: 0.28, high: 0.60, wide: 0.17, n: 14, lean: -0.1 }, { x: -0.48, low: 0.28, high: 0.46, wide: 0.13, n: 10, z: 0.1 }, { x: -1.02, low: 0.28, high: 0.45, wide: 0.15, n: 10, z: 0.1 }, { x: -1.70, low: 0.28, high: 0.62, wide: 0.19, n: 14 }],
  };
  const VIEW = () => /* glsl */ `${B.SCENE()} vec4 render(vec2 _) { vec2 u = gl_FragCoord.xy / uRes; vec3 c = scene(uView.xy + u * uView.zw); float day = smoothstep(.14, .60, u.x); c = mix(mix(vec3(luma(c)) * vec3(.13, .09, .28), c * vec3(.14, .12, .22), .6), c, day * day); return vec4(c, 1.); }`;
  B.banner = (G) => {
    const body = B.body(G), splash = B.splash(G, 420), all = G.shader(VIEW()); let layer = null, field = null;
    const S = B.stage(G, PLAN, [(u, to) => { const t = G.target(8, 8); body({ uBone: new Float32Array(192), uView: [0, 0, 1, 1], uLong: 1, uEye: 1 }, t); splash([], 0, [0, 0, 1, 1], t); all({ ...u, uField: t, uWhale: t, uView: [0, 0, 1, 1], uSpot: [4, 4, 1], uCam: [0, 0, 1] }, to); G.free(t); }]);
    return Object.assign((s) => {
      const { w, h, t, room } = s, tall = Math.min(1, 4.5 / (w / h)), wide = tall * w / h, x0 = Math.max(-2.35, Math.min(2.35 - wide, X - Math.max(0.55, Math.min(0.78, room.x)) * wide)), view = [x0, (1 - tall) * 0.3, wide, tall];
      if (layer?.w !== w || layer.h !== h) { G.free(layer); G.free(field); layer = G.target(w, h); field = G.target(w >> 1, h >> 1); }
      S.pose(t, { wind: 0.62 + 0.18 * Math.sin(t * 0.7), lift: 1, rock: 0.014 * Math.sin(t * 0.8) });
      // Un arc lent au-dessus de la mer, de droite à gauche ; elle ondule et respire.
      const cx = X + 0.06, cy = 0.63 + 0.016 * Math.sin(t * 0.45), path = B.path([[1.10, 0.13, -0.30, 1.75], [0.72, 0.035, -0.16, 1.95], [0.36, 0.030, 0, 2.70], [-0.06, 0.085, 0.10, 2.88], [-0.42, 0.045, 0.18, 2.86], [-0.80, -0.06, 0.24, 2.84]]);
      const spine = B.spine(path, path.long * 0.80, LONG, { t, swim: 0.9, beat: 1.1 });
      body(s.base({ uBone: spine, uView: [view[0] - cx, view[1] - cy, wide, tall], uFin: [-0.62 + 0.16 * Math.sin(t * 0.8), -0.45 + 0.14 * Math.sin(t * 0.8 + 0.5), 0.62 + 0.08 * Math.sin(t * 0.8 + 1), 0.45], uFluke: 0.24 * Math.sin(t * 1.1 - 4.4), uLong: LONG, uEye: EYE, uInk: 0.0052, uSun: [-0.25, 0.75, 0.42, 1], uStar: 1.1, uGlow: 0.5, uBack: 0.4 }), layer);
      // L'eau qui ruisselle de la nageoire et de la queue, sans fin.
      const jets = [];
      for (let i = 0; i < 6; i++) { const every = 1.5, start = Math.floor(t / every - i / 6) * every + i / 6 * every, n = [9, 11, 13, 16, 19, 22][i], b = n * 8, side = LONG * [0.085, 0.072, 0.058, 0.040, 0.026, 0.02][i]; jets.push([cx + spine[b] - spine[b + 4] * side, cy + spine[b + 1] - spine[b + 5] * side, start, 0.8, 0.045, 0.02, 1.0, 0, 0.0062, 0.42, 1.25, 0.75]); }
      splash(jets, t, view, field);
      const g = B.girlAt(X - 0.50, 0.155, 0.235); all(s.base({ ...S.uniforms(), uField: field, uWhale: layer, uView: view, uGirlAt: g, uLamp: [g[0] + (B.lamp[0] - B.girlBox.x) * 0.235, g[1] + (B.lamp[1] - B.girlBox.y) * 0.235], uCam: [0.05 * s.look.x, 0, 1], uDark: 0, uWet: 1, uLine: B.SEA - 0.06, uSwell: 0, uSwell_x: 0, uWhaleOn: 1 }));
      G.finish({ bloom: 0.14, spread: 0.5 });
    }, { ready: S.ready });
  };
})();
