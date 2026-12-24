// Les styles de chaque carte. « classic » est la vue par défaut (celle du site ou de content.js) : rien n'est redessiné.
// Les autres styles lisent les mêmes données et dessinent une vue. Donnée illisible : la carte reste en « classic ».
(() => {
  const I42 = globalThis.I42;
  const h = I42.el;
  const DAY = 864e5;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const text = (node) => node?.textContent.trim().replace(/\s+/g, " ") ?? "";
  const part = (n) => Math.max(0, Math.min(100, n));
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const day = (time, options) => new Date(time).toLocaleDateString("en-GB", options);
  const midnight = (time = Date.now()) => new Date(time).setHours(0, 0, 0, 0);
  const clock = (time) => new Date(time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

  // ---------- Briques communes ----------
  function svg(tag, attributes = {}, children = []) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
    node.append(...children);
    return node;
  }
  function ring(done, big, small, className = "") {
    const length = 2 * Math.PI * 44;
    const on = svg("circle", { class: "on", cx: 50, cy: 50, r: 44, "stroke-dasharray": `${(part(done) / 100) * length} ${length}` });
    const drawing = svg("svg", { viewBox: "0 0 100 100", "aria-hidden": "true" }, [svg("circle", { cx: 50, cy: 50, r: 44 }), ...(done > 0 ? [on] : [])]);
    return h("div", `v-ring ${className}`, [drawing, h("div", "", [h("strong", "", big), ...(small ? [h("span", "", small)] : [])])]);
  }
  function bar(done, className = "") {
    const fill = h("i", "");
    fill.style.width = `${part(done)}%`;
    return h("div", `v-bar ${className}`, [fill]);
  }
  function link(href, className, content) {
    const node = h("a", className, content);
    node.href = href;
    if (node.hostname && !node.hostname.endsWith(".intra.42.fr")) { node.rel = "noopener noreferrer"; node.title = node.hostname; }
    return node;
  }
  function action(className, content, onClick, label) {
    const node = h("button", className, content);
    node.type = "button";
    if (label) node.setAttribute("aria-label", label);
    node.addEventListener("click", onClick);
    return node;
  }
  function image(src, className, letters = "") {
    const box = h("span", `v-photo ${className}`, letters.slice(0, 2));
    if (!src) return box;
    const picture = new Image();
    picture.alt = "";
    picture.onload = () => box.replaceChildren(picture);
    picture.src = src;
    return box;
  }
  const head = (title, extra = "") => h("div", "v-head", [h("strong", "", title), ...(extra ? [h("span", "", extra)] : [])]);
  const empty = (message) => h("p", "v-empty", message);
  // Un clic sur la copie déclenche l'élément d'origine : menus, fenêtres et liens du site continuent de marcher.
  function proxy(original) {
    const copy = original.cloneNode(true);
    for (const node of [copy, ...$$("[id]", copy)]) node.removeAttribute("id");
    copy.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); original.click(); });
    return copy;
  }
  function whenText(time) {
    const minutes = Math.round((time - Date.now()) / 6e4);
    if (minutes < -90) return "Ended";
    if (minutes <= 0) return "Now";
    if (minutes < 60) return `In ${minutes} min`;
    if (minutes < 1440) return `In ${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
    const days = Math.round((midnight(time) - midnight()) / DAY);
    return days === 1 ? "Tomorrow" : `In ${days} days`;
  }
  const dayTitle = (time) => {
    const days = Math.round((midnight(time) - midnight()) / DAY);
    return days === 0 ? "Today" : days === 1 ? "Tomorrow" : day(time, { weekday: "long", day: "numeric", month: "long" });
  };
  function byDay(items) {
    const groups = new Map();
    for (const item of items) {
      const key = item.at ? midnight(item.at) : 0;
      groups.set(key, [...(groups.get(key) ?? []), item]);
    }
    return [...groups];
  }

  Object.assign(I42, { svg });

  // ---------- Lecture des cartes du site ----------
  const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  function readAgenda(root) {
    const found = $$(".event-item", root).map((item) => {
      const month = MONTHS.indexOf(text($(".date-month", item)).toLowerCase());
      const date = Number(text($(".date-day", item)));
      const [, hour, minute, half] = text($(".event-time", item)).match(/(\d+):(\d+)\s*([AP]M)?/i) ?? [];
      if (month < 0 || !date) return null;
      const now = new Date();
      // Le site ne donne pas l'année : un mois déjà passé depuis longtemps est celui de l'an prochain.
      const year = now.getFullYear() + (month < now.getMonth() - 2 ? 1 : 0);
      const hours = hour ? (Number(hour) % 12) + (/pm/i.test(half ?? "") ? 12 : 0) + (!half && Number(hour) >= 12 ? 12 : 0) : 0;
      const exam = item.dataset.eventKind === "exam";
      const name = text($(".event-name", item));
      const sub = text($(".event-subname", item));
      return {
        at: new Date(year, month, date, hours, Number(minute) || 0).getTime(), exam,
        title: exam ? name : sub || name, sub: exam ? sub : name, hour: hour ? clock(new Date(year, month, date, hours, Number(minute))) : "",
        length: text($(".event-date", item)), place: text($(".event-location", item)),
        color: getComputedStyle(item).color, open: () => $(".event-button", item)?.click(),
      };
    }).filter(Boolean).sort((a, b) => a.at - b.at);
    return found.length || $("#events-list", root) ? found : null;
  }

  function readEvals(root) {
    const box = $("#collapseEvaluations", root);
    if (!box) return null;
    return [...box.children].filter((item) => text(item)).map((item) => {
      const stamp = $("[data-long-date]", item)?.dataset.longDate.match(/^(\S+) (\S+) ?([+-]\d\d):?(\d\d)$/);
      const body = ($(".project-item-text", item) ?? item).cloneNode(true);
      for (const node of $$("[data-long-date], .time, .project-item-actions, .pull-right", body)) node.remove();
      return { at: stamp ? Date.parse(`${stamp[1]}T${stamp[2]}${stamp[3]}:${stamp[4]}`) : 0, body, text: text(body), actions: $$(".project-item-actions a, .project-item-actions button", item) };
    }).sort((a, b) => a.at - b.at);
  }
  function evalBody(item) {
    const copy = h("div", "v-eval");
    copy.append(...[...item.body.cloneNode(true).childNodes]);
    if (item.actions.length) copy.append(h("div", "v-actions", item.actions.map(proxy)));
    return copy;
  }

  function readProjects(root) {
    const list = $$("a.project-item, .project-item", $(".overflowable-item", root) ?? root).map((item) => {
      const anchor = item.matches("a") ? item : $(".marked-title a", item) ?? $("a", item);
      const status = text($(".status, .pull-right", item));
      const name = text(item).replace(status, "").trim();
      return name ? { name, href: anchor?.href ?? "", status } : null;
    }).filter(Boolean);
    return list.length || $(".overflowable-item", root) ? list : null;
  }

  // Étoiles : ajoutées par Improved Intra 42 sur la note. Essais : lignes repliées sous le projet (« Libft #0 », « Libft #1 »).
  function starsOf(result) {
    const said = parseInt((result?.title || result?.dataset.originalTitle || "").match(/(\d+) outstanding/)?.[1], 10);
    const has = (name) => result?.classList.contains(name);
    return said || (has("icon-star-8") ? 3 : has("icon-2stars") ? 2 : has("icon-star-1") ? 1 : 0);
  }
  function triesOf(item) {
    const list = [];
    // Improved Intra 42 trie les projets : le bloc des essais se retrouve par le nom du projet, sinon juste en dessous.
    const { project, cursus } = item.dataset;
    const folds = project ? $$(".collapsable", item.closest("#marks")).filter((node) => node.classList.contains(project) && ($(".block-item", node)?.dataset.cursus ?? cursus) === cursus) : [];
    if (!folds.length) for (let node = item.nextElementSibling; node && !node.matches(".main-project-item"); node = node.nextElementSibling) folds.push(node);
    for (const node of folds) {
      for (const one of node.matches(".block-item") ? [node] : $$(".block-item", node)) {
        const turn = text($(".marked-title a", one)).match(/#(\d+)$/)?.[1];
        if (turn) list.push([Number(turn), text($(".pull-right", one))]);
      }
    }
    return list.length ? list.sort(([a], [b]) => a - b).map(([, mark]) => mark || "–") : [text($(".pull-right", item)) || "–"];
  }
  function readMarks(root) {
    const list = $$("#marks .main-project-item:not(.hidden)", root).map((item) => {
      const result = $(".pull-right", item);
      const mark = parseInt(text(result), 10);
      const id = $(".marked-title a", item)?.getAttribute("href").match(/projects_users\/(\d+)/)?.[1];
      return { name: text($(".marked-title", item)), href: $(".marked-title a", item)?.href ?? "", ago: text($(".project-item-lighteable", item)), mark: Number.isNaN(mark) ? null : mark, good: result?.classList.contains("text-success") ?? false, stars: Math.max(starsOf(result), (I42.onMyProfile() && own.stars[id]) || 0), tries: triesOf(item), at: doneAt(item) };
    }).filter((item) => item.name);
    return list.length ? list : null;
  }
  function starsNode(p) {
    if (!p.stars) return "";
    const node = h("span", "v-stars", "★".repeat(Math.min(3, p.stars)));
    node.setAttribute("role", "img");
    node.setAttribute("aria-label", plural(p.stars, "outstanding"));
    node.title = plural(p.stars, "outstanding");
    return node;
  }
  function doneAt(item) {
    const stamp = $("[data-long-date]", item)?.dataset.longDate.match(/^(\S+) (\S+) ?([+-]\d\d):?(\d\d)$/);
    return stamp ? new Date(`${stamp[1]}T${stamp[2]}${stamp[3]}:${stamp[4]}`).getTime() : 0;
  }
  function whenDone(p) {
    if (!p.at) return p.ago ?? "";
    const days = Math.round((midnight() - midnight(p.at)) / DAY);
    return days < 1 ? "Today" : days === 1 ? "Yesterday" : days < 30 ? `${days} days ago` : day(p.at, { month: "short", year: "numeric" });
  }
  // « Jul 2026, 2 tries » : la même ligne dans toutes les variantes.
  const noteOf = (p) => (p.mark === null ? "In progress" : [whenDone(p), triesText(p)].filter(Boolean).join(", "));
  const triesText = (p) => (p.tries?.length ? `${p.tries.length}\u00a0${p.tries.length === 1 ? "try" : "tries"}` : "");
  const moodOf = (p) => (p.mark === null ? "" : p.good ? "good" : "bad");
  const markNode = (p) => h("em", "v-mark", [starsNode(p), h("b", "", p.mark === null ? "–" : String(p.mark))].filter(Boolean));
  function markLink(p, className, content) {
    const node = link(p.href, className, content.filter(Boolean));
    if (p.tries?.length > 1) node.title = `Marks of each try: ${p.tries.join(", ")}`;
    return node;
  }
  const markTiles = (d) => h("div", `v-tiles marks${d.some((p) => p.stars) ? " starred" : ""}`, d.map((p) => markLink(p, moodOf(p), [h("div", "", [starsNode(p), h("strong", "", p.mark === null ? "–" : String(p.mark))].filter(Boolean)), h("span", "v-what", p.name), h("span", "", noteOf(p))])));

  function readWins(root) {
    const list = $$(".achievement-item", root).map((item) => ({ title: text($("h1, .achievement-item--name", item)), text: text($("p, .achievement-item--description", item)), src: $("img", item)?.src ?? "", drawing: $(".achievement-item--image svg", item) }));
    return list.filter((item) => item.title).length ? list.filter((item) => item.title) : null;
  }
  const badge = (win) => win.src || !win.drawing ? image(win.src, "square", win.title) : h("span", "v-photo square", [win.drawing.cloneNode(true)]);

  function readExpertises(root) {
    const box = $(".overflowable-item", root);
    if (!box) return null;
    const add = $("a.btn", box);
    const list = [...box.children].filter((item) => !item.matches(".note-title") && text(item)).map((item) => ({ name: text(item), href: $("a", item)?.href ?? "", stars: $$('[class*="icon-star"]:not([class*="empty"])', item).length }));
    return { list, add };
  }

  // ---------- Bannière ----------
  const photos = {}; // login -> grande photo, lue une fois
  function photoOf(login) {
    const shown = $(".profile-on-users .user-image")?.style.backgroundImage.match(/url\("?(.+?)"?\)/)?.[1];
    if (shown) return shown;
    if (!login) return "";
    if (photos[login] === undefined) {
      photos[login] = "";
      fetch(`/users/${encodeURIComponent(login)}?ams=true`, { credentials: "same-origin", headers: { Accept: "application/json" } })
        .then((answer) => (answer.ok ? answer.json() : null))
        .then((user) => { photos[login] = user?.image?.versions?.medium ?? user?.image?.link ?? ""; I42.refresh?.(); })
        .catch(() => {});
    }
    return photos[login];
  }
  // Un clic sur la photo de la bannière l'ouvre en grand, dans sa version d'origine.
  const PHOTO = ".profile-banner .user-image, .profile-banner [data-part='photo']";
  const canZoom = (node) => document.documentElement.classList.contains("i42") && !node.closest("[inert], .i42-panel") && !$(".i42-toolbar");
  const urlOf = (node) => $("img", node)?.src || getComputedStyle(node).backgroundImage.match(/url\("?(.+?)"?\)/)?.[1] || "";
  function zoomable(node) {
    if (node.dataset.i42Zoom || !urlOf(node)) return;
    node.dataset.i42Zoom = "1";
    node.tabIndex = 0;
    node.setAttribute("role", "button");
    node.setAttribute("aria-label", "Show the photo full size");
  }
  async function zoom(node) {
    const shown = urlOf(node);
    if (!shown || $(".i42-photo")) return;
    const picture = new Image();
    picture.alt = text($(".profile-banner .name, .profile-banner .v-name")) || "Profile photo";
    picture.src = shown;
    const close = h("button", "", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    const box = h("dialog", "i42-photo", [picture, close]);
    box.setAttribute("aria-label", "Profile photo");
    box.addEventListener("click", () => box.close());
    box.addEventListener("close", () => { box.remove(); node.focus({ preventScroll: true }); });
    document.body.append(box);
    box.showModal();
    // La bannière affiche parfois une version réduite : l'originale la remplace dès qu'elle est chargée.
    const login = location.pathname === "/" ? I42.myLogin() : location.pathname.split("/")[2];
    try {
      const answer = await fetch(`/users/${encodeURIComponent(login)}?ams=true`, { credentials: "same-origin", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
      const best = answer.ok ? (await answer.json())?.image?.link : "";
      if (!best || best === shown) return;
      const large = new Image();
      large.onload = () => { picture.src = best; };
      large.src = best;
    } catch {}
  }
  document.addEventListener("pointerover", (event) => { const node = event.target.closest?.(PHOTO); if (node && canZoom(node)) zoomable(node); });
  document.addEventListener("DOMContentLoaded", () => { for (const node of $$(PHOTO)) zoomable(node); });
  document.addEventListener("click", (event) => { const node = event.target.closest?.(PHOTO); if (node && canZoom(node)) zoom(node); });
  document.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches?.(PHOTO) && canZoom(event.target)) { event.preventDefault(); zoom(event.target); }
  });

  function readBanner() {
    const banner = $(".profile-banner");
    if (!banner || !$(".name", banner)) return null;
    const title = $(".login", banner);
    const login = title?.dataset.login || (location.pathname === "/" ? I42.myLogin() : location.pathname.split("/")[2]) || "";
    const source = $(".progress-container:not(.hidden) .on-progress", banner) ?? $(".on-progress", banner);
    const level = source ? I42.level(text(source)) : null;
    const seat = $(".location.i42-here .user-poste-infos", banner);
    const coalition = $$(".coalition-name .coalition-span", banner).find((node) => text(node));
    return {
      name: text($(".name", banner)), login, title: text(title), level, photo: photoOf(login),
      left: text($(".i42-level .i42-left", source?.closest(".progress") ?? banner)),
      place: seat ? text(seat) : "", since: $(".location .user-poste-status", banner)?.dataset.i42Since ?? "",
      coalition: coalition ? { name: text(coalition), color: coalition.style.color, score: text($("#coalition-score .value", banner)), rank: text($("#coalition-rank .value", banner)) } : null,
      stats: $$(".user-inline-stat:not(.hidden)", banner).map((stat) => ({ label: text($(".coalition-span", stat)), value: text(stat.lastElementChild), select: $("select", stat) })).filter((stat) => stat.label).map((stat) => (stat.select ? { ...stat, value: stat.select.value } : stat)),
      actions: $$(".button-actions > *", banner),
      contact: $$(".profile-infos-item", banner).filter((item) => text(item) && getComputedStyle(item).display !== "none").map((item) => ({ text: text(item), href: $("a", item)?.getAttribute("href") ?? "" })),
    };
  }
  const STAT_KEYS = { Wallet: "wallet", "Evaluation points": "points", Cursus: "cursus", Grade: "grade" };
  function bannerParts(d) {
    const stat = (item) => {
      let value = h("strong", "", item.value);
      if (item.select) {
        value = item.select.cloneNode(true);
        value.removeAttribute("style");
        value.value = item.select.value;
        value.setAttribute("aria-label", item.label);
        value.addEventListener("change", () => { item.select.value = value.value; item.select.dispatchEvent(new Event("change", { bubbles: true })); });
      }
      const node = h("div", "v-stat", [h("span", "", item.label), value]);
      node.dataset.part = STAT_KEYS[item.label] ?? "other";
      return node;
    };
    const tag = (node, name) => { node.dataset.part = name; return node; };
    const coalition = d.coalition && tag(h("div", "v-coalition", [h("b", "", d.coalition.name), ...(d.coalition.score ? [h("span", "", `${Number(d.coalition.score).toLocaleString("en-US")} points`)] : []), ...(d.coalition.rank ? [h("span", "", `#${d.coalition.rank}`)] : [])]), "coalition");
    if (coalition && d.coalition.color) coalition.style.setProperty("--c", d.coalition.color);
    return {
      photo: tag(image(d.photo, "", d.login), "photo"),
      name: h("h2", "v-name", d.name),
      title: tag(h("p", "v-title", d.title || d.login), "title"),
      coalition: coalition || "",
      stats: h("div", "v-stats", d.stats.map(stat)),
      place: tag(h("div", `v-place${d.place ? " here" : ""}`, d.place ? [h("strong", "", d.place), ...(d.since ? [h("span", "", d.since)] : [])] : "Unavailable"), "place"),
      level: d.level === null ? "" : tag(h("div", "v-level", [h("p", "", [h("span", "", "Level"), h("strong", "", d.level.toFixed(2)), h("span", "v-right", d.left)]), bar((d.level % 1) * 100)]), "level"),
      actions: tag(h("div", "v-actions", d.actions.map(proxy)), "actions"),
      contact: d.contact.length ? tag(h("div", "v-contact", d.contact.map((item) => (item.href && /^(mailto|tel|https?):/.test(item.href) ? link(item.href, "", item.text) : h("span", "", item.text)))), "contact") : "",
    };
  }

  // ---------- Données des nouvelles cartes ----------
  let myLogtime = null;
  function logtimeOfMe() {
    if (I42.onMyProfile() && I42.logtime) return I42.logtime;
    const login = I42.myLogin();
    if (myLogtime === null && login) {
      myLogtime = undefined;
      fetch(`https://translate.intra.42.fr/users/${encodeURIComponent(login)}/locations_stats.json`, { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) })
        .then((answer) => (answer.ok ? answer.json() : {}))
        .then((stats) => { myLogtime = I42.readStats(stats); I42.refresh?.(); })
        .catch(() => { myLogtime = {}; I42.refresh?.(); });
    }
    return myLogtime || null;
  }
  function weekOf(stats, back = 0) {
    const today = new Date();
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7) - back * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      return { date, minutes: stats[I42.dayKey(date)] ?? 0, today: I42.dayKey(date) === I42.dayKey(today), next: date > today };
    });
  }
  const total = (days) => days.reduce((sum, d) => sum + d.minutes, 0);

  // Projets terminés : lus dans la page sur un profil, demandés au site sur l'accueil (gardés pour la visite suivante).
  // Les étoiles sont ajoutées sur le profil par Improved Intra 42 : on les retient en passant sur son propre profil.
  const own = { stars: {}, list: null, login: "", asked: 0 };
  chrome.storage.local.get({ stars: {}, doneProjects: null }, ({ stars, doneProjects }) => {
    own.stars = { ...stars, ...own.stars };
    if (doneProjects && !own.list) Object.assign(own, { list: doneProjects.list, login: doneProjects.login });
    I42.refresh?.();
  });
  function readDone(root) {
    return $$("#marks .main-project-item", root).map((item) => {
      const result = $(".pull-right", item);
      const anchor = $(".marked-title a", item);
      const classes = result?.classList;
      const mark = parseInt(text(result), 10);
      const cursus = (item.dataset.cursus ?? "").split(/\s+/).filter(Boolean);
      return {
        id: anchor?.getAttribute("href").match(/projects_users\/(\d+)/)?.[1] ?? "", name: text($(".marked-title", item)), href: anchor?.href ?? "",
        at: doneAt(item), ago: text($(".project-item-lighteable", item)),
        mark: Number.isNaN(mark) ? null : mark, good: classes?.contains("text-success") ?? false, bad: classes?.contains("text-danger") ?? false,
        stars: starsOf(result), tries: triesOf(item),
        pool: cursus.length > 0 && cursus.every((name) => /piscine/i.test(name)),
      };
    }).filter((p) => p.name && p.mark !== null && (p.good || p.bad));
  }
  function askDone() {
    const login = I42.myLogin();
    if (!login || document.hidden || Date.now() - own.asked < 6e5) return;
    own.asked = Date.now();
    if (own.login && own.login !== login) own.list = null;
    fetch(`/users/${encodeURIComponent(login)}`, { credentials: "same-origin", headers: { Accept: "text/html" }, signal: AbortSignal.timeout(20000) })
      .then((answer) => (answer.ok ? answer.text() : Promise.reject(answer.status)))
      .then((page) => {
        const list = readDone(new DOMParser().parseFromString(page, "text/html"));
        if (!list.length && own.list?.length) return;
        Object.assign(own, { list, login });
        chrome.storage.local.set({ doneProjects: { login, list } });
        I42.refresh?.();
      })
      .catch(() => { own.list ??= []; I42.refresh?.(); });
  }
  function doneProjects(o) {
    const home = location.pathname === "/";
    let list;
    if (home) { askDone(); list = own.list; } else if ($("#marks") || document.readyState !== "loading") list = readDone(document);
    if (!list) return { wait: true };
    if (home || I42.onMyProfile()) list = list.map((p) => ({ ...p, stars: Math.max(p.stars, own.stars[p.id] ?? 0) }));
    const best = new Map(); // le même projet peut exister dans deux cursus : une seule ligne
    for (const p of list) {
      if (!p.good && !o.failed) continue;
      const key = `${p.name} ${p.at ? midnight(p.at) : ""} ${p.mark}`;
      if (!best.has(key) || best.get(key).stars < p.stars) best.set(key, p);
    }
    const all = [...best.values()];
    const main = all.filter((p) => !p.pool);
    const kept = o.pool || !main.length ? all : main;
    const byName = (a, b) => a.name.localeCompare(b.name, "en", { numeric: true });
    return kept.sort({ mark: (a, b) => b.mark - a.mark || b.stars - a.stars || byName(a, b), name: byName }[o.order] ?? ((a, b) => b.at - a.at || byName(a, b)));
  }
  // Sur son propre profil, les étoiles arrivent après la page.
  function keepStars() {
    if (!I42.onMyProfile()) return;
    const list = readDone(document);
    const login = I42.myLogin();
    if (list.length && login) {
      Object.assign(own, { list, login });
      chrome.storage.local.set({ doneProjects: { login, list } });
    }
    const found = Object.fromEntries(list.filter((p) => p.id && p.stars).map((p) => [p.id, p.stars]));
    if (!Object.entries(found).some(([id, count]) => own.stars[id] !== count)) return;
    own.stars = { ...own.stars, ...found };
    chrome.storage.local.set({ stars: own.stars });
  }
  for (const wait of [2500, 6000, 12000]) setTimeout(keepStars, wait);

  let floors = null;
  let floorsAt = 0;
  function readFloors() {
    if (Date.now() - floorsAt > 12e4 && !document.hidden) {
      floorsAt = Date.now();
      fetch("https://meta.intra.42.fr/clusters.json", { credentials: "include", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15000) })
        .then((answer) => (answer.ok ? answer.json() : Promise.reject(answer.status)))
        .then((list) => {
          const count = {};
          for (const { host, end_at: end } of list) {
            const floor = !end && String(host).match(/^([a-z]+\d+)(?=[a-z])/i)?.[1];
            if (floor) count[floor] = (count[floor] ?? 0) + 1;
          }
          floors = Object.entries(count).filter(([, n]) => n > 0).sort(([a], [b]) => a.localeCompare(b));
          I42.refresh?.();
        })
        .catch(() => { floors ??= []; I42.refresh?.(); });
    }
    return floors;
  }
  const floorLink = (floor, className, content) => link("https://meta.intra.42.fr/clusters", className, content);

  // ---------- Contenu écrit par la personne (notes, tâches, minuteur) : gardé dans ce navigateur ----------
  const kept = { ready: false, data: {}, save() { chrome.storage.local.set({ boardNotes: this.data }); } };
  chrome.storage.local.get({ boardNotes: {} }, ({ boardNotes }) => { kept.data = boardNotes; kept.ready = true; I42.refresh?.(); });

  function noteArea(id) {
    const area = h("textarea", "v-note");
    area.placeholder = "Write something";
    area.setAttribute("aria-label", "Note");
    area.value = kept.data[id] ?? "";
    let timer;
    area.addEventListener("input", () => { kept.data[id] = area.value; clearTimeout(timer); timer = setTimeout(() => kept.save(), 400); });
    area.addEventListener("blur", () => { clearTimeout(timer); kept.save(); });
    return area;
  }
  const tasksOf = (id) => (Array.isArray(kept.data[id]) ? kept.data[id] : []);
  function setTasks(id, tasks) { kept.data[id] = tasks; kept.save(); I42.refresh?.(true); }
  function taskList(id, tasks) {
    if (!tasks.length) return empty("Nothing to do yet");
    return h("ul", "v-tasks", tasks.map((task) => {
      const box = h("input", "");
      box.type = "checkbox";
      box.checked = task.done;
      box.addEventListener("change", () => setTasks(id, tasksOf(id).map((t) => (t.at === task.at ? { ...t, done: box.checked } : t))));
      return h("li", task.done ? "done" : "", [h("label", "", [box, h("span", "", task.text)]), action("v-x", "×", () => setTasks(id, tasksOf(id).filter((t) => t.at !== task.at)), `Delete ${task.text}`)]);
    }));
  }
  function taskForm(id) {
    const input = h("input", "");
    Object.assign(input, { type: "text", placeholder: "Add a task", maxLength: 140 });
    input.setAttribute("aria-label", "New task");
    const form = h("form", "v-form", [input, action("", "Add", () => form.requestSubmit())]);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!input.value.trim()) return;
      I42.focusAfter = `[data-i42-card="${id}"] .v-form input`;
      setTasks(id, [...tasksOf(id), { text: input.value.trim(), done: false, at: Date.now() }]);
    });
    return form;
  }

  // ---------- Dates des compteurs ----------
  function readCountdown(options) {
    const at = options.date ? new Date(`${options.date}T00:00`).getTime() : NaN;
    if (Number.isNaN(at)) return null;
    const from = options.from || midnight();
    const left = Math.round((at - midnight()) / DAY);
    return { left, at, label: options.label || day(at, { day: "numeric", month: "long" }), part: at > from ? part(((midnight() - from) / (at - from)) * 100) : 100, small: left < 0 ? `day${left === -1 ? "" : "s"} ago` : `day${left === 1 ? "" : "s"} left` };
  }
  const askDate = () => empty("Choose a date in the settings of this card.");

  // ---------- Minuteur ----------
  function timerState(id, options) {
    const length = (Number(options.minutes) || 25) * 6e4;
    const saved = kept.data[id] ?? {};
    const left = Math.max(0, saved.end ? saved.end - Date.now() : saved.left ?? length);
    return { length, left, running: Boolean(saved.end) && left > 0 };
  }
  const digits = (ms) => `${String(Math.floor(Math.ceil(ms / 1000) / 60)).padStart(2, "0")}:${String(Math.ceil(ms / 1000) % 60).padStart(2, "0")}`;
  function timerButtons(id, options) {
    const state = timerState(id, options);
    const set = (value) => { if (value) kept.data[id] = value; else delete kept.data[id]; kept.save(); I42.refresh?.(true); };
    return h("div", "v-buttons", [
      action("main", state.running ? "Pause" : state.left ? "Start" : "Restart", () => { const now = timerState(id, options); set(now.running ? { left: now.left } : { end: Date.now() + (now.left || now.length) }); }),
      action("", "Reset", () => set(null)),
    ]);
  }

  // ---------- Vues ----------
  const radar = (skills) => {
    const list = skills.slice(0, 10);
    const top = Math.ceil(list[0][1]);
    const point = (i, r) => { const a = (i / list.length) * 2 * Math.PI - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const shape = (r) => list.map((_, i) => point(i, r).map((n) => n.toFixed(1)).join()).join(" ");
    return svg("svg", { class: "v-radar", viewBox: "-190 -122 380 244", role: "img", "aria-label": list.map(([name, level]) => `${name} ${level.toFixed(2)}`).join(", ") }, [
      ...[25, 50, 75, 100].map((r) => svg("polygon", { class: "grid", points: shape(r * 0.88) })),
      svg("polygon", { class: "area", points: list.map(([, level], i) => point(i, (level / top) * 88).map((n) => n.toFixed(1)).join()).join(" ") }),
      ...list.map(([name, level], i) => {
        const [x, y] = point(i, 101);
        const short = name.length > 19 ? name.split(/ & | /)[0] : name;
        const label = svg("text", { x: x.toFixed(1), y: (y + 3.5).toFixed(1), "text-anchor": Math.abs(x) < 12 ? "middle" : x > 0 ? "start" : "end" }, [short]);
        label.append(svg("title", {}, [`${name} ${level.toFixed(2)}`]));
        return label;
      }),
    ]);
  };

  const heat = (minutes) => Math.min(1, 0.12 + minutes / 720).toFixed(2);
  function dayCell(date, minutes, content = "") {
    const cell = h("span", minutes ? "on" : "", content);
    if (minutes) cell.style.setProperty("--p", heat(minutes));
    cell.title = `${day(date, { weekday: "long", day: "numeric", month: "short" })}: ${minutes ? I42.hours(minutes) : "no logtime"}`;
    return cell;
  }
  function columns(days, label) {
    const top = Math.max(60, ...days.map((d) => d.minutes));
    return h("div", "v-columns", days.map((d) => {
      const fill = h("i", d.minutes ? "on" : "");
      fill.style.height = `${d.minutes ? Math.max(4, (d.minutes / top) * 100) : 0}%`;
      const column = h("div", d.today ? "today" : "", [...(label === "week" ? [h("b", "", d.minutes ? I42.hours(d.minutes) : "")] : []), h("div", "", [fill]), h("span", "", label === "week" ? day(d.date, { weekday: "short" }) : d.date.getDate() % 5 === 0 || d.today ? String(d.date.getDate()) : "")]);
      column.title = `${day(d.date, { weekday: "long", day: "numeric", month: "short" })}: ${d.minutes ? I42.hours(d.minutes) : "no logtime"}`;
      return column;
    }));
  }

  let month = null; // mois affiché par l'agenda en style « Month »
  let picked = null;
  function monthView(events) {
    const first = month ?? new Date(events[0]?.at ?? Date.now()).setDate(1);
    const start = new Date(first);
    const count = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    const move = (n) => () => { month = new Date(start.getFullYear(), start.getMonth() + n, 1).getTime(); picked = null; I42.refresh(true); };
    const cells = Array.from({ length: count }, (_, i) => {
      const date = new Date(start.getFullYear(), start.getMonth(), i + 1);
      const mine = events.filter((e) => midnight(e.at) === date.getTime());
      const cell = mine.length ? action("", String(i + 1), () => { picked = date.getTime(); I42.refresh(true); }, `${day(date, { day: "numeric", month: "long" })}, ${plural(mine.length, "event")}`) : h("span", "", String(i + 1));
      if (mine.length) cell.style.setProperty("--c", mine[0].color);
      if (date.getTime() === midnight()) cell.classList.add("today");
      if (date.getTime() === picked) cell.classList.add("picked");
      if (i === 0) cell.style.gridColumnStart = ((date.getDay() + 6) % 7) + 1;
      return cell;
    });
    const inMonth = events.filter((e) => new Date(e.at).getMonth() === start.getMonth() && new Date(e.at).getFullYear() === start.getFullYear());
    const list = picked ? inMonth.filter((e) => midnight(e.at) === picked) : inMonth;
    return [h("div", "v-month", [
      h("div", "v-calendar", [
        h("div", "v-month-head", [action("", "‹", move(-1), "Previous month"), h("strong", "", day(first, { month: "long", year: "numeric" })), action("", "›", move(1), "Next month")]),
        h("div", "v-days", [..."MTWTFSS"].map((letter) => h("b", "", letter)).concat(cells)),
      ]),
      list.length ? h("div", "v-rows", list.map((e) => eventRow(e))) : empty("No events this month."),
    ])];
  }
  function eventRow(e) {
    const row = action("v-event", [h("i", ""), h("span", "v-when", day(e.at, { day: "numeric", month: "short" })), h("strong", "", e.title), h("span", "v-right", e.hour)], e.open);
    row.style.setProperty("--c", e.color);
    return row;
  }

  const milestoneName = (d) => (d.at < 0 ? "Common Core completed" : `Milestone ${d.steps[d.at].n}`);
  const dueText = (d) => (d.due === null || d.at < 0 ? "" : `${d.late ? "Was due" : "Due"} ${day(d.due, { weekday: "long", day: "numeric", month: "long" })}`);
  const daysText = (d) => (d.late ? `day${d.left === -1 ? "" : "s"} late` : `day${d.left === 1 ? "" : "s"} left`);
  const dots = (d) => h("div", "v-dots", d.steps.map((s) => { const dot = h("i", s.done ? "done" : s.current ? "current" : ""); dot.title = `Milestone ${s.n}`; return dot; }));

  const friendLink = (f, className, content) => { const node = link(`/users/${encodeURIComponent(f.login)}`, className, content); if (f.online) node.classList.add("online"); return node; };
  const seatLink = (f) => { const node = link(`https://meta.intra.42.fr/clusters#${encodeURIComponent(f.host)}`, "v-seat", f.host); node.title = "Show on the map"; return node; };
  const noFriends = () => empty("Open someone's profile and click “Add friend” to see them here.");
  const online = (list) => `${list.filter((f) => f.online).length} online`;

  const xp = (d) => { const base = Math.floor(d.level + 1e-6); const now = I42.levelToXp(d.level); const next = I42.levelToXp(base + 1); return { base, now, next, left: Math.round((next - now) / 100) * 100 }; };
  const n = (value) => Math.round(value).toLocaleString("en-US");

  const HOME = ["home"];
  const BOTH = ["home", "profile"];
  const block = (name) => () => $(`[data-i42-block="${name}"]`);
  const column = (test) => () => $$(".container-fullsize > .col-lg-6").find((node) => $(test, node)) ?? null;
  const titled = (name) => () => $$(".container-fullsize > .col-lg-6").find((node) => text($(".profile-title", node)).startsWith(name)) ?? null;
  const either = (name, test) => (page) => (page === "home" ? block(name)() : column(test)());

  // min : largeur (sur 24) et hauteur (en rangées de 10 px) au-dessous desquelles la carte n'est plus lisible.
  // sample : exemple montré dans l'aperçu des styles quand la carte est vide chez la personne.
  // Dans « styles », la première entrée est celle affichée par défaut.
  I42.CARDS = {
    banner: {
      name: "Banner", pages: BOTH, min: [10, 7], own: true, wide: true, plain: true,
      find: () => $(".container-item.profile-item"),
      mount: (root) => $(".profile-banner", root),
      read: readBanner,
      styles: {
        classic: { name: "Classic", tall: 27, min: [16, 19] },
        cover: { name: "Cover", tall: 26, draw: (d) => { const p = bannerParts(d); return [h("div", "v-top", [p.coalition, p.actions]), h("div", "v-bottom", [h("div", "", [p.name, p.title]), p.stats, p.place]), p.level]; } },
        center: { name: "Centered", tall: 44, draw: (d) => { const p = bannerParts(d); return [p.actions, p.photo, p.name, h("div", "v-line", [p.title, p.coalition]), p.stats, p.place, p.level, p.contact]; } },
        poster: { name: "Poster", tall: 28, draw: (d) => { const p = bannerParts(d); return [p.photo, h("div", "v-side", [h("div", "v-top", [h("div", "", [p.name, h("div", "v-line", [p.title, p.coalition])]), p.actions]), p.stats, h("div", "v-line", [p.place, p.contact]), p.level])]; } },
        slim: { name: "Slim bar", tall: 12, draw: (d) => { const p = bannerParts(d); return [h("div", "v-row", [p.photo, h("div", "", [p.name, p.title]), p.stats, p.coalition, p.place, p.actions]), p.level]; } },
      },
      fields: [
        { key: "photo", label: "Background", type: "choice", options: [["", "Photo"], ["color", "Colour"], ["plain", "Plain"]] },
        { key: "dim", label: "Darken the photo", type: "range", min: 0, max: 90, base: 68, unit: "%", when: (o) => !o.photo },
        { key: "blur", label: "Blur the photo", type: "range", min: 0, max: 20, base: 0, unit: "px", when: (o) => !o.photo },
        { key: "position", label: "Photo position", type: "choice", options: [["top", "Top"], ["", "Middle"], ["bottom", "Bottom"]], when: (o) => !o.photo },
        { key: "hide", label: "Show", type: "parts", options: [["photo", "Profile picture"], ["title", "Login and title"], ["coalition", "Coalition"], ["wallet", "Wallet"], ["points", "Evaluation points"], ["cursus", "Cursus"], ["grade", "Grade"], ["place", "Seat"], ["level", "Level"], ["contact", "Contact details"], ["actions", "Shortcuts"]] },
      ],
    },

    milestone: {
      name: "Milestones", pages: BOTH, min: [5, 12], own: true, wide: true, setting: "track",
      find: () => $(".i42-track"),
      read: () => I42.track(),
      styles: {
        classic: { name: "Timeline", tall: 21, min: [10, 14] },
        path: { name: "Path", tall: 20, draw: (d) => [
          h("div", "v-head", [h("strong", "", milestoneName(d)), h("span", "", d.at < 0 || d.left === null ? "" : `${Math.abs(d.left)} ${daysText(d)}`)]),
          h("div", "v-path", d.steps.map((s) => { const step = h("div", s.done ? "done" : s.current ? "current" : "", [h("i", "", s.done ? "✓" : s.n), h("span", "", `M${s.n}`)]); step.title = `Milestone ${s.n}: ${s.done ? "validated" : s.current ? "in progress" : "to do"}`; return step; })),
          h("p", "v-foot", [h("span", "", dueText(d)), h("span", "", d.eta ? `Common Core ETA ${day(d.eta, { day: "numeric", month: "short", year: "numeric" })}` : "")]),
        ] },
        list: { name: "Checklist", tall: 40, draw: (d) => [head("Milestones", `${d.done} of ${d.steps.length}`), h("ol", "v-steps", d.steps.map((s) => h("li", s.done ? "done" : s.current ? "current" : "", [h("i", "", s.done ? "✓" : s.n), h("strong", "", `Milestone ${s.n}`), h("span", "", s.done ? "Validated" : s.current ? (d.left === null ? "In progress" : `${Math.abs(d.left)} ${daysText(d)}`) : "To do")])))] },
        dial: { name: "Dial", tall: 30, draw: (d) => [h("div", "v-center", [ring(d.part, d.at < 0 ? `${d.done}` : d.left === null ? `M${d.steps[d.at].n}` : String(Math.abs(d.left)), d.at < 0 ? "validated" : d.left === null ? "" : daysText(d), d.late ? "late" : ""), h("strong", "v-title", milestoneName(d)), h("p", "v-sub", dueText(d)), dots(d)])] },
        days: { name: "Days left", tall: 14, draw: (d) => [h("div", "v-center", [h("div", d.late ? "v-big late" : "v-big", d.at < 0 ? "Done" : d.left === null ? "–" : String(Math.abs(d.left))), h("p", "v-sub", d.at < 0 ? "Common Core" : d.left === null ? "No deadline" : daysText(d))])] },
        count: { name: "Countdown", tall: 15, draw: (d) => [h("div", "v-count", [h("div", d.late ? "v-big late" : "v-big", d.at < 0 ? "Done" : d.left === null ? `M${d.steps[d.at].n}` : String(Math.abs(d.left))), h("div", "", [h("strong", "v-title", d.at < 0 || d.left === null ? milestoneName(d) : `${daysText(d)} for M${d.steps[d.at].n}`), h("p", "v-sub", dueText(d))])]), bar(d.part)] },
      },
    },

    agenda: {
      name: "Agenda", pages: HOME, min: [6, 14],
      find: block("agenda"), mount: (root) => $(".boxed", root),
      read: readAgenda, key: (d) => [d.map((e) => [e.at, e.title, e.place]), month, picked],
      styles: {
        classic: { name: "Dates" },
        line: { name: "Timeline", draw: (d) => (d.length ? byDay(d).map(([at, list]) => h("div", "v-day", [h("strong", "", dayTitle(at)), ...list.map((e) => { const row = action("v-point", [h("span", "v-when", e.hour), h("div", "", [h("strong", "", e.title), h("span", "", [e.length, e.place].filter(Boolean).join(", "))])], e.open); row.style.setProperty("--c", e.color); return row; })])) : [empty("No events.")]) },
        rows: { name: "Compact", draw: (d) => (d.length ? [h("div", "v-rows", d.map(eventRow))] : [empty("No events.")]) },
        month: { name: "Month", draw: monthView },
      },
    },

    evals: {
      name: "Evaluations", pages: HOME, min: [6, 9], grow: true,
      find: block("evals"), mount: (root) => $(".boxed", root),
      sample: () => [["You will evaluate mleroy on ft_printf", 0.6], ["You will be evaluated on Agent Smith", 26], ["You will evaluate tnguyen on Libft", 50]].map(([line, hours]) => ({ at: Math.round((Date.now() + hours * 36e5) / 9e5) * 9e5, body: h("div", "", line), text: line, actions: [] })),
      read: readEvals, key: (d) => [d.map((e) => [e.at, e.text]), Math.floor(Date.now() / 6e4)],
      styles: {
        classic: { name: "List" },
        next: { name: "Next up", draw: (d) => (d.length ? [h("div", "v-next", [h("div", "v-big", d[0].at ? whenText(d[0].at) : "Next"), evalBody(d[0]), h("p", "v-sub", d[0].at ? `${dayTitle(d[0].at)} at ${clock(d[0].at)}` : "")]), ...(d.length > 1 ? [h("div", "v-more", d.slice(1).map((e) => h("div", "", [h("span", "v-when", e.at ? `${day(e.at, { weekday: "short" })} ${clock(e.at)}` : ""), evalBody(e)])))] : [])] : [h("div", "v-next none", [h("div", "v-big", "Free"), h("p", "v-sub", "No evaluation scheduled")])]) },
        tiles: { name: "Tiles", draw: (d) => (d.length ? [h("div", "v-tiles", d.map((e) => h("div", "", [h("strong", "", e.at ? clock(e.at) : "Soon"), h("span", "", e.at ? dayTitle(e.at) : ""), evalBody(e)])))] : [empty("No evaluation scheduled")]) },
        line: { name: "Timeline", draw: (d) => (d.length ? byDay(d).map(([at, list]) => h("div", "v-day", [h("strong", "", at ? dayTitle(at) : "To plan"), ...list.map((e) => h("div", "v-point", [h("span", "v-when", e.at ? clock(e.at) : ""), evalBody(e)]))])) : [empty("No evaluation scheduled")]) },
      },
    },

    projects: {
      name: "Projects", pages: BOTH, min: [6, 9], grow: true,
      find: (page) => (page === "home" ? block("projects")() : titled("Projects")()), mount: (root) => $(".boxed", root),
      read: readProjects,
      styles: {
        classic: { name: "List" },
        tiles: { name: "Tiles", draw: (d) => (d.length ? [h("div", "v-tiles", d.map((p) => link(p.href, "", [h("i", "", p.name.split(/[\s_-]+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()), h("strong", "", p.name), h("span", "", p.status || "In progress")])))] : [empty("No project in progress.")]) },
        focus: { name: "Focus", draw: (d) => (d.length ? [h("div", "v-focus", [h("span", "", "Working on"), link(d[0].href, "v-big", d[0].name), link(d[0].href, "v-button", "Open project")]), ...(d.length > 1 ? [h("div", "v-chips", d.slice(1).map((p) => link(p.href, "", p.name)))] : [])] : [empty("No project in progress.")]) },
        chips: { name: "Tags", draw: (d) => (d.length ? [h("div", "v-chips", d.map((p) => link(p.href, "", p.name)))] : [empty("No project in progress.")]) },
      },
    },

    friends: {
      name: "Friends", pages: HOME, min: [4, 9], own: true, setting: "friendsCard",
      fields: [{ key: "side", label: "Corner", type: "choice", options: [["", "Right"], ["left", "Left"]], when: (o, style) => style === "corner" }],
      find: () => $(".i42-friends"),
      sample: () => [["mleroy", "k2r3p10", "3 h 14"], ["tnguyen", "k1r1p2", "12 min"], ["sbenali", "", ""], ["jdupont", "", ""]].map(([login, host, since], i) => ({ login, photo: "", online: Boolean(host), host, since, text: `Offline for ${i} h` })),
      read: () => I42.friends?.() ?? null,
      styles: {
        classic: { name: "List" },
        faces: { name: "Faces", draw: (d) => [head("Friends", online(d)), d.length ? h("div", "v-faces", d.map((f) => friendLink(f, "", [image(f.photo, "", f.login), h("strong", "", f.login), h("span", "", f.online ? f.since : f.text.replace(/^Offline(, here)? ?/, "") || "Offline")]))) : noFriends()] },
        seats: { name: "Seats", draw: (d) => { const here = d.filter((f) => f.online); const away = d.filter((f) => !f.online); return [head("Friends", online(d)), ...(d.length ? [here.length ? h("div", "v-seats", here.map((f) => h("div", "", [seatLink(f), friendLink(f, "", f.login), h("span", "", f.since)]))) : empty("Nobody is connected right now."), ...(away.length ? [h("div", "v-chips quiet", away.map((f) => { const chip = friendLink(f, "", f.login); chip.title = f.text; return chip; }))] : [])] : [noFriends()])]; } },
        rows: { name: "Compact", draw: (d) => [head("Friends", online(d)), d.length ? h("div", "v-rows", d.map((f) => friendLink(f, "v-friend", [h("i", ""), h("strong", "", f.login), h("span", "v-right", f.online ? `${f.host} ${f.since}` : f.text.replace(/^Offline(, here)? ?/, "") || "Offline")]))) : noFriends()] },
        corner: { name: "In the corner", floats: true, draw: (d) => {
          const list = h("div", "v-dock-list", d.length ? d.map((f) => friendLink(f, "v-friend", [image(f.photo, "", f.login), h("strong", "", f.login), h("span", "v-right", f.online ? `${f.host} ${f.since}` : f.text)])) : [noFriends()]);
          list.hidden = !I42.dockOpen;
          const faces = d.filter((f) => f.online).slice(0, 5).map((f) => image(f.photo, "", f.login));
          const button = action("v-dock", [...faces, h("span", "", `${d.filter((f) => f.online).length} online`)], () => { I42.dockOpen = !I42.dockOpen; list.hidden = !I42.dockOpen; button.setAttribute("aria-expanded", String(I42.dockOpen)); });
          button.setAttribute("aria-expanded", String(Boolean(I42.dockOpen)));
          return [list, button];
        } },
      },
    },

    logtime: {
      name: "Logtime", pages: BOTH, min: [7, 16], own: true, wide: true, setting: "calendar",
      find: either("logtime", "#user-locations, .i42-logtime"), mount: (root) => $(".boxed", root),
      read: () => I42.logtime,
      styles: {
        classic: { name: "Calendar", tall: 32 },
        bars: { name: "Daily bars", tall: 26, draw: (d) => { const days = Array.from({ length: 30 }, (_, i) => { const date = new Date(midnight()); date.setDate(date.getDate() - 29 + i); return { date, minutes: d[I42.dayKey(date)] ?? 0, today: i === 29 }; }); return [head("Logtime", `${I42.hours(total(days))} in 30 days`), columns(days, "month")]; } },
        mosaic: { name: "Mosaic", tall: 24, draw: (d) => {
          const today = new Date(midnight());
          const start = new Date(today.getFullYear(), today.getMonth() - 3, 1);
          start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
          const cells = [];
          for (const date = new Date(start); date <= today; date.setDate(date.getDate() + 1)) cells.push(dayCell(new Date(date), d[I42.dayKey(date)] ?? 0));
          return [head("Logtime", `${I42.hours(Object.values(d).reduce((a, b) => a + b, 0))} in 4 months`), h("div", "v-mosaic", cells)];
        } },
        week: { name: "This week", tall: 26, draw: (d) => { const now = weekOf(d); return [head("This week", I42.hours(total(now))), columns(now, "week"), h("p", "v-foot", `${I42.hours(total(weekOf(d, 1)))} last week`)]; } },
      },
    },

    wins: {
      name: "Last achievements", pages: HOME, min: [5, 10],
      find: block("wins"), mount: (root) => $(".boxed", root),
      read: readWins, key: (d) => d.map((w) => w.title),
      styles: {
        classic: { name: "List" },
        badges: { name: "Badges", draw: (d) => [h("div", "v-badges", d.map((w) => { const item = h("div", "", [badge(w), h("strong", "", w.title)]); item.title = w.text; return item; }))] },
        hero: { name: "Showcase", draw: (d) => [h("div", "v-hero", [badge(d[0]), h("div", "", [h("strong", "v-title", d[0].title), h("p", "v-sub", d[0].text)])]), ...(d.length > 1 ? [h("div", "v-rows", d.slice(1).map((w) => h("div", "v-friend", [badge(w), h("strong", "", w.title)])))] : [])] },
        rows: { name: "Compact", draw: (d) => [h("div", "v-rows", d.map((w) => h("div", "v-text", [h("strong", "", w.title), h("span", "", w.text)])))] },
      },
    },

    skills: {
      name: "Skills", pages: BOTH, min: [6, 14], setting: "skills",
      find: either("skills", "#skill-chart"), mount: (root) => $(".boxed", root),
      read: () => I42.skills,
      styles: {
        classic: { name: "Bars" },
        radar: { name: "Radar", draw: (d) => (d.length > 2 ? [radar(d)] : [empty("Three skills are needed to draw the radar.")]) },
        blocks: { name: "Blocks", draw: (d) => { const top = Math.ceil(d[0][1]); return [h("div", "v-blocks", d.map(([name, level]) => h("div", "", [h("span", "", name), h("div", "", Array.from({ length: top }, (_, i) => { const fill = h("i", ""); fill.style.setProperty("--p", `${part((level - i) * 100)}%`); return fill; })), h("b", "", level.toFixed(1))])))]; } },
        top: { name: "Top 3", draw: (d) => [h("div", "v-top3", d.slice(0, 3).map(([name, level]) => h("div", "", [h("strong", "", level.toFixed(2)), h("span", "", name), bar((level / d[0][1]) * 100)]))), h("div", "v-pairs", d.slice(3).map(([name, level]) => h("div", "", [h("span", "", name), h("b", "", level.toFixed(2))])))] },
      },
    },

    expertises: {
      name: "Expertises", pages: HOME, min: [5, 8],
      find: block("expertises"), mount: (root) => $(".boxed", root),
      sample: () => ({ list: [["Python", 4], ["Docker", 3], ["Design", 5]].map(([name, stars]) => ({ name, stars, href: "" })) }),
      read: readExpertises, key: (d) => d.list,
      styles: (() => {
        const none = (d) => [h("div", "v-none", [h("p", "", "No expertise yet"), ...(d.add ? [(() => { const copy = proxy(d.add); copy.className = "v-button"; copy.textContent = "Add one"; return copy; })()] : [])])];
        const stars = (e) => h("span", "v-stars", "★".repeat(e.stars) + "☆".repeat(Math.max(0, 5 - e.stars)));
        return {
          classic: { name: "List" },
          chips: { name: "Tags", draw: (d) => (d.list.length ? [h("div", "v-chips", d.list.map((e) => (e.href ? link(e.href, "", e.name) : h("span", "", e.name))))] : none(d)) },
          rows: { name: "Stars", draw: (d) => (d.list.length ? [h("div", "v-rows", d.list.map((e) => h("div", "v-friend", [h("strong", "", e.name), stars(e)])))] : none(d)) },
          tiles: { name: "Tiles", draw: (d) => (d.list.length ? [h("div", "v-tiles", d.list.map((e) => h("div", "", [h("strong", "", e.name), stars(e)])))] : none(d)) },
        };
      })(),
    },

    marks: {
      name: "Marks", pages: ["profile"], min: [7, 14],
      find: column("#marks"), mount: (root) => $("#marks", root),
      read: readMarks,
      styles: {
        classic: { name: "List" },
        tiles: { name: "Tiles", draw: (d) => [markTiles(d)] },
        bars: { name: "Chart", draw: (d) => [h("div", "v-chart", d.filter((p) => p.mark !== null).map((p) => markLink(p, moodOf(p), [h("span", "", [p.name, h("small", "", noteOf(p))]), bar((p.mark / 125) * 100), markNode(p)])))] },
        rows: { name: "Two columns", draw: (d) => [h("div", "v-pairs links", d.map((p) => markLink(p, moodOf(p), [h("span", "", [p.name, h("small", "", noteOf(p))]), markNode(p)])))] },
      },
    },
  };

  // ---------- Nouvelles cartes ----------
  // size : taille à l'ajout. tick : redessinée chaque seconde (sans reconstruire la carte).
  I42.WIDGETS = {
    clock: {
      name: "Clock", hint: "The time, at a glance", min: [4, 9], size: [6, 19],
      read: () => midnight(),
      styles: {
        digital: { name: "Digital", draw: () => [h("div", "v-center", [h("div", "v-big", "00:00"), h("p", "v-sub", day(Date.now(), { weekday: "long", day: "numeric", month: "long" }))])] },
        analog: { name: "Analog", draw: () => [svg("svg", { class: "v-clock", viewBox: "-50 -50 100 100", role: "img", "aria-label": "Clock" }, [svg("circle", { r: 47 }), ...Array.from({ length: 12 }, (_, i) => svg("line", { y1: -42, y2: i % 3 ? -39 : -35, transform: `rotate(${i * 30})` })), svg("line", { class: "hour", y1: 4, y2: -23 }), svg("line", { class: "minute", y1: 4, y2: -35 }), svg("line", { class: "second", y1: 7, y2: -37 }), svg("circle", { class: "dot", r: 2.2 })])] },
        page: { name: "Day page", draw: () => [h("div", "v-page", [h("span", "", day(Date.now(), { weekday: "long" })), h("strong", "", String(new Date().getDate())), h("span", "", day(Date.now(), { month: "long" })), h("b", "", "00:00")])] },
      },
      tick(view) {
        const now = new Date();
        const node = $(".v-big, .v-page b", view);
        if (node) node.firstChild.data = clock(now);
        const [hh, mm, ss] = [now.getHours(), now.getMinutes(), now.getSeconds()];
        for (const [name, turn] of [["hour", hh * 30 + mm / 2], ["minute", mm * 6 + ss / 10], ["second", ss * 6]]) $(`.${name}`, view)?.setAttribute("transform", `rotate(${turn})`);
      },
    },
    countdown: {
      name: "Countdown", hint: "Days left before a date you choose", min: [4, 9], size: [6, 20],
      sample: () => ({ left: 42, at: Date.now() + 42 * DAY, label: "Holidays", part: 58, small: "days left" }),
      fields: [{ key: "label", label: "Name", type: "text", placeholder: "End of the Common Core" }, { key: "date", label: "Date", type: "date" }],
      read: (o) => readCountdown(o) ?? { none: true },
      styles: {
        number: { name: "Number", draw: (d) => (d.none ? [askDate()] : [h("div", "v-center", [h("div", "v-big", String(Math.abs(d.left))), h("p", "v-sub", d.small), h("strong", "v-title", d.label)])]) },
        ring: { name: "Ring", draw: (d) => (d.none ? [askDate()] : [h("div", "v-center", [ring(d.part, String(Math.abs(d.left)), d.small), h("strong", "v-title", d.label)])]) },
        bar: { name: "Bar", draw: (d) => (d.none ? [askDate()] : [head(d.label, `${Math.abs(d.left)} ${d.small}`), bar(d.part), h("p", "v-foot", day(d.at, { weekday: "long", day: "numeric", month: "long", year: "numeric" }))]) },
      },
    },
    notes: {
      name: "Notes", hint: "A place to write things down", min: [5, 9], size: [8, 22],
      read: () => kept.ready,
      styles: {
        plain: { name: "Plain", draw: (d, o, id) => [head(o.label || "Notes"), noteArea(id)] },
        paper: { name: "Sticky note", draw: (d, o, id) => [noteArea(id)] },
        lined: { name: "Notebook", draw: (d, o, id) => [head(o.label || "Notes"), noteArea(id)] },
      },
      fields: [{ key: "label", label: "Name", type: "text", placeholder: "Notes" }],
    },
    todo: {
      name: "To-do", hint: "Your tasks, checked off one by one", min: [5, 12], size: [7, 26],
      sample: () => [["Finish the parser", true], ["Book an evaluation", false], ["Read the subject", false]].map(([line, done], i) => ({ text: line, done, at: i })),
      read: (o, id) => tasksOf(id),
      fields: [{ key: "label", label: "Name", type: "text", placeholder: "To-do" }],
      styles: {
        list: { name: "List", draw: (d, o, id) => [head(o.label || "To-do", d.length ? `${d.filter((t) => t.done).length} of ${d.length}` : ""), taskList(id, d), taskForm(id)] },
        progress: { name: "Progress", draw: (d, o, id) => [h("div", "v-duo", [ring(d.length ? (d.filter((t) => t.done).length / d.length) * 100 : 0, `${d.filter((t) => t.done).length}/${d.length}`, "done", "small"), taskList(id, d)]), taskForm(id)] },
        next: { name: "One at a time", draw: (d, o, id) => { const next = d.find((t) => !t.done); return [h("div", "v-focus", [h("span", "", d.length ? `${d.filter((t) => !t.done).length} left` : "Nothing to do"), h("strong", "v-big", next?.text ?? "All done"), ...(next ? [action("v-button", "Mark as done", () => setTasks(id, tasksOf(id).map((t) => (t.at === next.at ? { ...t, done: true } : t))))] : [])]), taskForm(id)]; } },
      },
    },
    about: {
      name: "About me", hint: "A few words, shown to others if you share your profile", grow: true, min: [5, 7], size: [8, 16],
      sample: () => "Hello! I like graphics and compilers. Ask me about Fly-in.",
      read: (o) => o.text || "Write a few words about you in the settings of this card.",
      fields: [{ key: "label", label: "Title", type: "text", placeholder: "About me" }, { key: "text", label: "Text", type: "area", max: 600, placeholder: "Write a few words" }],
      styles: {
        text: { name: "Text", draw: (d, o) => [head(o.label || "About me"), h("p", "v-about", d)] },
        quote: { name: "Large", draw: (d) => [h("p", "v-about big", d)] },
        center: { name: "Centred", draw: (d, o) => [h("div", "v-center", [h("strong", "v-title", o.label || "About me"), h("p", "v-about", d)])] },
      },
    },
    links: {
      name: "Shortcuts", hint: "The pages you open every day", grow: true, min: [5, 8], size: [8, 16],
      fields: [{ key: "links", label: "Shortcuts", type: "links" }],
      read: (o) => (o.links ?? [["Projects", "https://projects.intra.42.fr"], ["Slots", "https://profile.intra.42.fr/slots"], ["Clusters", "https://meta.intra.42.fr/clusters"], ["GitHub", "https://github.com"]]).filter(([, url]) => /^https?:\/\//i.test(url)),
      styles: {
        tiles: { name: "Tiles", draw: (d) => [d.length ? h("div", "v-tiles links", d.map(([name, url]) => link(url, "", [h("i", "", name.slice(0, 1).toUpperCase()), h("strong", "", name)]))) : empty("Add shortcuts in the settings of this card.")] },
        list: { name: "List", draw: (d) => [head("Shortcuts"), d.length ? h("div", "v-rows", d.map(([name, url]) => link(url, "v-friend", [h("strong", "", name), h("span", "v-right", new URL(url).hostname.replace(/^www\./, ""))]))) : empty("Add shortcuts in the settings of this card.")] },
        chips: { name: "Tags", draw: (d) => [d.length ? h("div", "v-chips", d.map(([name, url]) => link(url, "", name))) : empty("Add shortcuts in the settings of this card.")] },
      },
    },
    floors: {
      name: "Clusters", hint: "How many people are in each cluster", min: [5, 9], size: [7, 18],
      sample: () => [["k0", 14], ["k1", 38], ["k2", 27]],
      read: () => readFloors() ?? { wait: true },
      styles: (() => {
        const guard = (draw) => (d) => (d.wait ? [head("Clusters"), empty("Checking")] : d.length ? draw(d) : [head("Clusters"), empty("Nobody is connected right now.")]);
        const all = (d) => `${d.reduce((sum, [, count]) => sum + count, 0)} connected`;
        const top = (d) => Math.max(...d.map(([, count]) => count));
        return {
          bars: { name: "Bars", draw: guard((d) => [head("Clusters", all(d)), h("div", "v-chart", d.map(([floor, count]) => floorLink(floor, "", [h("span", "", floor), bar((count / top(d)) * 100), h("b", "", String(count))])))]) },
          rings: { name: "Rings", draw: guard((d) => { const sum = d.reduce((a, [, count]) => a + count, 0); return [head("Clusters", all(d)), h("div", "v-rings", d.map(([floor, count]) => floorLink(floor, "", [ring((count / sum) * 100, String(count), floor, "small")])))]; }) },
          numbers: { name: "Numbers", draw: guard((d) => [head("Clusters", all(d)), h("div", "v-numbers", d.map(([floor, count]) => floorLink(floor, "", [h("strong", "", String(count)), h("span", "", floor)])))]) },
        };
      })(),
    },
    goal: {
      name: "Weekly goal", hint: "Your hours this week, against your own goal", min: [5, 9], size: [7, 20],
      fields: [{ key: "hours", label: "Hours per week", type: "number", min: 1, max: 100, base: 35 }],
      read: (o) => { const stats = logtimeOfMe(); if (!stats) return { wait: true }; const days = weekOf(stats); const goal = (Number(o.hours) || 35) * 60; return { days, sum: total(days), goal, left: Math.max(0, goal - total(days)) }; },
      styles: (() => {
        const guard = (draw) => (d) => (d.wait ? [head("Weekly goal"), empty("Checking")] : draw(d));
        const left = (d) => (d.left ? `${I42.hours(d.left)} to go` : "Goal reached");
        return {
          ring: { name: "Ring", draw: guard((d) => [h("div", "v-center", [ring((d.sum / d.goal) * 100, I42.hours(d.sum), `of ${d.goal / 60} h`), h("p", "v-sub", left(d))])]) },
          bar: { name: "Bar", draw: guard((d) => [head("Weekly goal", `${I42.hours(d.sum)} of ${d.goal / 60} h`), bar((d.sum / d.goal) * 100), h("p", "v-foot", left(d))]) },
          days: { name: "Day by day", draw: guard((d) => [head("Weekly goal", left(d)), columns(d.days, "week")]) },
        };
      })(),
    },
    level: {
      name: "Level", hint: "Your level and the XP to the next one", min: [4, 9], size: [6, 20],
      read: () => { const d = readBanner(); return d?.level ? { level: d.level, left: d.left } : null; },
      styles: {
        ring: { name: "Ring", draw: (d) => [h("div", "v-center", [ring((d.level % 1) * 100, d.level.toFixed(2), "level"), h("p", "v-sub", d.left)])] },
        number: { name: "Number", draw: (d) => [h("div", "v-center", [h("div", "v-big", d.level.toFixed(2)), h("p", "v-sub", d.left), bar((d.level % 1) * 100)])] },
        road: { name: "Road", draw: (d) => { const x = xp(d); return [head(`Level ${d.level.toFixed(2)}`, `${n(x.now)} XP`), h("div", "v-road", [h("b", "", String(x.base)), bar((d.level % 1) * 100), h("b", "", String(x.base + 1))]), h("p", "v-foot", d.left)]; } },
      },
    },
    stats: {
      name: "Key figures", hint: "Wallet, evaluation points, grade", grow: true, min: [5, 7], size: [8, 12],
      read: () => { const d = readBanner(); return d && [...d.stats.map((s) => [s.label, s.value]), ...(d.coalition?.score ? [["Coalition score", n(d.coalition.score)]] : [])]; },
      styles: {
        row: { name: "Row", draw: (d) => [h("div", "v-numbers left", d.map(([label, value]) => h("div", "", [h("span", "", label), h("strong", "", value)])))] },
        list: { name: "List", draw: (d) => [h("div", "v-pairs one", d.map(([label, value]) => h("div", "", [h("span", "", label), h("b", "", value)])))] },
        tiles: { name: "Tiles", draw: (d) => [h("div", "v-tiles", d.map(([label, value]) => h("div", "", [h("strong", "", value), h("span", "", label)])))] },
      },
    },
    next: {
      name: "Next event", hint: "The next exam or event of your agenda", pages: HOME, min: [5, 9], size: [8, 16],
      fields: [{ key: "exam", label: "Exams only", type: "check" }],
      read: (o) => { const root = I42.CARDS.agenda.find(); const list = root && readAgenda(root); if (!list) return null; return list.find((e) => e.at > Date.now() - 36e5 && (!o.exam || e.exam)) ?? { none: true }; },
      key: (d) => [d.at, d.title, d.place, Math.floor(Date.now() / 6e4)],
      styles: (() => {
        const guard = (draw) => (d) => (d.none ? [empty("Nothing planned.")] : draw(d));
        const color = (node, d) => { node.style.setProperty("--c", d.color); return node; };
        return {
          ticket: { name: "Ticket", draw: guard((d) => [color(action("v-ticket", [h("div", "", [h("span", "", day(d.at, { weekday: "short" })), h("strong", "", String(new Date(d.at).getDate())), h("span", "", day(d.at, { month: "short" }))]), h("div", "", [h("strong", "", d.title), h("span", "", [d.hour, d.place].filter(Boolean).join(", "))])], d.open), d)]) },
          countdown: { name: "Countdown", draw: guard((d) => [h("div", "v-center", [h("div", "v-big", whenText(d.at)), action("v-plain", d.title, d.open), h("p", "v-sub", [d.hour, d.place].filter(Boolean).join(", "))])]) },
          line: { name: "One line", draw: guard((d) => [color(action("v-event big", [h("i", ""), h("strong", "", d.title), h("span", "v-right", whenText(d.at))], d.open), d)]) },
        };
      })(),
    },
    timer: {
      name: "Focus timer", hint: "Work without checking the time", min: [5, 12], size: [6, 24],
      fields: [{ key: "minutes", label: "Minutes", type: "number", min: 1, max: 180, base: 25 }],
      read: (o, id) => { const s = timerState(id, o); return { running: s.running, over: !s.left, length: s.length }; },
      styles: {
        ring: { name: "Ring", draw: (d, o, id) => [h("div", "v-center", [ring(100, "00:00", ""), timerButtons(id, o)])] },
        digits: { name: "Digits", draw: (d, o, id) => [h("div", "v-center", [h("div", "v-big", "00:00"), timerButtons(id, o)])] },
        bar: { name: "Bar", draw: (d, o, id) => [h("div", "v-head", [h("strong", "", "Focus"), h("span", "v-time", "00:00")]), bar(100), timerButtons(id, o)] },
      },
      tick(view, o, id) {
        const s = timerState(id, o);
        const node = $(".v-ring strong, .v-big, .v-time", view);
        if (node && node.firstChild.data !== digits(s.left)) node.firstChild.data = digits(s.left);
        const done = s.left / s.length;
        $(".v-ring .on", view)?.setAttribute("stroke-dasharray", `${done * 2 * Math.PI * 44} ${2 * Math.PI * 44}`);
        const fill = $(".v-bar i", view);
        if (fill) fill.style.width = `${done * 100}%`;
        if (!s.left && $(".v-buttons .main", view)?.textContent === "Pause") I42.refresh(true);
      },
    },
    done: {
      name: "Finished projects", hint: "Your projects, with their marks and stars", min: [5, 12], size: [8, 34],
      sample: () => [["Agent Smith", 91, 0, 1], ["Inception", 125, 2, 170], ["Fly-in", 125, 3, 250], ["A-Maze-ing", 125, 2, 260], ["Born2beroot", 115, 0, 380], ["Libft", 125, 3, 410]].map(([name, mark, stars, days]) => ({ id: "", name, href: "#", mark, stars, tries: name === "Libft" ? ["0", "125"] : [String(mark)], good: true, at: Date.now() - days * DAY, ago: "" })),
      fields: [
        { key: "order", label: "Order", type: "choice", options: [["", "Newest"], ["mark", "Best mark"], ["name", "Name"]], when: (o, style) => style !== "months" },
        { key: "tries", label: "Show the number of tries", type: "on" },
        { key: "pool", label: "Include the Piscine", type: "check" },
        { key: "failed", label: "Include failed projects", type: "check" },
      ],
      read: doneProjects,
      styles: (() => {
        const guard = (draw) => (d, o) => (d.wait ? [head("Finished projects"), empty("Checking")] : d.length ? draw(d, o) : [head("Finished projects"), empty("No finished project yet.")]);
        const count = (d) => String(d.length);
        const row = (p, o, date = true) => {
          const note = [date ? whenDone(p) : p.at ? day(p.at, { day: "numeric", month: "short" }) : "", o.tries === false ? "" : triesText(p)].filter(Boolean).join(", ");
          return markLink(p, `v-done ${moodOf(p)}`, [h("strong", "", p.name), note && h("span", "", note), markNode(p)]);
        };
        return {
          list: { name: "List", draw: guard((d, o) => [head("Finished projects", count(d)), h("div", "v-rows", d.map((p) => row(p, o)))]) },
          tiles: { name: "Tiles", draw: guard((d, o) => [head("Finished projects", count(d)), markTiles(o.tries === false ? d.map((p) => ({ ...p, tries: null })) : d)]) },
          months: { name: "By month", draw: guard((d, o) => {
            const groups = new Map();
            for (const p of [...d].sort((a, b) => b.at - a.at)) { const key = p.at ? day(p.at, { month: "long", year: "numeric" }) : "Earlier"; groups.set(key, [...(groups.get(key) ?? []), p]); }
            return [head("Finished projects", count(d)), ...[...groups].map(([title, list]) => h("div", "v-month-of", [h("h3", "", title), h("div", "v-rows", list.map((p) => row(p, o, false)))]))];
          }) },
          figures: { name: "Summary", draw: guard((d, o) => {
            const sum = d.reduce((a, p) => a + p.stars, 0);
            const figure = (label, value) => h("div", "", [h("span", "", label), h("strong", "", value)]);
            return [head("Finished projects"), h("div", "v-numbers left", [figure("Finished", count(d)), figure("Average mark", String(Math.round(d.reduce((a, p) => a + p.mark, 0) / d.length))), ...(sum ? [figure("Stars", String(sum))] : [])]), h("div", "v-rows", d.map((p) => row(p, o)))];
          }) },
        };
      })(),
    },
    space: {
      name: "Empty space", hint: "Leaves a gap between two cards", min: [1, 1], size: [6, 10], bare: true,
      read: () => true,
      styles: { blank: { name: "Blank", draw: () => [] }, line: { name: "Line", draw: () => [h("hr", "v-rule")] }, title: { name: "Section title", draw: (d, o) => [h("h3", "v-section", o.label || "Section")] } },
      fields: [{ key: "label", label: "Title", type: "text", placeholder: "Section" }],
    },
  };
})();
