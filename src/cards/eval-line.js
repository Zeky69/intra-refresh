// Évaluations de l'accueil : la phrase du site, avec un lien sur le projet, l'heure exacte dessous et le temps restant à droite.
// La phrase du site reste dans la page, cachée : les autres styles de la carte la lisent, et elle revient si la carte est gardée d'origine.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, h, text } = I42.kit;
  const { day, clock, minutesLate, dueText, dayTitle, stampOf, evalOf } = I42.cardMath;
  const { state } = I42;
  const PROJECTS = "https://projects.intra.42.fr";
  const HOUR = 36e5;
  const simple = (name) => name.trim().replace(/\s+/g, " ").toLowerCase();

  // Nom du projet -> son adresse, d'après la liste des projets et les notes déjà lues.
  const known = new Map();
  chrome.storage.local.get({ projectIndex: null, doneProjects: null }, ({ projectIndex, doneProjects }) => {
    const add = (name, slug) => { if (name && slug && !known.has(simple(name))) known.set(simple(name), `${PROJECTS}/projects/${encodeURIComponent(slug)}`); };
    for (const { name, slug } of projectIndex?.list ?? []) add(name, slug);
    for (const { name, href } of doneProjects?.list ?? []) add(name, decodeURIComponent(href?.match(/\/projects\/([^/]+)/)?.[1] ?? ""));
    draw();
    I42.refresh?.();
  });

  // Ton évaluation : la page de ton équipe, comme dans la carte Projects. Celle d'une autre personne : le projet.
  // Projet encore jamais vu : la liste des projets, qui l'apprend au passage.
  function projectUrl({ mine, project }) {
    const own = mine && $$('[data-i42-block="projects"] a.project-item').find((a) => {
      const status = text($(".status, .pull-right", a));
      return simple(text(a).slice(0, status ? -status.length : undefined)) === simple(project);
    });
    return own?.href || known.get(simple(project)) || `${PROJECTS}/projects/list`;
  }

  // Ce que dit la phrase : { mine, project, href }, ou null si elle est écrite autrement.
  function read(phrase) {
    const said = evalOf(text(phrase));
    return said && { ...said, href: projectUrl(said) };
  }

  // Une copie de la phrase, sans l'heure. Une fois l'évaluation prête, le site écrit l'heure au milieu, entre parenthèses : elles partent avec elle.
  function phraseOf(phrase) {
    const copy = phrase.cloneNode(true);
    for (const node of $$(".i42-eval, [data-long-date], .time, .project-item-actions, .pull-right", copy)) node.remove();
    copy.normalize();
    for (const node of copy.childNodes) if (node.nodeType === Node.TEXT_NODE) node.data = node.data.replace(/\(\s*\)\s*/g, "");
    return copy;
  }

  // Dans une copie de la phrase, le nom du projet devient un lien.
  function linkProject(phrase, said) {
    const last = [...phrase.childNodes].findLast((node) => node.nodeType === Node.TEXT_NODE && text(node));
    const at = said && last ? last.data.replace(/\s+/g, " ").lastIndexOf(said.project) : -1;
    if (at < 0) return phrase;
    const link = h("a", "i42-eval-name", said.project);
    link.href = said.href;
    last.replaceWith(last.data.replace(/\s+/g, " ").slice(0, at), link);
    return phrase;
  }

  // Qui évalue, ou est évalué : le lien du site, son login, et sa photo une fois lue. login vide : le site ne le dit pas encore.
  const photos = new Map(); // login -> adresse, "" si elle manque ou n'est pas arrivée
  function who(phrase) {
    const link = $('a[href*="/users/"]', phrase);
    const login = decodeURIComponent(link?.getAttribute("href").match(/\/users\/([^/?#]+)/)?.[1] ?? "") || text(phrase).match(/(?:evaluate|evaluated by) (\S+) on /)?.[1] || "";
    return { link, login, photo: photos.get(login) ?? "" };
  }
  function askPhoto({ link, login }) {
    if (!link || photos.has(login)) return;
    photos.set(login, "");
    I42.person.user(login).then((user) => {
      photos.set(login, user?.image?.versions?.small ?? "");
      if (photos.get(login)) I42.refresh?.();
    });
  }

  const shortDay = (at) => { const name = dayTitle(at); return /^To/.test(name) ? name : day(at, { weekday: "short", day: "numeric" }); };

  function build(phrase, said) {
    return h("div", "i42-eval", [
      h("div", "i42-eval-what", [h("span", "i42-eval-say", linkProject(phraseOf(phrase), said).childNodes), h("span", "i42-eval-at", "")]),
      h("span", "i42-eval-in", ""),
    ]);
  }

  const lines = new WeakMap(); // ligne du site -> { key, node }
  const write = (node, value) => { if (node && node.textContent !== value) node.textContent = value; };
  function draw() {
    for (const item of $$("#collapseEvaluations > .project-item")) {
      const phrase = $(".project-item-text", item);
      const old = lines.get(item);
      if (!phrase || !state.on || item.closest(".i42-plain")) {
        if (old) { old.node.remove(); lines.delete(item); delete item.dataset.i42Eval; }
        continue;
      }
      const said = read(phrase);
      const at = stampOf($("[data-long-date]", item)?.dataset.longDate);
      const key = JSON.stringify([text(phrase), said, at]);
      let node = old?.node;
      if (old?.key !== key || node.parentElement !== item) {
        node?.remove();
        node = build(phrase, said);
        phrase.after(node);
        lines.set(item, { key, node });
      }
      const near = !at ? "" : minutesLate(at) > 0 ? "late" : at - Date.now() < HOUR ? "near" : "";
      if (item.dataset.i42Eval !== near) item.dataset.i42Eval = near;
      if (!at) continue;
      // Seuls ces deux textes suivent l'heure : un clic commencé sur la ligne aboutit toujours.
      write($(".i42-eval-at", node), `${shortDay(at)} at ${clock(at)}`);
      write($(".i42-eval-in", node), dueText(at));
    }
  }

  I42.evals = { read, phraseOf, linkProject, who, askPhoto, shortDay };
  I42.onScan(draw);
  I42.settings.onChanged(draw);
  setInterval(() => { if (!document.hidden) draw(); }, 3e4);
})();
