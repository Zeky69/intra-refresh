// Ce qu'un profil public a le droit de contenir. Même filtre des deux côtés : le serveur avant d'enregistrer, l'extension avant d'afficher.
// Tout ce qui n'est pas listé ici est retiré : notes, tâches, amis, minuteur et objectif restent privés.
(() => {
  const CARDS = ["banner", "milestone", "projects", "logtime", "skills", "marks", "about", "countdown", "links", "level", "stats", "done", "clock", "space"];
  const SINGLE = ["banner", "milestone", "projects", "logtime", "skills", "marks"];
  const HEX = /^#[\da-f]{6}$/i;
  const whole = (value, min, max) => (typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : undefined);
  const one = (...list) => (value) => (list.includes(value) ? value : undefined);
  const flag = (value) => (typeof value === "boolean" ? value : undefined);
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
  const OPTIONS = {
    bg: one("tint", "line", "none"), size: one("s", "l"), color: (v) => (HEX.test(v) ? v : undefined), title: one(false), grow: flag,
    photo: one("color", "plain"), dim: (v) => whole(v, 0, 90), blur: (v) => whole(v, 0, 20), position: one("top", "bottom"),
    hide: (v) => (Array.isArray(v) ? [...new Set(v.filter((part) => /^[a-z]{1,12}$/.test(part)))].slice(0, 16) : undefined),
    label: words(60), text: words(600, true), date: (v) => (/^\d{4}-\d\d-\d\d$/.test(v) ? v : undefined), from: (v) => whole(v, 0, 4e12),
    links: (v) => (Array.isArray(v) ? v.slice(0, 12).map((pair) => (Array.isArray(pair) ? [words(30)(pair[0]), address(pair[1])] : [])).filter(([name, url]) => name && url) : undefined),
    order: one("mark", "name"), tries: one(false), pool: flag, failed: flag,
  };
  function cleanItem(item) {
    if (!item || typeof item !== "object" || typeof item.id !== "string") return null;
    const [type] = item.id.split("-");
    if (!CARDS.includes(type) || !(SINGLE.includes(type) ? item.id === type : /^[a-z]+-[a-z\d]{1,16}$/.test(item.id))) return null;
    const [x, y, w, h] = [whole(item.x, 0, 23), whole(item.y, 0, 2000), whole(item.w, 1, 24), whole(item.h, 1, 200)];
    if ([x, y, w, h].includes(undefined)) return null;
    const out = { id: item.id, x: Math.min(x, 24 - w), y, w, h };
    if (typeof item.s === "string" && /^[a-z]{1,16}$/.test(item.s)) out.s = item.s;
    const o = {};
    if (item.o && typeof item.o === "object") for (const key of Object.keys(OPTIONS)) { const value = Object.hasOwn(item.o, key) ? OPTIONS[key](item.o[key]) : undefined; if (value !== undefined) o[key] = value; }
    if (Object.keys(o).length) out.o = o;
    return out;
  }
  // Réglages du style (looks.js, I42_TUNES).
  const FONT = ["grotesk", "system", "serif", "mono"];
  const TUNES = {
    cards: one("flat", "line", "bold", "float", "clear"), page: one("plain", "gradient", "dots", "grid", "lines"), text: one(...FONT), titles: one(...FONT),
    head: one("small", "big", "huge"), weight: one("light", "medium", "bold"), bars: one("thin", "medium", "thick"), fill: one("solid", "segments", "dots", "stripes"),
    paint: one("accent", "ink", "gradient"), days: one("square", "soft", "round"),
    r: (v) => whole(v, 0, 32), tint: (v) => whole(v, 1, 100), hue: (v) => (HEX.test(v) ? v : undefined),
  };
  function cleanTune(tune) {
    const out = {};
    if (tune && typeof tune === "object") for (const key of Object.keys(TUNES)) { const value = Object.hasOwn(tune, key) ? TUNES[key](tune[key]) : undefined; if (value !== undefined) out[key] = value; }
    return Object.keys(out).length ? { tune: out } : {};
  }
  function cleanSkin(skin) {
    const s = skin && typeof skin === "object" ? skin : {};
    return {
      look: typeof s.look === "string" && /^[a-z]{1,16}$/.test(s.look) ? s.look : "",
      shade: one("dark", "light", "system")(s.shade) ?? "",
      theme: one("dark", "gray", "light", "system")(s.theme) ?? "dark",
      accent: HEX.test(s.accent) ? s.accent : "",
      radius: whole(s.radius, 0, 32) ?? 14,
      density: one("1", "0.75", "1.25")(s.density) ?? "1",
      ...cleanTune(s.tune),
    };
  }
  // items vaut null quand la personne garde la disposition par défaut.
  function cleanProfile(profile) {
    if (!profile || typeof profile !== "object") return null;
    const ids = new Set();
    const items = Array.isArray(profile.items) ? profile.items.slice(0, 40).map(cleanItem).filter((item) => item && !ids.has(item.id) && ids.add(item.id)) : null;
    return { items: items?.length ? items : null, skin: cleanSkin(profile.skin) };
  }
  globalThis.I42_CLEAN = { cleanProfile };
})();
