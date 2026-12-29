// Signature « Dragon » : la bannière. Son flanc en très gros plan ; un souffle le parcourt et soulève les écailles de proche en proche, la braise passe dessous.
// Là où la bannière est vide, l'œil s'entrouvre de temps en temps, regarde, cligne, et se referme.
(() => {
  const I42 = globalThis.I42;
  const { seg, ease } = I42.signature.tools;
  I42.signature.dragon.banner = (G, stage, maps) => {
    const { gaze, PACK } = I42.signature.dragon, eye = gaze(G, stage, maps, -17.2);
    const last = G.shader(`${PACK} uniform sampler2D uSkin; uniform vec2 uRoom; uniform float uFlip;
vec4 render(vec2 _) { vec2 u = gl_FragCoord.xy / uRes; vec4 c = unpack_(texture(uSkin, u)); float away = (uRoom.x - u.x) * uFlip, far = length((u - uRoom) * vec2(uRes.x / uRes.y, 1.) * vec2(.62, .9));
  return vec4(c.rgb * mix(.24, 1., smoothstep(.56, .14, away)) * mix(1., .45, smoothstep(.75, 1.7, far)), 1.); }`); // assez sombre et calme sous les textes
    let skin = null;
    return (s) => {
      if (skin?.w !== s.w || skin.h !== s.h) { G.free(skin); skin = stage.sheet(s.w, s.h); }
      const flip = s.room.x < 0.45 ? -1 : 1, unit = Math.max(s.unit * 0.25, s.w / 19.5), side = Math.max(flip > 0 ? 1 - s.room.x : s.room.x, (unit * 2.05) / s.w), x = flip > 0 ? 1 - side : side, y = s.room.y;
      const t = s.t, k = (t + 0.4) % 13, wink = Math.max(0, 1 - Math.abs(k - 6.1) / 0.16), up = ease.both(seg(k, 0.6, 2.4)) * (1 - ease.both(seg(k, 8.2, 9.8))), open = 0.05 + (0.62 + 0.05 * Math.sin(t * 0.9)) * up * (1 - wink);
      const look = [ease.both(seg(k, 3.6, 4.0)) * -0.34 * (1 - ease.both(seg(k, 6.0, 6.3))) + s.look.x * 0.3 * flip + 0.02 * Math.sin(t * 2.3), s.look.y * 0.16 - 0.10];
      const go = ((t + 5.2) % 13) / 13, front = 5 - go * 26, sweep = Math.sin(t * 0.23) * 0.22 + s.look.x * 0.15 * flip;
      eye(s, skin, { eye: [x * s.w, (1 - y) * s.h, unit], flip, open: [open, 0.35 + 0.65 * open], slit: 0.13 + 0.04 * Math.sin(t * 0.7) + 0.22 * (1 - up), look, power: 0.95, glow: 0.15 + 0.85 * up, veil: 1 - 0.5 * wink,
        wave: [0.55, front], key: [-0.46 + sweep, 0.62, 0.62], sun: [-5.5, 0, 10.5], tilt: -0.07 * flip });
      last(s.base({ uSkin: skin, uRoom: [x, 1 - y], uFlip: flip }));
      G.finish({ bloom: 0.10, gain: 1.05 });
    };
  };
})();
