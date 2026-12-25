// Holy Graph : le dessin (SVG) d'un plan. Les places sont déjà choisies : ici on ne fait que tracer.
(() => {
  const G = I42.graph;
  if (!G) return;
  const { svg: shape } = I42.dom;
  const S = G.state;
  const { CENTER, STATES, labelOf, stateOf, linkOf, heart, round } = G;
  const PALETTE = ["#e07a72", "#e6ac55", "#8fc97a", "#58c4a8", "#6fa6ee", "#c394e0", "#e58fb0", "#c9c062"];

  const written = (className, lines, x, y, size, step) => shape("text", { class: className, "font-size": round(size) }, lines.map((line, i) => {
    const t = shape("tspan", { x: round(x), y: round(y + i * step) });
    t.textContent = line;
    return t;
  }));
  const circle = (className, ring) => shape("circle", { class: className, cx: round(ring.x), cy: round(ring.y), r: round(ring.r) });
  const tint = (node, color) => { node.classList.add("i42-tinted"); node.style.setProperty("--branch", color); };

  // Une couleur par branche, dans l'ordre où elles tournent autour du centre.
  function paint(branches) {
    const angle = ({ all }) => Math.atan2(all.reduce((sum, one) => sum + one.y - CENTER, 0), all.reduce((sum, one) => sum + one.x - CENTER, 0));
    branches.filter(({ tied }) => tied).map((one) => [angle(one), one]).sort(([a], [b]) => a - b)
      .forEach(([, one], i) => { one.color = PALETTE[i % PALETTE.length]; for (const s of one.all) s.color = one.color; });
  }

  function drawPlan({ spots, known, rings, start, steps, blocks, paths, lines, branches, box }) {
    const { look } = S;
    if (look.colors === "on") paint(branches);
    const wires = lines.map((ends, i) => drawWire(ends, paths[i].done));
    const loops = look.rings === "off" && known ? rings.slice(known.length) : rings;
    const shades = look.back === "shade" ? [...(known ?? [])].reverse().map((ring, i) => circle(`i42-band${i % 2 ? " odd" : ""}`, ring)) : [];
    const order = (s) => { const i = STATES.findIndex(([key]) => key === s.p.state); return i < 0 ? STATES.length : i; };
    return shape("svg", { class: `i42-graph-svg i42-names-${look.names}`, preserveAspectRatio: "xMidYMid meet" }, [
      shape("g", { "aria-hidden": "true" }, [
        ...backdrop(box), ...shades, ...loops.flatMap((ring) => drawRing(ring, start)), ...wires, ...steps.map(drawStep), ...blocks.map(drawBlock),
      ]),
      shape("g", {}, [...spots].sort((a, b) => order(a) - order(b)).map(drawSpot)),
    ]);
  }

  // Fond : des points réguliers, ou un ciel calme, toujours le même.
  function backdrop(box) {
    const { look } = S;
    if (look.back === "dots") {
      const wide = { x: box.x - box.width, y: box.y - box.height, width: box.width * 3, height: box.height * 3 };
      const dot = shape("circle", { class: "i42-speck", cx: 42, cy: 42, r: 4 });
      const tile = shape("pattern", { id: "i42-dots", width: 84, height: 84, patternUnits: "userSpaceOnUse" }, [dot]);
      return [shape("defs", {}, [tile]), shape("rect", { ...wide, fill: "url(#i42-dots)" })];
    }
    if (look.back !== "stars") return [];
    let seed = 11;
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 420 }, () => shape("circle", {
      class: "i42-speck",
      cx: Math.round(box.x - box.width * 0.3 + next() * box.width * 1.6),
      cy: Math.round(box.y - box.height * 0.3 + next() * box.height * 1.6),
      r: round(2 + next() * 3),
    }));
  }
  function drawRing(ring, start) {
    const base = circle(`i42-orbit${ring.done ? " done" : ""}`, ring);
    const fills = S.look.rings === "fill" && ring.share !== undefined;
    if (!fills || ring.done || !ring.share) return [base];
    const a = G.onRing(ring.r, start), b = G.onRing(ring.r, start + ring.share * 2 * Math.PI);
    const arc = `M${round(a.x)} ${round(a.y)}A${round(ring.r)} ${round(ring.r)} 0 ${ring.share > 0.5 ? 1 : 0} 1 ${round(b.x)} ${round(b.y)}`;
    return [base, shape("path", { class: "i42-share", d: arc })];
  }
  // Retient aussi, pour chaque bout, le trait et le projet d'en face : la bulle les allume.
  function drawWire(ends, done) {
    const points = ends.map(({ x, y }) => `${round(x)},${round(y)}`).join(" ");
    const node = shape("polyline", { class: `i42-wire${done ? " done" : ""}`, points });
    const [one, two] = [ends[0], ends.at(-1)].map((end) => (end.knot ? undefined : end));
    if (one) one.links.push({ node, other: two === one ? undefined : two });
    if (two && two !== one) two.links.push({ node, other: one });
    const { color } = ends[0].branch;
    if (S.look.colors === "on" && color) tint(node, color);
    return node;
  }
  const drawStep = (step) => shape("g", { class: `i42-ring${step.ring.done ? " done" : step.ring.share ? " begun" : ""}` }, [
    shape("rect", { x: round(step.x - 40), y: round(step.y - 25), width: 80, height: 50, rx: 21 }),
    written("", [step.name], step.x, step.y + 11, 31, 0),
  ]);
  const drawBlock = (one) => shape("g", { class: "i42-block" }, [
    shape("circle", { cx: round(one.x), cy: round(one.y), r: round(one.w) }),
    ...(S.look.names === "off" ? []
      : [S.look.names === "in" ? written("", [one.title], one.x, one.y + 8, 24, 0) : written("", [one.title, one.range], one.x, one.y - 4, 26, 28)]),
  ]);

  function drawSpot(spot) {
    const { look } = S;
    const { p, x, y, w, h, corner } = spot;
    const state = stateOf(p);
    const body = corner
      ? shape("rect", { class: "i42-body", x: round(x - w), y: round(y - h), width: round(w * 2), height: round(h * 2), rx: round(corner) })
      : shape("circle", { class: "i42-body", cx: round(x), cy: round(y), r: round(w) });
    const link = shape("a", {
      class: `i42-node ${state}`, href: linkOf(p), tabindex: state === "unavailable" ? -1 : 0,
      "aria-label": [p.name, labelOf(p.state), p.mark === null ? "" : `mark ${p.mark}`].filter(Boolean).join(", "),
    }, [body]);
    link.spot = spot;
    spot.node = link;
    if (spot.color && look.colors === "on") tint(link, spot.color);
    const sign = (d, at, top, size) => shape("path", { class: "i42-sign", d, transform: `translate(${round(at)} ${round(top)}) scale(${round(size)})` });
    const mid = heart(p);
    if (spot.slab) {
      const left = x - w + 24 + spot.icon * 0.32;
      if (mid?.path) link.append(sign(mid.path, left, y, spot.size * 0.42));
      if (mid?.text) link.append(written("i42-mark", [mid.text], left, y + spot.size * 0.28, spot.size * 0.62, 0));
      link.append(written("i42-name i42-within", spot.text, x + spot.icon / 2, y + spot.size * 0.35, spot.size, 0));
      return link;
    }
    const inside = look.names === "in";
    if (mid && (!inside || spot.top)) {
      const at = inside ? y - h * 0.56 : y;
      const size = inside ? h * 0.27 : Math.min(w, h * 1.25) * 0.62;
      if (mid.text) link.append(written("i42-mark", [mid.text], x, at + size * (inside ? 0.45 : 0.42), size * (inside ? 1.3 : 1.2), 0));
      else link.append(sign(mid.path, x, at, size));
    }
    if (spot.text) link.append(inside
      ? written("i42-name", spot.text, x, y + spot.first, spot.size, spot.step)
      : written("i42-name", spot.text, spot.tag.x, spot.tag.y - spot.tag.h + spot.size * 0.86, spot.size, spot.step));
    return link;
  }

  Object.assign(G, { drawPlan });
})();
