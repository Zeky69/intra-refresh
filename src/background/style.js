// Styles reçus (lien ou fichier) et sauvegardes : ce qui est remplacé ici, et le retour au style d'avant.
// La page du site et le popup ne font que demander : rien n'est enregistré sans repasser par le filtre.
import "../shared/clean.js";
import "../shared/looks.js";
import "../shared/stylecode.js";
import "../shared/backup.js";
import { BOARDS, NEAR, current, text, write } from "./store.js";

const { sync, local } = chrome.storage;
const { boardsOf, check, decode, settingsOf } = globalThis.I42_STYLE;
const { cleanValues } = globalThis.I42_FILES;

const keptStyle = async () => (await local.get({ styleBefore: null })).styleBefore;

// Les réglages partent en une fois : les pages ouvertes ne changent d'allure qu'une fois, et un refus du navigateur ne laisse rien à moitié fait.
async function put(values) {
  const apart = (key) => NEAR.includes(key) || BOARDS.includes(key);
  const plain = Object.entries(values).filter(([key]) => !apart(key));
  const [gone, set] = [plain.filter(([, value]) => value === null), plain.filter(([, value]) => value !== null)];
  try { await sync.set(Object.fromEntries(set)); } catch { throw new Error("full"); }
  if (gone.length) await sync.remove(gone.map(([key]) => key));
  await write(Object.fromEntries(Object.entries(values).filter(([key]) => apart(key))));
}

export const readStyle = ({ code }) => decode(code);

// Ce qui est remplacé est gardé. Après plusieurs styles essayés de suite, c'est toujours le tien qui est gardé, pas l'avant-dernier essai :
// un réglage encore comme un essai l'avait mis (« after ») n'est pas à toi. S'il a changé depuis, il l'est redevenu.
export async function wearStyle({ code, style: given, cards = false }) {
  const style = code ? await decode(code) : check(given);
  const now = await current();
  const next = { ...settingsOf(style, now), ...(cards ? boardsOf(style, now) : {}) };
  const kept = await keptStyle();
  const tried = (key) => Boolean(kept) && Object.hasOwn(kept.after, key) && text(now[key]) === kept.after[key];
  const keys = new Set([...Object.keys(kept?.before ?? {}).filter(tried), ...Object.keys(next)]);
  const before = Object.fromEntries([...keys].map((key) => [key, tried(key) ? kept.before[key] : now[key] ?? null]));
  const note = (values) => Object.fromEntries([...keys].map((key) => [key, text(values[key])]));
  await local.set({ styleBefore: { before, after: note(now) } });
  try { await put(next); } catch (error) {
    await local.set({ styleBefore: kept });
    throw error;
  }
  // Relu après l'écriture : le navigateur peut ranger les clés dans un autre ordre.
  await local.set({ styleBefore: { before, after: note(await current()) } });
}

export async function styleBack() {
  const kept = await keptStyle();
  if (!kept) return;
  await put(kept.before);
  await local.remove("styleBefore");
}

// Une sauvegarde remplace tout : le style d'avant n'a plus de sens.
export async function restore({ values: given }) {
  const { pictureFiles, ...values } = cleanValues(given).values;
  if (pictureFiles !== undefined) await local.remove("guestPictures").then(() => local.set({ pictureFiles: pictureFiles ?? {} })).catch(() => { throw new Error("full"); });
  await put(values);
  await local.remove("styleBefore");
}
