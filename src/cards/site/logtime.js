// Carte « Logtime » : les heures passées au campus, jour par jour et semaine par semaine.
(() => {
  const I42 = globalThis.I42;
  const { $, h, bar, head, empty, columns, dayHint, BOTH, column, either, boxed } = I42.kit;
  const { midnight, weekOf, total } = I42.cardMath;
  const { toneOf, shortHours, weeksOf, span, fitHeat } = I42.logtimeMath;
  const { side, fieldsFor } = I42.goalView;

  const { WEEKS } = I42.logtimeParts;
  const withWeeks = (o) => o.weeks ?? WEEKS;
  // Le premier jour connu : le site donne les quatre derniers mois.
  const since = () => { const today = new Date(midnight()); return new Date(today.getFullYear(), today.getMonth() - 3, 1); };
  const short = (date) => date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const weekHint = (w) => `${w.now ? "This week" : "Week"}, ${span(w)}: ${w.minutes ? I42.hours(w.minutes) : "no logtime"}`;

  // Cinq semaines, du lundi au dimanche, avec le total de chacune dessous ; sans les totaux, les 30 derniers jours d'une traite.
  function bars(d, o) {
    if (!withWeeks(o)) {
      const days = Array.from({ length: 30 }, (_, i) => {
        const date = new Date(midnight());
        date.setDate(date.getDate() - 29 + i);
        return { date, minutes: d[I42.dayKey(date)] ?? 0, today: i === 29 };
      });
      return [head("Logtime", `${I42.hours(total(days))} in 30 days`), columns(days, "month", o)];
    }
    const start = new Date(midnight());
    start.setDate(start.getDate() - 28);
    const list = weeksOf(d, start);
    const top = Math.max(60, ...list.flatMap((w) => w.days.map((day) => day.minutes)));
    return [head("Logtime", `${I42.hours(total(list))} in 5 weeks`), h("div", "v-groups", list.map((w) => {
      const group = h("div", w.now ? "now" : "", [
        columns(w.days, "letters", { ...o, top }),
        h("p", "", [h("strong", "", w.minutes ? I42.hours(w.minutes) : "–"), h("span", "", w.now ? "This week" : span(w))]),
      ]);
      group.lastChild.title = weekHint(w);
      return group;
    }))];
  }

  // ---------- Carte de chaleur : une case par jour, cinq teintes ----------
  function dayCell({ date, minutes, today }, o) {
    const cell = h("span", `${minutes ? "on" : ""}${today ? " today" : ""}`.trim(), o.dayHours ? shortHours(minutes) : "");
    if (minutes) cell.style.setProperty("--i-hours", toneOf(minutes));
    cell.title = dayHint(date, minutes);
    return cell;
  }
  // Couchée : les semaines en colonnes, comme sur GitHub. Debout, dans une carte haute et étroite : une semaine par ligne.
  // La taille des cases suit la carte ; quand la place manque, ce sont les plus vieilles semaines qui partent.
  const heatFits = new WeakMap();
  // Sur la grille seule, sans variable CSS : elle descendrait dans toutes les cases.
  function size(grid, { upright, w, h: height, count }) {
    grid.style.gridTemplate = upright ? `16px repeat(${count}, ${height}px) / 48px repeat(7, ${w}px) auto` : `16px repeat(7, ${height}px) auto / 30px repeat(${count}, ${w}px)`;
  }
  function drawHeat(box, weeks, o) {
    const fit = fitHeat(box.clientWidth || 600, box.clientHeight || 190, weeks.length, { weeks: withWeeks(o), hours: Boolean(o.dayHours) });
    const last = heatFits.get(box);
    heatFits.set(box, fit);
    if (last && last.upright === fit.upright && last.count === fit.count) return size(box.firstChild, fit); // mêmes cases, une autre taille
    const shown = weeks.slice(-fit.count);
    const at = (node, week, day) => { node.style.gridArea = fit.upright ? `${week} / ${day}` : `${day} / ${week}`; return node; };
    const nodes = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((name, i) => at(h("b", "", fit.upright ? name[0] : i % 2 ? "" : name), 1, i + 2));
    shown.forEach((w, i) => {
      // Le mois, au-dessus de sa première semaine ; debout, chaque ligne porte la date de son lundi.
      const first = w.days.find(({ date, next }) => date.getDate() === 1 && !next)?.date ?? (i === 0 && w.sunday.getDate() < 24 ? w.monday : null);
      const name = fit.upright ? short(w.monday) : first ? first.toLocaleDateString("en-US", { month: "short" }) : "";
      if (name) nodes.push(at(h("b", "when", name), i + 2, 1));
      for (const [n, day] of w.days.entries()) if (!day.next) nodes.push(at(dayCell(day, o), i + 2, n + 2));
      if (!withWeeks(o)) return;
      const sum = h("em", w.now ? "now" : "", w.minutes ? (fit.upright ? I42.hours(w.minutes) : `${Math.round(w.minutes / 60)}h`) : "–");
      sum.title = weekHint(w);
      nodes.push(at(sum, i + 2, 9));
    });
    box.classList.toggle("upright", fit.upright);
    const grid = h("div", "v-mosaic", nodes);
    size(grid, fit);
    box.replaceChildren(grid);
  }
  const heats = new WeakMap();
  const watcher = new ResizeObserver((list) => { for (const { target } of list) heats.get(target)?.(); });
  function mosaic(d, o) {
    const weeks = weeksOf(d, since());
    const box = h("div", "v-heat");
    heats.set(box, () => drawHeat(box, weeks, o));
    drawHeat(box, weeks, o);
    watcher.observe(box);
    const days = weeks.flatMap((w) => w.days).filter(({ date }) => date >= since());
    return [
      head("Logtime", `${I42.hours(total(days))} since ${short(since())}`), box,
      ...(o.legend ? [I42.logtimeParts.legend()] : []),
    ];
  }

  // ---------- Une ligne par semaine, la plus récente en haut ----------
  function weekly(d, o) {
    const weeks = weeksOf(d, since()).reverse();
    const top = Math.max(60, ...weeks.map((w) => w.minutes));
    // La moyenne ne compte ni la semaine en cours, ni celles d'avant la première présence.
    const past = weeks.slice(1, weeks.findLastIndex((w) => w.minutes) + 1);
    const line = (w, i) => {
      const row = h("div", w.now ? "now" : "", [
        h("span", "", w.now ? "This week" : i === 1 ? "Last week" : span(w)),
        h("div", "v-seven", w.days.map((day) => (day.next ? h("s", "") : dayCell(day, o)))),
        bar((w.minutes / top) * 100),
        h("strong", "", w.minutes ? I42.hours(w.minutes) : "–"),
      ]);
      row.title = weekHint(w);
      return row;
    };
    if (!weeks.some((w) => w.minutes)) return [head("Hours per week"), empty("No logtime in the last four months.")];
    return [
      head("Hours per week", past.length ? `${I42.hours(total(past) / past.length)} on average` : ""),
      h("div", `v-weekly${o.dayHours ? " hours" : ""}`, weeks.map(line)),
    ];
  }

  function week(d) {
    const now = weekOf(d);
    return [
      head("This week", I42.hours(total(now))),
      columns(now, "week"),
      h("p", "v-foot", `${I42.hours(total(weekOf(d, 1)))} last week`),
    ];
  }

  // ---------- Objectif à côté du calendrier (éteint par défaut) ----------
  // Sur sa propre page, et sur le profil partagé de quelqu'un qui montre le sien.
  const sideOf = (stats, o) => (o.goal && (I42.mine() || I42.board?.state.guest) ? side(stats, o.goal, o) : null);
  const withGoal = (draw) => (d, o) => {
    const goal = sideOf(d, o);
    return goal ? [h("div", "g-split", [h("div", "g-main", draw(d, o)), goal])] : draw(d, o);
  };
  // Le calendrier classique est dessiné par src/intra/logtime.js : l'objectif se pose à côté, dans la même carte.
  // Appelé par l'éditeur à chaque passage. La classe i42-view le fait retirer avec les autres vues quand la page redevient celle d'origine.
  const ranged = new WeakMap();
  function extra(node, style, o) {
    const box = boxed(node);
    // Les mois se rangent autrement avec ou sans la colonne des semaines. Seulement quand ce choix change : lire une taille à chaque rendu
    // ferait recalculer la page. La taille de la carte, elle, est suivie par intra/logtime.js.
    const months = style === "classic" && box ? $(":scope > .i42-logtime", box) : null;
    if (months && ranged.get(months) !== withWeeks(o)) { ranged.set(months, withWeeks(o)); months.classList.toggle("weeks", withWeeks(o)); requestAnimationFrame(() => I42.logtimeParts.arrange(months)); }
    const old = box && $(":scope > .i42-goal-side", box);
    const goal = style === "classic" && box && $(":scope > .i42-logtime", box) ? sideOf(I42.logtime, o) : null;
    if (!goal) return old?.remove();
    goal.classList.add("i42-view");
    if (!old) box.append(goal);
    else if (!old.isEqualNode(goal)) old.replaceWith(goal);
  }

  I42.CARDS.logtime = {
    name: "Logtime", pages: BOTH, min: [7, 16], own: true, wide: true, setting: "calendar",
    find: either("logtime", column("#user-locations, .i42-logtime")), mount: boxed,
    read: () => I42.logtime,
    // Ce qui reste à faire dépend aussi de l'heure : redessiné toutes les cinq minutes au plus.
    key: (d) => [Math.floor(Date.now() / 3e5), d],
    extra,
    fields: [
      { key: "weeks", label: "Hours per week", type: "check", base: WEEKS, when: (o, style) => ["classic", "mosaic", "bars"].includes(style) },
      { key: "dayHours", label: "Hours in each day", type: "check", when: (o, style) => style !== "week" },
      { key: "legend", label: "Colour scale", type: "check", when: (o, style) => ["classic", "mosaic"].includes(style) },
      { key: "goal", label: "Show my goal", type: "choice", options: [["", "Off"], ["week", "Week"], ["month", "Month"], ["both", "Both"]] },
      ...fieldsFor("goal", ""),
    ],
    styles: {
      classic: { name: "Calendar", tall: 32 },
      mosaic: { name: "Heatmap", tall: 28, draw: withGoal(mosaic) },
      weeks: { name: "Week by week", tall: 34, draw: withGoal(weekly) },
      bars: { name: "Daily bars", tall: 26, draw: withGoal(bars) },
      week: { name: "This week", tall: 26, draw: withGoal(week) },
    },
  };
})();
