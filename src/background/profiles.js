// Profils publics : envoyer le tien, lire celui des autres.
import "../shared/clean.js";
import { ask } from "./api.js";
import { allowed } from "./consent.js";
import { accountOf, current, keep, text } from "./store.js";

const { sync, local } = chrome.storage;
const { cleanProfile, profileOf: worn, skinOf } = globalThis.I42_CLEAN;

export async function publish(account) {
  const [values, { coalition }] = await Promise.all([current(), local.get({ coalition: "" })]);
  const profile = cleanProfile({ items: values["board-profile"], skin: skinOf(worn(values), coalition), more: values.deco, kept: values.boardNotes, friends: values.friends }, { open: account.open === true });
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

// La marque à côté du login : la personne vient d'en être informée, le serveur peut la montrer.
export async function informed() {
  const account = await accountOf();
  if (!account?.token || !await allowed()) throw new Error("Signed out");
  const { mark } = await ask("PUT", "/api/mark", { token: account.token });
  await keep({ mark });
}
// La personne sait que tout ce qu'elle pose sur son profil partagé est public : ses notes, tâches et amis peuvent y être envoyés.
export async function opened() {
  const account = await accountOf();
  if (!account?.token || !await allowed()) throw new Error("Signed out");
  const { open } = await ask("PUT", "/api/open", { token: account.token });
  const now = await keep({ open });
  if (now.public) await publish({ ...now, published: "" });
}
// La liste entière aussi, redemandée toutes les dix minutes au plus. Serveur absent ou plus ancien : on garde ce qu'on connaît.
const MARKS_LIFE = 10 * 6e4;
async function marked(login) {
  const { marks } = await local.get({ marks: { list: [], at: 0 } });
  if (Date.now() - marks.at < MARKS_LIFE) return marks.list.includes(login);
  const list = await ask("GET", "/api/marks").catch(() => null);
  if (!Array.isArray(list)) return marks.list.includes(login);
  await local.set({ marks: { list, at: Date.now() } });
  return list.includes(login);
}

// La liste des profils partagés est demandée en entier : le serveur ne sait pas quel profil est regardé, sauf s'il est partagé.
// Elle est redemandée à chaque profil ouvert : un style changé se voit dès le rechargement de la page.
// Réponse : null si la personne ne veut pas voir le style des autres, sinon { profile, mark }, où profile vaut null pour quelqu'un
// qui ne partage rien.
export async function profileOf(login) {
  const { seeOthers, on } = await sync.get({ seeOthers: true, on: true });
  if (!seeOthers || !on || !await allowed(["browsingActivity"])) return null; // le profil demandé dit quelle page est ouverte
  const mark = marked(login);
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
  return { profile: bodies[login] ?? null, mark: await mark };
}
