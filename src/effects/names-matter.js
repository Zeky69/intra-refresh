// Matières du nom : la forme exacte des lettres, les filtres SVG posés sur le vrai texte (or, glace, craie, encre) et le feu.
// Les filtres partent de la silhouette des lettres : le relief, le givre et les grains suivent n'importe quel nom et n'importe quelle police.
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;

  // ---------- La forme des lettres ----------
  // Le nom redessiné sur une petite toile, un point par pixel CSS, avec une marge. Rend où il y a de l'encre.
  function shape(host, places, pad) {
    const style = getComputedStyle(host);
    const [left, top] = [Math.min(...places.map((p) => p.x)), Math.min(...places.map((p) => p.y))];
    const w = Math.ceil(Math.max(...places.map((p) => p.x + p.w)) - left) + pad.x * 2;
    const h = Math.ceil(Math.max(...places.map((p) => p.y + p.h)) - top) + pad.top + pad.bottom;
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const font = (size) => { ctx.font = `${style.fontStyle} ${style.fontWeight} ${size}px ${style.fontFamily}`; const m = ctx.measureText("x"); return m.fontBoundingBoxAscent + m.fontBoundingBoxDescent; };
    const size = parseFloat(style.fontSize);
    const tall = places[0].h / (font(size) || size); // « font-size-adjust » : la vraie taille n'est pas celle qui est écrite
    font(size * tall);
    ctx.textAlign = "center";
    const up = ctx.measureText("x").fontBoundingBoxAscent;
    for (const p of places) ctx.fillText(p.char, p.x - left + pad.x + p.w / 2, p.y - top + pad.top + up);
    const { data } = ctx.getImageData(0, 0, w, h);
    const ink = new Uint8Array(w * h);
    for (let i = 0; i < ink.length; i++) ink[i] = data[i * 4 + 3];
    const box = { left: left - pad.x, top: top - pad.top, w, h, line: up + pad.top, room: pad.top, ink };
    // Le bord d'une colonne : du haut vers le bas (1) ou du bas vers le haut (-1). -1 s'il n'y a rien.
    box.edge = (x, way, from = way > 0 ? 0 : h - 1) => { for (let y = from; y >= 0 && y < h; y += way) if (ink[y * w + x] > 110) return y; return -1; };
    return box;
  }

  // ---------- Les filtres ----------
  const fe = (tag, attributes, children) => svg(`fe${tag}`, attributes, children);
  const flood = (color, inside, result) => [fe("Flood", { "flood-color": color, result: `${result}-c` }), fe("Composite", { in: `${result}-c`, in2: inside, operator: "in", result })];
  const merge = (...names) => fe("Merge", {}, names.map((name) => fe("MergeNode", { in: name })));
  // Sans « from » : le résultat précédent.
  const faint = (from, opacity, result) => fe("ColorMatrix", { ...(from ? { in: from } : {}), values: `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${opacity} 0`, result });
  const noise = (frequency, octaves, seed, result, type = "fractalNoise") => fe("Turbulence", { type, baseFrequency: frequency, numOctaves: octaves, seed, result });
  // Un contour sombre et une ombre douce : le nom se détache de n'importe quelle image.
  const rim = (k, color, width = .55, from = "SourceAlpha") => [
    fe("Morphology", { in: from, operator: "dilate", radius: width * k, result: "fat" }), ...flood(color, "fat", "rim"),
    fe("GaussianBlur", { in: "fat", stdDeviation: 1.5 * k, result: "soft" }), fe("Offset", { in: "soft", dy: 1.2 * k, result: "low" }), ...flood("rgb(0 0 0 / .7)", "low", "shade"),
  ];
  // Un relief éclairé d'en haut à gauche. « bump » : ce qui sert de hauteur.
  const shine = (k, { bump = "SourceAlpha", blur, height, force, tight, color, azimuth = 240, elevation = 42, result = "shine" }) => [
    fe("GaussianBlur", { in: bump, stdDeviation: blur * k, result: `${result}-h` }),
    fe("SpecularLighting", { in: `${result}-h`, surfaceScale: height * k, specularConstant: force, specularExponent: tight, "lighting-color": color, result: `${result}-l` }, [fe("DistantLight", { azimuth, elevation })]),
    fe("Composite", { in: `${result}-l`, in2: "SourceAlpha", operator: "in", result }),
  ];
  // La silhouette, moins elle-même décalée : il reste un liseré.
  const lip = (k, dx, dy, color, result) => [
    fe("Offset", { in: "SourceAlpha", dx: dx * k, dy: dy * k, result: `${result}-o` }), fe("Composite", { in: "SourceAlpha", in2: `${result}-o`, operator: "out", result: `${result}-e` }), ...flood(color, `${result}-e`, result),
  ];

  const FILTERS = {
    or: (k, dark) => [
      ...rim(k, dark ? dark(.22) : "#3d2503", .6),
      ...lip(k, -.7, -.9, dark ? dark(.34, .75) : "rgb(92 52 0 / .75)", "dark"),
      ...shine(k, { blur: .75, height: 2.6, force: 1.25, tight: 17, color: "#fff4c8" }),
      merge("shade", "rim", "SourceGraphic", "dark", "shine"),
    ],
    glace: (k, dark) => [
      ...rim(k, dark ? dark(.28) : "#0b3350", .6),
      // Des fêlures : les creux d'un bruit, gardés dans les lettres.
      noise(`${.07 / k} ${.13 / k}`, 2, 8, "veins", "turbulence"),
      fe("ColorMatrix", { in: "veins", values: "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -14 0 0 0 1.5", result: "cracks" }), fe("Composite", { in: "cracks", in2: "SourceAlpha", operator: "in", result: "crack" }),
      ...lip(k, .2, 2.4, "#ffffff", "snow0"),
      noise(.55 / k, 2, 3, "grain"), fe("DisplacementMap", { in: "snow0", in2: "grain", scale: 3 * k, xChannelSelector: "R", yChannelSelector: "G", result: "snow" }),
      ...lip(k, -.6, -.8, dark ? dark(.42, .55) : "rgb(10 74 120 / .55)", "deep"),
      ...shine(k, { blur: .8, height: 2.4, force: 1.1, tight: 24, color: "#ffffff" }),
      merge("shade", "rim", "SourceGraphic", "crack", "deep", "shine", "snow"),
    ],
    feu: (k, dark) => [
      ...rim(k, dark ? dark(.14) : "#2a0700", .95),
      noise(`${.16 / k} ${.1 / k}`, 3, 5, "coal"),
      fe("ColorMatrix", { in: "coal", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -7 0 0 0 2.75", result: "char0" }), fe("Composite", { in: "char0", in2: "SourceAlpha", operator: "in", result: "char1" }), ...flood(dark ? dark(.4) : "#6b0d00", "char1", "char"),
      merge("shade", "rim", "SourceGraphic", "char"),
    ],
    liquide: (k) => [
      ...rim(k, "rgb(4 14 18 / .85)", .5),
      ...shine(k, { blur: .9, height: 2.2, force: .8, tight: 26, color: "#ffffff" }),
      merge("shade", "rim", "SourceGraphic", "shine"),
    ],
    craie: (k) => [
      noise(.9 / k, 2, 4, "rough"),
      fe("DisplacementMap", { in: "SourceGraphic", in2: "rough", scale: 1.4 * k, xChannelSelector: "R", yChannelSelector: "G", result: "edge" }),
      // Le grain du tableau, étiré dans le sens du trait.
      noise(`${.34 / k} ${1.05 / k}`, 3, 11, "slate"),
      fe("ColorMatrix", { in: "slate", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -6 0 0 4.4", result: "tooth" }),
      fe("Composite", { in: "edge", in2: "tooth", operator: "in", result: "line" }),
      // La poudre écrasée autour des lettres.
      fe("Morphology", { in: "SourceGraphic", operator: "dilate", radius: 1 * k }), fe("GaussianBlur", { stdDeviation: 1.6 * k, result: "smear0" }),
      noise(.7 / k, 2, 9, "dust"), fe("ColorMatrix", { in: "dust", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 -7 0 3.3", result: "specks" }),
      fe("Composite", { in: "smear0", in2: "specks", operator: "in" }), faint(undefined, .42, "smear"),
      faint("edge", .4, "ghost"),
      merge("smear", "ghost", "line"),
    ],
    tampon: (k) => [
      noise(.5 / k, 2, 2, "wet"),
      fe("DisplacementMap", { in: "SourceGraphic", in2: "wet", scale: 1.1 * k, xChannelSelector: "R", yChannelSelector: "G", result: "press" }),
      // L'encre manque par taches larges et par petits points.
      noise(.09 / k, 3, 21, "patch"), fe("ColorMatrix", { in: "patch", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 -4 0 3.35", result: "dry" }),
      noise(.8 / k, 2, 6, "dots"), fe("ColorMatrix", { in: "dots", values: "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -10 0 0 7.3", result: "holes" }),
      fe("Composite", { in: "press", in2: "dry", operator: "in", result: "inked" }), fe("Composite", { in: "inked", in2: "holes", operator: "in", result: "ink" }),
      faint("press", .4, "ghost"),
      merge("ghost", "ink"),
    ],
  };
  // La réserve des filtres : une image vide dans la page. k : échelle, 1 pour un nom de 26 px.
  // color : celle choisie pour le nom, les ombres de la matière la suivent.
  const channels = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  function filters(name, k, color) {
    const dark = color && ((part, alpha = 1) => `rgb(${channels(color).map((v) => Math.round(v * part)).join(" ")} / ${alpha})`);
    const filter = svg("filter", { id: "i42-name-matter", x: "-15%", y: "-60%", width: "130%", height: "220%", "color-interpolation-filters": "sRGB" }, FILTERS[name](k, dark));
    return svg("svg", { class: "i42-namefilter", width: 0, height: 0, style: "position: absolute", "aria-hidden": "true" }, [filter]);
  }

  // ---------- Le feu ----------
  const PLUME = 17; // hauteur des flammes au-dessus d'un nom de 26 px
  // Une grille de chaleur, un point par pixel : les lettres chauffent, la chaleur monte, se mélange et refroidit.
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function palette(color) {
    const own = color && channels(color);
    const [deep, main, light] = own ? [mix(own, [0, 0, 0], .55), own, mix(own, [255, 255, 255], .55)] : [[150, 18, 4], [255, 104, 14], [255, 214, 92]];
    return Array.from({ length: 256 }, (_, i) => {
      const t = i / 255;
      const [r, g, b] = t < .45 ? mix(deep, main, t / .45) : mix(main, light, (t - .45) / .55);
      return new Uint32Array(new Uint8ClampedArray([r, g, b, 255 * Math.min(1, Math.max(0, t - .07) * 2.5)]).buffer)[0]; // un point entier, écrit d'un coup
    });
  }
  function fire(node, box, color) {
    const { w, h, ink } = box;
    const ctx = node.getContext("2d");
    const image = ctx.createImageData(w, h);
    const dots = new Uint32Array(image.data.buffer);
    const colors = palette(color);
    const [heat, next] = [new Float32Array(w * (h + 2)), new Float32Array(w * (h + 2))];
    // Ne brûle que le haut de chaque trait : le bas des lettres reste net.
    const wicks = [];
    for (let x = 1; x < w - 1; x++) { const top = box.edge(x, 1); if (top >= 0) for (let y = top; y < Math.min(top + 5, h); y++) if (ink[y * w + x] > 90) wicks.push([x, y * w + x]); }
    const low = wicks.reduce((most, [, at]) => Math.max(most, Math.floor(at / w)), 0) + 1; // rien ne chauffe plus bas
    const chance = Float32Array.from({ length: 1021 }, Math.random);
    const cool = .012 * 26 / PLUME * (26 / Math.max(26, box.room)); // les flammes s'éteignent avant le bord de la toile
    let t = 0;
    return () => {
      t += 1;
      for (const [x, at] of wicks) { // des langues : la chaleur varie lentement le long du nom
        const tongue = .5 + .27 * Math.sin(x * .33 + t * .11) + .23 * Math.sin(x * .19 - t * .17) + .2 * Math.sin(x * .71 + t * .29);
        heat[at] = Math.max(heat[at], .3 + .75 * tongue * (.7 + Math.random() * .3));
      }
      const wind = Math.sin(t * .05) * .35;
      let roll = Math.floor(Math.random() * 1021);
      for (let y = 0; y < low; y++) for (let x = 1; x < w - 1; x++) {
        const at = y * w + x, below = at + w;
        const sum = heat[below] * 1.7 + heat[below - 1] * (.65 + wind * .5) + heat[below + 1] * (.65 - wind * .5) + heat[below + w] * 1;
        next[at] = Math.max(0, sum / 4 * .985 - cool - chance[roll = (roll + 1) % 1021] * cool * 1.2);
      }
      heat.set(next);
      for (let i = low * w - 1; i >= 0; i--) dots[i] = colors[Math.min(255, heat[i] * 255) | 0];
      ctx.putImageData(image, 0, 0);
    };
  }

  I42.nameMatter = { shape, filters, has: (name) => name in FILTERS, fire };
})();
