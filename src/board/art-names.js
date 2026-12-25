// Vignettes des effets du nom, suite : matières, lumières et lettres. Outils et couleurs : voir art-scenes.js.
(() => {
  const B = globalThis.I42?.board;
  if (!B) return;
  const { svg } = globalThis.I42.dom;
  const { P, R, C, T, G, times, dice } = B.art.tools;
  const word = (c = "i", more) => T(48, 37, "Marvin", `${c} name`, 21, more);
  const letters = (fn) => [..."Marvin"].map((letter, i) => fn(letter, 13 + i * 14, i));
  const fill = (color, more) => ({ style: `fill: ${color}`, ...more });
  // Le mot découpé : chaque bande horizontale a sa couleur. [haut, couleur], de haut en bas ; bas du mot : 44.
  const bands = (name, list) => list.flatMap(([top, color], i) => {
    const id = `i42-art-${name}-${i}`;
    return [svg("clipPath", { id }, [R(0, top, 96, (list[i + 1]?.[0] ?? 46) - top)]), G({ "clip-path": `url(#${id})` }, [word("", fill(color))])];
  });
  const star = (x, y, size, c = "i") => P("M0-1Q.1-.1 1 0 .1.1 0 1-.1.1-1 0-.1-.1 0-1z", c, { transform: `translate(${x} ${y}) scale(${size})` });

  B.addArt("name", {
    or: () => [word("", fill("#5a3603", { transform: "translate(.8 1)" })), ...bands("or", [[14, "#ffe9a8"], [26, "#f5bf3f"], [30, "#a96a0c"], [33, "#f0b32f"]]), star(80, 20, 7), star(24, 41, 3)],
    glace: () => [
      ...bands("glace", [[14, "#ffffff"], [24.5, "#c9ecfd"], [31, "#7cc4ec"]]),
      ...[[19, 9], [30, 6], [36, 5], [43, 10], [48, 6], [58, 8], [65, 5], [70, 9], [77.5, 6]].map(([x, long]) => P(`M${x - 1.8} 36.5h3.6q-1.3 ${long * .4} -1.8 ${long}q-.5 ${-long * .6} -1.8 ${-long}z`, "", fill("#d3f0fd"))),
      star(63, 17, 5),
    ],
    feu: () => [
      P("M7 36C3 26 9 24 9 13c6 5 5 10 9 12 0-8 4-11 4-18 7 6 6 12 9 16 2-4 2-6 1-10 7 4 6 9 10 12 1-8 4-11 3-19 9 7 7 13 11 18 2-3 2-6 1-10 7 4 6 9 9 12 2-5 3-9 2-15 9 8 5 15 14 13 6 5 7 12 3 12z", "", fill("#d8400f")),
      P("M12 36c-2-6 2-8 3-13 4 4 4 7 7 8 1-5 3-7 3-12 5 5 5 9 9 12 3-3 4-6 4-9 5 4 5 7 8 9 2-6 3-8 3-13 5 5 5 10 9 13 3-3 4-5 4-8 4 3 5 6 8 7 2-3 3-5 3-8 5 5 6 9 4 14z", "", fill("#ff8d1f")),
      word("", { style: "fill: #fff0b8; stroke: #3a0d00; stroke-width: 2.6; paint-order: stroke" }),
    ],
    liquide: () => {
      const id = "i42-art-liquide";
      return [word("i"), svg("clipPath", { id }, [P("M0 29q4-3.5 8 0t8 0 8 0 8 0 8 0 8 0 8 0 8 0 8 0 8 0 8 0 8 0v20H0z")]), G({ "clip-path": `url(#${id})` }, [word("a")]), C(33, 34, 1, "i"), C(47, 32.5, .8, "i"), C(71, 34.5, 1, "i")];
    },
    craie: () => {
      const any = dice(8);
      return [word(), ...times(34, () => { const [x, y] = [6 + any() * 82, 22 + any() * 15]; return P(`M${x.toFixed(1)} ${y.toFixed(1)}l${(2 + any() * 4).toFixed(1)}-1.200`, "B", { "stroke-width": (.5 + any() * .7).toFixed(2) }); }),
        P("M8 44.5Q46 42.5 89 44M88 45.5Q60 47 38 46.5", "A", { "stroke-width": 1.8, "stroke-linecap": "round", "stroke-dasharray": "9 .7 4 .5 14 .8" }), ...times(9, () => C(8 + any() * 80, 48 + any() * 8, .3 + any() * .5, "i", { opacity: .6 }))];
    },
    arcenciel: () => ["#ff5a5f", "#ff9a3c", "#ffe14d", "#5fdc6b", "#45c8ff", "#8f8bff", "#ff7ad9"].flatMap((color, i) => {
      const id = `i42-art-arcenciel-${i}`;
      return [svg("clipPath", { id }, [P(`M${14 + i * 10} 8h10.2l-7 40h-10.2z`)]), G({ "clip-path": `url(#${id})` }, [word("", fill(color))])];
    }),
    etincelles: () => [word(), star(8, 17, 6), star(25, 45, 4, "a"), star(41, 15, 4.5, "a"), star(57, 46, 6.5), star(74, 14, 3), star(88, 19, 8, "a"), star(83, 45, 3), star(12, 45, 2.5)],
    balayage: () => [word("s"), svg("clipPath", { id: "i42-art-balayage" }, [P("M28 0h30l-8 60H20z")]), G({ "clip-path": "url(#i42-art-balayage)" }, [word("a")]), P("M50 10h8l-7 40h-8z", "a", { opacity: .3 }), P("M55.5 8 49 52", "I", { "stroke-width": 1.6 })],
    vague: () => letters((letter, x, i) => T(x, 37 + [4, -1, -6, -4, 2, 5][i], letter, i === 2 || i === 3 ? "a" : "i", 21, { transform: `rotate(${[-12, -14, -4, 10, 14, 4][i]} ${x} 32)`, style: "font-weight: 700" })),
    glitch: () => {
      const cut = (from, to, move) => { const id = `i42-art-glitch-${from}`; return [svg("clipPath", { id }, [R(-10, from, 116, to - from)]), G({ "clip-path": `url(#${id})`, transform: `translate(${move} 0)` }, [word("", fill("#ff2d55", { transform: "translate(-1.1 0)" })), word("", fill("#19e3ff", { transform: "translate(1.1 0)" })), word()])]; };
      return [...cut(12, 27, 0), ...cut(27, 31, 6), ...cut(31, 48, -1), R(4, 24, 9, 1.6, "", fill("#19e3ff")), R(80, 39, 12, 1.6, "", fill("#ff2d55"))];
    },
    ombre: () => [...times(16, (i) => word("a", { transform: `translate(${15 - i} ${15 - i})`, opacity: (.05 + i * .035).toFixed(2) })), word()],
    tampon: () => [G({ transform: "rotate(-6 48 31)" }, [
      R(4, 15, 88, 32, "A", { rx: 5, "stroke-width": 2.6, "stroke-dasharray": "34 .8 21 1.4 47 .6" }), R(8, 19, 80, 24, "A", { rx: 2.5, "stroke-width": .9 }), T(48, 38, "Marvin", "a name", 20),
      ...[[20, 30], [37, 34], [52, 28], [66, 35], [79, 31], [30, 26]].map(([x, y], i) => C(x, y, .7 + (i % 3) * .5, "b")),
    ])],
  });
})();
