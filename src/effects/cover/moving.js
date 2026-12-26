// Bannières animées : aurore, vagues, soleil couchant, étoiles. Dessinées une fois ; le mouvement est en CSS (styles/effects/covers.css).
(() => {
  const I42 = globalThis.I42;
  const { svg } = I42.dom;
  const { randomOf } = I42.coverMath;
  const { draw } = I42.covers;
  const [INK, ACCENT, BASE] = ["var(--cv-ink)", "var(--cv-accent)", "var(--cv-base)"];
  const n1 = (n) => n.toFixed(1);
  const times = (n, fn) => Array.from({ length: Math.max(0, n) }, (_, i) => fn(i));
  const turned = (degrees, light = "l") => `oklch(from var(--cv-accent) ${light} max(c, min(.1, c * 8)) calc(h + ${degrees}))`;
  const stops = (list) => list.map(([offset, color, opacity]) => svg("stop", { offset, "stop-color": color, "stop-opacity": opacity }));
  // Durée et départ du mouvement ; la vitesse choisie s'applique dans la feuille de style.
  const moves = (seconds, late = 0, more = "") => `--t:${seconds}s;--late:${n1(-late)}s;${more}`;

  // ---------- Aurore : des voiles de lumière qui glissent ----------
  draw.aurore = (d, { w, h }) => {
    const random = randomOf(`${d.login} aurora`);
    const hues = [0, 45, -50, 85, 15];
    return [
      svg("defs", {}, hues.map((hue, i) => svg("radialGradient", { id: `i42-cv-veil${i}` }, stops([[0, turned(hue), 0.62], [0.5, turned(hue), 0.22], [1, turned(hue), 0]])))),
      ...hues.map((_, i) => svg("ellipse", {
        cx: n1(w * (0.08 + i * 0.22)), cy: n1(h * (0.15 + random() * 0.6)), rx: n1(w * (0.24 + random() * 0.12)), ry: n1(h * (0.75 + random() * 0.4)),
        fill: `url(#i42-cv-veil${i})`, class: "cv-drift", style: moves(14 + i * 3, random() * 20, `--dx:${n1((i % 2 ? -1 : 1) * w * 0.13)}px;--dy:${n1((random() - 0.5) * h * 0.4)}px`),
      })),
    ];
  };

  // ---------- Vagues : trois houles, chacune à son allure ----------
  draw.vagues = (d, { w, h }) => times(4, (i) => {
    const long = Math.max(260, w / (1.2 + i * 0.5));
    const count = Math.ceil(w / long) + 2;
    const [y, high] = [h * (0.42 + i * 0.15), Math.min(h * 0.11, 26) * (1 - i * 0.12)];
    const line = `M0 ${n1(y)}${times(count, () => `c${n1(long * 0.18)} ${n1(-high)} ${n1(long * 0.32)} ${n1(-high)} ${n1(long / 2)} 0s${n1(long * 0.32)} ${n1(high)} ${n1(long / 2)} 0`).join("")}`;
    return svg("path", { d: `${line}V${n1(h + 4)}H0z`, fill: turned(-10 + i * 14, `calc(l - ${(0.05 + i * 0.07).toFixed(2)})`), "fill-opacity": 0.24 + i * 0.09, class: "cv-slide", style: moves(16 - i * 2.5, i * 3, `--dx:${n1(-long)}px`) });
  });

  // ---------- Soleil couchant : le soleil rayé et la grille qui avance ----------
  draw.synthwave = (d, { w, h }) => {
    const [cx, ground, r] = [w * 0.62, h * 0.66, Math.min(h * 0.46, w * 0.2)];
    const rows = 9;
    const deep = (part) => n1(ground + (h - ground) * part ** 2.2);
    return [
      svg("defs", {}, [
        svg("linearGradient", { id: "i42-cv-sun", x1: 0, y1: 0, x2: 0, y2: 1 }, stops([[0, turned(50, ".84"), 1], [1, turned(-25, ".64"), 1]])),
        svg("linearGradient", { id: "i42-cv-dusk", x1: 0, y1: 0, x2: 0, y2: 1 }, stops([[0, turned(-40, ".3"), 0], [1, turned(-20, ".55"), 0.5]])),
        svg("clipPath", { id: "i42-cv-sky" }, [svg("rect", { width: w, height: n1(ground) })]),
      ]),
      svg("rect", { width: w, height: n1(ground), fill: "url(#i42-cv-dusk)" }),
      svg("g", { "clip-path": "url(#i42-cv-sky)" }, [
        svg("circle", { cx: n1(cx), cy: n1(ground - r * 0.35), r: n1(r), fill: "url(#i42-cv-sun)" }),
        ...times(6, (i) => svg("rect", { x: n1(cx - r), y: n1(ground - r * (0.02 + i * 0.16)), width: n1(r * 2), height: n1(r * (0.085 - i * 0.012)), fill: BASE })),
      ]),
      svg("rect", { y: n1(ground), width: w, height: n1(h - ground), fill: BASE }),
      ...times(27, (i) => svg("path", { d: `M${n1(cx + (i - 13) * w * 0.035)} ${n1(ground)}L${n1(cx + (i - 13) * w * 0.2)} ${h}`, stroke: ACCENT, "stroke-opacity": 0.5, "stroke-width": 1.2 })),
      ...times(rows, (i) => svg("path", { d: `M0 0H${w}`, stroke: ACCENT, "stroke-opacity": 0.75, "stroke-width": 1.3, class: "cv-road", style: moves(1.6, 0, `--a:${deep(i / rows)}px;--b:${deep((i + 1) / rows)}px`) })),
      svg("path", { d: `M0 ${n1(ground)}H${w}`, stroke: ACCENT, "stroke-width": 1.8 }),
    ];
  };

  // ---------- Étoiles : un ciel qui scintille, et une filante de temps en temps ----------
  draw.etoiles = (d, { w, h }) => {
    const random = randomOf(`${d.login} stars`);
    const star = (i) => {
      const big = i % 11 === 0;
      const [x, y, r] = [random() * w, random() * h, big ? 1.9 : 0.5 + random() * 0.9];
      return svg("circle", { cx: n1(x), cy: n1(y), r: n1(r), fill: big ? ACCENT : INK, class: "cv-twinkle", style: moves(2.5 + random() * 5, random() * 8) });
    };
    return [
      svg("ellipse", { cx: n1(w * 0.7), cy: n1(h * 0.4), rx: n1(w * 0.45), ry: n1(h * 0.8), fill: "url(#i42-cv-halo)" }),
      ...times(Math.min(170, Math.round((w * h) / 2300)), star),
      ...times(2, (i) => svg("path", { d: "M0 0l-90 34", stroke: INK, "stroke-width": 1.7, "stroke-linecap": "round", class: "cv-shoot", style: moves(9 + i * 4, i * 5, `--x:${n1(w * (0.55 + i * 0.35))}px;--y:${n1(h * (0.08 + i * 0.15))}px`) })),
    ];
  };
})();
