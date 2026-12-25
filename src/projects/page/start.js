// Page d'un projet (/projects/libft) et page d'équipe (/libft/login) : présentation refaite, dès que la page est lue.
(() => {
  const P = I42.projectPage;
  const { el, state, learnCampus } = P;
  const { clean } = P.text;

  // Le dépôt git de sa propre équipe porte le nom du campus (vogsphere.42mulhouse.fr).
  function readCampus(main) {
    const me = clean(document.querySelector(".main-navbar-user-nav .dropdown > a > span")?.textContent);
    if (!me || location.pathname.split("/")[2] !== me) return;
    const repo = main.querySelector(".team-repo input")?.value.match(/@vogsphere\.42([a-z-]+)\./)?.[1];
    if (!repo || state.campus) return;
    learnCampus(repo);
    try { chrome.storage.local.set({ campus: repo }); } catch {}
  }

  function build() {
    const show = document.querySelector("#project-show");
    const main = show?.querySelector(".project-main");
    if (!main || show.dataset.i42Built || !I42.state.on) return;
    show.dataset.i42Built = "1";
    document.documentElement.classList.add("i42-project");
    P.header(show);
    main.querySelector(".project-summary")?.classList.add("container-inner-item", "boxed");
    for (const list of main.querySelectorAll(".skill-list")) P.chips(list);
    main.querySelectorAll(".team-item").forEach(P.team);
    readCampus(main);

    const text = main.querySelector(".project-description");
    const items = [...(text?.children ?? [])].filter((n) => n.classList.contains("project-desc-item"));
    const holder = items.find((n) => n.querySelector("[id^='project-chart']"));
    for (const item of items) {
      const empty = !clean(item.textContent) && !item.querySelector("img, input, iframe, canvas, svg");
      if (item !== holder && empty) item.classList.add("i42-told");
    }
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
      P.facts(numbers);
    }
    const slug = location.pathname.match(/^\/projects\/([^/]+)\/?$/)?.[1];
    if (holder && slug) P.charts(holder, slug);
  }

  // Page gardée d'origine alors qu'elle est déjà refaite : le site la redonne. Seulement si la copie locale des réglages le sait,
  // sinon elle serait refaite, puis redemandée, sans fin.
  function giveBack() {
    if (!document.querySelector("[data-i42-built]")) return;
    try { if (!I42.settings.isOn(JSON.parse(localStorage.getItem("intra-refresh")))) location.reload(); } catch {}
  }
  I42.settings.onLoaded(() => { if (I42.state.on) build(); else giveBack(); });
  I42.settings.onChanged((changes) => { if (I42.state.on) build(); else if (changes.plain && !document.hidden) giveBack(); });
  // Construit dès que la page est lue, sans attendre les scripts du site.
  if (document.readyState !== "loading") build();
  else {
    const watch = new MutationObserver(() => {
      if (document.querySelector("footer.legal-mentions")) { watch.disconnect(); build(); }
    });
    watch.observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener("DOMContentLoaded", () => { watch.disconnect(); build(); });
  }
})();
