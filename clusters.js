// Carte des clusters (meta.intra.42.fr/clusters) : même plan que le site, avec zoom, déplacement, bulle de profil et choix du campus.
// Uniquement des lectures, avec ta session. La carte d'origine reste dans la page : elle revient si l'extension est coupée.
(() => {
  if (!/^(\/campus\/[^/]+)?\/clusters\/?$/.test(location.pathname)) return;
  const root = document.documentElement;
  const PROFILE = "https://profile.intra.42.fr";
  const CACHE = "i42-clusters";
  const FLOOR = "i42-floor";
  const CAMPUS = "i42-clusters-campus"; // campus regardé, seulement sur cette page ; vide = le tien
  const NO_MAP = "i42-clusters-no-map"; // campus sans plan : { numéro: date }, retirés du choix pendant une semaine
  const POLL = 6e4;
  const NS = "http://www.w3.org/2000/svg";
  const MAX_ZOOM = 12;

  function el(tag, className, content) {
    const node = document.createElement(tag);
    node.className = className;
    if (typeof content === "string") node.textContent = content;
    else if (content) node.append(...content);
    return node;
  }
  function shape(tag, attributes) {
    const node = document.createElementNS(NS, tag);
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    return node;
  }
  const remember = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const recall = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  // ---------- Campus ----------
  // Campus qui ont un plan sur l'intra (numéros publics de l'API 42). Leurs étages et leurs plans sont toujours lus
  // dans leur page /campus/<numéro>/clusters, l'adresse que prévoit aussi le script du site.
  const CAMPUSES = {
    36: "Adelaide", 43: "Abu Dhabi", 14: "Amsterdam", 31: "Angoulême", 65: "Antananarivo", 46: "Barcelona", 71: "Beirut", 21: "Benguerir", 51: "Berlin",
    12: "Brussels (19)", 52: "Florence", 69: "Gyeongsan", 39: "Heilbronn", 13: "Helsinki", 49: "Istanbul", 16: "Khouribga", 50: "Kocaeli", 47: "Lausanne",
    62: "Le Havre", 38: "Lisboa", 57: "London", 68: "Luanda", 59: "Luxembourg", 9: "Lyon", 22: "Madrid", 37: "Malaga", 48: "Mulhouse", 41: "Nice", 1: "Paris",
    60: "Perpignan", 58: "Porto", 56: "Prague", 25: "Québec", 30: "Rome", 20: "São Paulo", 29: "Seoul", 64: "Singapore", 55: "Tétouan", 26: "Tokyo",
    40: "Urduliz", 53: "Vienna", 67: "Warsaw", 44: "Wolfsburg",
  };
  const HOME = location.pathname.replace(/\/$/, "");
  const own = HOME === "/clusters"; // sur /campus/<x>/clusters, l'adresse décide : le choix gardé ne s'applique pas
  let homeId = ""; // campus de la page ouverte
  let choice = ""; // campus regardé, "" = celui de la page
  let turn = 0; // change à chaque choix : une réponse d'un ancien choix est ignorée
  let trouble = ""; // "none" : pas de plan, "silent" : pas de réponse
  // Un lien vers une place (#k2r1p8) parle toujours de ton campus.
  if (own && location.hash.length < 2) { const saved = recall(CAMPUS); if (Object.hasOwn(CAMPUSES, saved ?? "")) choice = saved; }
  const withoutMap = () => {
    try { return Object.fromEntries(Object.entries(JSON.parse(recall(NO_MAP)) ?? {}).filter(([, at]) => Date.now() - at < 7 * 864e5)); } catch { return {}; }
  };

  // ---------- Données ----------
  const json = (url) => fetch(url, { credentials: "include", headers: { Accept: "application/json" } }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)));
  const listUrl = () => `${choice ? `/campus/${choice}/clusters` : HOME}.json`;
  let people = null; // personnes connectées, null tant que rien n'est arrivé
  let updated = 0;
  let loading = null;
  let broken = false;
  function recallPeople() {
    people = null;
    try {
      const saved = JSON.parse(recall(CACHE));
      if (saved?.url === listUrl() && Date.now() - saved.at < 5 * 6e4) people = saved.list; // affichage immédiat, corrigé dès la réponse
    } catch {}
  }
  recallPeople();

  function load() {
    if (loading) return loading;
    const mine = turn;
    const url = listUrl();
    loading = json(url).then((list) => {
      if (mine !== turn) return;
      if (!Array.isArray(list)) throw 0;
      people = list.filter((p) => p && !p.end_at && p.login && p.host)
        .map(({ host, login, begin_at, cdn_uri, campus_id }) => ({ host, login, begin_at, cdn_uri, campus_id }));
      updated = Date.now();
      broken = false;
      remember(CACHE, JSON.stringify({ url, at: updated, list: people }));
    }).catch(() => { if (mine === turn) broken = true; }).finally(() => {
      if (mine !== turn) return;
      loading = null;
      showPeople();
    });
    return loading;
  }

  const users = new Map(); // login -> { user, goals, coalition }, demandé au premier survol
  function profile(login) {
    if (!users.has(login)) {
      const base = `${PROFILE}/users/${encodeURIComponent(login)}`;
      const quiet = (promise) => promise.catch(() => null);
      const all = Promise.all([quiet(json(`${base}?ams=true`)), quiet(json(`${base}/goals?cursus=42cursus`)), quiet(json(`${base}/coalitions?cursus=42cursus`))])
        .then(([user, goals, coalition]) => {
          if (!user) users.delete(login); // échec : on réessaiera au prochain survol
          return { user, goals, coalition: coalition?.coalitions_user };
        });
      users.set(login, all);
    }
    return users.get(login);
  }

  // ---------- Carte ----------
  let ui = null; // éléments de la page
  let floors = []; // [{ name, url, svg, seats: Map(poste -> rect), box: tout le plan, main: les rangées, zones: le reste }]
  let floor = null;
  const view = { x: 0, y: 0, z: 1 };
  const post = (host) => host.replace(/[. :]/g, ""); // même règle que le site

  async function readFloor(entry) {
    const answer = await fetch(entry.url);
    if (!answer.ok) throw 0;
    const source = new DOMParser().parseFromString(await answer.text(), "image/svg+xml").documentElement;
    if (source.localName !== "svg") throw 0;
    const svg = document.importNode(source, true);
    svg.querySelectorAll("script, style, foreignObject, title").forEach((e) => e.remove());
    for (const node of svg.querySelectorAll("*")) for (const { name } of [...node.attributes]) if (/^on/i.test(name)) node.removeAttribute(name);
    entry.seats = new Map();
    for (const rect of svg.querySelectorAll("rect[id]")) {
      if (!/[a-z0-9]/i.test(rect.id)) continue;
      entry.seats.set(rect.id, rect);
      rect.removeAttribute("style");
      rect.setAttribute("class", "i42-seat");
      rect.setAttribute("rx", 2.5);
    }
    // Places dessinées sans numéro : même apparence, mais non comptées.
    const size = Math.max(0, ...[...entry.seats.values()].map((rect) => parseFloat(rect.getAttribute("width")) || 0));
    for (const rect of svg.querySelectorAll("rect:not([class])")) {
      if (parseFloat(rect.getAttribute("width")) > size) continue;
      rect.removeAttribute("style");
      rect.setAttribute("class", "i42-seat");
      rect.setAttribute("rx", 2.5);
    }
    for (const image of svg.querySelectorAll("image")) if (image.id || !(image.getAttribute("href") || image.getAttribute("xlink:href"))) image.remove(); // places vides
    svg.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id")); // le script du site cherche ces identifiants : on ne les double pas
    svg.setAttribute("class", "i42-plan-svg");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    for (const name of ["width", "height", "style"]) svg.removeAttribute(name);
    entry.svg = svg;
  }

  function scale(z = view.z) {
    const { clientWidth: w, clientHeight: h } = ui.frame;
    return Math.min(w / floor.main.width, h / floor.main.height) * z; // 100 % : les rangées remplissent le cadre
  }
  // Le plus petit zoom montre tout le plan, zones secondaires comprises.
  const minZoom = () => Math.min(1, Math.min(ui.frame.clientWidth / floor.box.width, ui.frame.clientHeight / floor.box.height) / scale(1));
  let drawing = 0;
  function draw() {
    if (drawing) return;
    drawing = requestAnimationFrame(() => {
      drawing = 0;
      if (!floor?.box || !ui.frame.clientWidth) return;
      const { x, y, width, height } = floor.box;
      const s = scale();
      const w = ui.frame.clientWidth / s;
      const h = ui.frame.clientHeight / s;
      // Le plan ne peut pas sortir du cadre ; en vue complète, il est centré.
      const slack = view.z > 1 ? 0.15 : 0;
      const hold = (value, start, size, shown, home) => {
        const room = Math.max(0, size / 2 - shown / 2) + shown * slack;
        const middle = start + size / 2;
        const rest = view.z >= 1 ? home : middle; // la vue de départ, centrée sur les rangées, reste toujours permise
        return Math.max(Math.min(middle - room, rest), Math.min(Math.max(middle + room, rest), value));
      };
      view.x = hold(view.x, x, width, w, floor.main.x + floor.main.width / 2);
      view.y = hold(view.y, y, height, h, floor.main.y + floor.main.height / 2);
      floor.svg.setAttribute("viewBox", `${view.x - w / 2} ${view.y - h / 2} ${w} ${h}`);
      // Vue de départ : seulement les rangées. Le reste apparaît dès qu'on bouge, et reste listé dessous.
      const away = Math.hypot(floor.main.x + floor.main.width / 2 - view.x, floor.main.y + floor.main.height / 2 - view.y);
      floor.svg.classList.toggle("i42-home", Math.abs(view.z - 1) < 0.001 && away < 0.1);
      floor.svg.classList.toggle("i42-near", s * 16 > 64); // assez grand pour lire les logins
      ui.percent.textContent = `${Math.round(view.z * 100)}%`;
      ui.out.disabled = view.z <= minZoom() + 0.001;
      ui.in.disabled = view.z >= MAX_ZOOM;
      placeCard();
    });
  }
  // Zoome en gardant fixe le point du plan sous (px, py), en pixels depuis le coin du cadre.
  function zoom(factor, px = ui.frame.clientWidth / 2, py = ui.frame.clientHeight / 2) {
    if (!floor?.box) return;
    const dx = px - ui.frame.clientWidth / 2;
    const dy = py - ui.frame.clientHeight / 2;
    const before = scale();
    view.z = Math.max(minZoom(), Math.min(MAX_ZOOM, view.z * factor));
    const after = scale();
    view.x += dx / before - dx / after;
    view.y += dy / before - dy / after;
    draw();
  }
  let glide = 0;
  // Joue une animation courte : step reçoit l'avancement de 0 à 1.
  function animate(time, step) {
    cancelAnimationFrame(glide);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return step(1);
    const start = performance.now();
    const next = (now) => {
      const t = Math.max(0, Math.min(1, (now - start) / time));
      step(1 - (1 - t) ** 3);
      if (t < 1) glide = requestAnimationFrame(next);
    };
    glide = requestAnimationFrame(next);
  }
  function smoothZoom(factor, px, py) {
    let done = 0;
    animate(180, (t) => { zoom(factor ** (t - done), px, py); done = t; });
  }
  // Cadre une partie du plan (les rangées ou une zone).
  function show(box, smooth) {
    if (!floor?.box) return;
    const from = { ...view };
    const to = {
      x: box.x + box.width / 2, y: box.y + box.height / 2,
      z: box === floor.main ? 1 : Math.min(MAX_ZOOM, Math.min(ui.frame.clientWidth / box.width, ui.frame.clientHeight / box.height) / scale(1)),
    };
    const zone = floor.zones.find((z) => z.box === box);
    floors.forEach((f) => f.zones?.forEach((z) => z.parts.forEach((part) => part.classList.toggle("i42-side", z !== zone))));
    const step = (t) => {
      view.x = from.x + (to.x - from.x) * t;
      view.y = from.y + (to.y - from.y) * t;
      view.z = from.z * (to.z / from.z) ** t;
      draw();
    };
    if (smooth) animate(260, step);
    else { cancelAnimationFrame(glide); step(1); }
  }
  const fit = (smooth = true) => { if (floor?.box) show(floor.main, smooth); };

  // Sépare les rangées (k0r1p1…) des autres zones : portables, salle 24/24, cantina.
  function measure(entry) {
    const inverse = entry.svg.getScreenCTM().inverse();
    const place = (node) => {
      const b = node.getBBox();
      const m = inverse.multiply(node.getScreenCTM());
      const xs = []; const ys = [];
      for (const [x, y] of [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]]) {
        xs.push(m.a * x + m.c * y + m.e); ys.push(m.b * x + m.d * y + m.f);
      }
      return { x: Math.min(...xs), y: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
    };
    const union = (boxes, margin) => {
      const x = Math.min(...boxes.map((b) => b.x)) - margin; const y = Math.min(...boxes.map((b) => b.y)) - margin;
      return { x, y, width: Math.max(...boxes.map((b) => b.right)) + margin - x, height: Math.max(...boxes.map((b) => b.bottom)) + margin - y };
    };
    // Les personnes sont peut-être déjà dessinées : leurs textes ne comptent pas dans les mesures.
    const texts = (node) => [...node.querySelectorAll("text")].filter((t) => !t.closest(".i42-person"));
    const seats = [...entry.seats].map(([id, node]) => ({ id, node, box: place(node), row: /r\d+[ps]\d+$/i.test(id) }));
    const whole = place(entry.svg);
    entry.box = union([whole], 12);
    entry.main = entry.box;
    entry.zones = [];
    const rows = seats.filter((s) => s.row);
    const frames = [...entry.svg.querySelectorAll("rect:not([class])")].map((node) => ({ node, box: place(node) }));
    const inside = (a, b) => a.x >= b.x - 1 && a.right <= b.right + 1 && a.y >= b.y - 1 && a.bottom <= b.bottom + 1;
    if (!rows.length || !frames.length) return; // autre campus : tout le plan a la même importance
    const rowGroups = new Set(rows.map((s) => s.node.parentNode));
    const titles = texts(entry.svg).filter((t) => t.textContent.trim().length > 2 && !rowGroups.has(t.parentNode)).map((node) => ({ node, box: place(node) }));
    const gap = (a, b) => Math.hypot(Math.max(0, a.x - b.right, b.x - a.right), Math.max(0, a.y - b.bottom, b.y - a.bottom));
    for (const frame of frames) {
      const own = seats.filter((s) => !s.row && inside(s.box, frame.box));
      if (!own.length) continue;
      const title = titles.filter((t) => !t.taken).sort((a, b) => gap(a.box, frame.box) - gap(b.box, frame.box))[0];
      if (title) title.taken = true;
      const parts = [frame.node, ...own.map((s) => s.node), ...(title ? [title.node] : [])];
      entry.zones.push({
        name: title?.node.textContent.trim() || own[0].id.replace(/_?p?\d+$/, ""),
        seats: own.map((s) => s.id), parts, box: union([frame.box, ...(title ? [title.box] : [])], 10),
      });
    }
    const labels = [...rowGroups].filter((g) => g !== entry.svg).flatMap(texts).map(place);
    if (entry.zones.length) entry.main = union([...rows.map((s) => s.box), ...labels], 14);
    entry.zones.forEach((z) => {
      z.parts.forEach((part) => part.classList.add("i42-side"));
      z.seats.forEach((seat) => entry.shown?.get(seat)?.node.classList.add("i42-side"));
    });
  }

  function openFloor(entry) {
    hideCard();
    floor = entry;
    floors.forEach((f) => { f.tab.setAttribute("aria-selected", String(f === entry)); f.tab.tabIndex = f === entry ? 0 : -1; });
    ui.stage.replaceChildren(entry.svg ?? el("p", "i42-map-note", entry.failed ? "This map could not be loaded." : ""));
    if (entry.svg && !entry.box && entry.svg.getBBox().width) measure(entry);
    ui.zones.replaceChildren(...(entry.zones ?? []).map((zone) => zone.node ??= buildZone(zone)));
    ui.zones.hidden = !entry.zones?.length;
    fit(false);
    showPeople();
  }

  // Une zone secondaire : son nom, qui s'y trouve, et un clic pour la voir sur le plan.
  function buildZone(zone) {
    zone.count = el("span", "", "");
    zone.faces = el("div", "i42-faces", "");
    const button = el("button", "", [el("strong", "", zone.name), zone.count]);
    button.type = "button";
    button.title = `Show ${zone.name} on the map`;
    button.addEventListener("click", () => show(zone.box, true));
    return el("div", "i42-zone", [button, zone.faces]);
  }
  function showZones() {
    for (const zone of floor?.zones ?? []) {
      const here = zone.seats.map((seat) => floor.shown?.get(seat)?.person).filter(Boolean);
      zone.count.textContent = !people ? "" : here.length ? `${here.length} connected` : "Empty";
      const key = here.map((p) => p.login).join(" ");
      if (zone.key === key) continue;
      zone.key = key;
      zone.node.classList.toggle("empty", !here.length);
      zone.faces.replaceChildren(...here.slice(0, 8).map((person) => {
        const face = el("a", "i42-face", person.login.slice(0, 2));
        face.href = `${PROFILE}/users/${encodeURIComponent(person.login)}`;
        face.setAttribute("aria-label", `${person.login}, ${person.host}`);
        if (person.cdn_uri) { const image = new Image(); image.alt = ""; image.src = person.cdn_uri; face.append(image); }
        face.person = person;
        return face;
      }), ...(here.length > 8 ? [el("span", "", `+${here.length - 8}`)] : []));
    }
  }

  function showPeople() {
    if (!ui) return;
    ui.map.classList.toggle("i42-loading", !people);
    const campus = choice || homeId;
    const here = (people ?? []).filter((p) => !campus || String(p.campus_id) === campus);
    const me = document.querySelector(".main-navbar-user-nav .dropdown > a > span")?.textContent.trim();
    for (const entry of floors) {
      if (!entry.seats) continue;
      const wanted = new Map(here.map((p) => [post(p.host), p]).filter(([seat]) => entry.seats.has(seat)));
      entry.shown ??= new Map();
      for (const [seat, { person, node }] of entry.shown) {
        const next = wanted.get(seat);
        if (next?.login === person.login) { Object.assign(person, next); wanted.delete(seat); }
        else { node.remove(); entry.shown.delete(seat); }
      }
      for (const [seat, person] of wanted) {
        const node = buildPerson(person, entry, seat, person.login === me);
        entry.shown.set(seat, { person, node });
      }
      entry.count.textContent = people ? String(entry.shown.size) : "";
    }
    if (floor?.box) showZones();
    const taken = floor?.shown?.size ?? 0;
    ui.status.textContent = trouble ? "" : !people || !floors.length ? (broken ? "Could not load who is connected." : "Loading…")
      : floor?.seats ? `${taken} connected, ${plural(floor.seats.size - taken, "free seat")}` : "";
    if (card.seat && !card.seat.isConnected) hideCard();
    goToHash();
  }

  function buildPerson(person, entry, seat, mine) {
    const rect = entry.seats.get(seat);
    const [x, y, w, h] = ["x", "y", "width", "height"].map((name) => parseFloat(rect.getAttribute(name)) || 0);
    const link = shape("a", { href: `${PROFILE}/users/${encodeURIComponent(person.login)}`, class: `i42-person${mine ? " mine" : ""}`, "aria-label": `${person.login}, ${person.host}` });
    link.append(shape("rect", { x, y, width: w, height: h, rx: 2.5, class: "i42-back" }));
    if (person.cdn_uri) link.append(shape("image", { x: x + 0.6, y: y + 0.6, width: w - 1.2, height: h - 1.2, href: person.cdn_uri, preserveAspectRatio: "xMidYMid slice" }));
    else {
      const initials = shape("text", { x: x + w / 2, y: y + h / 2 + 2.4, class: "i42-initials" });
      initials.textContent = person.login.slice(0, 2);
      link.append(initials);
    }
    const name = shape("text", { x: x + w / 2, y: y + h - 1.6, class: "i42-login", ...(person.login.length > 8 ? { textLength: w - 2.4, lengthAdjust: "spacingAndGlyphs" } : {}) });
    name.textContent = person.login;
    link.append(shape("rect", { x: x + 0.6, y: y + h - 5, width: w - 1.2, height: 4.4, class: "i42-shade" }), name, shape("rect", { x, y, width: w, height: h, rx: 2.5, class: "i42-edge" }));
    link.person = person;
    if (entry.zones?.some((zone) => zone.seats.includes(seat))) link.classList.add("i42-side");
    // Après les places de sa rangée, pour que son contour passe au-dessus des voisines.
    rect.parentNode.append(link);
    return link;
  }

  // Lien « /clusters#k2r1p8 » : ouvre le bon étage et fait clignoter la place.
  let hash = null;
  function goToHash() {
    if (choice) return; // les places d'un autre campus peuvent porter le même nom
    const target = decodeURIComponent(location.hash.slice(1));
    if (target === hash) return;
    const entry = target ? floors.find((f) => f.seats?.has(target)) : null;
    if (target && !entry) return;
    hash = target;
    if (!entry) return;
    if (floor !== entry) openFloor(entry);
    if (!entry.box) return;
    const rect = entry.seats.get(target);
    const box = rect.getBBox();
    show({ x: box.x - 40, y: box.y - 40, width: box.width + 80, height: box.height + 80 }, false);
    const mark = shape("rect", { x: box.x, y: box.y, width: box.width, height: box.height, rx: 2.5, class: "i42-target" });
    rect.parentNode.append(mark);
    setTimeout(() => mark.remove(), 5000);
  }

  // ---------- Bulle ----------
  const card = { node: null, seat: null, timer: 0 };
  const showDate = (text) => {
    const [, d, m, y] = text?.match(/(\d{2})\/(\d{2})\/(\d{4})/) ?? [];
    return y ? new Date(y, m - 1, d) : null;
  };
  function since(begin) {
    const minutes = Math.max(0, Math.floor((Date.now() - new Date(begin)) / 6e4));
    if (Number.isNaN(minutes)) return "–";
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
    return plural(Math.floor(minutes / 1440), "day");
  }

  function buildCard(person, info) {
    const wait = !info;
    const user = info?.user;
    const text = (tag, className, value) => el(tag, `${className}${wait ? " i42-blank" : ""}`, value);
    const photo = el("div", "i42-photo", person.login.slice(0, 2));
    const small = person.cdn_uri || user?.image?.versions?.small;
    if (small) {
      const image = new Image();
      image.alt = "";
      image.onerror = () => { if (image.src !== small) image.src = small; else image.remove(); };
      image.src = small.replace("/small_", "/medium_");
      photo.append(image);
    }
    const cursus = (user?.cursus ?? []).flatMap((c) => Object.entries(c)).map(([name, value]) => ({ name, level: Number(value?.level) })).filter((c) => Number.isFinite(c.level));
    const main = cursus.find((c) => c.name === "42cursus") ?? cursus[0];
    const level = main?.level ?? 0;
    const coalition = info?.coalition?.coalition;
    const staff = (user?.groups ?? []).map((g) => g?.name).filter(Boolean).join(", ");
    const goals = info?.goals;
    const due = showDate(goals?.next_milestone);
    const left = due ? Math.round((due - new Date().setHours(0, 0, 0, 0)) / 864e5) : null;
    const milestone = goals?.cc_validated ? ["Common Core", "Completed"]
      : due ? ["Milestone deadline", `${due.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${left < 0 ? `${plural(-left, "day")} late` : `${plural(left, "day")} left`}`]
      : ["Milestone deadline", wait ? "14 Jan, 22 days left" : "–"];
    const flag = el("i", "");
    if (/^#[0-9a-f]{3,8}$/i.test(coalition?.color ?? "")) flag.style.background = coalition.color;
    const line = el("i", "");
    line.style.width = `${(level % 1) * 100}%`;
    const rank = info?.coalition?.rank;
    const fact = (label, value, className = "") => el("div", className, [el("span", "", label), text("strong", "", value)]);
    return [
      el("div", "i42-card-top", [
        photo,
        el("div", "", [
          text("strong", "i42-card-name", wait ? "First Lastname" : user?.usual_full_name || user?.full_name || person.login),
          el("span", "i42-card-login", staff ? `${person.login}, ${staff}` : person.login),
          el("span", "i42-card-seat", person.host),
        ]),
      ]),
      el("div", "i42-card-row", [
        el("span", "i42-card-coa", wait ? [text("span", "", "Coalition")] : coalition ? [flag, `${coalition.name}${rank ? `, rank ${rank}` : ""}`] : "No coalition"),
        el("span", "i42-card-level", [`${main && main.name !== "42cursus" ? main.name : "Level"} `, text("strong", "", wait ? "0.00" : main ? level.toFixed(2) : "–")]),
      ]),
      el("div", "i42-card-line", [line]),
      el("div", "i42-card-facts", [fact(...milestone, !goals?.cc_validated && left !== null && left < 0 ? "late" : ""), el("div", "", [el("span", "", "Connected for"), el("strong", "", since(person.begin_at))])]),
    ];
  }
  function placeCard() {
    if (!card.seat || !card.node) return;
    const seat = (card.seat.querySelector(".i42-edge") ?? card.seat).getBoundingClientRect();
    const { offsetWidth: w, offsetHeight: h } = card.node;
    const above = seat.top - h - 10 >= 70; // sous la barre du haut
    const x = Math.max(10, Math.min(innerWidth - w - 10, seat.left + seat.width / 2 - w / 2));
    const y = above ? seat.top - h - 10 : Math.min(innerHeight - h - 10, seat.bottom + 10);
    card.node.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function showCard(seat) {
    if (card.seat === seat) return;
    card.seat = seat;
    const { person } = seat;
    card.node ??= el("div", "i42-card");
    card.node.setAttribute("role", "status");
    card.node.replaceChildren(...buildCard(person, null));
    if (!card.node.isConnected) document.body.append(card.node);
    card.node.classList.add("on");
    placeCard();
    profile(person.login).then((info) => {
      if (card.seat !== seat) return;
      card.node.replaceChildren(...buildCard(person, info));
      placeCard();
    });
  }
  function hideCard() {
    clearTimeout(card.timer);
    card.seat = null;
    card.node?.classList.remove("on");
  }
  function hover(seat) {
    clearTimeout(card.timer);
    if (seat === card.seat) return;
    if (!seat) card.timer = setTimeout(hideCard, 80);
    else card.timer = setTimeout(() => showCard(seat), card.seat ? 0 : 90); // on traverse la carte sans tout déclencher
  }

  // ---------- Souris, doigts, clavier ----------
  function listen(frame) {
    const pointers = new Map();
    let moved = false;
    let last = null;
    const at = (e) => { const r = frame.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const grip = () => {
      const [a, b] = [...pointers.values()];
      return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 };
    };
    frame.addEventListener("wheel", (e) => {
      if (!floor?.box) return;
      e.preventDefault();
      cancelAnimationFrame(glide);
      const p = at(e);
      const delta = Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode === 1 ? 20 : 1)));
      zoom(Math.exp(-delta * (e.ctrlKey ? 0.012 : 0.004)), p.x, p.y); // pincement du pavé tactile : plus sensible
    }, { passive: false });
    frame.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button")) return;
      if (!pointers.size) moved = false;
      pointers.set(e.pointerId, at(e));
      last = grip();
    });
    frame.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) {
        if (e.pointerType === "mouse") hover(e.target.closest?.(".i42-person") ?? null);
        return;
      }
      pointers.set(e.pointerId, at(e));
      const now = grip();
      if (!moved && pointers.size === 1 && Math.hypot(now.x - last.x, now.y - last.y) < 5) return;
      if (!moved) { moved = true; hideCard(); frame.classList.add("i42-drag"); }
      try { frame.setPointerCapture(e.pointerId); } catch {}
      if (floor?.box) {
        const s = scale();
        view.x -= (now.x - last.x) / s;
        view.y -= (now.y - last.y) / s;
        if (now.d && last.d) zoom(now.d / last.d, now.x, now.y);
        else draw();
      }
      last = now;
    });
    const end = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size) last = grip();
      else frame.classList.remove("i42-drag");
    };
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
    frame.addEventListener("pointerleave", () => hover(null));
    frame.addEventListener("click", (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true); // fin de déplacement, pas un clic
    frame.addEventListener("dragstart", (e) => e.preventDefault());
    frame.addEventListener("dblclick", (e) => { if (!e.target.closest("button, .i42-person")) { const p = at(e); smoothZoom(2, p.x, p.y); } });
    frame.addEventListener("focusin", (e) => { const seat = e.target.closest?.(".i42-person"); if (seat?.matches(":focus-visible")) showCard(seat); });
    frame.addEventListener("focusout", hideCard);
    frame.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const pan = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.key === "+" || e.key === "=") smoothZoom(1.5);
      else if (e.key === "-") smoothZoom(1 / 1.5);
      else if (e.key === "0") fit();
      else if (e.key === "Escape") hideCard();
      else if (pan && floor?.box) { view.x += (pan[0] * 60) / scale(); view.y += (pan[1] * 60) / scale(); draw(); }
      else return;
      e.preventDefault();
    });
  }

  function build(host) {
    const button = (label, content, action) => {
      const node = el("button", "", content);
      node.type = "button";
      node.setAttribute("aria-label", label);
      node.title = label;
      node.addEventListener("click", action);
      return node;
    };
    const list = findFloors(host);
    if (!list.length) return false;
    homeId = host.dataset.campusId ?? "";
    if (choice && choice === homeId) { choice = ""; recallPeople(); load(); } // le campus gardé est devenu le tien
    maps.set("", list);
    const tabs = el("div", "i42-floors", "");
    tabs.setAttribute("role", "tablist");
    tabs.addEventListener("keydown", (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const next = floors[(floors.indexOf(floor) + step + floors.length) % floors.length];
      next.tab.click();
      next.tab.focus();
    });
    ui = { tabs, pick: el("select", "", ""), status: el("p", "i42-map-status", ""), stage: el("div", "i42-stage", ""), percent: el("span", "", "100%") };
    ui.out = button("Zoom out", "−", () => smoothZoom(1 / 1.6));
    ui.in = button("Zoom in", "+", () => smoothZoom(1.6));
    ui.frame = el("div", "i42-frame", [ui.stage, el("div", "i42-zoom", [ui.out, ui.percent, ui.in, button("Back to the main rows", "Reset", () => fit())])]);
    ui.frame.tabIndex = 0;
    ui.frame.setAttribute("role", "group");
    ui.frame.setAttribute("aria-label", "Cluster map. Scroll to zoom, drag to move.");
    ui.zones = el("div", "i42-zones", "");
    ui.zones.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") hover(e.target.closest(".i42-face")); });
    ui.zones.addEventListener("pointerleave", () => hover(null));
    ui.zones.addEventListener("focusin", (e) => { const face = e.target.closest(".i42-face"); if (face?.matches(":focus-visible")) showCard(face); });
    ui.zones.addEventListener("focusout", hideCard);
    ui.map = el("div", "i42-map", [el("div", "i42-map-head", [el("div", "i42-map-choice", [el("label", "i42-campus", [el("span", "", "Campus"), ui.pick]), tabs]), ui.status]), ui.frame, ui.zones]);
    host.append(ui.map);
    listen(ui.frame);
    new ResizeObserver(draw).observe(ui.frame);
    const off = withoutMap();
    const option = (value, name) => { const node = el("option", "", name); node.value = value; return node; };
    ui.pick.append(option("", CAMPUSES[homeId] ?? "Your campus"), ...Object.entries(CAMPUSES)
      .filter(([id]) => id !== homeId && (id === choice || !off[id]))
      .sort((a, b) => a[1].localeCompare(b[1], "en")).map(([id, name]) => option(id, name)));
    ui.pick.value = choice;
    ui.pick.addEventListener("change", () => {
      if (location.hash) history.replaceState(history.state, "", location.pathname + location.search); // sinon le lien vers ta place reviendrait au rechargement
      if (own) remember(CAMPUS, ui.pick.value);
      choose(ui.pick.value);
    });
    openCampus();
    return true;
  }

  // ---------- Changement de campus ----------
  const maps = new Map(); // campus -> ses étages, déjà lus
  const floorKey = () => (choice ? `${FLOOR}-${choice}` : FLOOR);

  // Étages écrits dans une page de clusters, avec leurs onglets.
  function findFloors(host) {
    return [...host.querySelectorAll(".map-container[data-image]")].map((box) => {
      const entry = { name: box.dataset.floor || "Map", url: box.dataset.image, count: el("span", "", "") };
      entry.tab = el("button", "", [entry.name, entry.count]);
      entry.tab.type = "button";
      entry.tab.setAttribute("role", "tab");
      entry.tab.addEventListener("click", () => { remember(floorKey(), entry.name); openFloor(entry); });
      return entry;
    });
  }

  // Lit la page d'un autre campus. [] : ce campus n'a pas de plan ; une erreur : pas de réponse.
  async function readCampus(id) {
    const answer = await fetch(`/campus/${id}/clusters`, { credentials: "include", headers: { Accept: "text/html" } });
    if (answer.status === 403 || answer.status === 404) return [];
    if (!answer.ok) throw 0;
    const host = new DOMParser().parseFromString(await answer.text(), "text/html").querySelector("#cluster-map");
    return host?.dataset.campusId === id ? findFloors(host) : []; // un autre campus que celui demandé ne compte pas
  }

  function choose(id) {
    choice = id;
    turn++;
    loading = null;
    broken = false;
    updated = 0;
    hash = null;
    recallPeople();
    ui.pick.value = id;
    openCampus(200); // au clavier, on peut passer plusieurs campus d'affilée : seul le dernier est demandé
  }

  function openCampus(delay = 0) {
    const mine = turn;
    const list = maps.get(choice);
    trouble = "";
    if (list) {
      if (delay) load();
      return openFloors(list);
    }
    blank(`Loading the ${CAMPUSES[choice]} map…`);
    setTimeout(() => {
      if (mine !== turn) return;
      load();
      const id = choice;
      readCampus(id).then((found) => {
        if (found.length) maps.set(id, found);
        else remember(NO_MAP, JSON.stringify({ ...withoutMap(), [id]: Date.now() }));
        if (mine !== turn) return;
        if (found.length) return openFloors(found);
        trouble = "none";
        if (own) remember(CAMPUS, "");
        blank(`${CAMPUSES[id]} has no cluster map on the intra.`);
      }).catch(() => {
        if (mine !== turn) return;
        trouble = "silent";
        const again = el("button", "", "Try again");
        again.type = "button";
        again.addEventListener("click", () => { ui.pick.focus(); choose(id); });
        blank(`${CAMPUSES[id]} did not answer.`, again);
      });
    }, delay);
  }

  // Le cadre garde sa place, sans plan.
  function blank(message, button) {
    hideCard();
    cancelAnimationFrame(glide);
    floors = [];
    floor = null;
    ui.tabs.replaceChildren();
    ui.tabs.classList.toggle("i42-none", Boolean(trouble));
    ui.zones.hidden = true;
    const note = el("div", "i42-map-note", [el("p", "", message), ...(button ? [button] : [])]);
    if (trouble) note.setAttribute("role", "alert");
    ui.stage.replaceChildren(note);
    showPeople();
  }

  function openFloors(list) {
    floors = list;
    ui.tabs.classList.remove("i42-none");
    ui.tabs.replaceChildren(...list.map((entry) => entry.tab));
    for (const entry of list) if (entry.failed) entry.failed = entry.reading = null; // on retente
    const saved = recall(floorKey());
    openFloor(list.find((f) => f.name === saved) ?? list[0]);
    for (const entry of list) {
      entry.reading ??= readFloor(entry).catch(() => { entry.failed = true; }).then(() => { if (floor === entry) openFloor(entry); else showPeople(); });
    }
  }

  // ---------- Démarrage ----------
  let started = false;
  function start() {
    if (started || !root.classList.contains("i42")) return;
    started = true;
    if (!choice) load(); // tout de suite, sans attendre les scripts du site
    // Le script du site, plus bas dans la page, n'a pas besoin d'avoir tourné : il suffit que tous les étages soient écrits.
    const ready = () => {
      const host = document.querySelector("#cluster-map");
      return Boolean(host && (host.nextSibling || document.readyState !== "loading") && build(host));
    };
    if (!ready()) {
      const wait = new MutationObserver(() => { if (ready()) wait.disconnect(); });
      wait.observe(root, { childList: true, subtree: true });
      addEventListener("load", () => setTimeout(() => wait.disconnect(), 5000));
    }
    const refresh = (age) => { if (!document.hidden && root.classList.contains("i42") && !trouble && Date.now() - updated > age) load(); };
    setInterval(() => refresh(POLL - 1000), POLL);
    document.addEventListener("visibilitychange", () => refresh(POLL / 2));
    addEventListener("hashchange", () => {
      if (ui && choice && location.hash.length > 1) choose("");
      goToHash();
    });
    addEventListener("scroll", hideCard, { passive: true });
  }
  start();
  new MutationObserver(start).observe(root, { attributes: true, attributeFilter: ["class"] });
})();
