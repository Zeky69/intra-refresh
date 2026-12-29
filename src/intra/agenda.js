// Accueil : chaque bloc reçoit un nom (la disposition est dans styles/parts/home.css), et l'agenda retrouve ses titres complets.
(() => {
  const { $, $$ } = I42.dom;
  const { compactExams } = I42.format;
  const { state } = I42;

  const BLOCKS = {
    Agenda: "agenda", Evaluations: "evals", Logtime: "logtime", Expertises: "expertises",
    Projects: "projects", Skills: "skills", "Last achievements": "wins",
  };
  function nameBlocks() {
    if (location.pathname !== "/") return;
    for (const block of $$('.container-fullsize > .row > [class*="col-"]:not([data-i42-block])')) {
      const title = $(".profile-title", block)?.firstChild?.textContent.trim();
      const name = BLOCKS[title] ?? ($("#user-locations", block) ? "logtime" : $("#skill-chart", block) ? "skills" : "");
      if (name) block.dataset.i42Block = name;
    }
  }

  // Le site range certaines fenêtres dans ses blocs (« … is missing ? » des évaluations). Une carte redessinée cache ce contenu,
  // et la fenêtre avec : elle passe à la fin de la page, où le site la retrouve par son id.
  function freeWindows() {
    if (state.on) document.body.append(...$$("[data-i42-block] .modal"));
  }

  // Le site coupe les titres longs de l'agenda (« ... »). Le texte complet est lu une fois sur la page de l'événement, puis gardé.
  let titles = null;
  const known = new Map(); // titre dans la page -> { short : celui du site, full }
  // Une page ou une carte gardée d'origine reprend les titres du site.
  function writeTitles() {
    for (const [node, { short, full }] of known) {
      if (!node.isConnected) { known.delete(node); continue; }
      const text = !state.on || node.closest(".i42-plain") ? short : full;
      if (node.textContent !== text) node.textContent = text;
    }
  }
  async function readTitle(url) {
    const response = await fetch(url, { credentials: "same-origin", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return "";
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    if (!url.startsWith("/exams/")) return $(".head h4", page)?.textContent.trim().replace(/\s+/g, " ") ?? "";
    const exams = $$(".notification-text", page).map((p) => p.textContent.match(/following exams\s*:\s*([\s\S]+)/)?.[1]).find(Boolean);
    return exams ? compactExams(exams) : "";
  }
  async function fullTitles() {
    if (!state.on || location.pathname !== "/") return;
    const cut = $$('[data-i42-block="agenda"] .event-item:not([data-i42])').filter((item) => {
      item.dataset.i42 = "";
      return /(\.\.\.|…)$/.test($(".event-subname", item)?.textContent.trim() ?? "");
    });
    if (!cut.length) return;
    titles ??= (await chrome.storage.local.get({ eventTitles: {} })).eventTitles;
    await Promise.all(cut.map(async (item) => {
      const url = $(".event-button", item)?.dataset.url ?? "";
      if (!/^\/(events|exams)\/\d+$/.test(url)) return;
      const text = titles[url] || (await readTitle(url).catch(() => ""));
      if (!text) return;
      titles[url] = text;
      const node = $(".event-subname", item);
      known.set(node, { short: node.textContent, full: url.startsWith("/exams/") ? compactExams(text) : text });
      writeTitles();
    }));
    chrome.storage.local.set({ eventTitles: Object.fromEntries(Object.entries(titles).slice(-60)) });
  }

  I42.onScan(nameBlocks);
  I42.onScan(freeWindows);
  I42.onScan(fullTitles);
  I42.onScan(writeTitles);
})();
