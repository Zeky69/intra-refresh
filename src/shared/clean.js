// Ce qu'un profil public a le droit de contenir. Même filtre des deux côtés : le serveur avant d'enregistrer, l'extension avant d'afficher.
// Tout ce qui est posé sur le profil est public, avec son contenu (notes, tâches, amis…). Rien d'autre : le contenu d'une carte absente est retiré ici.
// open : la personne sait que ces cartes-là sont publiques. Sinon elles sont retirées aussi (server/src/marques.js).
(() => {
  const CARDS = ["banner", "milestone", "projects", "logtime", "skills", "marks", "about", "countdown", "links", "level", "stats", "done", "clock", "space"];
  const SINGLE = ["banner", "milestone", "projects", "logtime", "skills", "marks"];
  const HEX = /^#[\da-f]{6}$/i;
  const whole = (value, min, max) => (typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : undefined);
  const one = (...list) => (value) => (list.includes(value) ? value : undefined);
  const flag = (value) => (typeof value === "boolean" ? value : undefined);
  // Un vrai texte seulement : une liste d'un seul mot passerait aussi le test.
  const like = (shape) => (value) => (typeof value === "string" && shape.test(value) ? value : undefined);
  const color = like(HEX);
  // Ni caractères de contrôle, ni caractères qui retournent le sens de lecture.
  const words = (max, lines = false) => (value) => {
    if (typeof value !== "string") return undefined;
    const text = value.replace(lines ? /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g : /[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").slice(0, max);
    return text.trim() ? text : undefined;
  };
  function address(value) {
    if (typeof value !== "string" || value.length > 300) return undefined;
    try { const url = new URL(value); return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.href : undefined; } catch { return undefined; }
  }
  const name = like(/^[a-z]{1,16}$/);
  const FONT = ["grotesk", "system", "serif", "mono", "hand", "round", "narrow"];
  // edge et motif : listes de shared/effects.js. Un nom inconnu, venu d'une version plus récente, est ignoré à l'affichage.
  // skin : le style de la carte ; light : sa clarté ; puis ses détails (bord, arrondis, police, barres, anneaux, jours).
  const OPTIONS = {
    skin: name, light: one("dark", "light"), edge: name, edgeColor: color, edgeSize: (v) => whole(v, 40, 250), motif: name, motifColor: color, motifForce: (v) => whole(v, 20, 200), round: (v) => whole(v, 0, 48), font: one(...FONT),
    bar: name, barh: (v) => whole(v, 2, 28), ring: name,
    cell: name,
    edgeStill: one(true), motifStill: one(true), barStill: one(true), ringStill: one(true), // figé
    bg: one("tint", "line", "none"), size: one("s", "l"), color, title: one(false), grow: flag,
    shape: name, photoSize: (v) => whole(v, 50, 200), // la photo de la personne
    photo: one("color", "plain"), dim: (v) => whole(v, 0, 90), blur: (v) => whole(v, 0, 20), position: one("top", "bottom"),
    hide: (v) => (Array.isArray(v) ? [...new Set(v.filter(like(/^[a-z]{1,12}$/)))].slice(0, 16) : undefined),
    label: (v) => (v === "" ? "" : words(60)(v)), text: words(600, true), date: like(/^\d{4}-\d\d-\d\d$/), from: (v) => whole(v, 0, 4e12),
    // le texte de la carte « About me » : taille, lignes, lettres, épaisseur, alignement, place, couleur
    tsize: (v) => whole(v, 10, 80), tline: (v) => whole(v, 90, 240), tspace: (v) => whole(v, -5, 30), tweight: one("light", "normal", "medium", "bold", "black"),
    talign: one("left", "center", "right", "justify"), tplace: one("middle", "bottom"), tcolor: color,
    links: (v) => (Array.isArray(v) ? v.slice(0, 12).map((pair) => (Array.isArray(pair) ? [words(30)(pair[0]), address(pair[1])] : [])).filter(([name, url]) => name && url) : undefined),
    icons: one(false), // les raccourcis : la lettre plutôt que l'icône du site
    order: one("mark", "name"), tries: one(false), stars: one(false), pool: flag, failed: flag,
    weeks: flag, dayHours: one(true), legend: flag, tabs: one("left"), // le logtime : heures par semaine, heures dans les cases, échelle des couleurs ; tabs : les onglets de « Marks »
  };
  // Une carte : sa place, son style et ses options. accepts dit quelles cartes sont permises, options ce qu'elles gardent.
  const listed = (cards, single) => (id, type) => cards.includes(type) && (single.includes(type) ? id === type : /^[a-z]+-[a-z\d]{1,16}$/.test(id));
  const picked = (table) => (o) => {
    const out = {};
    for (const key of Object.keys(table)) {
      const value = Object.hasOwn(o, key) ? table[key](o[key]) : undefined;
      if (value !== undefined) out[key] = value;
    }
    return out;
  };
  function cleanItem(item, { accepts, options }) {
    if (!item || typeof item !== "object" || typeof item.id !== "string") return null;
    if (!accepts(item.id, item.id.split("-")[0])) return null;
    const [x, y, w, h] = [whole(item.x, 0, 23), whole(item.y, 0, 2000), whole(item.w, 1, 24), whole(item.h, 1, 200)];
    if ([x, y, w, h].includes(undefined)) return null;
    const out = { id: item.id, x: Math.min(x, 24 - w), y, w, h };
    if (typeof item.s === "string" && /^[a-z]{1,16}$/.test(item.s)) out.s = item.s;
    const o = item.o && typeof item.o === "object" ? options(item.o) : {};
    if (Object.keys(o).length) out.o = o;
    return out;
  }
  // Rend null quand il ne reste aucune carte.
  function cleanItems(list, rules) {
    if (!Array.isArray(list)) return null;
    const ids = new Set();
    const items = list.slice(0, rules.max ?? 40).map((item) => cleanItem(item, rules)).filter((item) => item && !ids.has(item.id) && ids.add(item.id));
    return items.length ? items : null;
  }
  // Ce que la personne a écrit, ou qui parle d'elle : seulement sur un profil dont elle sait que tout est public.
  const PERSONAL = ["notes", "todo", "timer", "goal", "friends"];
  const GOAL = {
    goal: one("week", "month", "both"), period: one("month", "both"), hours: (v) => whole(v, 1, 100), monthHours: (v) => whole(v, 1, 400),
    days: (v) => (v === "work" ? v : Array.isArray(v) ? [...new Set(v.map((day) => whole(day, 0, 6)))].filter((day) => day !== undefined) : undefined),
  };
  const PUBLIC = { accepts: listed([...CARDS, "floors"], SINGLE), options: picked(OPTIONS) };
  const OPEN = { accepts: listed([...CARDS, "floors", ...PERSONAL], SINGLE), options: picked({ ...OPTIONS, ...GOAL, minutes: (v) => whole(v, 1, 180), side: one("left") }) };
  // Le contenu, rangé sous l'identifiant de sa carte.
  const task = (value) => {
    const [line, at] = [words(300)(value?.text), whole(value?.at, 0, 4e12)];
    return line && at !== undefined ? { text: line, done: Boolean(value.done), at } : null;
  };
  const WRITTEN = {
    notes: words(20000, true),
    todo: (value) => { const list = Array.isArray(value) ? value.slice(0, 100).map(task).filter(Boolean) : []; return list.length ? list : undefined; },
    timer: (value) => { const [end, left] = [whole(value?.end, 0, 4e12), whole(value?.left, 0, 4e12)]; return end !== undefined ? { end } : left !== undefined ? { left } : undefined; },
  };
  const WRITTEN_MOST = 2e5; // en tout, pour un profil
  function writtenOf(items, { kept, friends }) {
    const out = {};
    let room = WRITTEN_MOST;
    for (const { id } of items ?? []) {
      const read = WRITTEN[id.split("-")[0]];
      const value = read && kept && typeof kept === "object" && Object.hasOwn(kept, id) ? read(kept[id]) : undefined;
      if (value === undefined || (room -= JSON.stringify(value).length) < 0) continue;
      (out.kept ??= {})[id] = value;
    }
    if (items?.some(({ id }) => id.startsWith("friends-")) && Array.isArray(friends)) {
      out.friends = [...new Set(friends.filter((login) => typeof login === "string" && /^[\w-]{1,40}$/.test(login)))].slice(0, 200);
    }
    return out;
  }
  // Réglages du style (looks.js, I42_TUNES).
  const TUNES = {
    cards: one("flat", "line", "bold", "float", "clear"), page: one("plain", "gradient", "dots", "grid", "lines"), text: one(...FONT), titles: one(...FONT),
    head: one("small", "big", "huge"), weight: one("light", "medium", "bold"), bars: one("thin", "medium", "thick"), fill: one("solid", "segments", "dots", "stripes"),
    paint: one("accent", "ink", "gradient"), days: one("square", "soft", "round"),
    r: (v) => whole(v, 0, 32), tint: (v) => whole(v, 1, 100), hue: color, motion: one("still"), deco: one(true), // deco : les cartes réglées gardent les décorations du style
  };
  const readTune = picked(TUNES);
  function cleanTune(tune) {
    const out = tune && typeof tune === "object" ? readTune(tune) : {};
    return Object.keys(out).length ? { tune: out } : {};
  }
  // Les effets (effects.js) et leurs détails. Un nom inconnu, venu d'une version plus récente, est ignoré à l'affichage.
  const percent = (min, max) => (v) => whole(v, min, max);
  const FX = {
    ...Object.fromEntries(["bg", "cover", "frame", "name", "arrive", "hover", "mouse", "cursor"].map((key) => [key, name])),
    ...Object.fromEntries(["bgColor", "coverColor", "frameColor", "nameColor", "arriveColor", "mouseColor", "cursorColor"].map((key) => [key, color])),
    bgSpeed: percent(20, 300), bgForce: percent(20, 200), seeCards: percent(5, 50), coverSpeed: percent(20, 300), arriveSpeed: percent(40, 200), frameSize: percent(40, 220), nameSize: percent(70, 170), nameFont: one(...FONT),
    cursorSize: one("s", "l"),
    ...Object.fromEntries(["bgStill", "coverStill", "frameStill", "nameStill"].map((key) => [key, one(true)])), // figé
  };
  const readFx = picked(FX);
  function cleanFx(fx) {
    const out = fx && typeof fx === "object" ? readFx(fx) : {};
    return Object.keys(out).length ? { fx: out } : {};
  }

  // ---------- Ce qu'on montre en plus sur son profil ----------
  const listOf = (max, read) => (value) => {
    const list = Array.isArray(value) ? value.slice(0, max).map(read).filter(Boolean) : [];
    return list.length ? list : undefined;
  };
  const group = (table, needed) => {
    const read = picked(table);
    return (value) => {
      const out = value && typeof value === "object" && !Array.isArray(value) ? read(value) : {};
      return needed.every((key) => key in out) ? out : undefined;
    };
  };
  // Une image choisie : les réglages n'ont que son empreinte, son contenu est à part, en texte. Jamais de SVG, qui peut contenir du code.
  const PICTURES = ["banner", "photo"];
  const GIF_MAX = 3 * 1024 * 1024; // en octets : 3 Mo
  const PICTURE_MAX = 4.2e6; // une fois en texte : un tiers de plus. Le serveur et le stockage de Supabase ont la même limite
  const isPicture = (data) => typeof data === "string" && data.length <= PICTURE_MAX && /^data:image\/(?:webp|jpeg|png|gif);base64,[A-Za-z\d+/]+={0,2}$/.test(data);
  // Un GIF, ou un WebP animé (un GIF allégé par gif.js) : le recadrer en zoomant le figerait.
  function isAnimated(data) {
    if (data.startsWith("data:image/gif")) return true;
    if (!data.startsWith("data:image/webp")) return false;
    const head = atob(data.slice(data.indexOf(",") + 1).slice(0, 32));
    return head.slice(12, 16) === "VP8X" && Boolean(head.charCodeAt(20) & 2);
  }
  async function pictureId(data) {
    const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(data)));
    return [...bytes.slice(0, 16)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  const isPictureId = (id) => typeof id === "string" && /^[\da-f]{32}$/.test(id);
  // Ou bien un lien direct vers une image : elle reste chez le site qui l'héberge, donc sans limite de poids. En https seulement, et sans les
  // signes qui fermeraient « url("…") » dans une feuille de style. Rend l'adresse à garder, ou rien.
  function pictureLink(value) {
    if (typeof value !== "string" || value.length > 1500 || !/^https:\/\//i.test(value)) return undefined;
    try {
      const url = new URL(value);
      if (url.username || url.password || !url.hostname.includes(".")) return undefined;
      return url.href.replace(/["'()\\\s]/g, (sign) => `%${sign.charCodeAt(0).toString(16).padStart(2, "0").toUpperCase()}`);
    } catch { return undefined; }
  }
  const isPictureLink = (value) => Boolean(value) && pictureLink(value) === value;
  const readPictures = picked(Object.fromEntries(PICTURES.map((kind) => [kind, (id) => (isPictureId(id) ? id : pictureLink(id))])));
  const readCrop = picked(Object.fromEntries(PICTURES.map((kind) => [kind, (at) => {
    const spot = Array.isArray(at) && at.length === 2 ? at.map((n) => whole(n, 0, 1000)) : [undefined];
    return spot.includes(undefined) ? undefined : spot;
  }])));
  // Places en millièmes de la largeur du profil (x) et en pixels depuis le haut (y) ; un trait du dessin : des couples x, y en millièmes de la bannière.
  const DECO = {
    stickers: listOf(40, group({ k: like(/^[a-z\d]{1,16}$/), x: (v) => whole(v, 0, 1000), y: (v) => whole(v, 0, 6000), s: (v) => whole(v, 24, 240), r: (v) => whole(v, -180, 180), m: name }, ["k", "x", "y"])),
    drawing: listOf(80, group({ c: color, w: (v) => whole(v, 1, 24), p: (v) => { const list = Array.isArray(v) ? v.slice(0, 400).map((n) => whole(n, 0, 1000)) : []; return list.length > 3 && list.length % 2 === 0 && !list.includes(undefined) ? list : undefined; } }, ["p"])),
    pictures: (v) => { const out = v && typeof v === "object" ? readPictures(v) : {}; return Object.keys(out).length ? out : undefined; },
    crop: (v) => { const out = v && typeof v === "object" ? readCrop(v) : {}; return Object.keys(out).length ? out : undefined; }, // où l'image est placée : [x, y] en millièmes
  };
  const cleanDeco = (deco) => (deco && typeof deco === "object" ? picked(DECO)(deco) : {});

  function cleanSkin(skin) {
    const s = skin && typeof skin === "object" ? skin : {};
    return {
      look: name(s.look) ?? "",
      shade: one("dark", "light", "system")(s.shade) ?? "",
      theme: one("dark", "gray", "light", "system")(s.theme) ?? "dark",
      accent: color(s.accent) ?? "",
      radius: whole(s.radius, 0, 32) ?? 14,
      density: one("1", "0.75", "1.25")(s.density) ?? "1",
      ...cleanTune(s.tune),
      ...cleanFx(s.fx),
    };
  }
  // La couleur de coalition est lue sur la page, écrite « rgb(32, 163, 158) ».
  function hexOf(color) {
    const parts = String(color).match(/^rgb\((\d+), (\d+), (\d+)\)$/)?.slice(1).map(Number);
    return parts ? `#${parts.map((part) => Math.min(255, part).toString(16).padStart(2, "0")).join("")}` : color;
  }
  // Le style porté, tiré des réglages enregistrés. « Ma coalition » devient sa couleur : les autres n'ont pas forcément la même.
  // Pour l'intra ; profileOf donne celle du profil, qui la remplace dès qu'elle existe.
  const profileOf = ({ profileStyle, ...values }) => ({ ...values, ...(profileStyle && "look" in profileStyle ? profileStyle : {}) });
  function skinOf({ look, shade, theme, accent = "auto", radius, density, tunes, fx }, coalition) {
    return cleanSkin({ look, shade, theme, radius, density, fx, tune: tunes?.[look || "base"], accent: accent === "auto" ? hexOf(coalition) : accent });
  }

  // items vaut null quand la personne garde la disposition par défaut.
  function cleanProfile(profile, { open = true } = {}) {
    if (!profile || typeof profile !== "object") return null;
    const more = profile.more && typeof profile.more === "object" ? cleanDeco(profile.more) : {};
    const items = cleanItems(profile.items, open ? OPEN : PUBLIC);
    return { items, skin: cleanSkin(profile.skin), ...(Object.keys(more).length ? { more } : {}), ...(open ? writtenOf(items, profile) : {}) };
  }
  // Ce qui suit « cleanProfile » sert aussi aux styles partagés par lien (stylecode.js) et aux sauvegardes (backup.js).
  globalThis.I42_CLEAN = { cleanProfile, cleanSkin, cleanTune, cleanFx, cleanDeco, cleanItems, skinOf, profileOf, listed, picked, OPTIONS, CARDS, SINGLE, PERSONAL, whole, one, flag, color, PICTURES, GIF_MAX, PICTURE_MAX, isPicture, isAnimated, isPictureId, pictureId, pictureLink, isPictureLink };
})();
