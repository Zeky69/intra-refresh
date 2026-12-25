// Les autocollants : les outils pour les dessiner, les 24 premiers, et leurs thèmes. La suite est dans stickers-art-2.js et stickers-art-3.js.
// Un dessin = son nom et ses formes, [balise, attributs, texte ou formes], dans un carré de 92. Le liseré blanc vient en premier.
// Une partie prend la couleur principale de la personne. Un nom publié ne change plus : des profils l'utilisent.
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;
  const [WHITE, INK, ACCENT, ON] = ["#fff", "#17191b", "var(--i-accent)", "var(--i-on-accent)"];
  const [GOLD, CORAL, BLUE, GREEN, SAND] = ["#e9b949", "#e8745a", "#8fc7f0", "#5fae7b", "#c98b5a"];

  const path = (d, fill, more) => ["path", { d, fill, ...more }];
  const line = (d, stroke, width = 4, more) => path(d, "none", { stroke, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", ...more });
  const circle = (cx, cy, r, fill, more) => ["circle", { cx, cy, r, fill, ...more }];
  const box = (x, y, width, height, rx, fill) => ["rect", { x, y, width, height, rx, fill }];
  const text = (value, x, y, size, fill, more) => ["text", {
    x, y, fill, "font-size": size, "font-weight": 700, "text-anchor": "middle", "font-family": "ui-monospace, Menlo, Consolas, monospace", ...(more?.["font-family"] ? {} : { class: "i42-code" }), ...more, // la classe : une règle du site change la police de tous les textes
  }, value];
  const cut = (d, width = 9) => path(d, WHITE, { stroke: WHITE, "stroke-width": width, "stroke-linejoin": "round", "stroke-linecap": "round" }); // la découpe blanche
  // Contours prêts à découper, à remplir ou à éclairer.
  const disc = (x, y, r) => oval(x, y, r, r);
  const oval = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 012*a 0a${a} ${b} 0 01-2*a 0z`.replaceAll("2*a", 2 * a);
  const slab = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 01${r} ${r}v${h - 2 * r}a${r} ${r} 0 01${-r} ${r}h${2 * r - w}a${r} ${r} 0 01${-r} ${-r}v${2 * r - h}a${r} ${r} 0 01${r} ${-r}z`;
  // La découpe de plusieurs contours à la fois : chacun a son trait, aucun ne perce l'autre.
  const die = (...parts) => ["g", { fill: WHITE, stroke: WHITE, "stroke-width": 9, "stroke-linejoin": "round", "stroke-linecap": "round" }, parts.map((d) => ["path", { d }])];
  const lit = (d, fill) => group([path(d, fill), path(d, "@sheen")]); // une couleur, éclairée d'en haut à gauche
  const group = (shapes, more) => ["g", { ...more }, shapes];
  const inside = (d, shapes) => ["g", { clip: d }, shapes]; // rien ne dépasse du contour
  const label = (value, fill, ink, size = 15) => [box(1, 25, 90, 42, 13, WHITE), lit(slab(5, 29, 82, 34, 9.5), fill), text(value, 46, 46 + size * 0.34, size, ink)];

  const MUG = "M18 34h46v22q0 18-18 18H36q-18 0-18-18z";
  const DROP = "M46 9C59 29 71 41 71 57a25 25 0 01-50 0C21 41 33 29 46 9z";
  const DUCK = "M16 50q8 5 18 1 5-2 3-8-3-6-2-13a15 15 0 0130-1l11 3q1 9-11 10 0 5 3 9 5 8 1 17-6 14-26 14-28 0-27-32z";
  const BUBBLE = "M22 16h48a12 12 0 0112 12v24a12 12 0 01-12 12H46L30 79V64h-8a12 12 0 01-12-12V28a12 12 0 0112-12z";
  const MOON = "M58 14a33 33 0 1018 44 28 28 0 01-18-44z";
  const ROCKET = "M46 6c14 11 19 25 17 43l-6 15H35l-6-15C27 31 32 17 46 6z";
  const FINS = "M29 44L17 58v14l16-9M63 44l12 14v14l-16-9";
  const CUP = "M20 38h52l-6 44H26z";
  const POT = "M28 58h36l-5 26H33z";
  const LEAVES = "M46 58C30 56 20 44 21 28c15 1 24 11 25 26 0-20 6-34 22-42 8 20-1 40-22 46z";
  const STAR = "M46 9l11.300 23.200 25.400 3.500-18.500 17.800 4.500 25.300L46 66.700 23.300 78.800l4.500-25.300L9.300 35.700l25.400-3.500z";
  const HEX = "M46 9L79 28v36L46 83 13 64V28z";
  const HEART = [".xx.xx.", "xxxxxxx", "xxxxxxx", ".xxxxx.", "..xxx..", "...x..."].flatMap((row, y) => [...row].flatMap((c, x) => (c === "x" ? [`M${11 + x * 10} ${17 + y * 10}h10v10h-10z`] : []))).join("");

  const ART = {
    fortytwo: ["Forty-two", [circle(46, 46, 43, WHITE), lit(disc(46, 46, 38), ACCENT), line("M36 28L22 51h21M37 42v22M51 37q0-9 9.500-9t9.500 9q0 6-19 27h20", ON, 6.5)]],
    segfault: ["Segfault", label("segfault", INK, WHITE)],
    best: ["125", [cut(HEX), lit(HEX, GOLD), line("M46 16L73 31.500v29L46 76 19 60.500v-29z", "rgb(0 0 0 / .18)", 2), text("125", 46, 55, 25, INK, { "font-family": "inherit", "font-weight": 800 })]],
    coffee: ["Coffee", [cut(`${MUG}M64 41h6q9 0 9 8t-9 8h-7M33 12v12M47 12v12`, 13), lit(MUG, ACCENT), line("M65 41h5q8 0 8 8t-8 8h-7", ACCENT, 5.5), line("M33 13q5 5 0 11M47 13q5 5 0 11", INK, 3.5), line("M26 42v13", "rgb(255 255 255 / .45)", 4)]],
    norm: ["Norm OK", label("norm: OK", ACCENT, ON)],
    make: ["make re", label("$ make re", INK, "#9be7b4", 13.5)],
    leaks: ["Zero leaks", [cut(DROP), lit(DROP, BLUE), line("M31 57a15 15 0 009 14", "rgb(255 255 255 / .8)", 4), text("0", 46, 63, 30, INK)]],
    duck: ["Rubber duck", [cut(DUCK), lit(DUCK, "#f3c93f"), path("M64 29l13 3q1 9-13 9z", "#e9853a"), circle(54, 27, 3.4, INK), line("M34 62q9 7 20-1", "rgb(0 0 0 / .28)", 4)]],
    escape: ["Escape key", [box(8, 8, 76, 78, 18, WHITE), lit(slab(13, 13, 66, 68, 14), "#c9ced2"), box(19, 14, 54, 54, 10, "#f3f5f6"), text("esc", 46, 47, 18, INK)]],
    terminal: ["Terminal", [box(3, 13, 86, 66, 15, WHITE), lit(slab(8, 18, 76, 56, 10.5), INK), circle(18, 28, 3, CORAL), circle(27, 28, 3, GOLD), circle(36, 28, 3, GREEN), line("M20 43l9 7-9 7", ACCENT, 5), line("M37 59h15", WHITE, 5)]],
    bug: ["Bug", [cut("M46 20a21 27 0 010 54 21 27 0 010-54zM25 34l-11-8M22 48H9M26 62l-11 8M67 34l11-8M70 48h13M66 62l11 8M38 20l-6-10M54 20l6-10", 13), line("M25 34l-11-8M22 48H9M26 62l-11 8M67 34l11-8M70 48h13M66 62l11 8M38 20l-6-10M54 20l6-10", INK, 4), lit("M46 20a21 27 0 010 54 21 27 0 010-54z", ACCENT), path("M29 32a21 17 0 0134 0z", INK), line("M46 32v41", INK, 3), circle(37, 48, 3.6, INK), circle(55, 48, 3.6, INK), circle(39, 61, 3, INK), circle(53, 61, 3, INK)]],
    headphones: ["Headphones", [line("M17 56V46a29 29 0 0158 0v10", WHITE, 16), cut("M12 52h11q4 0 4 4v18q0 4-4 4h-5q-6 0-6-6zM80 52H69q-4 0-4 4v18q0 4 4 4h5q6 0 6-6z"), line("M17 56V46a29 29 0 0158 0v10", INK, 7), path("M12 52h11q4 0 4 4v18q0 4-4 4h-5q-6 0-6-6zM80 52H69q-4 0-4 4v18q0 4 4 4h5q6 0 6-6z", ACCENT)]],
    moon: ["Night at the cluster", [cut(`${MOON}M70 20v14M63 27h14`, 11), lit(MOON, "#2c3350"), line("M70 21v12M64 27h12", GOLD, 3.5), circle(36, 40, 3.5, "#4a5480"), circle(32, 58, 5, "#4a5480"), circle(50, 64, 3, "#4a5480")]],
    evaluation: ["Evaluation", [cut(BUBBLE), lit(BUBBLE, ACCENT), text("eval?", 46, 46, 18, ON)]],
    flag: ["Milestone", [cut("M22 12v70M22 14h52l-10 17 10 17H22z", 12), line("M22 13v69", INK, 5), lit("M24 14h50L64 31l10 17H24z", ACCENT), path("M24 14h12.500v8.500H24zM49 14h12.500v8.500H49zM36.500 22.500H49V31H36.500zM24 31h12.500v8.500H24zM49 31h12.500v8.500H49zM36.500 39.500H49V48H36.500z", "rgb(0 0 0 / .2)")]],
    push: ["Push", [cut(`${ROCKET}${FINS}z M38 68l8 17 8-17z`), path("M37 66l9 20 9-20z", GOLD), path(`${FINS}z`, CORAL), path("M29 45L17 58v14l15-9zM63 45l12 13v14l-15-9z", CORAL), lit(ROCKET, "#eef1f3"), path("M46 6c7 5.500 11.500 12 14 19H32c2.500-7 7-13.500 14-19z", CORAL), circle(46, 38, 7.5, INK), circle(46, 38, 4.5, ACCENT)]],
    blackhole: ["Black hole", [cut("M46 20a26 26 0 010 52 26 26 0 010-52zM7 57q-5-9 38-19t42 0-37 20-43-1z", 9), circle(46, 46, 26, INK), line("M24 52Q3 60 8 53t38-15 38 0-15 11", ACCENT, 5.5), circle(46, 46, 17, "#000"), line("M24 52q12 3 45-3", GOLD, 4)]],
    noodles: ["Noodles", [cut(`${CUP}M16 30h60v9H16zM52 28L66 6M60 28L76 10`, 11), line("M52 30L65 7M60 30L75 11", SAND, 4), lit(CUP, "#f1ece2"), path("M22 52h48l-2.200 16H24.200z", ACCENT), box(16, 30, 60, 9, 4.5, CORAL), line("M31 60q3-4 6 0t6 0 6 0 6 0 6 0", ON, 3)]],
    plant: ["Desk plant", [cut(`${LEAVES}${POT}`), lit(LEAVES, GREEN), line("M46 58V48M46 54L29 36M47 50q3-16 16-26", "rgb(0 0 0 / .22)", 3), lit(POT, SAND), box(25, 56, 42, 8, 3, "#b57846")]],
    semicolon: ["Missing semicolon", [box(16, 6, 60, 80, 22, WHITE), lit(slab(21, 11, 50, 70, 17), CORAL), circle(46, 34, 7.5, WHITE), path("M38.500 55a7.500 7.500 0 1114 3.500Q50 67 41 70q5-5 4-8-6.500-1-6.500-7z", WHITE)]],
    free: ["Free", label("free(me);", ACCENT, ON, 13.5)],
    heart: ["Pixel heart", [cut(HEART, 10), path(HEART, CORAL), path("M61 37h10v10H61zM51 47h10v10H51zM41 57h10v10H41z", "rgb(0 0 0 / .16)"), path("M21 27h10v10H21z", "rgb(255 255 255 / .75)")]],
    star: ["Outstanding", [cut(STAR), lit(STAR, GOLD), path("M46 9l11.300 23.200L46 46zM82.700 35.700L64.200 53.500 46 46zM68.700 78.800L46 66.700V46zM23.300 78.800l4.500-25.300L46 46zM9.300 35.700l25.400-3.500L46 46z", "rgb(0 0 0 / .1)")]],
    seat: ["Your seat", [cut("M12 16h68v46H12zM36 66h20l4 14H32z"), lit(slab(12, 16, 68, 46, 7), INK), lit(slab(17, 21, 58, 36, 3), ACCENT), path("M39 62h14l3 14H36z", "#aab1b6"), box(28, 75, 36, 6, 3, "#c9ced2"), circle(37, 35, 3.4, ON), circle(55, 35, 3.4, ON), line("M37 44q9 8 18 0", ON, 3.5)]],
  };

  // ---------- Thèmes ----------
  // Un nom et ses dessins, dans l'ordre du panneau. Ceux des autres fichiers s'ajoutent à la fin de leur thème.
  const THEMES = [
    ["Animals", ["duck"]],
    ["Code and 42", ["fortytwo", "best", "evaluation", "push", "flag", "blackhole", "norm", "make", "leaks", "segfault", "free", "terminal", "bug", "semicolon", "escape"]],
    ["Things", ["headphones", "seat"]],
    ["Nature and sky", ["plant", "moon"]],
    ["Moods", ["heart", "star"]],
    ["Food", ["coffee", "noodles"]],
  ];
  function add(theme, arts) {
    Object.assign(ART, arts);
    THEMES.find(([name]) => name === theme)[1].push(...Object.keys(arts));
  }

  // ---------- Dessiner ----------
  // Dégradés et découpes ont un numéro par dessin : deux autocollants dans la page ne se mélangent pas.
  let count = 0;
  const has = (key) => Object.hasOwn(ART, key);
  function make(shapes, defs, id) {
    return shapes.map(([tag, { clip, ...attributes }, content]) => {
      for (const name of ["fill", "stroke"]) if (attributes[name] === "@sheen") attributes[name] = `url(#${id})`;
      if (clip) {
        const name = `${id}-${defs.length}`;
        defs.push(svg("clipPath", { id: name }, [svg("path", { d: clip })]));
        attributes["clip-path"] = `url(#${name})`;
      }
      return svg(tag, attributes, typeof content === "string" ? [content] : content ? make(content, defs, id) : []);
    });
  }
  const stop = (offset, color, opacity) => svg("stop", { offset, "stop-color": color, "stop-opacity": opacity });
  // Le dos d'un autocollant : sa découpe blanche seule, ombrée le long du pli. « bend » : place du pli puis du bord sur la diagonale, en parts du côté.
  const isWhite = ([tag, a, content]) => (tag === "g" && !a.fill ? content.every(isWhite) : a.fill === WHITE || a.stroke === WHITE);
  const turnOver = ([tag, a, content]) => [tag, { ...a, ...(a.fill === WHITE ? { fill: "@sheen" } : {}), ...(a.stroke === WHITE ? { stroke: "@sheen" } : {}) }, Array.isArray(content) ? content.map(turnOver) : content];
  function back(key, bend) {
    const all = ART[key][1];
    const end = all.findIndex((shape) => !isWhite(shape));
    const id = `i42-stk-${++count}`;
    const [a, b] = bend.map((v) => 46 + (v * 92) / Math.SQRT2);
    const defs = [svg("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: a, y1: a, x2: b, y2: b }, [stop(0, "#98a1aa", 1), stop(0.35, "#f4f6f8", 1), stop(0.7, "#e4e8ec", 1), stop(1, "#c3cad1", 1)])];
    const shapes = make(all.slice(0, end).map(turnOver), defs, id);
    return svg("svg", { viewBox: "0 0 92 92", "aria-hidden": "true" }, [svg("defs", {}, defs), ...shapes]);
  }
  // Où finit la découpe vers le bas à droite, en parts du côté depuis le centre. Le nœud doit être dans la page.
  const ends = new Map();
  function endOf(key, node) {
    if (ends.has(key)) return ends.get(key);
    let far = 0;
    for (const shape of node.querySelectorAll("path, circle, rect")) {
      if (shape.closest("defs")) continue;
      let turn = new DOMMatrix();
      for (let up = shape; up !== node; up = up.parentNode) { const own = up.transform.baseVal.consolidate(); if (own) turn = DOMMatrix.fromMatrix(own.matrix).multiply(turn); }
      const thick = parseFloat(shape.closest("[stroke-width]")?.getAttribute("stroke-width") ?? 0) / 2;
      const length = shape.getTotalLength();
      for (let i = 0; i <= 90; i++) {
        const { x, y } = DOMPoint.fromPoint(shape.getPointAtLength((length * i) / 90)).matrixTransform(turn);
        far = Math.max(far, (x + y - 92) / Math.SQRT2 + thick);
      }
    }
    if (far) ends.set(key, far / 92);
    return far / 92 || 0.5;
  }
  // Un dessin prêt à poser ; null pour un nom inconnu (une version plus récente en a peut-être d'autres).
  function draw(key) {
    if (!has(key)) return null;
    const id = `i42-stk-${++count}`;
    const defs = [svg("linearGradient", { id, x1: 0.15, y1: 0, x2: 0.75, y2: 1 }, [stop(0, "#fff", 0.34), stop(0.45, "#fff", 0), stop(0.55, "#000", 0), stop(1, "#000", 0.24)])];
    const shapes = make(ART[key][1], defs, id);
    return svg("svg", { viewBox: "0 0 92 92", "aria-hidden": "true" }, [svg("defs", {}, defs), ...shapes]);
  }
  I42.stickerArt = {
    themes: THEMES, add, has, draw, back, endOf, nameOf: (key) => (has(key) ? ART[key][0] : ""),
    tools: { WHITE, INK, ACCENT, ON, GOLD, CORAL, BLUE, GREEN, SAND, path, line, circle, text, disc, oval, slab, die, lit, group, inside },
  };
})();
