// Les fichiers enregistrés par la personne : un style à partager, ou la sauvegarde de tout ce qu'elle a réglé et écrit.
// Une sauvegarde est relue clé par clé : ce qui est inconnu ou de la mauvaise forme est laissé de côté. Jamais de compte ni de jeton dedans.
// Ce fichier pose I42_FILES. Calculs purs : il se charge aussi dans Node. Il lui faut clean.js et stylecode.js.
(() => {
  const { cleanItems, cleanTune, cleanFx, cleanDeco, isPicture, isPictureId, picked, OPTIONS, whole, one, flag, color } = globalThis.I42_CLEAN;
  const { check } = globalThis.I42_STYLE;
  const APP = "intra-refresh";
  const VERSION = 1;
  const FILE_MAX = 13e6;

  // Un nom de clé venu d'un fichier : court, et jamais celui d'un outil de JavaScript (« constructor »).
  const isName = (key) => /^[a-z]{1,16}$/i.test(key) && !(key in {});
  const isCard = (id) => /^[a-z]{1,16}(-[a-z\d]{1,24})?$/.test(id) && !(id.split("-")[0] in {});
  const isGroup = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
  const group = (max, isKey, read) => (value) => {
    if (!isGroup(value)) return undefined;
    const pairs = Object.entries(value).filter(([key]) => isKey(key)).slice(0, max).map(([key, item]) => [key, read(item)]);
    return Object.fromEntries(pairs.filter(([, item]) => item !== undefined));
  };

  // ---------- Dispositions ----------
  // L'apparence passe par le filtre habituel. Le reste est à la personne (textes, liens, objectifs) : seule la forme est vérifiée,
  // pour ne rien perdre d'une carte ajoutée plus tard.
  const { label, text, links, date, from, ...WORN } = OPTIONS;
  const wornOf = picked(WORN);
  function plain(value, deep = 2) {
    if (typeof value === "boolean" || Number.isFinite(value)) return value;
    if (typeof value === "string") return value.length <= 4000 ? value : undefined;
    if (!Array.isArray(value) || !deep || value.length > 100) return undefined;
    const list = value.map((item) => plain(item, deep - 1));
    return list.includes(undefined) ? undefined : list;
  }
  function options(o) {
    const rest = Object.entries(o).filter(([key]) => isName(key) && !Object.hasOwn(WORN, key)).slice(0, 40);
    const own = rest.map(([key, value]) => [key, key === "links" ? shortcuts(value) : plain(value)]);
    return { ...wornOf(o), ...Object.fromEntries(own.filter(([, value]) => value !== undefined)) };
  }
  // Un raccourci en cours d'écriture n'a pas encore d'adresse : il est gardé. « javascript: » ne passe pas.
  const isPair = (pair) => Array.isArray(pair) && pair.length === 2 && pair.every((word) => typeof word === "string" && word.length <= 2000);
  const shortcuts = (list) => (Array.isArray(list) ? list.slice(0, 100).filter((pair) => isPair(pair) && (!pair[1] || /^https?:\/\//i.test(pair[1]))) : undefined);
  const board = (list) => cleanItems(list, { accepts: isCard, options, max: 100 }) ?? undefined;

  // ---------- Notes, tâches, minuteurs ----------
  function task(value) {
    if (!isGroup(value) || typeof value.text !== "string" || value.text.length > 1000 || !Number.isFinite(value.at)) return undefined;
    return { text: value.text, done: Boolean(value.done), at: value.at };
  }
  function note(value) {
    if (typeof value === "string") return value;
    if (Array.isArray(value)) return value.map(task).filter(Boolean);
    if (Number.isFinite(value?.end)) return { end: value.end };
    return Number.isFinite(value?.left) ? { left: value.left } : undefined;
  }
  const isLogin = (login) => typeof login === "string" && /^[\w-]{1,40}$/.test(login);

  // ---------- Chaque réglage ----------
  // [filtre, taille permise]. Le navigateur refuse plus de 8 Ko par réglage synchronisé ; les dispositions et les notes ont leur place à part.
  const SMALL = 8000;
  const look = (value) => Object.fromEntries(["look", "shade", "theme", "accent", "radius", "density", "tunes", "fx"]
    .map((key) => [key, key in value ? SETTINGS[key](value[key]) : undefined]).filter(([, item]) => item !== undefined));
  const SETTINGS = {
    on: flag, track: flag, calendar: flag, skills: flag, friendsCard: flag, seeOthers: flag, palette: flag,
    theme: one("dark", "gray", "light", "system"), shade: one("", "dark", "light", "system"), density: one("0.75", "1", "1.25"),
    accent: (value) => (value === "auto" ? value : color(value)), radius: (value) => whole(value, 0, 32),
    look: (value) => (value === "" || (typeof value === "string" && isName(value) && value === value.toLowerCase()) ? value : undefined),
    tunes: group(60, isName, (tune) => cleanTune(tune).tune),
    fx: (value) => (isGroup(value) ? cleanFx(value).fx ?? {} : undefined),
    profileStyle: (value) => (isGroup(value) ? look(value) : undefined),
    plain: group(20, isName, (value) => (value === true ? true : undefined)),
    holy: group(20, isName, (value) => color(value) ?? (typeof value === "string" && /^[a-z]{0,16}$/.test(value) ? value : undefined)),
    friends: (list) => (Array.isArray(list) ? [...new Set(list.filter(isLogin))] : undefined),
  };
  const CHECKS = {
    ...Object.fromEntries(Object.entries(SETTINGS).map(([key, read]) => [key, [read, SMALL]])),
    "board-home": [board, 1e5], "board-profile": [board, 1e5], boardNotes: [group(400, isCard, note), 2e6],
    deco: [(value) => (isGroup(value) ? cleanDeco(value) : undefined), 1e5],
    pictureFiles: [group(2, isPictureId, (data) => (isPicture(data) ? data : undefined)), 8.6e6], // les images dont « deco » porte l'empreinte
  };
  const KEYS = Object.keys(CHECKS);

  // null veut dire « rien d'enregistré » : le réglage reprend sa valeur par défaut. refused : les réglages connus mais illisibles.
  function cleanValues(given) {
    const [values, refused] = [{}, []];
    for (const key of KEYS) {
      if (!isGroup(given) || !Object.hasOwn(given, key)) continue;
      const [read, max] = CHECKS[key];
      const value = given[key] === null ? null : read(given[key]);
      if (value === undefined || JSON.stringify(value).length > max) refused.push(key); else values[key] = value;
    }
    return { values, refused };
  }

  // ---------- Écrire et lire un fichier ----------
  const write = (kind, content) => `${JSON.stringify({ app: APP, kind, ...content }, null, 1)}\n`;
  const styleFile = (style) => write("style", style);
  const backupFile = (values, version, at = Date.now()) => write("backup", {
    v: VERSION, version, at: new Date(at).toISOString(), values: Object.fromEntries(KEYS.map((key) => [key, values[key] ?? null])),
  });
  // Rend { kind: "style", style } ou { kind: "backup", at, values, refused }.
  function read(source) {
    let file = null;
    try { file = source.length <= FILE_MAX ? JSON.parse(source) : null; } catch {}
    if (file?.app !== APP) throw new Error("broken");
    if (file.kind === "style") return { kind: "style", style: check(file) };
    if (file.kind !== "backup") throw new Error("broken");
    if (file.v > VERSION) throw new Error("newer");
    const { values, refused } = cleanValues(file.values);
    if (!Object.keys(values).length) throw new Error("broken");
    return { kind: "backup", at: Date.parse(file.at) || 0, values, refused };
  }

  globalThis.I42_FILES = { KEYS, FILE_MAX, cleanValues, styleFile, backupFile, read };
})();
