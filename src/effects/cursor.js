// Forme du pointeur : un petit dessin SVG à la place de la flèche, dans la couleur choisie. Sur un lien, les deux couleurs s'inversent.
// Les champs où l'on écrit et les poignées de « Customize » gardent leur pointeur (styles/effects/mouse.css).
(() => {
  const { fx } = globalThis.I42;
  // Dessin sur 32 × 32. body : la silhouette, entourée d'un trait ; at : le point qui clique, exact ; turn : degrés autour du centre (at est donné après).
  // more : les détails, « couleur tracé » (rempli) ou « couleur épaisseur tracé » (au trait). F couleur choisie, D ombre, H reflet, E contour, A la couleur même sur un lien ; les autres ne changent pas.
  const SHAPES = {
    // ---------- Simples ----------
    fleche: { at: [4, 2], body: "M4 2v24.5l6.6-5.9 4.3 9.2 5-2.3-4.2-9H25z", more: ["D|M4 2 25 18.5h-9.3l4.2 9-2.3 1.1z", "H|1.5|M6.5 7.5v11.5"] },
    pointe: { at: [3, 3], body: "M3 3l25.5 10.5-11.5 4L13 29z", more: ["D|M3 3l25.5 10.5-11.5 4z", "H|1.3|M6.7 9.2l5.3 13.6"] },
    pixel: { at: [4, 2], sharp: true, body: "M4 2H6V4H8V6H10V8H12V10H14V12H16V14H18V16H20V18H22V20H16V24H18V28H12V24H10V22H8V24H6V26H4z", more: ["D|M8 6h2v2h2v2h2v2h2v2h2v2h2v2h2v2h-8v-2h4v-2h-2v-2h-2v-2h-2v-2H8zM14 20h2v4h2v4h-2v-4h-2z", "H|M4 4h2v14H4z"] },
    rond: { at: [16, 16], body: "M16 6a10 10 0 1 1 0 20 10 10 0 0 1 0-20z", more: ["D|M26 16a10 10 0 0 1-19.6 2.8 10 10 0 0 0 16.9-9.7A10 10 0 0 1 26 16z", "H|2|M10.3 13.5a6.5 6.5 0 0 1 4-3.7", "E|M16 14.4a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2z"] },
    croix: { at: [16, 16], body: "M13.5 3h5v10.5H29v5H18.5V29h-5V18.5H3v-5h10.5z", more: ["D|M16 3h2.5v10.5H29V16H16zM3 16h13v13h-2.5V18.5H3z", "E|M16 14.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"] },
    main: {
      at: [12.5, 3], body: "M9.9 5.6a2.6 2.6 0 0 1 5.2 0v7a2.3 2.3 0 0 1 4.5.7 2.2 2.2 0 0 1 4.2.9 2 2 0 0 1 3.9.7v6c0 5-3.2 8.6-8.2 8.6h-2.6c-3 0-5-1.2-6.6-3.6L5 18.7c-.9-1.5-.6-2.9.5-3.6s2.5-.4 3.3.7l1.1 1.5z",
      more: ["D|M27.7 14.9v6c0 5-3.2 8.6-8.2 8.6h-2.6c-3 0-5-1.2-6.6-3.6l-1-1.6c6 3.2 14.4 2.4 15.7-5.5l.3-6.6a2 2 0 0 1 2.4 2.7z", "E|1.2|M15.1 12.8v4.4M19.6 13.6v3.8M23.8 14.6v3.2", "H|1.4|M12 6v7"],
    },
    // ---------- Objets ----------
    crayon: {
      at: [3, 29], body: "M3 29l2.3-8.3L20.6 5.4a3.6 3.6 0 0 1 5.1 0l.9.9a3.6 3.6 0 0 1 0 5.1L11.3 26.7z",
      more: ["D|M8.3 23.7 23.7 8.3l2.9 3.1L11.3 26.7z", "C|M3 29l2.3-8.3 6 6z", "D|M3 29l1.1-3.9 2.8 2.8z", "P|M20.6 5.4a3.6 3.6 0 0 1 5.1 0l.9.9a3.6 3.6 0 0 1 0 5.1l-1.7 1.7-6-6z", "E|1.2|M17.3 8.7l6 6", "H|1.3|M8.3 20.3l9-9"],
    },
    epee: {
      at: [3, 3], body: "M3 3l6 1.3 12.7 12.7 2.5-2.5 2.3 2.3-3.2 3.2 5 5a2.5 2.5 0 0 1-3.3 3.3l-5-5-3.2 3.2-2.3-2.3 2.5-2.5L4.3 9z",
      more: ["H|M3 3l6 1.3 12.7 12.7-2.35 2.35z", "D|M3 3l16.35 16.35-2.35 2.35L4.3 9z", "F|M24.2 14.5l2.3 2.3-9.7 9.7-2.3-2.3z", "D|M23.3 20l5 5a2.5 2.5 0 0 1-3.3 3.3l-5-5z", "E|1.1|M22.3 21l3 3"],
    },
    baguette: {
      at: [3.2, 3.2], body: "M3.2 3.2l6.5 2.2 5.7-3.6-.1 6.8 5.2 4.3-6.5 1.9-2.4 6.3-3.9-5.5-6.8-.3 4-5.3zM14.8 12.2 29.3 26.7a1.85 1.85 0 0 1-2.6 2.6L12.2 14.8z",
      more: ["K|M14.8 12.2 29.3 26.7a1.85 1.85 0 0 1-2.6 2.6L12.2 14.8z", "W|M26.6 24l2.7 2.7a1.85 1.85 0 0 1-2.6 2.6L24 26.6z", "F|M3.2 3.2l6.5 2.2 5.7-3.6-.1 6.8 5.2 4.3-6.5 1.9-2.4 6.3-3.9-5.5-6.8-.3 4-5.3z", "D|M10 9.8l10.5 3.1-6.5 1.9-2.4 6.3-3.9-5.5z", "H|M3.2 3.2l6.5 2.2.3 4.4z", "A|M25 4l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM5.5 22.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"],
    },
    fusee: {
      at: [3.3, 3.3], turn: -45, body: "M16-2c4.3 3.4 6 8.6 6 13.5l4.5 5.3v7.2L21 21.5H11L5.5 24v-7.2l4.5-5.3C10 6.6 11.7 1.4 16-2z",
      under: ["O|M12 23h8c.3 4-1.5 7.5-4 10.5-2.5-3-4.3-6.5-4-10.5z", "Y|M13.8 23h4.4c.1 2.5-.9 4.7-2.2 6.3-1.3-1.6-2.3-3.8-2.2-6.3z"],
      more: ["D|M10 11.5 5.5 16.8V24l4.9-2.3zM22 11.5l4.5 5.3V24l-4.9-2.3z", "H|M16-2c-4.3 3.4-6 8.6-6 13.5l1 10h2.5c-1.5-9-.5-17 2.5-23.5z", "D|M16-2c2.3 1.8 3.8 4.2 4.8 6.7h-9.6C12.2 2.2 13.7-.2 16-2z", "E|M16 8a3.3 3.3 0 1 1 0 6.6A3.3 3.3 0 0 1 16 8z", "W|M16 9.3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"],
    },
    plume: {
      at: [3, 29.5], body: "M3 29.5l3.7-8.2C5.6 12.2 14.5 3.6 29 2.5c.3 5.3-1 9.7-3.5 13.2l-3.3.3 1.4 2.2c-1.7 1.8-3.7 3.2-5.9 4.2l-2.9-.7.5 1.6c-2.3.7-4.8.9-7.4.4z",
      more: ["D|M3 29.5 8.2 20C13.5 13 20 7 29 2.5c.3 5.3-1 9.7-3.5 13.2l-3.3.3 1.4 2.2c-1.7 1.8-3.7 3.2-5.9 4.2l-2.9-.7.5 1.6c-2.3.7-4.8.9-7.4.4z", "E|1.2|M8.3 20.3C12.3 14.3 18 9.5 25 5.5", "H|1.2|M9.3 15.5c2-4 5.7-7 10.2-8.8"],
    },
    manette: {
      at: [16, 16], body: "M10 7.5h12c4.3 0 6.3 2.5 7.2 7.2l1.3 7c.6 3.7-3.9 5.3-6 2.4l-2.7-3.6H10.2l-2.7 3.6c-2.1 2.9-6.6 1.3-6-2.4l1.3-7C3.7 10 5.7 7.5 10 7.5z",
      more: ["D|M2.3 17.5c4 2.3 23.4 2.3 27.4 0l.8 4.2c.6 3.7-3.9 5.3-6 2.4l-2.7-3.6H10.2l-2.7 3.6c-2.1 2.9-6.6 1.3-6-2.4z", "H|1.3|M6.3 10.3c1-.9 2.2-1.2 3.7-1.2h3.5", "E|M9 11h2.2v2h2v2.2h-2v2H9v-2H7V13h2zM22.5 10.7a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7zM22.5 15.1a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7zM19.9 12.9a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7zM25.1 12.9a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7z"],
    },
    diamant: {
      at: [9.5, 28.2], turn: 28, body: "M8 4.5h16l6 7.5-14 17.8L2 12z",
      more: ["D|M16 29.8 21.5 12H30zM24 4.5 21.5 12H30z", "H|M8 4.5 10.5 12H2zM8 4.5h8L10.5 12z", "W|M16 4.5 10.5 12h11z", "D|M24 4.5h-8l5.5 7.5z", "H|M2 12h8.5L16 29.8z", "E|.7|M2 12h28M10.5 12 16 29.8 21.5 12 16 4.5zM8 4.5 10.5 12M24 4.5 21.5 12"],
    },
    // ---------- Pour rire ----------
    eclair: { at: [19, 2], body: "M19 2 5 18h8.5L11 30l16.5-17.5h-9z", more: ["D|M27.5 12.5 11 30l2.5-12 5.3-3.2z", "H|1.4|M15.8 8.2 9.3 15.7"] },
    coeur: { at: [16, 16], body: "M16 28.5C6.5 20.5 2.5 16.3 2.5 10.8A7 7 0 0 1 16 8a7 7 0 0 1 13.5 2.8c0 5.5-4 9.7-13.5 17.7z", more: ["D|M29.5 10.8c0 5.5-4 9.7-13.5 17.7-3.3-2.8-6-5.1-8-7.2 9 1.5 16.5-4.3 17.3-15.8a7 7 0 0 1 4.2 5.3z", "H|2.2|M6.3 11.5c0-2.3 1.2-3.9 3.2-4.4"] },
    etoile: { at: [16, 16], body: "M16 2.5l4.1 8.9 9.7 1.2-7.2 6.6 1.9 9.6L16 24l-8.5 4.8 1.9-9.6-7.2-6.6 9.7-1.2z", more: ["D|M16 2.5l4.1 8.9L16 16.5zM29.8 12.6l-7.2 6.6L16 16.5zM24.5 28.8 16 24v-7.5zM7.5 28.8l1.9-9.6 6.6-2.7zM2.2 12.6l9.7-1.2 4.1 5.1z"] },
    lune: {
      at: [13, 2.7], body: "M13 2.7A13.3 13.3 0 1 0 29.3 19 11.6 11.6 0 0 1 13 2.7z", under: [], extra: "M24.5 3.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2L20 8l3.2-1.3z",
      more: ["D|M29.3 19A13.3 13.3 0 0 1 4.3 22.3 12.8 12.8 0 0 0 22.5 20.5c2.4.3 4.7-.2 6.8-1.5z", "D|M8.3 11.2a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zM13 18.3a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z", "H|1.4|M4.7 17a11 11 0 0 1 3.8-9.7"],
    },
    flamme: {
      at: [12, 1.5], body: "M12 1.5c7.5 3 8 7.5 8.5 10.5 1-1 1.6-2.3 1.7-4 4 3.7 5.8 7.6 5.8 11.5 0 6.3-5 11-11.7 11S4.5 26 4.5 19.8c0-4.7 2.7-7.3 5-10.3 1.7-2.3 2.8-4.7 2.5-8z",
      more: ["D|M22.2 8c4 3.7 5.8 7.6 5.8 11.5 0 6.3-5 11-11.7 11-4.5 0-8.2-2.1-10.2-5.5 8.5 3.8 17.3-1.5 16-13.2z", "H|M15.5 13c4 3 6 6 6 9.3 0 3.7-2.3 6-5.4 6s-5.4-2.1-5.4-5.3c0-2.7 1.7-4 3-5.7 1-1.3 1.7-2.5 1.8-4.3z", "W|M16 20.5c1.8 1.6 2.7 2.9 2.7 4.4 0 1.7-1.1 2.8-2.6 2.8s-2.6-1-2.6-2.6c0-1.7 1.5-2.7 2.5-4.6z"],
    },
    patte: {
      at: [6, 6], turn: -45, body: "M11 30a2.5 2.5 0 0 1-2.5-2.5v-10C5.5 15 4.2 11.7 5 8.2c.6-2.5 3.3-3 4.8-1.4C10 3.3 11.5 2 13.2 2c1.4 0 2.3.8 2.8 2 .5-1.2 1.4-2 2.8-2 1.7 0 3.2 1.3 3.4 4.8 1.5-1.6 4.2-1.1 4.8 1.4.8 3.5-.5 6.8-3.5 9.3v10a2.5 2.5 0 0 1-2.5 2.5z",
      more: ["D|M23.5 17.5v10a2.5 2.5 0 0 1-2.5 2.5h-3c1.7-4 2-8.5 1-12.5z", "P|M16 11.5c3 0 5.3 2.7 5.3 4.9 0 2-1.7 2.6-3 2.3-1.5-.4-3.1-.4-4.6 0-1.3.3-3-.3-3-2.3 0-2.2 2.3-4.9 5.3-4.9zM13.1 4.8a1.5 2.1 0 1 1 0 4.2 1.5 2.1 0 0 1 0-4.2zM18.9 4.8a1.5 2.1 0 1 1 0 4.2 1.5 2.1 0 0 1 0-4.2zM8 9.3a1.3 1.9 0 1 1 0 3.8 1.3 1.9 0 0 1 0-3.8zM24 9.3a1.3 1.9 0 1 1 0 3.8 1.3 1.9 0 0 1 0-3.8z", "H|1.3|M11 21v6"],
    },
    fantome: {
      at: [3, 6.5], body: "M8.3 13.5 4 9.8a2.1 2.1 0 0 1 2.4-3.4l3.6 1.9C11.7 4.8 14.7 2.5 18.5 2.5c5.7 0 9.5 4.5 9.5 10.3V28c0 1.7-1.8 2.2-2.9 1l-1.9-2-2.3 2.3c-.7.7-1.7.7-2.4 0L16.2 27l-2.3 2.3c-.7.7-1.7.7-2.4 0-.8-.8-3.2-2.3-3.2-3.8z",
      more: ["D|M28 12.8V28c0 1.7-1.8 2.2-2.9 1l-1.9-2-2.3 2.3c-.7.7-1.7.7-2.4 0L16.2 27l-2.3 2.3c-.6.6-1.4.7-2 .3C22 26 25.5 17 23.3 3.9 26.2 5.5 28 8.9 28 12.8z", "E|M14.7 10a1.7 2.3 0 1 1 0 4.6 1.7 2.3 0 0 1 0-4.6zM20.7 10a1.7 2.3 0 1 1 0 4.6 1.7 2.3 0 0 1 0-4.6zM17.7 16.2c1.2 0 1.9.8 1.9 1.9s-.7 2-1.9 2-1.9-.9-1.9-2 .7-1.9 1.9-1.9z"],
    },
    canard: {
      at: [2, 11.5], body: "M2 11.5c2-.3 3.6-1.3 4.7-2.7A7.3 7.3 0 0 1 21 10.5c0 2-.7 3.7-1.7 5.2 3 .8 6.3.2 9.7-3.2 1.8 9.5-3 17-13.5 17C9 29.5 5 26.5 5 22c0-2.3 1.2-4.3 3-5.7-.6-.6-1-1.2-1.3-1.9C4.7 14.3 3 13.3 2 11.5z",
      more: ["D|M29 12.5c1.8 9.5-3 17-13.5 17-5.3 0-9-2-10.2-5.2C13 28 25.5 26.5 29 12.5z", "O|M2 11.5c2-.3 3.6-1.3 4.7-2.7.9 1.8.9 3.7 0 5.6C4.7 14.3 3 13.3 2 11.5z", "E|M12 7.3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z", "D|1.5|M13.5 20.5c2.5 3 6.5 3 9.3.3", "H|1.4|M12.7 4.7c1.8-.3 3.3.2 4.4 1.3"],
    },
  };

  // ---------- Couleurs ----------
  const rgb = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number);
  const mix = (color, other, part) => `rgb(${rgb(color).map((n, i) => Math.round(n + (rgb(other)[i] - n) * part)).join(" ")})`;
  const [BLACK, WHITE] = ["rgb(16 17 20)", "rgb(255 255 255)"];
  const contrast = (color) => { const [r, g, b] = rgb(color); return r * .299 + g * .587 + b * .114 > 140 ? BLACK : WHITE; };
  const FIRE = { Y: "rgb(255 214 92)", O: "rgb(255 138 46)", P: "rgb(255 158 176)", C: "rgb(246 214 170)" };
  const usual = (F) => ({ F, A: F, E: contrast(F), D: mix(F, BLACK, .3), H: mix(F, WHITE, .5), W: WHITE, K: "rgb(52 54 62)", ...FIRE });
  // Sur un lien : la forme devient noire ou blanche, les détails et le contour prennent la couleur.
  const turned = (color) => { const F = contrast(color); return { F, A: color, E: color, D: mix(F, color, .34), H: mix(F, color, .62), W: mix(F, color, .15), K: mix(F, color, .8), ...FIRE }; };

  // Les tracés d'une forme, avec leur style. Sert au pointeur et à sa vignette (board/art-marks.js).
  function draw(name, tones) {
    const { body, under = [], extra = "", more, sharp } = SHAPES[name];
    const line = (color, width) => `fill:none;stroke:${color};stroke-width:${width};stroke-linecap:round;stroke-linejoin:${sharp ? "miter" : "round"}`;
    const part = (text) => { const [tone, ...rest] = text.split("|"); return { d: rest.at(-1), style: rest[1] ? line(tones[tone], rest[0]) : `fill:${tones[tone]}` }; };
    const whole = body + extra;
    return [
      { d: whole, style: line("rgb(0 0 0/.24)", 4.2) }, // un contour blanc se voit aussi sur une page blanche
      ...under.map(part).map(({ d }) => ({ d, style: line(tones.E, 2.8) })), ...under.map(part),
      { d: whole, style: line(tones.E, 3) }, { d: whole, style: `fill:${tones.F}` }, ...more.map(part),
    ];
  }

  const SIZES = { s: 24, l: 40 };
  function image(name, tones, size) {
    const { at, turn = 0 } = SHAPES[name];
    const paths = draw(name, tones).map(({ d, style }) => `<path d="${d}" style="${style}"/>`).join("");
    const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32"><g transform="rotate(${turn} 16 16)">${paths}</g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(drawing)}") ${at.map((n) => Math.round((n * size) / 32)).join(" ")}`;
  }
  function start(name) {
    const root = document.documentElement;
    let last = "";
    const dress = () => {
      const color = fx.paint("cursorColor").accent.replace(" / 1", "");
      if (color === last) return;
      last = color;
      const size = SIZES[fx.more("cursorSize")] ?? 32;
      root.style.setProperty("--cur", image(name, usual(color), size));
      root.style.setProperty("--cur-on", image(name, turned(color), size));
    };
    dress();
    // La couleur du style ou de la coalition peut arriver après coup.
    const dressed = new MutationObserver(dress);
    dressed.observe(root, { attributes: true, attributeFilter: ["class", "data-i42-look"] });
    return () => { dressed.disconnect(); root.style.removeProperty("--cur"); root.style.removeProperty("--cur-on"); };
  }

  // Pour la vignette : les mêmes tracés, dans la couleur de la page.
  const tint = (other, part) => `color-mix(in srgb,var(--i-accent),${other} ${part}%)`;
  const PAGE = { F: "var(--i-accent)", A: "var(--i-accent)", E: "var(--i-on-accent)", D: tint(BLACK, 30), H: tint(WHITE, 50), W: WHITE, K: "rgb(52 54 62)", ...FIRE };
  fx.cursors = Object.fromEntries(Object.keys(SHAPES).map((name) => [name, () => ({ turn: SHAPES[name].turn ?? 0, paths: draw(name, PAGE) })]));
  fx.add("cursor", Object.fromEntries(Object.keys(SHAPES).map((name) => [name, () => start(name)])));
})();
