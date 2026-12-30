// Un style à partager : { v, skin, mine?, home?, profile? } (mine : l'apparence du profil, quand elle est à part), et le texte court qui le porte dans une adresse.
// Tout passe par le même filtre à l'aller et au retour. Ce que la personne a écrit (titres, textes, liens, dates, objectifs) ne part
// jamais : d'une disposition, seules la place et l'apparence des cartes sont gardées.
// Ce fichier pose I42_STYLE. Il se charge partout : fond, popup, scripts de contenu et Node. Il lui faut clean.js.
(() => {
  const { cleanItems, cleanSkin, listed, picked, skinOf, profileOf, one, OPTIONS, CARDS, SINGLE } = globalThis.I42_CLEAN;
  // Le style est après « # » : cette partie d'une adresse reste dans le navigateur, elle n'est jamais envoyée au serveur.
  const PAGE = "https://42intra.codeky.fr/style#";
  const VERSION = 1;
  const CODE_MAX = 16000; // longueur du code dans l'adresse
  const TEXT_MAX = 64000; // une fois décompressé : un petit code ne peut pas remplir la mémoire
  const typeOf = (id) => String(id).split("-")[0];

  // ---------- Le filtre ----------
  const WORN = ["skin", "light", "edge", "round", "font", "bar", "barh", "ring", "cell", "bg", "size", "color", "title", "grow", "photo", "dim", "blur", "position", "hide", "order", "tries", "stars", "pool", "failed",
    "tsize", "tline", "tspace", "tweight", "talign", "tplace", "tcolor"];
  const options = picked({ ...Object.fromEntries(WORN.map((key) => [key, OPTIONS[key]])), side: one("left") });
  const isWorn = (key) => key === "side" || WORN.includes(key);
  // L'accueil n'est jamais montré aux autres : ses cartes privées (notes, tâches, amis…) peuvent dire où elles sont, pas ce qu'elles contiennent.
  const HOME_ONLY = ["agenda", "evals", "wins", "friends", "expertises"];
  const HOME = [
    ...CARDS.filter((type) => type !== "marks"), ...HOME_ONLY, "notes", "todo", "timer", "goal", "floors", "next",
  ];
  const inHome = listed(HOME, [...SINGLE, ...HOME_ONLY]);
  const inHomeAgain = listed(["friends"], []); // la carte des amis peut être là plusieurs fois
  const RULES = {
    home: { accepts: (id, type) => inHome(id, type) || inHomeAgain(id, type), options },
    profile: { accepts: listed(CARDS, SINGLE), options },
  };
  const PAGES = Object.keys(RULES);

  function clean(style) {
    if (!style || typeof style !== "object" || !style.skin || typeof style.skin !== "object") return null;
    const out = { v: VERSION, skin: cleanSkin(style.skin), ...(style.mine && typeof style.mine === "object" ? { mine: cleanSkin(style.mine) } : {}) };
    for (const page of PAGES) {
      const items = cleanItems(style[page], RULES[page]);
      if (items) out[page] = items;
    }
    return out;
  }
  // Même filtre, mais dit ce qui ne va pas : « broken » (illisible) ou « newer » (fait par une version plus récente).
  function check(style) {
    if (Number.isInteger(style?.v) && style.v > VERSION) throw new Error("newer");
    const cleaned = style?.v === VERSION ? clean(style) : null;
    if (!cleaned) throw new Error("broken");
    if (globalThis.I42_LOOKS && [cleaned.skin, cleaned.mine ?? cleaned.skin].some(({ look }) => !Object.hasOwn(globalThis.I42_LOOKS, look))) throw new Error("newer");
    return cleaned;
  }

  // ---------- Réglages enregistrés vers style, et retour ----------
  // Les cartes ajoutées sont renumérotées : leur vrai numéro dit quand elles ont été créées.
  function styleOf(values, coalition, withCards) {
    const apart = values.profileStyle && "look" in values.profileStyle ? { mine: skinOf(profileOf(values), coalition) } : {};
    const style = clean({ skin: skinOf(values, coalition), ...apart, ...(withCards ? { home: values["board-home"], profile: values["board-profile"] } : {}) });
    let count = 0;
    for (const page of PAGES) for (const item of style[page] ?? []) if (item.id.includes("-")) item.id = `${typeOf(item.id)}-${++count}`;
    return style;
  }

  // Les réglages à enregistrer pour porter ce style. own : ceux d'ici.
  function worn({ tune, ...skin }, tunes = {}) {
    const { [skin.look || "base"]: gone, ...rest } = tunes;
    return { ...skin, accent: skin.accent || "auto", tunes: tune ? { ...rest, [skin.look || "base"]: tune } : rest, fx: skin.fx ?? {} };
  }
  const settingsOf = ({ skin, mine }, own = {}) => ({ ...worn(skin, own.tunes), profileStyle: mine ? worn(mine, own.profileStyle?.tunes) : {} });
  // Une disposition reçue garde ce que tu as écrit : ta première carte de notes prend la place de sa première carte de notes, et ainsi de suite.
  const unique = (type, i) => `${type}-${Date.now().toString(36)}${i.toString(36)}`;
  function adopt(items, mine, fresh = unique) {
    const left = (Array.isArray(mine) ? mine : []).filter((item) => typeof item?.id === "string");
    return items.map(({ o, ...item }, i) => {
      const type = typeOf(item.id);
      const at = left.findIndex(({ id }) => typeOf(id) === type && (id === type) === (item.id === type));
      const own = at < 0 ? null : left.splice(at, 1)[0];
      const written = Object.fromEntries(Object.entries(own?.o ?? {}).filter(([key]) => !isWorn(key)));
      const all = { ...o, ...written };
      return { ...item, id: own?.id ?? (item.id === type ? type : fresh(type, i)), ...(Object.keys(all).length ? { o: all } : {}) };
    });
  }
  function boardsOf(style, mine = {}) {
    return Object.fromEntries(PAGES.filter((page) => style[page]).map((page) => [`board-${page}`, adopt(style[page], mine[`board-${page}`])]));
  }

  // ---------- Le code ----------
  const to64 = (bytes) => btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))
    .replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  const from64 = (text) => Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0));

  async function through(bytes, stream, max = Infinity) {
    const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
    const parts = [];
    let size = 0;
    for (let next; !(next = await reader.read()).done;) {
      size += next.value.length;
      if (size > max) {
        reader.cancel().catch(() => {});
        throw new Error("broken");
      }
      parts.push(next.value);
    }
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  }

  // Première lettre : « z » compressé, « j » tel quel.
  async function encode(style) {
    const bytes = new TextEncoder().encode(JSON.stringify(clean(style)));
    if (typeof CompressionStream !== "function") return `j${to64(bytes)}`;
    return `z${to64(await through(bytes, new CompressionStream("deflate-raw")))}`;
  }
  async function decode(code) {
    const [, kind, body] = (typeof code === "string" && code.length <= CODE_MAX && code.match(/^([zj])([\w-]+)$/)) || [];
    if (!body) throw new Error("broken");
    let style;
    try {
      const bytes = kind === "z" ? await through(from64(body), new DecompressionStream("deflate-raw"), TEXT_MAX) : from64(body);
      style = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch { throw new Error("broken"); }
    return check(style);
  }

  globalThis.I42_STYLE = { PAGE, VERSION, TEXT_MAX, clean, check, styleOf, settingsOf, adopt, boardsOf, encode, decode };
})();
