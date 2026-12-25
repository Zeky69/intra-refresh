// Page d'un projet : le graphique des notes, avec le choix du campus et le tableau de tous les campus. Les calculs sont dans marks.js.
(() => {
  const P = I42.projectPage;
  const { el, state } = P;
  const { percent, simple } = P.text;
  const { slotName, slotText, spread, pickCampus, scaleTop, leading } = P.marks;
  const PICK = "i42-campus"; // campus choisi pour le graphique des notes ("" = moyenne de tous)

  function buildSelect(all) {
    const names = all.map((c) => c.name).sort((a, b) => a.localeCompare(b));
    return el("select", "i42-pick", [
      ...(all.length > 1 ? [el("option", "", "All campuses", { value: "" })] : []),
      ...names.map((name) => el("option", "", name, { value: name })),
    ], { "aria-label": "Campus" });
  }

  // Une colonne : la barre, son chiffre s'il y a la place, et le trait de la moyenne si on compare.
  function column(s, { value, other, top, compare, who, averageName }) {
    // Le chiffre se pose au-dessus du trait de la moyenne quand les deux se toucheraient.
    const at = compare && other > value && other - value < top * 0.14 ? other : value;
    return el("div", "i42-mark", [
      el("div", "", [
        value > 0 ? el("i", "", "", { style: `height:${Math.max(0.8, (value / top) * 100)}%` }) : null,
        value >= 4.5 ? el("b", "", percent(value), { style: `--at:${(at / top) * 100}%` }) : null,
        compare && other >= 0.05 ? el("em", "", "", { style: `bottom:${(other / top) * 100}%` }) : null,
      ]),
      el("span", "", slotName(s)),
    ], { "data-i42-tip": `${percent(value)}|Mark: ${slotText(s)}|${compare ? `${averageName}: ${percent(other)}` : who}` });
  }

  function buildTable({ all, columns }) {
    const cell = (v) => el("td", "", v > 0 ? percent(v) : "", { style: `--v:${Math.round(v > 0 ? 6 + v * 0.34 : 0)}%` });
    return el("div", "i42-heat", [el("table", "", [
      el("thead", "", [el("tr", "", [
        el("th", "", "Campus", { scope: "col" }),
        ...columns.map((s) => el("th", "", slotName(s), { scope: "col" })),
      ])]),
      el("tbody", "", all.map((c) => el("tr", simple(c.name) === simple(state.campus) ? "mine" : "", [
        el("th", "", c.name, { scope: "row" }),
        ...columns.map((s) => cell(c.slots[s] ?? 0)),
      ]))),
    ])], { tabindex: "0", role: "region", "aria-label": "Marks of every campus" });
  }

  P.marksCard = (list) => {
    const data = spread(list);
    if (!data) return null;
    const { all, mean, columns, averageName } = data;
    const select = buildSelect(all);
    const plot = el("div", "i42-marks", "", { role: "img" });
    const legend = el("ul", "i42-legend");

    function draw() {
      let picked = null;
      try { picked = localStorage.getItem(PICK); } catch {}
      const name = pickCampus(all, picked, state.campus);
      select.value = all.length > 1 ? name : all[0].name;
      const chosen = all.find((c) => c.name === select.value);
      const slots = chosen?.slots ?? mean;
      const compare = Boolean(chosen) && all.length > 1;
      const top = scaleTop(columns, slots, compare ? mean : null);
      const who = chosen?.name ?? averageName;
      const lead = leading(columns, slots);
      plot.setAttribute("aria-label", `Marks, ${who}: ${percent(slots[lead] ?? 0)} of students are at ${slotText(lead)}`);
      plot.style.setProperty("--n", columns.length);
      plot.replaceChildren(
        el("div", "i42-marks-lines", [top, top / 2].map((v) => el("span", "", `${v}%`))),
        ...columns.map((s) => column(s, { value: slots[s] ?? 0, other: mean[s] ?? 0, top, compare, who, averageName })),
      );
      legend.replaceChildren(
        el("li", "", [el("i", "accent"), el("span", "", who)]),
        ...(compare ? [el("li", "", [el("i", "line"), el("span", "", averageName)])] : []),
      );
    }
    select.addEventListener("change", () => { try { localStorage.setItem(PICK, select.value); } catch {} draw(); });
    state.redraw = draw;
    draw();

    const node = P.card("i42-stat-marks", "Marks", "Share of students by mark", [plot, legend]);
    if (all.length > 1) {
      node.querySelector("header").append(select);
      const more = el("details", "i42-more", [el("summary", "", "Compare every campus")]);
      more.addEventListener("toggle", () => { if (more.open && !more.querySelector("table")) more.append(buildTable(data)); });
      node.append(more);
    }
    return node;
  };
})();
