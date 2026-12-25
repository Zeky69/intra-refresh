// Ce qui est gardé dans ce navigateur : le compte et les réglages synchronisés.
const SETTINGS = [
  "on", "theme", "accent", "radius", "density", "track", "calendar", "skills", "look", "shade", "tunes", "holy", "fx", "profileStyle", "plain",
  "friendsCard", "seeOthers", "friends",
];
export const BOARDS = ["board-home", "board-profile"];
// Gardés dans ce navigateur (trop gros pour son stockage synchronisé), mais envoyés au serveur.
export const NEAR = ["boardNotes", "deco"];
export const KEYS = [...SETTINGS, ...BOARDS, ...NEAR];
const { sync, local } = chrome.storage;
export const text = (value) => (value === undefined || value === null ? "null" : JSON.stringify(value));

// Une seule opération à la fois : deux synchronisations croisées perdraient des changements.
let line = Promise.resolve();
export const inLine = (work) => (line = line.catch(() => {}).then(work));

// ---------- Compte ----------
export const accountOf = async () => (await local.get({ account: null })).account;
export const keep = async (change) => {
  const account = { ...(await accountOf()), ...change };
  await local.set({ account });
  return account;
};
export const forget = (expired = false) => local.set({ account: expired ? { expired: true } : null });

// ---------- Réglages ----------
export async function current() {
  const [far, near] = await Promise.all([sync.get(KEYS), local.get([...BOARDS, ...NEAR])]);
  const values = { ...far, ...Object.fromEntries(NEAR.map((key) => [key, near[key]])) };
  // Une grande disposition peut être gardée hors du stockage synchronisé du navigateur (voir src/board/).
  for (const key of BOARDS) values[key] = far[key] ?? near[key];
  return values;
}

export async function write(values) {
  for (const [key, value] of Object.entries(values)) {
    if (!KEYS.includes(key)) continue;
    if (NEAR.includes(key)) {
      await local.set({ [key]: value ?? {} });
      continue;
    }
    if (value === null) {
      await sync.remove(key);
      if (BOARDS.includes(key)) await local.remove(key);
      continue;
    }
    try {
      await sync.set({ [key]: value });
      if (BOARDS.includes(key)) await local.remove(key);
    } catch {
      await sync.remove(key);
      await local.set({ [key]: value });
    }
  }
}
