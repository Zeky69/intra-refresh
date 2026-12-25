// Holy Graph : le plan complet d'un cursus, des projets lus au dessin prêt à poser dans la page.
(() => {
  const G = I42.graph;
  if (!G) return;
  const S = G.state;
  const { CENTER, CORE, TEXT, away, over, boxOf, tie, pile, gather, breathe, outline, inscribe, caption, under, settle } = G;
  const ON_TOP = ["in_progress", "done", "fail", "available", "not_recommended", "unavailable"]; // deux projets à la même place : lequel est dessiné
  const ORBITS = { first_internship: 1000, second_internship: 2200 }; // un stage est posé sur son propre anneau

  // known : les anneaux du tronc commun, null si le cursus n'en a pas.
  function makePlan(list, known) {
    const { look } = S;
    G.useFont(getComputedStyle(S.ui.frame).fontFamily);
    const loose = list.filter((p) => !p.x && !p.y);
    const { spots, rings } = spotsOf(list, known);
    if (!spots.length) return { spots, loose, list };

    const paths = pathsOf(spots, list);
    const core = spots.filter((s) => s.p.ring !== undefined);
    const around = spots.filter((s) => s.p.ring === undefined);
    for (const s of spots) outline(s, !core.length || s.p.ring !== undefined);
    spread(core.filter((s) => s.p.form !== "module" && s.p.ring));
    const blocks = blocksOf(core);
    const alone = core.filter((s) => !s.p.group);
    const start = startOf(known, [...alone, ...blocks]);
    const steps = known && look.steps === "on" && look.rings !== "off"
      ? known.map((ring, i) => ({ ...onRing(ring.r, start), w: 40, h: 25, ring, name: `M${i + 1}` })) : [];

    const size = TEXT[look.text];
    if (look.names === "in") for (const s of spots) {
      if (s.slab) continue;
      if (s.p.form === "module") Object.assign(s, { text: [s.number], size: s.number.length > 2 ? 24 : 29, first: 10, step: 0, top: false });
      else inscribe(s);
    }
    const { lines, knots } = tie(paths, around, core.length > 0);
    const piles = pile(around);
    const branches = gather(around, lines, piles);
    const named = around.filter((s) => !s.slab);
    const out = look.names === "out";
    const small = core.length ? size * 0.94 : size;
    if (out) {
      settle(alone, [...alone, ...blocks, ...steps], size, [1, 0.88]);
      for (const s of named) { caption(s, small); s.tag = under(s); }
    }
    breathe(around, piles, knots, lines, branches, core.length > 0, [...alone, ...alone.flatMap((s) => (out && s.tag ? [s.tag] : []))]);
    const spans = lines.flatMap((ends) => ends.slice(1).map((end, i) => [ends[i], end]));
    if (out) settle(named, [...spots, ...steps, ...alone.map((s) => s.tag)], small, [1, 0.86, 0.74], spans);

    const box = boxOf([...spots, ...spots.flatMap((s) => (out && s.tag ? [s.tag] : []))], 60);
    return {
      spots, svg: G.drawPlan({ spots, known, rings, start, steps, blocks, paths, lines, branches, box }), list, core: core.length > 0,
      first: core.find((s) => s.p.state === "in_progress") ?? core.find((s) => s.p.state === "available"),
      loose, box, main: homeOf(spots, alone, core.length > 0),
    };
  }

  // Un rond par place : si deux projets ont la même, un seul est dessiné et la bulle cite les autres.
  // rings : seulement ceux du site, tronc commun et stages, aucun ailleurs (piscines…).
  function spotsOf(list, known) {
    const rings = [...(known ?? [])];
    const placed = list.filter((p) => p.x || p.y).map((p) => {
      const far = ORBITS[p.kind];
      if (!far) return p;
      rings.push({ x: p.x, y: p.y, r: far, done: p.state === "done" });
      return { ...p, x: p.x + far * Math.SQRT1_2, y: p.y + far * Math.SQRT1_2 };
    }).filter((p) => !known || S.look.around === "on" || p.ring !== undefined);
    const rank = (p) => { const i = ON_TOP.indexOf(p.state); return i < 0 ? 9 : i; };
    const spots = [];
    for (const p of [...placed].sort((a, b) => rank(a) - rank(b))) {
      const same = spots.find((s) => away(s, p) < 8);
      if (same) same.others.push(p); else spots.push({ p, x: p.x, y: p.y, others: [], links: [] });
    }
    return { spots, rings };
  }
  // Les traits sont ceux de la requête, point par point, comme sur le site. Rien n'est déduit du parent :
  // beaucoup de projets en ont un sans que le site les relie.
  function pathsOf(spots, list) {
    const byId = new Map(list.map((p) => [p.project, p]));
    const paths = [];
    for (const spot of spots) for (const p of [spot.p, ...spot.others]) for (const { parent, points } of p.by) {
      if (points.length < 2 || points.every(([x, y]) => x === points[0][0] && y === points[0][1])) continue;
      const from = byId.get(parent);
      paths.push({ points, done: p.state === "done" && (!from || from.state === "done") });
    }
    return paths;
  }

  // Deux projets « au choix » voisins : ils s'écartent le long de l'anneau s'ils se touchent.
  function spread(free) {
    const turn = (s, by) => {
      s.p.angle += by;
      s.x = CENTER + Math.sin(s.p.angle) * s.p.ring;
      s.y = CENTER + Math.cos(s.p.angle) * s.p.ring;
    };
    for (let pass = 0; pass < 12; pass++) for (const a of free) for (const b of free) {
      if (a === b || a.p.ring !== b.p.ring) continue;
      const lack = Math.max(a.w, a.h) + Math.max(b.w, b.h) + 10 - away(a, b);
      if (lack <= 0) continue;
      const by = (lack / a.p.ring / 2 + 0.002) * (Math.sin(a.p.angle - b.p.angle) > 0 ? 1 : -1);
      turn(a, by);
      turn(b, -by);
    }
  }
  // Modules d'une même série (C++, Python) : un seul bloc, avec son titre et ses numéros.
  function blocksOf(core) {
    const groups = new Map();
    for (const s of core) if (s.p.group) groups.set(s.p.group, [...(groups.get(s.p.group) ?? []), s]);
    return [...groups.values()].map((all) => {
      const { ring, angle } = all[0].p;
      const size = 75 + all[0].r + 7;
      const parts = all.map((s) => /^(.*?)[-_ ]*module[-_ ]*(.+)$/i.exec(s.p.slug));
      const numbers = parts.map((part) => part?.[2]).filter((one) => /^\d+$/.test(one)).sort();
      all.forEach((s, i) => { s.number = parts[i]?.[2].replace(/^(\d+)-?bis$/, "$1b") ?? ""; });
      return {
        x: CENTER + Math.sin(angle) * ring, y: CENTER + Math.cos(angle) * ring, w: size, h: size,
        title: { cpp: "C++", python: "Python" }[parts[0]?.[1]] ?? "",
        range: numbers.length > 1 ? `${numbers[0]}–${numbers.at(-1)}` : numbers[0] ?? "",
      };
    });
  }

  // Les numéros des étapes s'alignent tous sur un rayon où il n'y a pas de projet ; les anneaux se remplissent à partir de là.
  const onRing = (radius, turn) => ({ x: CENTER + Math.sin(turn) * radius, y: CENTER - Math.cos(turn) * radius });
  function startOf(known, taken) {
    let start = 0;
    let least = Infinity;
    for (let n = 0; known && n < 180; n++) {
      const turn = ((n % 2 ? -1 : 1) * Math.ceil(n / 2) * Math.PI) / 90;
      const hidden = (ring) => taken.reduce((all, one) => all + over({ ...onRing(ring.r, turn), w: 40, h: 25 }, one, 10), 0);
      const cost = known.reduce((sum, ring) => sum + hidden(ring), 0) + n;
      if (cost < least) { least = cost; start = turn; }
    }
    return start;
  }

  // Vue de départ : le tronc commun s'il y en a un, sinon tout, sauf un projet perdu très loin des autres.
  function homeOf(spots, alone, core) {
    if (core) return boxOf([...alone, ...alone.flatMap((s) => (s.tag ? [s.tag] : [])), { x: CENTER, y: CENTER, w: CORE, h: CORE }], 26);
    const middleOf = (key) => [...spots].map((s) => s[key]).sort((a, b) => a - b)[Math.floor(spots.length / 2)];
    const middle = { x: middleOf("x"), y: middleOf("y") };
    const far = [...spots].map((s) => away(s, middle)).sort((a, b) => a - b)[Math.floor(spots.length * 0.95)] * 1.5 + 200;
    return boxOf(spots.filter((s) => away(s, middle) <= far).flatMap((s) => (s.tag ? [s, s.tag] : [s])), 60);
  }

  Object.assign(G, { makePlan, onRing });
})();
