// Signature « Dragon » : un œil géant s'ouvre dans les écailles, sa pupille se resserre et te fixe ; on plonge dedans. De l'autre côté, le dragon
// vient s'enrouler autour de la photo : c'est le cadre. L'œil est dans dragon-oeil.js, le corps dans dragon-corps.js.
(() => {
  const I42 = globalThis.I42;
  const { seg, ease, mix } = I42.signature.tools;
  I42.signature.add("dragon", { time: 3300, colour: "#b8772e", span: 2.05, fine: 1.1, ground: "#010102", cover: "#3a2a1a",
    make(G, kind) {
      const { dragon } = I42.signature;
      if (!G.images.studio) G.image("studio", I42.studio);
      const stage = dragon.forge(G, { fine: 1536 }), maps = { grain: stage.bake(dragon.GRAIN, 512), fibres: stage.bake(dragon.FIBRES, 1024) };
      if (kind === "cover") return dragon.banner(G, stage, maps);
      const full = kind === "arrive", beast = dragon.serpent(G, stage, maps), gaze = full ? dragon.gaze(G, stage, maps) : null;
      const last = G.shader(`${dragon.TOUCH}\nuniform sampler2D uSkin; uniform float uFull, uNight;\nvec4 render(vec2 p) { vec4 c = touch(p); if (uFull < .5) return c; vec2 u = gl_FragCoord.xy / uRes; vec4 f = unpack_(texture(uSkin, u)); f.rgb *= 1. - .62 * smoothstep(.30, 1.05, length((u - .5) * vec2(1.25, 1.15)) * 1.35); // les coins s'éteignent
  c.a = max(c.a, uNight); return f + c * (1. - f.a); }`);
      let near = null, skin = null;
      return (s) => {
        if (near?.w !== s.w || near.h !== s.h) { G.free(near); G.free(skin); near = stage.sheet(s.w, s.h); skin = full ? stage.sheet(s.w, s.h) : null; }
        const pose = dragon.idle(s.t, s.look), p = s.p, inside = full && p < 0.74;
        let seen = { uSunX: [1, 0, 0], uSunY: [0, 1, 0], uSunZ: [0, 0, 1], uShade: stage.shade, uEye: [0, 0, 0, 0] };
        if (full) pose.slide -= 13.5 * (1 - ease.out(seg(p, 0.45, 0.905)) ** 1.25);
        if (!full || p > 0.46) seen = beast(s, near, pose); // avant, il est encore loin
        let night = 0;
        if (inside) {
          const lids = ease.back(seg(p, 0.07, 0.22), 1.1), dive = seg(p, 0.41, 0.73), zoom = Math.exp(3.4 * dive ** 1.9) * (1 + 0.10 * ease.both(seg(p, 0, 0.5))), snap = ease.fast(seg(p, 0.22, 0.36)), go = ease.both(seg(p, 0.45, 0.68));
          const unit = Math.min(s.w * 0.19, s.h * 0.30), slow = Math.sin(p * 31) * 0.012;
          night = 1 - ease.both(seg(p, 0.50, 0.66));
          gaze(s, skin, {
            eye: [mix(s.w * 0.5, s.spot.x, go), mix(s.h * 0.5, s.h - s.spot.y, go), unit * zoom], open: [lids, Math.min(1, lids * 0.96 + 0.04)], slit: mix(mix(0.50, 0.085, snap), 0.42, ease.both(dive)),
            look: [mix(0.42, 0, ease.fast(seg(p, 0.20, 0.28))) + slow, mix(-0.10, 0, ease.fast(seg(p, 0.20, 0.28)))], power: ease.both(seg(p, 0, 0.10)) * mix(1, 0.7, dive), glow: seg(p, 0.08, 0.24) * (0.8 + 0.5 * snap), veil: ease.both(seg(p, 0.12, 0.25)),
            through: 1, ring: [0.62 * Math.sin(Math.PI * seg(p, 0.22, 0.44)), seg(p, 0.22, 0.44) * 3.6], key: [mix(-0.95, -0.55, ease.out(seg(p, 0, 0.35))), 0.55, mix(0.22, 0.60, ease.out(seg(p, 0, 0.35)))],
          });
        }
        last(s.base({ uBeast: near, uSkin: inside ? skin : near, uFull: inside ? 1 : 0, uNight: night, ...seen }));
        G.finish({ bloom: inside ? 0.12 : 0, gain: 1.15 });
      };
    } });
})();
