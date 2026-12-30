// Profil v3 : pose sur la page du site les repères de l'ancien profil (noms de classes, blocs nommés). Les cartes, « Customize », les styles et
// les effets y trouvent alors ce qu'ils cherchent, et les blocs restent ceux de la v3, avec leurs boutons et leurs menus.
//
// La v3 est une application React : on n'y déplace, n'y remplace et n'y retire jamais un élément à elle. On ajoute seulement des classes, des
// attributs, et nos propres éléments (« i42-v3-add ») à la fin d'un bloc. Un bloc que React redessine est repéré de nouveau au passage suivant.
// Une page différente de celle qui a été relevée (le 30/12/2026) garde simplement ses blocs d'origine : rien ici ne suppose qu'un élément est là.
(() => {
  const I42 = globalThis.I42;
  const { $, $$, el } = I42.dom;
  const text = (node) => node?.textContent.trim().replace(/\s+/g, " ") ?? "";
  const V = (I42.v3 = {});

  // N'écrit que ce qui manque : une classe déjà là ne relance rien.
  const tag = (node, ...names) => { for (const name of names) if (node && !node.classList.contains(name)) node.classList.add(name); return node; };
  const untag = (node, name) => { if (node?.classList.contains(name)) node.classList.remove(name); };
  const data = (node, name, value) => { if (node && node.dataset[name] !== value) node.dataset[name] = value; };
  // Les enfants posés par le site. Les nôtres (poignées de « Customize », bord, motif, vue redessinée, dessin de bannière…) ne comptent jamais
  // pour reconnaître un bloc : leur première classe commence par « i42- », alors que nos repères sur les siens commencent par « i42-v3- ».
  const isOurs = (node) => node.classList.contains("i42-v3-add") || /^i42-(?!v3-)/.test(node.classList[0] ?? "");
  const kids = (node) => [...(node?.children ?? [])].filter((child) => !isOurs(child));
  // Un élément à nous, posé une fois à la fin d'un bloc.
  function add(parent, className, build) {
    if (!parent) return null;
    return $(`:scope > .${className}`, parent) ?? parent.appendChild(tag(build(), className, "i42-v3-add"));
  }
  const leaf = (root, label) => (root ? $$("div, span, p", root).find((node) => !node.children.length && label.test(text(node))) : null);

  const home = location.pathname === "/";
  const loginHere = () => (home ? I42.myLogin() : I42.page.loginInPath());

  // ---------- La bannière ----------
  // header (l'image de fond) > une ligne > trois panneaux : la personne, le pace, les liens et les coordonnées.
  const HOST = /^[a-z]+\d+[a-z]\d+\w*$/i; // « k2r3p10 »
  function tagBanner(header) {
    tag(header.parentElement, "container-item", "profile-item");
    tag(header, "profile-banner");
    const row = tag(kids(header)[0], "profile-on-users", "i42-v3-panels");
    if (!row) return;
    const [person, pace, side] = kids(row);
    tag(person, "i42-v3-person");
    tag(pace, "i42-v3-pace");
    tag(side, "i42-v3-side");

    const name = $("h2", person);
    tag(name, "name");
    tag(name?.parentElement, "profile-name");
    const photo = tag($('[style*="background-image"]', person), "user-image");
    tag(photo?.parentElement, "i42-v3-photo");
    const login = tag($('p [role="combobox"] > span', person) ?? $("p", name?.parentElement), "login"); // chez les autres, le login est seul dans son paragraphe
    data(login, "login", loginHere());

    // Le niveau : « 08 », « 66% » et la barre du site. La nôtre prend la place de la sienne, pour suivre les styles de barres.
    const bar = $('[role="progressbar"]:not(.i42-level)', person);
    const level = $("h1", person);
    tag(level?.parentElement, "i42-v3-level");
    const said = level && bar ? `level ${parseInt(text(level), 10)} - ${bar.getAttribute("aria-valuenow") ?? 0}%` : "";
    if (/^level \d+ - \d+%$/.test(said)) {
      const ours = add(bar.parentElement, "progress", () => el("div", "", [el("span", "on-progress", "")]));
      const source = $(".on-progress", ours);
      if (source.textContent !== said) source.textContent = said;
    }
    tag(kids(person).find((node) => $("b", node) && $("h1", node))?.lastElementChild, "i42-v3-numbers");

    // Le poste, ou « unavailable ».
    const state = $$("div", person).find((node) => !node.children.length && (HOST.test(text(node)) || /^(un)?available$/i.test(text(node))));
    const pill = state?.parentElement.parentElement;
    if (pill && pill !== person) {
      tag(pill, "i42-v3-seat");
      if (HOST.test(text(state))) {
        tag(pill, "location");
        tag(state, "user-poste-infos");
        add(state.parentElement, "user-poste-status", () => el("span", "", ""));
      } else for (const name of ["location", "i42-here"]) untag(pill, name);
    }

    const [links, contact] = kids(side);
    tag(links?.firstElementChild, "button-actions");
    tag(contact, "i42-v3-contact");
    const rows = $$("button > div", contact);
    for (const node of rows) tag(node, "profile-infos-item");
    // Le campus est la première ligne sans lien.
    tag($("svg", rows.find((node) => !$("a", node))), "icon-location");
  }

  // Les dates que le reste de l'extension lit sur l'ancienne bannière. Un attribut et pas une classe : ces éléments n'en ont aucune, et un
  // élément dont la première classe est à nous passe pour un ajout, caché dans une carte gardée d'origine (board/plain.css).
  function tagDates(header, track) {
    const goal = leaf(header, /^Milestone\b.*Deadline/i);
    data(goal, "i42Date", "goal");
    data(goal?.nextElementSibling, "i42Date", "milestone");
    data($("div", leaf(track, /^Common Core ETA/i)?.nextElementSibling), "i42Date", "eta");
  }

  // ---------- Les blocs ----------
  const BLOCKS = [["agenda", /^agenda$/i], ["evals", /^pending evaluations$/i], ["logtime", /^logtime$/i], ["wins", /^last achievements$/i], ["projects", /^projects$/i]];
  function tagBlock(card) {
    tag(card, "col-lg-6");
    // Notes et succès partagent un bloc à onglets : les onglets à gauche, le contenu à droite.
    const [box, second] = kids(card);
    if (!box) return;
    if (second && kids(box).some((tab) => tab.matches(".cursor-pointer"))) return tagMarks(card, box, second);
    tag(box, "container-inner-item", "boxed");
    const [head, body] = kids(box);
    const title = kids(head)[0];
    tag(head, "i42-v3-head");
    tag(title, "profile-title");
    tag(body, "overflowable-item");
    const name = BLOCKS.find(([, words]) => words.test(text(title)))?.[0];
    if (!name) return;
    data(card, "i42Block", name);
    if (name === "logtime") addLogtime(box);
    if (name === "projects") for (const link of $$("li a", body)) tag(link, "project-item");
  }
  function tagMarks(card, tabs, content) {
    tag(card, "container-inner-item", "boxed", "i42-v3-tabs");
    tag(tabs, "i42-v3-menu");
    if (content.id !== "marks") content.id = "marks";
    data(card, "i42Block", "marks");
    const title = $(".font-bold.uppercase", content);
    tag(title, "profile-title");
    tag(title?.parentElement.nextElementSibling, "overflowable-item");
    tag(title?.parentElement, "i42-v3-head");
    if (!/^marks$/i.test(text(title))) { for (const row of $$(".main-project-item", content)) untag(row, "main-project-item"); return; }
    // Une ligne : le nom et « 8 months ago », puis la coche et la note. Les mêmes noms que sur l'ancien profil : la même apparence, et les étoiles.
    const dress = (link, kind) => {
      const said = link.parentElement;
      const row = said.parentElement;
      const mark = row.lastElementChild;
      tag(row, "project-item", kind);
      tag(link, "marked-title");
      if (mark && mark !== said) tag(mark, "pull-right", $(".text-green-500, .lucide-check", mark) ? "text-success" : "text-danger");
    };
    // Les essais d'un projet, dans la liste qui se déplie : « Libft #1 ». Leur lien mène au projet, pas à l'équipe.
    const tries = $$("[id^='radix-'] a[href*='/projects/']", content);
    for (const link of $$('a[href*="/projects_users/"]', content)) if (!tries.includes(link)) dress(link, "main-project-item");
    for (const link of tries) {
      dress(link, "i42-v3-try");
      tag(link.parentElement.parentElement.parentElement, "i42-v3-tries");
    }
  }
  // Notre calendrier (intra/logtime.js) se pose dans la carte dès qu'il y trouve l'adresse des données. En panne, celui de la v3 reste.
  function addLogtime(box) {
    const login = loginHere();
    if (login) add(box, "i42-v3-source", () => el("div", "", null, { id: "user-locations", hidden: "", "data-url": `https://translate.intra.42.fr/users/${encodeURIComponent(login)}/locations_stats` }));
  }

  // ---------- Les cartes que la v3 n'a pas ----------
  // Elles existent sur l'ancien profil. Ici elles ne se montrent qu'une fois posées sur la page avec « Add a card » (pages/v3.css).
  function extra(grid, name, title, content) {
    return add(grid, `i42-v3-${name}`, () => el("div", "col-lg-6 i42-v3-extra", [
      el("div", "container-inner-item boxed", [el("div", "i42-v3-head", [el("div", "profile-title", title)]), ...content()]),
    ], { "data-i42-block": name }));
  }

  function run() {
    const content = $(".App .content");
    const header = $("header", content ?? undefined);
    if (!content || !header) return;
    tag(content, "i42-v3-content");
    tag($(".App .dropdown")?.closest("button")?.parentElement.parentElement, "main-navbar-user-nav");
    const track = tag(header.nextElementSibling, "i42-v3-track");
    tagBanner(header);
    tagDates(header, track);
    // Notre frise est là : celle de la v3 se cache (pages/v3.css).
    header.parentElement.classList.toggle("i42-v3-tracked", Boolean($(".i42-track")));
    const grid = header.parentElement.parentElement === content ? $$(":scope > .grid", content)[0] : null;
    if (!grid) return;
    tag(grid, "container-fullsize", "i42-v3-grid");
    V.grid = grid;
    for (const card of kids(grid)) tagBlock(card);
    if (!loginHere()) return;
    extra(grid, "skills", "Skills", () => [el("div", "", null, { id: "skill-chart" })]);
    if (home) extra(grid, "expertises", "Expertises", () => [el("div", "overflowable-item", [])]);
  }
  I42.onScan(run);

  // La v3 change de page sans recharger. Tout, dans l'extension, part de la page ouverte : on repart de zéro.
  const opened = location.pathname;
  const moved = () => { if (location.pathname !== opened && !I42.board?.state.edit) location.reload(); };
  addEventListener("popstate", moved);
  I42.onScan(moved);

  Object.assign(V, { text, leaf, home, loginHere });
})();
