// Page à la carte : calculs de placement. Aucun accès à la page ni au stockage, donc testable dans Node.
// Une carte est { id, x, y, w, h, s, o } : colonnes et rangées, style, options.
(() => {
  const I42 = (globalThis.I42 ??= {});
  const COLUMNS = 24;

  const beside = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w;
  const crosses = (a, b) => beside(a, b) && a.y < b.y + b.h && b.y < a.y + a.h;
  const inOrder = (list) => [...list].sort((a, b) => a.y - b.y || a.x - b.x);

  // Première place libre assez large, de haut en bas ; sinon en bas de page.
  function freeSpot(taken, w, h) {
    const ends = taken.map((box) => box.y + box.h);
    for (const y of [...new Set([0, ...ends])].sort((a, b) => a - b)) {
      for (let x = 0; x + w <= COLUMNS; x += 1) if (!taken.some((box) => crosses(box, { x, y, w, h }))) return { x, y };
    }
    return { x: 0, y: Math.max(0, ...ends) };
  }

  // Ce que les calculs doivent savoir des cartes :
  // floats(item) : hors de la grille ; grows(item) : grandit avec son contenu ; minOf(item) : [largeur, hauteur] minimales ;
  // nameOf(item) : son nom ; needs : Map id -> rangées nécessaires pour tout montrer.
  I42.makeGrid = ({ floats, grows, minOf, nameOf, needs }) => {
    const heightOf = (item) => (grows(item) ? Math.max(item.h, needs.get(item.id) ?? 0) : item.h);

    // Dans l'ordre donné, chaque carte remonte jusqu'à toucher celle du dessus.
    function stack(ordered) {
      const placed = [];
      for (const item of ordered) {
        const box = { ...item, h: heightOf(item) };
        box.y = Math.max(0, ...placed.filter((other) => beside(other, box)).map((other) => other.y + other.h));
        placed.push(box);
      }
      return new Map(placed.map(({ id, x, y, w, h }) => [id, { x, y, w, h }]));
    }
    // Même calcul, mais rend la liste avec ses nouvelles positions (les hauteurs choisies ne changent pas).
    function settle(ordered) {
      const spots = stack(ordered.filter((item) => !floats(item)));
      return ordered.map((item) => {
        const spot = spots.get(item.id);
        return spot ? { ...item, x: spot.x, y: spot.y, w: spot.w } : item;
      });
    }

    // Écran étroit : une ou deux colonnes, dans le même ordre de lecture.
    function narrow(list, width) {
      const columns = width >= 640 ? 2 : 1;
      const levels = [0, 0];
      return new Map(inOrder(list).map((item) => {
        const full = columns === 1 || item.w > COLUMNS / 2;
        const side = full || levels[0] <= levels[1] ? 0 : 1;
        // Une liste s'arrête à 56 rangées et défile ; la bannière, elle, se montre toujours en entier.
        const tall = Math.max(item.h, Math.min(needs.get(item.id) ?? 0, item.id === "banner" ? 140 : 56));
        const box = { x: side * 12, w: full ? 24 : 12, y: full ? Math.max(...levels) : levels[side], h: tall };
        if (full) levels.fill(box.y + tall); else levels[side] = box.y + tall;
        return [item.id, box];
      }));
    }

    // Échange de place : chaque carte prend la taille de l'emplacement de l'autre.
    function exchange(list, a, b) {
      const fit = (item, slot) => {
        const [minW, minH] = minOf(item);
        const w = Math.max(minW, slot.w);
        return { ...item, x: Math.min(slot.x, COLUMNS - w), y: slot.y, w, h: Math.max(minH, slot.h) };
      };
      return settle(inOrder(list.map((item) => (item.id === a.id ? fit(a, b) : item.id === b.id ? fit(b, a) : item))));
    }

    // Où irait la carte « id » si on la lâchait au point (px, py), en colonnes et en rangées.
    // shown : Map id -> place affichée au début du geste.
    function target(base, shown, id, px, py, x) {
      const me = base.find((item) => item.id === id);
      const others = inOrder(base.filter((item) => item.id !== id && !floats(item)));
      const box = (item) => ({ ...item, h: shown.get(item.id)?.h ?? item.h });
      const over = others.find((item) => {
        const b = box(item);
        return px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h;
      });
      if (over) {
        const b = box(over);
        const [rx, ry] = [(px - b.x) / b.w, (py - b.y) / b.h];
        const [mine, theirs] = [minOf(me)[0], minOf(over)[0]];
        if ((rx < 0.2 || rx > 0.8) && ry > 0.2 && ry < 0.8 && over.w >= mine + theirs) {
          // Sur le côté d'une carte : les deux se partagent la largeur.
          const w = Math.max(mine, Math.min(me.w, over.w - theirs, Math.round(over.w / 2)));
          const left = rx < 0.2;
          const moved = { ...me, x: left ? over.x : over.x + over.w - w, y: over.y, w, h: over.h };
          const kept = { ...over, x: left ? over.x + w : over.x, w: over.w - w };
          const items = settle(inOrder([...others.filter((item) => item !== over), moved, kept])).concat(base.filter(floats));
          return { label: `Next to ${nameOf(over)}`, items };
        }
        if (rx >= 0.2 && rx <= 0.8 && ry > 0.25 && ry < 0.75) return { label: `Swap with ${nameOf(over)}`, items: exchange(base, me, over) };
        const above = ry < 0.5;
        const w = Math.max(mine, over.w);
        const moved = { ...me, x: Math.min(over.x, COLUMNS - w), w };
        const index = others.indexOf(over) + (above ? 0 : 1);
        const items = settle([...others.slice(0, index), moved, ...others.slice(index)]).concat(base.filter(floats));
        return { label: `${above ? "Above" : "Below"} ${nameOf(over)}`, items };
      }
      // Espace libre : la carte prend au plus la largeur disponible à cette hauteur.
      const level = others.map(box).filter((b) => py >= b.y && py < b.y + b.h);
      const from = Math.max(0, ...level.filter((b) => b.x + b.w <= px).map((b) => b.x + b.w));
      const to = Math.min(COLUMNS, ...level.filter((b) => b.x > px).map((b) => b.x));
      const w = to - from >= minOf(me)[0] ? Math.min(me.w, to - from) : me.w;
      const moved = { ...me, w, x: Math.max(Math.min(from, COLUMNS - w), Math.min(x, Math.max(from, to - w), COLUMNS - w)) };
      let index = 0;
      others.forEach((item, i) => { const b = box(item); if (beside(b, moved) && b.y + b.h / 2 < py) index = i + 1; });
      return { label: "Move here", items: settle([...others.slice(0, index), moved, ...others.slice(index)]).concat(base.filter(floats)) };
    }

    // Nouvelle taille. En largeur, la voisine cède ou reprend la place : la ligne reste pleine.
    // shown : Map id -> place affichée au début du geste.
    function sized(base, shown, id, side, dw, dh) {
      const me = base.find((item) => item.id === id);
      const [minW, minH] = minOf(me);
      const rows = (item) => shown.get(item.id) ?? item;
      const level = base.filter((item) => item.id !== id && !floats(item)
        && rows(item).y < rows(me).y + rows(me).h && rows(me).y < rows(item).y + rows(item).h);
      let next = { ...me };
      let list = base;
      if (dw) {
        const right = side !== "w";
        const edge = right ? me.x + me.w : me.x;
        const near = level.filter((item) => (right ? item.x === edge : item.x + item.w === edge));
        const room = right ? COLUMNS - edge : edge;
        const give = near.length ? Math.min(...near.map((item) => item.w - minOf(item)[0])) : room;
        const grow = Math.max(minW - me.w, Math.min(right ? dw : -dw, Math.min(room, Math.max(0, give))));
        next = { ...next, w: me.w + grow, x: right ? me.x : me.x - grow };
        list = list.map((item) => (near.includes(item) ? { ...item, w: item.w - grow, x: right ? item.x + grow : item.x } : item));
      }
      if (dh) {
        const tall = rows(me).h;
        next.h = Math.max(minH, tall + dh);
        if (grows(me) && next.h < tall) next.o = { ...(me.o ?? {}), grow: false };
      }
      return settle(inOrder(list.map((item) => (item.id === id ? next : item))));
    }

    return { COLUMNS, beside, crosses, inOrder, freeSpot, stack, settle, narrow, exchange, target, sized };
  };
})();
