// Cadres animés : arc-en-ciel, néon, flammes, radar, couronne, oreilles de chat. Le mouvement est dans styles/effects/frames.css.
(() => {
  const { SHAPES } = globalThis.I42.frames;
  const s = (tag, attributes, children) => globalThis.I42.dom.svg(tag, attributes, children);
  const ACC = "var(--i-accent)", INK = "var(--i-ink)";
  const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
  const point = (degrees, r) => { const a = ((degrees - 90) * Math.PI) / 180; return `${(60 + r * Math.cos(a)).toFixed(1)} ${(60 + r * Math.sin(a)).toFixed(1)}`; };
  const ring = (r, width, more) => s("circle", { cx: 60, cy: 60, r, fill: "none", stroke: ACC, "stroke-width": width, ...more });

  // Une couronne de langues de feu, chacune un peu différente.
  const tongues = (count, low, high, shift) => `M${point(shift, low)}${times(count, (i) => {
    const step = 360 / count, a = shift + i * step;
    return `Q${point(a + step * 0.1, low + (high - low) * 0.55)} ${point(a + step * 0.62, high - ((i * 7) % 5) * 1.5)}Q${point(a + step * 0.6, low + 3)} ${point(a + step, low)}`;
  }).join("")}z`;
  const ear = (side) => s("g", { class: `f-ear ${side}` }, [
    s("path", { d: "M17 45C12 28 13 13 18 5c11 3 23 10 31 20z", fill: ACC, "stroke-linejoin": "round" }),
    s("path", { d: "M22 35c-2-9-2-16 0-21 6 2 12 6 17 11z", fill: "color-mix(in oklab, var(--i-accent) 45%, #fff)" }),
  ]);

  Object.assign(SHAPES, {
    arcenciel: () => ({}), // un dégradé qui tourne, tout en CSS
    neon: () => ({ back: [ring(53, 7, { opacity: 0.25 })], front: [s("g", { class: "f-tube" }, [ring(53, 3.4), ring(53, 1.2, { stroke: "#fff" })])] }),
    flammes: () => ({ back: [
      s("path", { class: "f-fire", d: tongues(15, 45, 61, 0), fill: "oklch(from var(--i-accent) l c calc(h - 18))", opacity: 0.6 }),
      s("path", { class: "f-fire b", d: tongues(12, 44, 56, 12), fill: ACC }),
      s("path", { class: "f-fire", d: tongues(13, 42, 50, 5), fill: "color-mix(in oklab, var(--i-accent) 35%, #fff)" }),
    ] }),
    radar: () => ({ front: [ring(54, 2.6), ring(30, 0.8, { opacity: 0.45 }), s("path", { d: "M60 6v108M6 60h108", stroke: ACC, "stroke-width": 0.7, opacity: 0.45 }), s("circle", { cx: 82, cy: 39, r: 2.8, fill: ACC, class: "f-blip" })] }),
    couronne: () => ({
      back: [ring(49, 3)],
      front: [s("g", { class: "f-crown" }, [
        s("path", { d: "M31 27 26 3l15 11L60-4l19 18L94 3l-5 24z", fill: ACC, stroke: "rgb(0 0 0 / .35)", "stroke-width": 1, "stroke-linejoin": "round" }),
        ...[[26, 3], [60, -4], [94, 3]].map(([cx, cy]) => s("circle", { cx, cy, r: 3.2, fill: INK })), s("path", { d: "M33 21.500h54", stroke: "rgb(0 0 0 / .3)", "stroke-width": 1.6 }),
      ])],
    }),
    chat: () => ({ back: [ear("l"), s("g", { transform: "translate(120 0) scale(-1 1)" }, [ear("r")]), ring(48, 4)] }),
  });
})();
