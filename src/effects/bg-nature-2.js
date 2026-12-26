// Fonds vivants, la nature : les saisons (selon la date), la brume dans les sapins et les lucioles. Outils dans bg-nature-1.js.
(() => {
  const I42 = globalThis.I42;
  const { fx, nature, bgMath: { random } } = I42;
  const { seasonOf, hash, turn, scene, sheet, put, circle, glow, wrap, many, count, drops, fall, petalArt, leafArt, blossom, PINK, RUST } = nature;

  // ---------- Saisons : un paysage au bas de la page, et ce que l'air transporte ----------
  const YEAR = {
    hiver: { hills: [[150, 190, 235], [165, 200, 250], [185, 214, 255]], tree: [60, 115, 140], top: [200, 222, 255], sky: [120, 170, 240] },
    printemps: { hills: [[120, 190, 160], [130, 200, 110], [105, 185, 80]], tree: [255, 140, 180], top: [255, 190, 212], sky: [255, 170, 200] },
    ete: { hills: [[200, 180, 80], [225, 180, 60], [240, 190, 50]], tree: [80, 160, 70], top: [140, 200, 80], sky: [255, 190, 70] },
    automne: { hills: [[170, 110, 80], [190, 110, 50], [165, 80, 40]], tree: [220, 90, 30], top: [240, 160, 40], sky: [235, 120, 60] },
  };
  function fir(ctx, x, y, size, low, high) {
    for (const [color, slip, wide] of [[low, 0, 1], [high, -size * 0.05, 0.62]]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) { const [top, w] = [y - size * (1 - i * 0.2) + slip, size * (0.13 + i * 0.075) * wide]; ctx.moveTo(x, top); ctx.lineTo(x + w, top + size * 0.32 * wide); ctx.quadraticCurveTo(x, top + size * 0.24 * wide, x - w, top + size * 0.32 * wide); ctx.closePath(); }
      ctx.fill();
    }
  }
  function roundTree(ctx, r, x, y, size, trunk, low, high) {
    ctx.strokeStyle = trunk;
    ctx.lineWidth = Math.max(1.5, size * 0.07);
    ctx.beginPath(); ctx.moveTo(x, y + 3); ctx.lineTo(x, y - size * 0.55); ctx.moveTo(x, y - size * 0.3); ctx.lineTo(x + size * 0.16, y - size * 0.55); ctx.moveTo(x, y - size * 0.24); ctx.lineTo(x - size * 0.16, y - size * 0.5); ctx.stroke();
    for (const [color, n, slip, big] of [[low, 10, 0, 0.17], [high, 8, -0.07, 0.09]]) {
      ctx.fillStyle = color;
      for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.24; circle(ctx, x + Math.cos(a) * size * d * 1.15 + slip * size, y - size * (0.76 - slip) + Math.sin(a) * size * d, size * big * (0.75 + r() * 0.4)); }
    }
  }
  function land(name, { tint, natural, warm }, w, high) {
    const { hills, tree, top } = YEAR[name], colors = (name === "automne" ? warm : natural)([...hills, tree, top]);
    return sheet(w, high, (ctx) => {
      const r = random(17);
      [0, 1, 2].forEach((l) => {
        const part = [0.22, 0.42, 0.68][l], [base, wave] = [high * [0.42, 0.6, 0.8][l], high * [0.13, 0.1, 0.07][l]];
        const line = (x) => base - Math.sin(x * [0.0052, 0.0041, 0.0033][l] + l * 2.4) * wave - Math.sin(x * 0.0117 + l) * wave * 0.35;
        for (let x = r() * 60; x < w; x += (name === "hiver" ? 24 : 46) * (1 + l * 0.6) + r() * r() * 190) {
          const size = high * (0.13 + l * 0.09) * (0.75 + r() * 0.6);
          if (name === "hiver" || (l === 0 && name !== "printemps")) fir(ctx, x, line(x) + 4, size, tint(colors[3], part * 0.8), tint(name === "hiver" ? colors[4] : colors[3], Math.min(1, part * 1.35)));
          else roundTree(ctx, r, x, line(x), size, tint(colors[2], part * 0.5), tint(colors[3], part), tint(colors[4], Math.min(1, part * 1.45)));
        }
        const fill = ctx.createLinearGradient(0, base - wave, 0, high);
        fill.addColorStop(0, tint(colors[l], part * 1.15));
        fill.addColorStop(1, tint(colors[l], part * 0.6));
        ctx.fillStyle = fill;
        ctx.beginPath(); ctx.moveTo(0, high);
        for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, line(x));
        ctx.lineTo(w, high); ctx.fill();
        if (l < 2 || name === "hiver") return;
        // L'herbe et les fleurs du premier plan.
        for (let i = 0; i < w / 5; i++) { const x = r() * w, y = line(x) + 3 + r() * high * 0.2, tall = 7 + r() * 13; ctx.strokeStyle = tint(colors[2], 0.35 + r() * 0.65); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x, y - tall * 0.6, x + (r() - 0.4) * 8, y - tall); ctx.stroke(); }
        if (name !== "automne") for (let i = 0; i < w / 26; i++) { const x = r() * w; blossom(ctx, x, line(x) - 4 + r() * high * 0.2, 4 + r() * 3.5, r() * 6, tint, name === "ete" ? natural([[235, 70, 50]])[0] : colors[3 + (i % 2)], colors[2]); }
      });
    }, { corner: true });
  }
  const crystal = (tint, color, side) => sheet(side, side, (ctx) => {
    ctx.strokeStyle = tint(color, 1);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const at = (d, a) => [Math.cos(i * 1.0472 + a) * d * side * 0.46, Math.sin(i * 1.0472 + a) * d * side * 0.46];
      ctx.moveTo(0, 0); ctx.lineTo(...at(1, 0));
      for (const [from, to, wide] of [[0.42, 0.68, 0.36], [0.68, 0.92, 0.22]]) { ctx.moveTo(...at(to, wide)); ctx.lineTo(...at(from, 0)); ctx.lineTo(...at(to, -wide)); }
    }
    ctx.stroke();
  });
  // Le soleil d'été : un disque et de longs rayons, posés dans le coin en haut à droite.
  const sun = (tint, color, side) => sheet(side, side, (ctx) => {
    const r = random(6), fill = ctx.createRadialGradient(0, 0, 20, 0, 0, side / 2);
    for (const [at, alpha] of [[0, 0.75], [0.2, 0.42], [0.55, 0.16], [1, 0]]) fill.addColorStop(at, tint(color, 1, alpha));
    ctx.fillStyle = fill;
    for (let i = 0; i < 22; i++) { const [a, wide] = [i * 0.2856 + r() * 0.12, 0.04 + r() * 0.08]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - wide) * side, Math.sin(a - wide) * side); ctx.lineTo(Math.cos(a + wide) * side, Math.sin(a + wide) * side); ctx.fill(); }
    ctx.fillRect(-side / 2, -side / 2, side, side);
  }, { ratio: 0.5 });
  const seasons = scene({
    make(s, kit) {
      const { tint, natural, warm, accent } = kit, name = seasonOf(new Date()), { sky, top } = YEAR[name], [air, pale] = (name === "automne" ? warm : natural)([sky, top]);
      const high = Math.min(290, s.h * 0.34), side = Math.min(1500, 700 + s.w * 0.6);
      const art = { hiver: () => [18, 26, 14].map((n, i) => crystal(tint, i ? pale : accent, n)), printemps: () => [...petalArt(tint, natural(PINK)), petalArt(tint, [accent])[0]], ete: () => [glow(26, tint, air, 1), glow(16, tint, air, 1), glow(20, tint, accent, 1)], automne: () => many(9, (_, i) => (i < 8 ? leafArt(tint, warm(RUST)[i % 4], warm(RUST)[(i + 1) % 4], i % 4) : leafArt(tint, accent, turn(accent, -14), 2))) }[name]();
      const haze = s.ctx.createLinearGradient(0, s.h, 0, s.h * 0.15);
      haze.addColorStop(0, tint(air, 0.42)); haze.addColorStop(1, tint(air, 0, 0));
      return { name, art, haze, high, ground: land(name, kit, s.w, high), all: drops(count(s, name === "hiver" ? 26000 : 20000, 70), art.length), snow: name === "hiver" && [tint(pale, 0.6), tint(pale, 1)], sun: name === "ete" && sun(tint, air, side), disc: tint(air, 1) };
    },
    draw(s, { name, art, haze, high, ground, all, snow, sun: rays, disc }) {
      const { ctx, w, h, t } = s;
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, w, h);
      if (rays) { put(ctx, rays, w * 0.93, h * 0.1, 1, t * 0.012); ctx.fillStyle = disc; circle(ctx, w * 0.93, h * 0.1, 46); }
      ctx.drawImage(ground, 0, h - high, w, high);
      if (snow) snow.forEach((color, l) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0, n = count(s, 9000, 150); i < n; i++) { const at = i + l * 500, x = wrap(hash(at) * w + t * (8 + l * 6) + Math.sin(t * 0.6 + i) * 12, w), y = wrap(hash(at + 0.5) * h + t * (20 + l * 16), h + 10) - 5, r = 1 + l * 0.8 + hash(at + 0.2) * 0.8; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
        ctx.fill();
      });
      // Le pollen monte ; tout le reste tombe.
      fall(s, all, art, name === "ete" ? { speed: -12, wind: 9, sway: 40, tumble: 0 } : name === "hiver" ? { speed: 24, wind: 10, sway: 24, tumble: 0 } : { speed: 28, wind: 18, sway: 34 });
    },
  });

  // ---------- Brume : quatre rangs de sapins, et des nappes qui glissent entre eux ----------
  // Une nappe se répète sans couture : ce qui dépasse d'un côté revient de l'autre.
  const fog = (seed, tint, color, part) => sheet(1500, 300, (ctx) => {
    const r = random(seed);
    for (let i = 0; i < 70; i++) {
      const [x, y, wide] = [r() * 1500, 150 + (r() + r() - 1) * 74, 110 + r() * 190];
      for (const at of [x, x - 1500, x + 1500]) {
        if (at < -wide || at > 1500 + wide) continue;
        ctx.save();
        ctx.translate(at, y);
        ctx.scale(1, 0.12 + (i % 5) * 0.03);
        const fill = ctx.createRadialGradient(0, 0, 0, 0, 0, wide);
        [[0, 0.42], [0.5, 0.2], [1, 0]].forEach(([to, alpha]) => fill.addColorStop(to, tint(color, part, alpha)));
        ctx.fillStyle = fill;
        ctx.fillRect(-wide, -wide, wide * 2, wide * 2);
        ctx.restore();
      }
    }
  }, { corner: true, ratio: 0.4 });
  const ridge = (l, w, high, tint, color, part) => sheet(w, high, (ctx) => {
    const r = random(40 + l), size = high * (0.15 + l * 0.095);
    const line = (x) => high * 0.62 - Math.sin(x * (0.0062 - l * 0.001) + l * 1.9) * high * 0.12 - Math.sin(x * 0.0151 + l * 4) * high * 0.035;
    const fill = ctx.createLinearGradient(0, high * 0.12, 0, high);
    fill.addColorStop(0, tint(color, part)); fill.addColorStop(0.58, tint(color, part)); fill.addColorStop(1, tint(color, part, 0));
    for (let x = -10; x < w + 20; x += size * (0.16 + r() * 0.34)) fir(ctx, x, line(x) + size * 0.12, size * (0.6 + r() * 0.62), fill, fill);
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(0, high);
    for (let x = 0; x <= w + 10; x += 10) ctx.lineTo(x, line(x) - size * 0.1);
    ctx.lineTo(w, high); ctx.fill();
  }, { corner: true, ratio: 1 });
  const GREY = [130, 134, 144];
  const mist = scene({
    fps: 15, // tout y est lent et flou
    make(s, { tint, ink, accent, light }) {
      const air = nature.mix(accent, light ? GREY : ink, light ? 0.8 : 0.35), deep = nature.mix(accent, light ? GREY : ink, light ? 0.6 : 0.15), high = Math.min(380, s.h * 0.44);
      const haze = s.ctx.createLinearGradient(0, 0, 0, s.h);
      [[0, 0], [0.45, 0.3], [0.8, 0.62], [1, 0.4]].forEach(([at, part]) => haze.addColorStop(at, tint(air, light ? part * 0.5 : part * 0.8)));
      // De nuit, les arbres proches sont les plus sombres ; de jour, les plus marqués.
      const parts = light ? [0.42, 0.58, 0.78, 1] : [0.56, 0.4, 0.22, 0.02];
      return { haze, high, moon: glow(260, tint, air, 1), disc: tint(air, light ? 0.75 : 1), rows: parts.map((part, l) => ridge(l, s.w, high, tint, deep, part)), fogs: [fog(3, tint, air, light ? 0.1 : 0.85), fog(9, tint, air, light ? 0.02 : 0.68)] };
    },
    draw(s, { haze, high, rows, fogs, moon, disc }) {
      const { ctx, w, h, t } = s, x = w * 0.86, y = h * 0.2;
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, w, h);
      const drift = (node, speed, top, tall) => { for (let at = wrap(t * speed, 1500) - 1500; at < w; at += 1500) ctx.drawImage(node, at, top + Math.sin(t * 0.13 + top) * 10, 1500, tall); };
      drift(fogs[1], 9, y - 60, 300);
      put(ctx, moon, x, y);
      ctx.fillStyle = disc;
      circle(ctx, x, y, 34);
      rows.forEach((node, l) => {
        ctx.drawImage(node, 0, h - high * (1.42 - l * 0.16), w, high);
        if (l !== 1) drift(fogs[l % 2], (l % 2 ? -1 : 1) * (12 + l * 6), h - high * (0.92 - l * 0.17), 230 + l * 30);
      });
    },
  });

  // ---------- Lucioles : dans l'herbe haute, elles s'allument, s'éteignent et fuient la souris ----------
  const meadow = (w, high, tint, color, part, seed) => sheet(w + 60, high, (ctx) => {
    const r = random(seed);
    for (let i = 0, n = w / 4.2; i < n; i++) {
      const x = r() * (w + 60), tall = high * (0.34 + r() * r() * 0.64) * (0.62 + 0.38 * Math.sin(x * 0.006 + seed)), lean = (r() - 0.45) * tall * 0.5, thick = 1.4 + r() * 1.8;
      const fill = ctx.createLinearGradient(0, high - tall, 0, high);
      fill.addColorStop(0, tint(color, part)); fill.addColorStop(1, tint(color, part * 0.35));
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.moveTo(x - thick, high); ctx.quadraticCurveTo(x - thick, high - tall * 0.6, x + lean, high - tall); ctx.quadraticCurveTo(x + thick, high - tall * 0.55, x + thick, high); ctx.fill();
      if (i % 13) continue; // de temps en temps, un épi
      ctx.save(); ctx.translate(x + lean, high - tall); ctx.rotate(lean / tall); ctx.beginPath(); ctx.ellipse(0, 2, 2.4, 8, 0, 0, 7); ctx.fill(); ctx.restore();
    }
  }, { corner: true });
  const flies = scene({
    make(s, { tint, accent, ink, natural }) {
      const [warm] = natural([[210, 230, 60]]), high = Math.min(260, s.h * 0.3), field = turn(accent, 0);
      const haze = s.ctx.createLinearGradient(0, s.h, 0, s.h * 0.4);
      haze.addColorStop(0, tint(field, 0.4)); haze.addColorStop(1, tint(field, 0, 0));
      s.flies ??= many(count(s, 11500, 110), (r, i) => ({ x: r(), y: 0.06 + r() ** 0.7 * 0.9, near: 0.5 + r() * 0.8, phase: r() * 6.283, beat: 0.7 + r() * 0.6, i, ox: 0, oy: 0 }));
      return { haze, high, halos: [accent, warm].map((color) => glow(110, tint, color, 1)), off: tint(ink, 0.45), grass: [meadow(s.w, high, tint, field, 0.5, 2), meadow(s.w, high * 0.78, tint, field, 0.95, 5)] };
    },
    step(s) {
      const { mouse, dt } = s;
      for (const o of s.flies) {
        const dx = (o.at?.[0] ?? -1e4) - mouse.x, dy = (o.at?.[1] ?? -1e4) - mouse.y, far = Math.hypot(dx, dy) || 1;
        const push = far < 170 ? (1 - far / 170) * 420 * mouse.on * Math.min(0.1, dt) : 0, back = Math.exp(-dt * 0.7);
        o.ox = (o.ox + (dx / far) * push) * back;
        o.oy = (o.oy + (dy / far) * push) * back;
      }
    },
    draw(s, { haze, high, halos, off, grass }) {
      const { ctx, w, h, t, pen } = s;
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(grass[0], -30 + Math.sin(t * 0.6) * 5, h - high, w + 60, high);
      const lit = [];
      for (const o of s.flies) {
        const a = t * 0.34 * o.beat + o.phase;
        const x = o.x * w + Math.sin(a) * 70 * o.near + Math.sin(a * 2.7 + o.i) * 22 + o.ox, y = o.y * h + Math.cos(a * 1.4) * 34 * o.near + Math.sin(a * 3.3) * 10 + o.oy;
        o.at = [x, y];
        // Un éclat par battement : il monte vite et s'éteint doucement.
        const turnOf = wrap(t * 0.24 * o.beat + o.phase, 1), shine = turnOf < 0.12 ? turnOf / 0.12 : Math.max(0, 1 - (turnOf - 0.12) / 0.6) ** 1.2;
        ctx.fillStyle = off;
        circle(ctx, x, y, 1.3 * o.near + 0.4);
        if (shine < 0.02) continue;
        ctx.globalAlpha = shine;
        put(ctx, halos[o.i % 3 ? 0 : 1], x, y, o.near * (0.75 + shine * 0.45));
        lit.push([x, y, o.near, shine]);
      }
      for (const [x, y, near, shine] of lit) { ctx.globalAlpha = shine; ctx.fillStyle = pen.dot("ink"); circle(ctx, x, y, 1.3 + near * 1.2); }
      ctx.globalAlpha = 1;
      ctx.drawImage(grass[1], -30 + Math.sin(t * 0.6 + 1) * 8, h - high * 0.78, w + 60, high * 0.78);
    },
  });

  fx.add("bg", { saisons: seasons, brume: mist, lucioles: flies }, ["bgColor"]);
})();
