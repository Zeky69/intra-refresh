// Page d'un projet (/projects/libft) et page d'équipe (/libft/login) : présentation refaite et graphiques redessinés.
// Les chiffres viennent du même stats.json que les graphiques d'origine. Si la lecture échoue, les graphiques d'origine restent.
(() => {
  const PICK = "i42-campus"; // campus choisi pour le graphique des notes ("" = moyenne de tous)
  const GOOD_FLAGS = ["Ok", "Outstanding project"];

  function el(tag, className, content, attributes) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof content === "string") node.textContent = content;
    else if (content) node.append(...content.filter((c) => c !== null && c !== undefined));
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    return node;
  }
  const clean = (text) => (text ?? "").replace(/\s+/g, " ").trim();
  const count = (n) => Number(n).toLocaleString("en-US");
  const many = (n, word) => `${count(n)} ${word}${Number(n) === 1 ? "" : "s"}`;
  // Jamais « 100% » ni « 0% » quand il manque ou reste quelque chose.
  function percent(value) {
    if (value <= 0) return "0%";
    if (value < 1) return "<1%";
    if (value > 99 && value < 99.95) return `${Math.min(value, 99.9).toFixed(1)}%`;
    return `${Math.round(value)}%`;
  }
  const simple = (text) => text.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();

  // ---------- Campus de la personne ----------
  let campus = "";
  let redraw = () => {};
  function learnCampus(name) {
    if (!name || name === campus) return;
    campus = name;
    redraw();
  }
  try { chrome.storage.local.get({ campus: "" }, (local) => learnCampus(local.campus)); } catch {}

  // ---------- Bulle au survol ----------
  let tip = null;
  function showTip(target) {
    tip ??= document.body.appendChild(el("div", "i42-tip", "", { "aria-hidden": "true" }));
    const [value, ...rest] = target.dataset.i42Tip.split("|");
    tip.replaceChildren(el("b", "", value), ...rest.map((line) => el("span", "", line)));
    tip.classList.add("on");
    const box = target.getBoundingClientRect();
    const own = tip.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(innerWidth - own.width - 8, box.left + box.width / 2 - own.width / 2))}px`;
    tip.style.top = `${box.top - own.height - 8 < 8 ? box.bottom + 8 : box.top - own.height - 8}px`;
  }
  const hideTip = () => tip?.classList.remove("on");
  document.addEventListener("pointerover", (event) => {
    const target = event.target.closest?.("[data-i42-tip]");
    if (target) showTip(target); else hideTip();
  });
  addEventListener("scroll", hideTip, { passive: true, capture: true });

  // ---------- Graphiques ----------
  const card = (className, title, note, content) => el("section", `container-inner-item boxed i42-stat ${className}`, [
    el("header", "", [el("h4", "", title), note ? el("p", "", note) : null]), ...content,
  ]);
  const figure = (value, text) => el("p", "i42-stat-figure", [el("b", "", value), el("span", "", text)]);

  // Une barre découpée en parts, avec sa légende chiffrée.
  function split(parts, unit) {
    const shown = parts.filter((p) => p.value > 0);
    const total = shown.reduce((sum, p) => sum + p.value, 0);
    return [
      el("div", "i42-split", shown.map((p) => el("i", p.tone, "", { style: `flex-grow:${p.value}`, "data-i42-tip": `${percent((p.value / total) * 100)}|${p.name}|${many(p.value, unit)}` })), { "aria-hidden": "true" }),
      el("ul", "i42-legend", shown.map((p) => el("li", "", [el("i", p.tone), el("span", "", p.name), el("b", "", count(p.value)), el("small", "", percent((p.value / total) * 100))]))),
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

  function successCard(success) {
    const passed = Number(success?.true) || 0, failed = Number(success?.false) || 0, waiting = Number(success?.none) || 0;
    if (!passed && !failed && !waiting) return null;
    const graded = passed + failed;
    return card("i42-stat-success", "Success rate", "", [
      graded ? figure(percent((passed / graded) * 100), "of graded attempts passed") : figure("–", "No attempt graded yet"),
      ...split([{ name: "Passed", value: passed, tone: "good" }, { name: "Failed", value: failed, tone: "bad" }, { name: "Not graded yet", value: waiting, tone: "none" }], "attempt"),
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

  // Notes par dizaine ; les notes négatives (triche) et les valeurs aberrantes ont leur propre colonne.
  const slot = (mark) => (mark < 0 ? -10 : mark >= 130 ? 130 : Math.floor(mark / 10) * 10);
  const slotName = (s) => (s < 0 ? "<0" : s === 130 ? "130+" : String(s));
  const slotText = (s) => (s < 0 ? "Below 0" : s === 130 ? "130 and more" : s === 120 ? "120 to 125" : `${s} to ${s + 9}`);
  function marksCard(list) {
    const all = (Array.isArray(list) ? list : []).filter((c) => c?.name && c.data?.length).map((c) => {
      const slots = {};
      for (const [mark, share] of c.data) slots[slot(Number(mark))] = (slots[slot(Number(mark))] ?? 0) + (Number(share) || 0);
      return { name: String(c.name), slots };
    });
    if (!all.length) return null;
    const mean = {};
    for (const c of all) for (const s in c.slots) mean[s] = (mean[s] ?? 0) + c.slots[s] / all.length;
    const columns = [-10, ...Array.from({ length: 13 }, (_, i) => i * 10), 130].filter((s) => (s >= 0 && s < 130) || (mean[s] ?? 0) >= 0.5 || all.some((c) => c.slots[s] >= 2));
    const averageName = all.length > 1 ? `Average of ${all.length} campuses` : all[0].name;

    const select = el("select", "i42-pick", [
      ...(all.length > 1 ? [el("option", "", "All campuses", { value: "" })] : []),
      ...all.map((c) => c.name).sort((a, b) => a.localeCompare(b)).map((name) => el("option", "", name, { value: name })),
    ], { "aria-label": "Campus" });
    const plot = el("div", "i42-marks", "", { role: "img" });
    const legend = el("ul", "i42-legend");

    function draw() {
      let picked = null;
      try { picked = localStorage.getItem(PICK); } catch {}
      const mine = all.find((c) => campus && simple(c.name) === simple(campus))?.name ?? "";
      const name = picked !== null && (picked === "" || all.some((c) => c.name === picked)) ? picked : mine;
      select.value = all.length > 1 ? name : all[0].name;
      const chosen = all.find((c) => c.name === select.value);
      const slots = chosen?.slots ?? mean;
      const compare = Boolean(chosen) && all.length > 1;
      const highest = Math.max(...columns.map((s) => Math.max(slots[s] ?? 0, compare ? mean[s] ?? 0 : 0)));
      const top = [4, 10, 20, 40, 60, 80, 100].find((v) => v >= highest - 0.01) ?? 100;
      const who = chosen?.name ?? averageName;
      const lead = columns.reduce((best, s) => ((slots[s] ?? 0) > (slots[best] ?? 0) ? s : best));
      plot.setAttribute("aria-label", `Marks, ${who}: ${percent(slots[lead] ?? 0)} of students are at ${slotText(lead)}`);
      plot.style.setProperty("--n", columns.length);
      plot.replaceChildren(
        el("div", "i42-marks-lines", [top, top / 2].map((v) => el("span", "", `${v}%`))),
        ...columns.map((s) => {
          const value = slots[s] ?? 0, other = mean[s] ?? 0;
          return el("div", "i42-mark", [
            el("div", "", [
              value > 0 ? el("i", "", "", { style: `height:${Math.max(0.8, (value / top) * 100)}%` }) : null,
              value >= 4.5 ? el("b", "", percent(value), { style: `--at:${((compare && other > value && other - value < top * 0.14 ? other : value) / top) * 100}%` }) : null,
              compare && other >= 0.05 ? el("em", "", "", { style: `bottom:${(other / top) * 100}%` }) : null,
            ]),
            el("span", "", slotName(s)),
          ], { "data-i42-tip": `${percent(value)}|Mark: ${slotText(s)}|${compare ? `${averageName}: ${percent(other)}` : who}` });
        }),
      );
      legend.replaceChildren(el("li", "", [el("i", "accent"), el("span", "", who)]), ...(compare ? [el("li", "", [el("i", "line"), el("span", "", averageName)])] : []));
    }
    select.addEventListener("change", () => { try { localStorage.setItem(PICK, select.value); } catch {} draw(); });
    redraw = draw;
    draw();

    const node = card("i42-stat-marks", "Marks", "Share of students by mark", [plot, legend]);
    if (all.length > 1) {
      node.querySelector("header").append(select);
      const table = () => el("div", "i42-heat", [el("table", "", [
        el("thead", "", [el("tr", "", [el("th", "", "Campus", { scope: "col" }), ...columns.map((s) => el("th", "", slotName(s), { scope: "col" }))])]),
        el("tbody", "", all.map((c) => el("tr", simple(c.name) === simple(campus) ? "mine" : "", [
          el("th", "", c.name, { scope: "row" }),
          ...columns.map((s) => { const v = c.slots[s] ?? 0; return el("td", "", v > 0 ? percent(v) : "", { style: `--v:${Math.round(v > 0 ? 6 + v * 0.34 : 0)}%` }); }),
        ]))),
      ])], { tabindex: "0", role: "region", "aria-label": "Marks of every campus" });
      const more = el("details", "i42-more", [el("summary", "", "Compare every campus")]);
      more.addEventListener("toggle", () => { if (more.open && !more.querySelector("table")) more.append(table()); });
      node.append(more);
    }
    return node;
  }

  function flagsCard(list) {
    const flags = (Array.isArray(list) ? list : []).map((f) => ({ name: clean(String(f?.name ?? "")), value: Number(f?.y) || 0 })).filter((f) => f.name && f.value > 0);
    const total = flags.reduce((sum, f) => sum + f.value, 0);
    if (!total) return null;
    const of = (name) => flags.find((f) => f.name === name)?.value ?? 0;
    const problems = flags.filter((f) => !GOOD_FLAGS.includes(f.name)).sort((a, b) => b.value - a.value);
    const bad = problems.reduce((sum, f) => sum + f.value, 0);
    return card("i42-stat-flags", "Evaluations", "", [
      el("div", "", [
        figure(percent(((total - bad) / total) * 100), `of ${many(total, "evaluation")} found no problem`),
        ...split([{ name: "Outstanding", value: of(GOOD_FLAGS[1]), tone: "best" }, { name: "Ok", value: of(GOOD_FLAGS[0]), tone: "good" }, { name: "Problem", value: bad, tone: "bad" }], "evaluation"),
      ]),
      el("div", "", [
        el("h5", "", "Most common problems"),
        problems.length ? bars(problems.map((f) => ({ name: f.name, value: f.value, tone: "bad", text: count(f.value) }))) : el("p", "i42-stat-empty", "No problem reported"),
      ]),
    ]);
  }

  const waiting = () => [["i42-stat-success", "Success rate"], ["i42-stat-time", "Average time"], ["i42-stat-marks", "Marks"], ["i42-stat-flags", "Evaluations"]]
    .map(([className, title]) => card(`${className} i42-stat-wait`, title, "", [el("div", "i42-bone")]));

  async function charts(holder, slug) {
    const box = el("div", "i42-stats", waiting(), { "aria-busy": "true" });
    holder.before(box);
    holder.classList.add("i42-raw-charts");
    try {
      const reply = await fetch(`/projects/${slug}/stats.json`, { credentials: "same-origin" });
      if (!reply.ok) throw reply.status;
      const data = await reply.json();
      const cards = [successCard(data.success), timeCard(data.average_team_lifespan), marksCard(data.final_mark_by_campus), flagsCard(data.flags)].filter(Boolean);
      box.replaceChildren(...cards);
      box.removeAttribute("aria-busy");
      if (!cards.length) box.remove();
    } catch {
      box.remove();
      holder.classList.remove("i42-raw-charts");
      dispatchEvent(new Event("resize")); // les graphiques d'origine reprennent leur taille
    }
  }

  // ---------- Chiffres du projet (« 207 attempts by 171 distinct students… ») ----------
  const FACTS = [
    [/^([\d,. ]+) attempts?\b(.*)$/i, "Attempts", (rest) => rest.replace(/\bdistinct |\s*\bever\b/g, "")],
    [/^Finished ([\d,. ]+) times?\b(.*)$/i, "Finished", (rest) => rest.replace(/\((\d+) retr(?:y|ies)\)/, (all, n) => `with ${many(n, "retr").replace(/retrs?$/, n === "1" ? "retry" : "retries")}`)],
    [/^([\d,. ]+) students? currently\b(.*)$/i, "Working on it now", (rest) => rest.replace(/^.*?(?=\bin \d)|^.*$/, "")],
    [/^([\d,. ]+) teams? waiting\b(.*)$/i, "Teams waiting for evaluation", () => ""],
  ];
  function facts(source) {
    const tiles = el("div", "i42-numbers", FACTS.map(([, label]) => el("div", "wait", [el("b", "", "0"), el("span", "", label), el("small", "", "…")])));
    source.before(tiles);
    const read = () => {
      const lines = [...source.querySelectorAll("p")];
      if (!lines.length) return false;
      const found = [];
      for (const line of lines) {
        const text = clean(line.textContent);
        const fact = FACTS.find(([shape]) => shape.test(text));
        line.classList.toggle("i42-told", Boolean(fact) || !text);
        if (!fact) continue;
        const [, number, rest] = text.match(fact[0]);
        found.push(el("div", "", [el("b", "", count(number.replace(/\D/g, ""))), el("span", "", fact[1]), el("small", "", clean(fact[2](rest)).replace(/\d{4,}/g, count))]));
      }
      tiles.replaceChildren(...found);
      tiles.hidden = !found.length;
      return true;
    };
    if (read()) return;
    const watch = new MutationObserver(() => { if (read()) watch.disconnect(); });
    watch.observe(source, { childList: true, subtree: true });
    addEventListener("load", () => setTimeout(() => { if (!read()) tiles.hidden = true; }, 6000));
  }

  // ---------- Mise en page ----------
  // « Group – about 150 hours – 15836 XP » et « between 2 and 3 students » passent en étiquettes sous le titre.
  function header(show) {
    const title = show.querySelector(".project-header");
    const items = [...show.querySelectorAll(".project-summary > .project-summary-item")];
    const line = items.find((i) => !i.querySelector("a, button, form") && /\bXP\b|\bhours?\b|\bdays?\b/.test(i.textContent) && /^\s*(solo|group)\b/i.test(i.textContent));
    const size = items.find((i) => i.querySelector(".icon-contacts-2") && !i.querySelector("a, button, form"));
    const people = clean(size?.textContent).match(/between (\d+) and (\d+)/) ?? clean(size?.textContent).match(/contain (?:exactly )?(\d+)/);
    const tags = line ? clean(line.textContent).split(/\s*[–-]\s+/).filter(Boolean).map((part) => (/^\d+ XP$/.test(part) ? `${count(part.split(" ")[0])} XP` : part[0].toUpperCase() + part.slice(1))) : [];
    if (people) tags.splice(1, 0, people[2] ? `${people[1]} to ${people[2]} students` : many(people[1], "student"));
    if (!title || !tags.length) return;
    title.append(el("ul", "i42-chips", tags.map((t) => el("li", "", t))));
    line.classList.add("i42-told");
    if (people) size.classList.add("i42-told");
  }

  // Les listes « Network<br>Gaming<br> » deviennent des étiquettes.
  function chips(list) {
    const words = [...list.childNodes].filter((n) => n.nodeType === 3).map((n) => clean(n.data)).filter(Boolean);
    if (!words.length || list.querySelector(":scope > :not(br)")) return;
    list.classList.add("i42-told");
    list.after(el("ul", "i42-chips", words.map((w) => el("li", "", w))));
  }

  function team(node) {
    node.classList.add("container-inner-item", "boxed");
    const label = (n) => clean(n.getAttribute("data-original-title") || n.getAttribute("title"));
    const steps = { "locked?": "Locked", "closed?": "Closed", "corrected?": "Evaluated" };
    for (const dot of node.querySelectorAll(".team-status-dot")) if (steps[label(dot)]) dot.dataset.i42Step = steps[label(dot)];
    for (const user of node.querySelectorAll(".team-user-item > a[href*='/users/']")) user.dataset.i42Login = user.getAttribute("href").split("/users/")[1].split(/[/?#]/)[0];
    for (const rating of node.querySelectorAll(".feedback-item")) {
      const text = label(rating);
      if (text) rating.dataset.i42Label = /rated/i.test(text) ? "Rating" : { Punctuality: "Punctual" }[text] ?? text;
    }
  }

  function build() {
    const show = document.querySelector("#project-show");
    const main = show?.querySelector(".project-main");
    if (!main || show.dataset.i42Built) return;
    show.dataset.i42Built = "1";
    document.documentElement.classList.add("i42-project");
    header(show);
    main.querySelector(".project-summary")?.classList.add("container-inner-item", "boxed");
    for (const list of main.querySelectorAll(".skill-list")) chips(list);
    main.querySelectorAll(".team-item").forEach(team);

    // Le dépôt git de sa propre équipe porte le nom du campus (vogsphere.42mulhouse.fr).
    const me = clean(document.querySelector(".main-navbar-user-nav .dropdown > a > span")?.textContent);
    const repo = me && location.pathname.split("/")[2] === me ? main.querySelector(".team-repo input")?.value.match(/@vogsphere\.42([a-z-]+)\./)?.[1] : "";
    if (repo && !campus) { learnCampus(repo); try { chrome.storage.local.set({ campus: repo }); } catch {} }

    const text = main.querySelector(".project-description");
    const items = [...(text?.children ?? [])].filter((n) => n.classList.contains("project-desc-item"));
    const holder = items.find((n) => n.querySelector("[id^='project-chart']"));
    for (const item of items) if (item !== holder && !clean(item.textContent) && !item.querySelector("img, input, iframe, canvas, svg")) item.classList.add("i42-told");
    const about = items.filter((n) => n !== holder && !n.classList.contains("i42-told"));
    if (about.length) {
      const box = el("div", "container-inner-item boxed i42-about");
      about[0].before(box);
      box.append(...about);
    }
    const numbers = main.querySelector("#projects_registrations_stats");
    if (numbers) {
      const box = el("div", "container-inner-item boxed i42-activity");
      numbers.before(box);
      box.append(numbers);
      facts(numbers);
    }
    const slug = location.pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1];
    if (holder && slug) charts(holder, slug);
  }

  // Construit dès que la page est lue, sans attendre les scripts du site.
  if (document.readyState !== "loading") build();
  else {
    const watch = new MutationObserver(() => { if (document.querySelector("footer.legal-mentions")) { watch.disconnect(); build(); } });
    watch.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", () => { watch.disconnect(); build(); });
  }
})();
