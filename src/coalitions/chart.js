// Page « Compare » : la courbe des scores, une ligne par coalition. Dessinée à la taille de sa carte, elle ne bouge que sous la souris.
(() => {
  const C = I42.coalitions;
  const { el, svg } = I42.dom;
  const { number } = I42.format;
  const LABEL = 18; // hauteur d'un nom au bout de sa ligne

  const day = (time) => new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const moment = (time) => new Date(time).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  // Les noms au bout des lignes ne se recouvrent pas : chacun descend sous le précédent si besoin.
  function spread(places, bottom) {
    const sorted = [...places].sort((a, b) => a.y - b.y);
    sorted.forEach((p, i) => { if (i) p.y = Math.max(p.y, sorted[i - 1].y + LABEL); });
    const over = Math.max(0, (sorted.at(-1)?.y ?? 0) - bottom);
    for (const p of sorted) p.y -= over;
  }

  function draw(box, series) {
    const width = box.clientWidth;
    const narrow = width < 560;
    const height = narrow ? 280 : 400;
    const names = narrow ? 8 : 24 + Math.max(...series.map(({ name }) => name.length)) * 7.4;
    const area = { left: 46, right: width - names, top: 12, bottom: height - 30 };
    const from = Math.min(...series.map(({ data }) => data[0][0]));
    const to = Math.max(...series.map(({ data }) => data.at(-1)[0]));
    const levels = C.ticks(Math.max(...series.flatMap(({ data }) => data.map(([, score]) => score))));
    const x = (time) => area.left + ((time - from) / (to - from || 1)) * (area.right - area.left);
    const y = (score) => area.bottom - (score / levels.at(-1)) * (area.bottom - area.top);
    const line = ({ data }) => data.map(([time, score], i) => `${i ? "L" : "M"}${x(time).toFixed(1)} ${y(Math.max(0, score)).toFixed(1)}`).join("");

    const ends = series.map((c) => ({ c, y: y(Math.max(0, c.score)) }));
    spread(ends, area.bottom);
    const cursor = svg("line", { class: "cursor", y1: area.top, y2: area.bottom });
    const dots = series.map(({ color }) => svg("circle", { r: 4.5, style: `--c: ${color}` }));
    const hover = svg("g", { class: "hover" }, [cursor, ...dots]);
    const picture = svg("svg", { width, height, viewBox: `0 0 ${width} ${height}`, "aria-hidden": "true" }, [
      ...levels.map((level) => svg("line", { class: "grid", x1: area.left, x2: area.right, y1: y(level), y2: y(level) })),
      ...levels.map((level) => svg("text", { x: area.left - 10, y: y(level) + 4, "text-anchor": "end" }, [C.short(level)])),
      ...C.dates(from, to, narrow ? 4 : 9).map((time) => svg("text", { x: x(time), y: height - 8, "text-anchor": "middle" }, [day(time)])),
      ...series.map((c) => svg("path", { d: line(c), style: `--c: ${c.color}` })),
      hover,
      ...(narrow ? [] : ends.map((end) => svg("text", { class: "name", x: area.right + 12, y: end.y + 4 }, [end.c.name]))),
    ]);

    const tip = el("div", "i42-co-tip", "", { "aria-hidden": "true" });
    const times = [...new Set(series.flatMap(({ data }) => data.map(([time]) => time)))].sort((a, b) => a - b);
    let at = -1; // le moment montré, dans « times »
    function show(index) {
      at = Math.max(0, Math.min(times.length - 1, index));
      const time = times[at];
      const values = series.map((c) => ({ c, score: C.valueAt(c.data, time) }));
      for (const [name, value] of [["x1", x(time)], ["x2", x(time)]]) cursor.setAttribute(name, value);
      dots.forEach((dot, i) => { dot.setAttribute("cx", x(time)); dot.setAttribute("cy", y(Math.max(0, values[i].score))); });
      tip.replaceChildren(el("p", "", moment(time)), ...values.sort((a, b) => b.score - a.score).map(({ c, score }) => {
        const key = el("i");
        key.style.background = c.color;
        return el("div", "", [key, el("b", "", number(score)), el("span", "", c.name)]);
      }));
      box.classList.add("on");
      const side = x(time) + 16 + tip.offsetWidth > width ? x(time) - 16 - tip.offsetWidth : x(time) + 16;
      tip.style.transform = `translate(${Math.max(0, side)}px, ${area.top + 8}px)`;
    }
    const hide = () => { at = -1; box.classList.remove("on"); };
    box.onpointermove = box.onpointerdown = (event) => {
      const place = event.clientX - box.getBoundingClientRect().left;
      let nearest = 0;
      times.forEach((time, i) => { if (Math.abs(x(time) - place) < Math.abs(x(times[nearest]) - place)) nearest = i; });
      show(nearest);
    };
    box.onpointerleave = box.onblur = hide;
    box.onkeydown = (event) => {
      const step = { ArrowLeft: -1, ArrowRight: 1, PageUp: -10, PageDown: 10 }[event.key];
      if (event.key === "Escape") hide();
      if (!step) return;
      event.preventDefault();
      show((at < 0 ? times.length - 1 : at) + step);
    };
    hide();
    box.replaceChildren(picture, tip);
  }

  // Rend la boîte de la courbe. Elle se redessine quand sa largeur change.
  function chart(series) {
    const said = series.map(({ name, score }) => `${name} ${number(score)}`).join(", ");
    const box = el("div", "i42-co-chart", "", { tabindex: "0", role: "img", "aria-label": `Score over time. Now: ${said}.` });
    let width = 0;
    new ResizeObserver(() => {
      if (!box.isConnected || box.clientWidth === width || !box.clientWidth) return;
      width = box.clientWidth;
      draw(box, series);
    }).observe(box);
    return box;
  }

  C.chart = chart;
})();
