// Anime : la bannière. Le soir peint, la ville, et à droite la silhouette debout au bord du toit, la main tendue vers la comète qui se défait.
(() => {
  const I42 = globalThis.I42, A = I42.signature.anime;
  const X = 0.62; // la place de la silhouette dans la scène
  const PLAN = {
    box: [-2.3, 0, 4.6, 1.04], size: [3000, 678], fine: 0.68, town: [-2.35, 0, 4.7, 0.42], roof: [-2.35, 0, 4.7, 1.04], pixels: 720, figPixels: 440, seed: 4, sun: [X + 0.30, 0.10], low: 0.15, fig: [X, 0.174, 0.47],
    // [x, y, rayon, avancée] : trois montagnes de nuages, et une chaîne lointaine derrière la ville.
    back: [[-2.1, 0.12, 0.24], [-1.72, 0.10, 0.20], [-0.75, 0.10, 0.22], [-0.42, 0.14, 0.20, 0.05], [-0.10, 0.10, 0.19], [0.22, 0.17, 0.24], [0.52, 0.12, 0.20, 0.05], [1.9, 0.2, 0.3], [2.2, 0.15, 0.25]],
    main: [[1.18, 0.80, 0.25, -0.1], [1.52, 0.70, 0.24, -0.15], [0.93, 0.60, 0.19], [1.30, 0.52, 0.27, 0.05], [0.80, 0.36, 0.20, 0.10], [1.72, 0.42, 0.26], [1.08, 0.28, 0.25, 0.20], [1.50, 0.22, 0.26, 0.24], [2.0, 0.24, 0.26, 0.15], [0.62, 0.16, 0.17, 0.25],
      [-1.42, 0.38, 0.20], [-1.68, 0.26, 0.20, 0.05], [-1.18, 0.22, 0.20, 0.12], [-1.45, 0.14, 0.22, 0.2], [-0.92, 0.10, 0.14, 0.2]],
    near: { roof: [X - 0.16, 2.4, 0.165], tank: [X + 0.50, 1.05], mast: [[X + 0.86, 0.40, 1.1]], post: [X - 0.98, 0, 0.74, 0.95], far: [[-2.8, 0.92], [2.6, 0.86]] },
  };
  const VIEW = () => /* glsl */ `${A.SCENE()} vec4 render(vec2 _) { vec2 u = gl_FragCoord.xy / uRes; float k; vec3 c = scene(uView.xy + u * uView.zw, k);
  float day = smoothstep(.12, .66, u.x); c = mix(mix(vec3(luma(c)) * vec3(.10, .15, .27), c * vec3(.13, .15, .20), .5), c, day * day) * mix(.8, 1., day);
  c *= 1. - .24 * smoothstep(.70, .92, u.x) * smoothstep(.12, .24, u.y) * smoothstep(.50, .27, u.y); return vec4(c, 1.); }`; // à gauche, sous les textes, le soir est déjà tombé
  A.banner = (G) => {
    const energy = A.energy(G), all = G.shader(VIEW()), S = A.stage(G, PLAN, [() => A.warm(G, energy), (u) => { const t = G.target(8, 8); all({ ...u, uFx: t, uFxOn: 1, uView: [0, 0, 1, 1], uSpot: [4, 4, 1], uCam: [0, 0, 1], uSun: [0, 0, 1], uComet: [0, 0, 1, 1] }, A.spare(G)); G.free(t); }]); let fx = null;
    const draw = (s) => {
      const { w, h, t, room } = s, tall = Math.min(1, 4.35 / (w / h)), wide = tall * w / h, x0 = Math.max(-2.25, Math.min(2.25 - wide, X - Math.max(0.56, Math.min(0.80, room.x + 0.03)) * wide)), view = [x0, 0, wide, tall], unit = h / tall;
      if (fx?.w !== w || fx.h !== h) { G.free(fx); fx = G.target(w, h); }
      S.pose(t, { wind: 0.95 + 0.22 * Math.sin(t * 0.7) + 0.1 * Math.sin(t * 1.9), reach: 0.93 + 0.05 * Math.sin(t * 0.5) });
      const head = [X - 0.62 - 0.010 * Math.sin(t * 0.3), Math.min(0.765, tall - 0.115) + 0.006 * Math.sin(t * 0.43)], dir = [-0.93, -0.36], bits = [];
      for (let i = 0; i < 6; i++) { const a = -0.36 + 0.13 * i + 0.02 * Math.sin(t * 0.6 + i), d = 0.10 + 0.055 * ((i * 5) % 6), l = 0.10 + 0.03 * ((i * 7) % 4), o = [Math.cos(a + 2.78), Math.sin(a + 2.78) * -1], q = [head[0] + o[0] * d + 0.05, head[1] + o[1] * d - 0.02]; bits.push(q[0], q[1], q[0] - dir[0] * l, q[1] - dir[1] * l); }
      energy(s, { spot: { x: (head[0] - x0) * unit, y: h - head[1] * unit, r: 0.105 * unit }, way: [...dir, 1.35], rich: 0.6 }, fx);
      all(s.base({ ...S.uniforms(), uFx: fx, uFxOn: 1, uView: view, uCam: [0.035 * s.look.x + 0.05 * Math.sin(t * 0.05), 0.010 * s.look.y, 1], uStars: 1, uBits: new Float32Array(bits), uComet: [...head, 0.22, 1.05 + 0.08 * Math.sin(Math.floor(t * 12) * 2.1)], uSun: [...PLAN.sun, 1] }));
      G.finish({ bloom: 0.12, spread: 0.5 });
    };
    return S.ready ? Object.assign(draw, { ready: S.ready }) : draw;
  };
})();
