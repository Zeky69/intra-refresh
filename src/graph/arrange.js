// Holy Graph : pose les projets du tronc commun sur leurs anneaux, comme le site le fait pour ta version du cursus :
// la nouvelle (« 42next ») ou l'ancienne. Hors tronc commun, les données du site suffisent. Aucun accès à la page.
(() => {
  const G = I42.graph;
  if (!G) return;
  const { CENTER, CORE, TRUNKS, inCore, cut } = G;

  const begun = (p) => p?.state === "done" || p?.state === "fail" || p?.state === "in_progress";
  const slugsOf = (circles) => new Set(circles.flat()
    .flatMap((item) => (typeof item === "number" ? [] : item.any ?? item.all ?? [item.slug ?? item]))
    .map((slug) => slug.split("|")[0]));
  function mine(list, trunk, quest) {
    if (Object.hasOwn(trunk, quest)) return quest;
    // La page ne dit rien : la version dont tu as commencé le plus de projets.
    const [fresh, old] = ["42next", "default"].map((key) => slugsOf(trunk[key]));
    const count = (own, other) => list.filter((p) => begun(p) && own.has(p.slug) && !other.has(p.slug)).length;
    return count(fresh, old) > count(old, fresh) ? "42next" : "default";
  }

  // cursus : son numéro ; version : celle choisie à la main, "" sinon ; quest : celle que donne la page, "" sinon.
  function arrange(list, { cursus, version, quest }) {
    const trunk = TRUNKS[cursus];
    if (!trunk) return { list, rings: null, version: "" };
    const key = version || mine(list, trunk, quest);
    const known = new Map(list.map((p) => [p.slug, p]));
    const seats = new Map(); // projet -> sa place
    const covered = new Set(); // l'autre version d'un projet déjà montré
    const at = (angle, radius, from = { x: CENTER, y: CENTER }) => ({ x: from.x + Math.sin(angle) * radius, y: from.y + Math.cos(angle) * radius });
    const seat = (slug, place, form, more) => {
      const [own, twin] = slug.split("|").map((one) => known.get(one));
      const taken = twin && (twin.state === "done" || twin.state === "fail") && (!own || own.state === "available" || own.state === "unavailable");
      const p = taken ? twin : own;
      for (const one of [own, twin]) if (one && one !== p) covered.add(one);
      if (!p) return null;
      seats.set(p, { ...place, ...more, form, by: [], ...(form === "exam" ? { kind: "exam" } : {}) });
      return p;
    };
    const rings = trunk[key].map(([start, ...items], i) => {
      const radius = (CORE * i) / (trunk[key].length - 1);
      let total = 0;
      let made = 0;
      const tally = (all) => { for (const p of all) if (p) { total++; made += Number(p.state === "done"); } };
      const full = items.map((item, n) => {
        const angle = (start * Math.PI) / 180 + (2 * Math.PI * n) / items.length;
        if (item.all) {
          const all = item.all.map((slug, k) => {
            const place = at(Math.PI / 5 + (2 * Math.PI * k) / item.all.length, 75, at(angle, radius));
            return seat(slug, place, "module", { ring: radius, angle, group: `${i}-${n}` });
          });
          tally(all);
          return all.every((p) => !p || p.state === "done");
        }
        if (item.any) {
          const gap = 2 * Math.asin(50 / radius);
          const all = item.any.map((slug, k) => {
            const turn = angle + (k - (item.any.length - 1) / 2) * gap;
            return seat(slug, at(turn, radius), "", { ring: radius, angle: turn });
          });
          const chosen = all.find((p) => p?.state === "done");
          if (chosen) for (const p of all) if (p && p !== chosen) seats.get(p).state = "unavailable"; // un seul suffit
          tally([chosen ?? all.find(Boolean)]);
          return Boolean(chosen) || !all.some(Boolean);
        }
        const p = seat(item.slug ?? item, at(angle, radius), item.kind ?? "", { ring: radius, angle });
        tally([p]);
        return !p || p.state === "done"; // absent de ton campus : ne compte pas
      });
      return { x: CENTER, y: CENTER, r: radius, done: full.every(Boolean), share: total ? made / total : 1 };
    }).slice(1);
    const placed = list.flatMap((p) => {
      if (seats.has(p)) return [{ ...p, ...seats.get(p) }];
      if ((p.x || p.y) && !inCore(p.x, p.y)) return [{ ...p, by: p.by.flatMap(outside) }];
      if (covered.has(p)) return []; // l'autre version, faite, est déjà dans les anneaux
      if (!p.x && !p.y) return [p];
      // Projet de l'autre version : le site le cache. On ne garde, sous le graphe, que ceux que tu as commencés.
      return begun(p) && !covered.has(p) ? [{ ...p, x: 0, y: 0 }] : [];
    });
    return { list: placed, rings, version: key };
  }
  // Ce qui reste d'un trait hors du tronc commun.
  function outside(link) {
    const [a, b] = link.points;
    if (!a || !b || (a[0] === b[0] && a[1] === b[1])) return []; // sans longueur : le site ne montre rien
    const inside = [inCore(...a), inCore(...b)];
    if (inside[0] && inside[1]) return [];
    return [{ ...link, points: inside[1] ? [a, cut(a, b)] : inside[0] ? [cut(b, a), b] : link.points }];
  }

  Object.assign(G, { arrange });
})();
