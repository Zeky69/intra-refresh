// Panneau de la photo de profil : l'image, sa forme, sa taille et son cadre. Les formes sont dans shared/effects.js et styles/board/photo-shape.css.
(() => {
  const I42 = globalThis.I42;
  const B = I42?.board;
  if (!B) return;
  const { svg } = I42.dom;
  const { button, section, say, optionsOf } = B;
  const { valueOf, put, choices, matter, motion, slider, still, note, gallery } = B.fxTools;

  // ---------- Vignettes ----------
  const face = (id, shape) => [
    svg("clipPath", { id }, [shape]), svg("g", { "clip-path": `url(#${id})` }, [
      svg("rect", { width: 96, height: 60, class: "a" }),
      svg("circle", { cx: 48, cy: 25, r: 8.5, class: "c" }), svg("ellipse", { cx: 48, cy: 52, rx: 17, ry: 15, class: "c" }),
    ]),
  ];
  const path = (d) => svg("path", { d });
  const box = (width, height, rx) => svg("rect", { x: 48 - width / 2, y: 30 - height / 2, width, height, rx });
  const DRAWN = {
    "": () => box(76, 48, 5),
    circle: () => svg("circle", { cx: 48, cy: 30, r: 24 }),
    soft: () => box(48, 48, 13),
    square: () => box(48, 48, 1.5),
    portrait: () => box(39, 52, 6),
    arch: () => path("M28.500 56V25.500a19.500 19.500 0 0 1 39 0V56a2 2 0 0 1-2 2h-35a2 2 0 0 1-2-2z"),
    hexagon: () => path("M48 4l22.500 13v26L48 56 25.500 43V17z"),
    leaf: () => path("M27 6h19a23 23 0 0 1 23 23v22a3 3 0 0 1-3 3H50a23 23 0 0 1-23-23z"),
  };
  B.addArt("shape", Object.fromEntries(Object.entries(DRAWN).map(([key, shape]) => [key, () => face(`i42-shape-${key || "own"}`, shape())])));

  // ---------- Panneau ----------
  function shapes(item) {
    // Un cadre découpe la photo à sa façon : choisir une forme sans l'enlever ne se verrait pas.
    if (valueOf("frame")) {
      const off = button("i42-wide", "Remove the frame", () => { put("frame", ""); say("Frame removed."); });
      off.dataset.key = "frame-off";
      return [note("Your frame gives the picture its shape. Remove it to choose another one."), off];
    }
    return [gallery("shape", "Shape", globalThis.I42_SHAPES, optionsOf(item).shape ?? "", (value) => B.fxArt("shape", value), (value) => { B.setOption(item.id, "shape", value); B.drawPanel(); })];
  }
  function size(item) {
    const now = optionsOf(item).photoSize ?? 100;
    return B.slide("photo-size", "Size", { min: 50, max: 200, value: now, text: (value) => `${value ?? now} %` }, (value) => B.setOption(item.id, "photoSize", value === 100 ? "" : value, `photoSize${item.id}`));
  }
  // Certains cadres ne bougent pas : on demande au cadre porté.
  const moves = () => Boolean(valueOf("frameStill") || I42.signature.all[valueOf("frame")] || I42.dom.$$(".i42-portrait").some((node) => node.getAnimations({ subtree: true }).length));
  B.photoPanel = (item) => [
    ...(B.pictures?.("photo") ?? []),
    section("Shape and size", [...shapes(item), size(item)]),
    section("Frame", [
      note("Some of them show your level or your projects."), ...still(), choices("frame"),
      ...(valueOf("frame") ? [matter("frame"), ...(moves() ? motion("frame") : []), slider("frameSize", I42.signature.all[valueOf("frame")] ? "Strength" : "Thickness", 40, 220)] : []),
    ]),
  ];
})();
