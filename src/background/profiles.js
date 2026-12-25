// Profils publics : envoyer le tien, lire celui des autres.
import "../shared/clean.js";
import { ask } from "./api.js";
import { allowed } from "./consent.js";
import { accountOf, current, keep, text } from "./store.js";

const { sync, local } = chrome.storage;
const { cleanProfile, profileOf: worn, skinOf } = globalThis.I42_CLEAN;

export async function publish(account) {
  const [values, { coalition }] = await Promise.all([current(), local.get({ coalition: "" })]);
  const profile = cleanProfile({ items: values["board-profile"], skin: skinOf(worn(values), coalition), more: values.deco });
  const body = JSON.stringify(profile);
  if (body === account.published) return;
  await ask("PUT", "/api/profile", { token: account.token, body: profile });
  await keep({ published: body, public: true });
}

export async function share(on) {
  const account = await accountOf();
  if (!account?.token || (on && !await allowed())) throw new Error("Signed out");
  if (on) await publish({ ...account, published: "" });
  else {
    await ask("DELETE", "/api/profile", { token: account.token });
    await keep({ public: false, published: "" });
  }
}

// La liste des profils partagés est demandée en entier : le serveur ne sait pas quel profil est regardé, sauf s'il est partagé.
// Elle est redemandée à chaque profil ouvert : un style changé se voit dès le rechargement de la page.
// Réponse : null si la personne ne veut pas voir le style des autres, sinon { profile }, où profile vaut null pour quelqu'un
// qui ne partage rien.
export async function profileOf(login) {
  const { seeOthers, on } = await sync.get({ seeOthers: true, on: true });
  if (!seeOthers || !on || !await allowed(["browsingActivity"])) return null; // le profil demandé dit quelle page est ouverte
  const { publicProfiles: kept } = await local.get({ publicProfiles: { list: {}, bodies: {} } });
  // Serveur absent : on garde ce qu'on connaît déjà.
  const list = await ask("GET", "/api/profiles").catch(() => kept.list);
  const bodies = Object.fromEntries(Object.entries(kept.bodies).filter(([name]) => Object.hasOwn(list, name)));
  const rev = Object.hasOwn(list, login) ? list[login] : 0;
  if (rev && bodies[login]?.rev !== rev) {
    const body = await ask("GET", `/api/profiles/${encodeURIComponent(login)}`).catch(() => null);
    if (body) {
      delete bodies[login];
      for (const name of Object.keys(bodies).slice(0, -39)) delete bodies[name];
      bodies[login] = { ...cleanProfile(body), rev };
    }
  }
  const next = { list, bodies };
  if (text(next) !== text(kept)) await local.set({ publicProfiles: next });
  return { profile: bodies[login] ?? null };
}
