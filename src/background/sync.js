// Synchronisation : envoie ce qui a changé ici, reçoit ce qui a changé ailleurs.
import { ask } from "./api.js";
import { allowed } from "./consent.js";
import { syncPictures } from "./pictures.js";
import { publish } from "./profiles.js";
import { KEYS, accountOf, current, forget, keep, text, write } from "./store.js";

// Un serveur plus ancien refuse un réglage qu'il ne connaît pas : le reste part quand même, celui-ci plus tard. Du plus récent au plus ancien.
const RECENT = [["plain"], ["fx", "profileStyle", "deco"], ["holy"], ["tunes"]];
async function push(account, changes, more = {}) {
  for (const keys of [...RECENT, []]) {
    try {
      return await ask("POST", "/api/sync", { token: account.token, body: { since: account.rev ?? 0, changes, ...more } });
    } catch (error) {
      if (error.status !== 400 || !RECENT.some((list) => list.some((key) => key in changes))) throw error;
      for (const key of keys) delete changes[key];
    }
  }
  throw new Error("offline");
}

export async function syncNow() {
  let account = await accountOf();
  if (!account?.token || account.pending || !await allowed()) return account;
  try {
    const values = await current();
    const seen = account.seen ?? {};
    const changed = KEYS.filter((key) => text(values[key]) !== (seen[key] ?? "null"));
    const changes = Object.fromEntries(changed.map((key) => [key, values[key] ?? null]));
    let answer = await push(account, changes);
    // Le serveur a remis une sauvegarde : ce navigateur en sait plus que lui, il renvoie tout ce qu'il a.
    const again = Boolean(answer.again);
    if (again) {
      const known = KEYS.filter((key) => !changed.includes(key) || key in changes); // sans les réglages que ce serveur refuse
      answer = await push(account, changes, { copy: Object.fromEntries(known.map((key) => [key, values[key] ?? null])) });
    }
    const next = { ...seen };
    for (const [key, value] of [...Object.entries(changes), ...Object.entries(answer.values)]) next[key] = text(value);
    // Noté avant d'écrire : ce qui vient du serveur n'y repart pas.
    account = await keep({ login: answer.login, rev: answer.rev, seen: next, public: answer.public, mark: answer.mark, open: answer.open, at: Date.now(), error: "" });
    await write(answer.values);
    await syncPictures(account.token, answer.pictures).catch((error) => console.debug("Intra Refresh", error)); // réessayé à la prochaine synchronisation
    if (account.public) await publish(again ? { ...account, published: "" } : account);
    return await accountOf();
  } catch (error) {
    if (error.status === 401) {
      await forget(true);
      return accountOf();
    }
    return keep({ error: error.status ? error.message : "offline" });
  }
}
