// Page d'un projet : graphiques redessinés. Les chiffres viennent du même stats.json que ceux d'origine ;
// si la lecture échoue, les graphiques d'origine restent.
(() => {
  const P = I42.projectPage;
  const { el } = P;
  const { clean, count, many, percent } = P.text;
  const GOOD_FLAGS = ["Ok", "Outstanding project"];

  // ---------- Briques ----------
  const card = (className, title, note, content) => el("section", `container-inner-item boxed i42-stat ${className}`, [
    el("header", "", [el("h4", "", title), note ? el("p", "", note) : null]), ...content,
  ]);
  const figure = (value, text) => el("p", "i42-stat-figure", [el("b", "", value), el("span", "", text)]);

  // Une barre découpée en parts, avec sa légende chiffrée.
  function split(parts, unit) {
    const shown = parts.filter((p) => p.value > 0);
    const total = shown.reduce((sum, p) => sum + p.value, 0);
    const share = (p) => percent((p.value / total) * 100);
    return [
      el("div", "i42-split", shown.map((p) => el("i", p.tone, "", {
        style: `flex-grow:${p.value}`, "data-i42-tip": `${share(p)}|${p.name}|${many(p.value, unit)}`,
      })), { "aria-hidden": "true" }),
      el("ul", "i42-legend", shown.map((p) => el("li", "", [
        el("i", p.tone), el("span", "", p.name), el("b", "", count(p.value)), el("small", "", share(p)),
      ]))),
    ];
  }

  // Des barres horizontales, valeur au bout.
  function bars(rows) {
    const max = Math.max(...rows.map((r) => r.value));
    return el("ul", "i42-rows", rows.map((r) => el("li", "", [
      el("span", "", r.name),
      el("div", "", [el("i", r.tone, "", { style: `width:${Math.max(1, (r.value / max) * 100)}%` })], { "aria-hidden": "true" }),
      el("b", "", r.text),
    ])));
  }

  // ---------- Cartes ----------
  function successCard(success) {
    const passed = Number(success?.true) || 0;
    const failed = Number(success?.false) || 0;
    const waiting = Number(success?.none) || 0;
    if (!passed && !failed && !waiting) return null;
    const graded = passed + failed;
    return card("i42-stat-success", "Success rate", "", [
      graded ? figure(percent((passed / graded) * 100), "of graded attempts passed") : figure("–", "No attempt graded yet"),
      ...split([
        { name: "Passed", value: passed, tone: "good" },
        { name: "Failed", value: failed, tone: "bad" },
        { name: "Not graded yet", value: waiting, tone: "none" },
      ], "attempt"),
    ]);
  }

  function timeCard(span) {
    const rows = [["Passed", span?.true, "good"], ["Failed", span?.false, "bad"], ["Not graded yet", span?.none, "none"]]
      .map(([name, value, tone]) => ({ name, value: Math.round(Number(value) || 0), tone })).filter((r) => r.value > 0);
    if (!rows.length) return null;
    const main = rows.find((r) => r.tone === "good") ?? rows[0];
    return card("i42-stat-time", "Average time", "", [
      figure(many(main.value, "day"), main.tone === "good" ? "from team lock to close, when it passes" : "from team lock to close"),
      bars(rows.map((r) => ({ ...r, text: many(r.value, "day") }))),
    ]);
  }

  function flagsCard(list) {
    const flags = (Array.isArray(list) ? list : [])
      .map((f) => ({ name: clean(String(f?.name ?? "")), value: Number(f?.y) || 0 })).filter((f) => f.name && f.value > 0);
    const total = flags.reduce((sum, f) => sum + f.value, 0);
    if (!total) return null;
    const of = (name) => flags.find((f) => f.name === name)?.value ?? 0;
    const problems = flags.filter((f) => !GOOD_FLAGS.includes(f.name)).sort((a, b) => b.value - a.value);
    const bad = problems.reduce((sum, f) => sum + f.value, 0);
    return card("i42-stat-flags", "Evaluations", "", [
      el("div", "", [
        figure(percent(((total - bad) / total) * 100), `of ${many(total, "evaluation")} found no problem`),
        ...split([
          { name: "Outstanding", value: of(GOOD_FLAGS[1]), tone: "best" },
          { name: "Ok", value: of(GOOD_FLAGS[0]), tone: "good" },
          { name: "Problem", value: bad, tone: "bad" },
        ], "evaluation"),
      ]),
      el("div", "", [
        el("h5", "", "Most common problems"),
        problems.length ? bars(problems.map((f) => ({ name: f.name, value: f.value, tone: "bad", text: count(f.value) })))
          : el("p", "i42-stat-empty", "No problem reported"),
      ]),
    ]);
  }

  // Les cadres vides, le temps de la lecture.
  const waiting = () => [
    ["i42-stat-success", "Success rate"], ["i42-stat-time", "Average time"], ["i42-stat-marks", "Marks"], ["i42-stat-flags", "Evaluations"],
  ].map(([className, title]) => card(`${className} i42-stat-wait`, title, "", [el("div", "i42-bone")]));

  async function charts(holder, slug) {
    const box = el("div", "i42-stats", waiting(), { "aria-busy": "true" });
    holder.before(box);
    holder.classList.add("i42-raw-charts");
    try {
      const reply = await fetch(`/projects/${slug}/stats.json`, { credentials: "same-origin" });
      if (!reply.ok) throw reply.status;
      const data = await reply.json();
      const cards = [
        successCard(data.success), timeCard(data.average_team_lifespan), P.marksCard(data.final_mark_by_campus), flagsCard(data.flags),
      ].filter(Boolean);
      box.replaceChildren(...cards);
      box.removeAttribute("aria-busy");
      if (!cards.length) box.remove();
    } catch {
      box.remove();
      holder.classList.remove("i42-raw-charts");
      dispatchEvent(new Event("resize")); // les graphiques d'origine reprennent leur taille
    }
  }

  Object.assign(P, { card, charts });
})();
