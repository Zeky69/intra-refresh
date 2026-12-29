// Objectif de logtime : les réglages et les dessins partagés par la carte « Logtime goal » et par le calendrier.
(() => {
  const I42 = globalThis.I42;
  const { h, bar } = I42.kit;
  const { EVERY, WEEKDAYS, goalOf, goalWords } = I42.goalMath;

  const positive = (value, base) => (Number(value) > 0 ? Number(value) : base);

  // Les jours où l'on vient. « work » : du lundi au vendredi, enregistré par les versions d'avant.
  function daysOf({ days }) {
    if (days === "work") return WEEKDAYS;
    const list = Array.isArray(days) ? EVERY.filter((day) => days.includes(day)) : [];
    return list.length ? list : EVERY;
  }

  // Un objectif par période choisie : « week », « month » ou « both ».
  function plansOf(stats, period, o) {
    const on = daysOf(o);
    const all = [["week", positive(o.hours, 35)], ["month", positive(o.monthHours, 140)]];
    return all
      .filter(([name]) => period === "both" || period === name)
      .map(([name, hours]) => goalOf(stats, { period: name, hours, on }));
  }

  // key : l'option qui porte la période. base : sa valeur quand rien n'est choisi.
  function fieldsFor(key, base) {
    const has = (o, name) => [name, "both"].includes(o[key] ?? base);
    return [
      { key: "hours", label: "Hours per week", type: "number", min: 1, max: 100, base: 35, when: (o) => has(o, "week") },
      { key: "monthHours", label: "Hours per month", type: "number", min: 1, max: 400, base: 140, when: (o) => has(o, "month") },
      {
        key: "days", label: "Days you come", type: "week", read: daysOf,
        when: (o) => has(o, "week") || has(o, "month"),
      },
    ];
  }

  const labelOf = (g) => (g.period === "month" ? "This month" : "This week");
  const share = (g) => (g.done / g.goal) * 100;
  const headline = (words) => h("p", "g-big", [h("strong", "", words.value), " ", h("span", "", words.unit)]);

  // Le résumé posé à côté du calendrier. stats vaut null tant que le logtime n'est pas arrivé : même place, sans texte lisible.
  function side(stats, period, o) {
    return h("aside", `i42-goal-side${stats ? "" : " g-wait"}`, plansOf(stats ?? {}, period, o).map((g) => {
      const words = goalWords(g);
      return h("div", "g-sum", [
        h("span", "g-label", labelOf(g)), headline(words), h("p", "g-rest", words.rest),
        h("p", `g-now${g.reached ? " good" : ""}`, words.now), bar(share(g)),
      ]);
    }), { "aria-label": "Logtime goal" });
  }

  I42.goalView = { plansOf, fieldsFor, labelOf, share, headline, side };
})();
