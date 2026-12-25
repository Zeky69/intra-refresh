// Carte « Logtime goal » : les heures par jour qu'il reste à faire pour atteindre son objectif de la semaine ou du mois.
(() => {
  const I42 = globalThis.I42;
  const { h, ring, bar, head, empty, dayHint } = I42.kit;
  const { logtimeOfMe, logtimeLost } = I42.cardData;
  const { goalWords, leadWords, span } = I42.goalMath;
  const { plansOf, fieldsFor, labelOf, share, headline } = I42.goalView;
  const TITLE = "Logtime goal";

  function read(o) {
    if (logtimeLost()) return { lost: true };
    const stats = logtimeOfMe();
    return { wait: !stats, plans: plansOf(stats ?? {}, o.period || "week", o) };
  }

  // Une partie par période. En attendant le logtime, la même carte sans texte lisible : rien ne bouge à l'arrivée.
  const drawn = (title, part) => (d) => {
    if (d.lost) return [head(TITLE), empty("Your logtime is not available right now.")];
    const two = d.plans.length > 1;
    const parts = h("div", `g-parts${two ? " two" : ""}`, d.plans.map((g) => h("div", "g-part", part(g, goalWords(g), two).filter(Boolean))));
    const content = [title && title(d.plans[0], two), parts].filter(Boolean);
    return d.wait ? [h("div", "g-wait", content)] : content;
  };
  const plain = (g, two) => head(TITLE, two ? "" : labelOf(g));
  // Le chiffre essentiel sur la ligne du titre. Il reste là quand le titre est masqué.
  const withNumber = (g, two) => (two ? head(TITLE) : h("div", "v-head g-head", [h("strong", "", TITLE), headline(goalWords(g))]));
  const label = (g) => h("span", "g-label", labelOf(g));
  const now = (g, words) => h("p", `g-now${g.reached ? " good" : ""}`, words.now);
  const rest = (words) => h("p", "g-rest", words.rest);
  const foot = (g, words) => h("div", "g-foot", [rest(words), now(g, words)]);

  // Une colonne par jour : ce qui est fait, et en clair ce qui est prévu pour les jours qui restent.
  function chart(g) {
    const open = !g.reached && !g.over && !g.impossible;
    const planOf = (d) => {
      if (!open || !d.counted) return 0;
      if (d.next) return g.pace;
      return d.today && g.todayLeft ? d.minutes + g.todayLeft : 0;
    };
    const week = g.period === "week";
    const list = g.days.map((d) => ({ ...d, plan: planOf(d) }));
    const top = Math.max(60, ...list.map((d) => Math.max(d.minutes, d.plan)));
    // Dans le mois : aujourd'hui et un jour sur cinq, sauf s'il est collé à aujourd'hui.
    const present = list.find((d) => d.today).date.getDate();
    const numbered = (d) => d.today || (d.date.getDate() % 5 === 0 && Math.abs(d.date.getDate() - present) > 2);
    const height = (minutes) => `${minutes ? Math.max(4, (minutes / top) * 100) : 0}%`;
    return h("div", `v-columns${week ? "" : " month"}`, list.map((d) => {
      const [plan, fill] = [h("u", ""), h("i", d.minutes ? "on" : "")];
      plan.style.height = height(d.plan);
      fill.style.height = height(d.minutes);
      const shown = d.minutes || d.plan;
      const name = week ? d.date.toLocaleDateString("en-GB", { weekday: "short" }) : numbered(d) ? String(d.date.getDate()) : "";
      const column = h("div", `${d.today ? "today" : ""}${d.next ? " next" : ""}`.trim(), [
        ...(week ? [h("b", d.minutes ? "" : "plan", shown ? span(shown).replace("\u00a0min", "m") : "")] : []),
        h("div", "", [plan, fill]), h("span", "", name),
      ]);
      column.title = d.next ? `${dayHint(d.date, 0).split(":")[0]}: ${d.plan ? `${span(d.plan)} planned` : "nothing planned"}` : dayHint(d.date, d.minutes);
      return column;
    }));
  }

  function figures(g, words, two) {
    const cell = (name, value) => h("div", "", [h("span", "", name), h("strong", "", value)]);
    const cells = [cell("Done", span(g.done))];
    if (g.reached) cells.push(cell("Goal", span(g.goal)));
    else {
      cells.push(cell("Left", span(g.left)));
      if (g.counted && !g.impossible) cells.push(g.todayLeft ? cell(g.today ? "More today" : "To do today", span(g.todayLeft)) : cell("Today", "Done"));
      if (g.nextDays && !g.impossible) cells.push(cell(g.counted ? "Then, a day" : "A day", span(g.pace)));
    }
    cells.push(cell(...leadWords(g)));
    return [two && label(g), h("div", "v-numbers left", cells), (g.reached || g.over || g.impossible) && now(g, words)];
  }

  I42.WIDGETS.goal = {
    name: TITLE, hint: "Hours a day to reach your goal for the week or the month", min: [5, 9], size: [7, 20],
    fields: [
      { key: "period", label: "Period", type: "choice", options: [["", "Week"], ["month", "Month"], ["both", "Both"]] },
      ...fieldsFor("period", "week"),
    ],
    read,
    styles: {
      ring: { name: "Ring", draw: drawn(null, (g, words) => [
        ring(share(g), words.value, words.unit),
        h("div", "g-text", [label(g), rest(words), now(g, words)]),
      ]) },
      bar: { name: "Bar", draw: drawn(plain, (g, words, two) => [
        two && label(g),
        h("div", "g-line", [headline(words), h("span", "", `${span(g.done)} of ${span(g.goal)}`)]),
        bar(share(g)),
        foot(g, words),
      ]) },
      days: { name: "Day by day", tall: 26, draw: drawn(withNumber, (g, words, two) => [
        two && h("div", "g-line", [headline(words), h("span", "", labelOf(g))]), chart(g), foot(g, words),
      ]) },
      number: { name: "Per day", draw: drawn(null, (g, words) => [label(g), headline(words), rest(words), now(g, words)]) },
      figures: { name: "Figures", draw: drawn(plain, figures) },
    },
  };
})();
