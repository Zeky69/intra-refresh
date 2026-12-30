// Compte 42beauty : connexion, choix du premier passage, déconnexion.
import { SERVER, ask } from "./api.js";
import { share } from "./profiles.js";
import { KEYS, accountOf, current, forget, keep, text, write } from "./store.js";
import { syncNow } from "./sync.js";

const { local } = chrome.storage;

// ---------- Connexion ----------
const code64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

export async function signIn() {
  const verifier = code64(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = code64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)));
  await local.set({ signing: { verifier, at: Date.now() } });
  await chrome.tabs.create({ url: `${SERVER}/auth/start?c=${challenge}` });
}

// Firefox demande l'accord avant tout envoi de données. Sa fenêtre peut fermer le popup : la connexion continue donc d'ici.
export async function consented() {
  const { wantSignin } = await local.get({ wantSignin: 0 });
  await local.remove("wantSignin");
  if (Date.now() - wantSignin < 5 * 6e4) await signIn();
}

// Accord retiré : ce navigateur oublie le compte.
export async function refused() {
  if ((await accountOf())?.token) await forget(true);
  await local.remove(["publicProfiles", "guestPictures", "marks"]);
  await chrome.storage.session.remove("guestPictures");
}

// Appelé par src/site/connect.js, sur la page affichée après la connexion avec 42.
export async function finish(code) {
  const { signing } = await local.get({ signing: null });
  if (!signing || Date.now() - signing.at > 15 * 6e4) throw new Error("expired");
  await local.remove("signing");
  const { token, login, saved } = await ask("POST", "/api/claim", { body: { code, verifier: signing.verifier } });
  const values = await current();
  // Rien de personnalisé ici, ou rien encore sur le compte : pas de question à poser.
  const touched = Boolean(values["board-home"] || values["board-profile"] || values.look || values.friends?.length
    || Object.keys(values.boardNotes ?? {}).length);
  await local.set({ account: { token, login, rev: 0, seen: {}, pending: saved && touched } });
  if (saved && !touched) await settle("account"); else if (!saved) await syncNow();
  // Compte tout neuf : son style est montré aux autres, sauf s'il le coupe (onglet Compte). L'invitation à se connecter le dit.
  // Un compte qui existait déjà garde son choix.
  if (!saved) await share(true).catch(() => {}); // sans réponse, la connexion est faite quand même
  return { login, choose: saved && touched, fresh: !saved };
}

// Premier passage dans ce navigateur : garder la version du compte, ou celle d'ici.
export async function settle(choice) {
  const account = await accountOf();
  if (!account?.token) throw new Error("expired");
  if (choice === "account") {
    const answer = await ask("POST", "/api/sync", { token: account.token, body: { since: 0, changes: {} } });
    // Ce que le compte ne connaît pas reste comme ici, et partira à la prochaine synchronisation.
    const seen = Object.fromEntries(Object.entries(answer.values).map(([key, value]) => [key, text(value)]));
    await keep({ pending: false, rev: answer.rev, public: answer.public, seen });
    await write(answer.values);
  } else {
    // Tout est envoyé, même ce qui est vide ici : le compte devient la copie de ce navigateur.
    const values = await current();
    await keep({ pending: false, seen: Object.fromEntries(KEYS.map((key) => [key, `not ${text(values[key])}`])) });
  }
  return syncNow();
}

// ---------- Départ ----------
export async function signOut() {
  const account = await accountOf();
  if (account?.token) await ask("POST", "/api/logout", { token: account.token }).catch(() => {});
  await forget();
}

// Tous les navigateurs de ce compte. Sans réponse du serveur, rien ne change ici : on ne croit pas que c'est fait.
export async function signOutAll() {
  const account = await accountOf();
  await ask("POST", "/api/logout/all", { token: account.token });
  await forget();
}

export async function erase() {
  const account = await accountOf();
  await ask("DELETE", "/api/account", { token: account.token });
  await forget();
}
