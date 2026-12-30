// Connexion avec 42, sessions, et fin de compte.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { withClientSecret } from "../client-secrets.mjs";
import { API_42, backTo, CLIENT_ID, SECURE } from "./config.js";
import { db, sql, together } from "./database.js";
import { finishErasures, noteErasure } from "./effacements.js";
import { bodyOf, limit, page, Refusal } from "./http.js";
import { saved, writable } from "./miroir.js";
import { filesOf } from "./pictures.js";
import { forgetLinked } from "./relais.js";
import { signedIn } from "./pages/connexion.js";
import { problem } from "./pages/erreurs.js";

const DAY = 864e5;
const SESSION = 180 * DAY;
const hash = (text) => createHash("sha256").update(text).digest("base64url");
const secret = () => randomBytes(32).toString("base64url");
const isKey = (text) => typeof text === "string" && /^[\w-]{43}$/.test(text);
function same(a, b) {
  const [x, y] = [Buffer.from(String(a)), Buffer.from(String(b))];
  return x.length === y.length && timingSafeEqual(x, y);
}

// Valeurs courtes gardées en mémoire, avec une fin de vie et une taille limitée.
class Brief {
  constructor(life, max = 5000) { Object.assign(this, { life, max, map: new Map() }); }
  set(key, value) {
    if (this.map.size >= this.max) this.map.delete(this.map.keys().next().value);
    this.map.set(key, { value, end: Date.now() + this.life });
  }
  take(key) {
    const found = this.map.get(key);
    this.map.delete(key);
    return found && found.end > Date.now() ? found.value : undefined;
  }
  sweep() { for (const [key, { end }] of this.map) if (end <= Date.now()) this.map.delete(key); }
}
const states = new Brief(10 * 6e4);
const codes = new Brief(5 * 6e4);
setInterval(() => { states.sweep(); codes.sweep(); }, 6e4).unref();

const tidy = () => sql("DELETE FROM sessions WHERE seen < ?").run(Date.now() - SESSION);
tidy();
setInterval(tidy, DAY / 24).unref();

export function userOf(request) {
  const token = request.headers.authorization?.match(/^Bearer ([\w-]{43})$/)?.[1];
  const found = token
    && sql("SELECT s.hash, s.seen, u.id, u.login, u.rev FROM sessions s JOIN users u ON u.id = s.user WHERE s.hash = ?").get(hash(token));
  if (!found || found.seen < Date.now() - SESSION) throw new Refusal(401, "Signed out.");
  if (found.seen < Date.now() - DAY) sql("UPDATE sessions SET seen = ? WHERE hash = ?").run(Date.now(), found.hash);
  limit(`user ${found.id}`, 120);
  return found;
}

// ---------- Connexion avec 42 ----------
const stateCookie = (value, age) => ({ "set-cookie": `state=${value}; Path=/auth; HttpOnly; SameSite=Lax; Max-Age=${age}${SECURE ? "; Secure" : ""}` });

// L'extension garde une clé secrète et n'envoie que son empreinte : seul le navigateur qui a commencé peut terminer.
export function start(request, url) {
  const challenge = url.searchParams.get("c");
  if (!isKey(challenge)) throw new Refusal(400, "Start from the extension.");
  const state = secret();
  const back = backTo(request);
  states.set(state, { challenge, back });
  const to = new URL("/oauth/authorize", API_42);
  to.search = new URLSearchParams({ client_id: CLIENT_ID, redirect_uri: back, response_type: "code", scope: "public", state });
  return { status: 302, headers: { location: to.href, ...stateCookie(state, 600) } };
}
// Le secret vient de 42-secrets. Si 42 le refuse, il est renouvelé puis la demande est réessayée.
async function tokenFor(code, back) {
  const { access_token: token, error } = await withClientSecret(async (key) => {
    const answer = await fetch(new URL("/oauth/token", API_42), {
      method: "POST", signal: AbortSignal.timeout(15000),
      body: new URLSearchParams({ grant_type: "authorization_code", client_id: CLIENT_ID, client_secret: key, code, redirect_uri: back }),
    });
    const body = await answer.json().catch(() => ({}));
    return body.access_token || body.error ? body : { error: String(answer.status) };
  });
  if (!token) throw new Error(`token ${error}`);
  return token;
}
// Le jeton de 42 sert une seule fois, pour lire le login. Il n'est jamais enregistré.
async function whoIs(code, back) {
  const token = await tokenFor(code, back);
  const who = await fetch(new URL("/v2/me", API_42), { signal: AbortSignal.timeout(15000), headers: { authorization: `Bearer ${token}` } });
  if (!who.ok) throw new Error(`me ${who.status}`);
  const me = await who.json();
  if (!Number.isInteger(me.id) || !/^[\w-]{1,40}$/.test(me.login)) throw new Error("me");
  return { id: me.id, login: me.login.toLowerCase() };
}
export async function callback(request, url) {
  const forget = stateCookie("", 0);
  const state = url.searchParams.get("state") ?? "";
  const cookie = request.headers.cookie?.match(/(?:^|; )state=([\w-]{43})(?:;|$)/)?.[1] ?? "";
  const { challenge, back } = states.take(state) ?? {};
  if (!challenge || !same(state, cookie)) return page(400, problem("This sign-in has expired."), forget);
  const code = url.searchParams.get("code");
  if (!code) return page(400, problem("You did not allow the sign-in."), forget);
  let me;
  try { me = await whoIs(code, back); } catch (error) {
    console.error("42 :", error.message);
    return page(502, problem("42 did not answer correctly."), forget);
  }
  const { id, login } = me;
  writable();
  together(() => {
    // Login repris par quelqu'un d'autre : l'ancien compte le libère, et son profil n'est plus public.
    const old = sql("SELECT id FROM users WHERE login = ? AND id <> ?").get(login, id);
    if (old) {
      sql("DELETE FROM profiles WHERE user = ?").run(old.id);
      sql("UPDATE users SET login = ? WHERE id = ?").run(`#${old.id}`, old.id);
    }
    sql("INSERT INTO users (id, login) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET login = excluded.login").run(id, login);
  });
  await saved();
  const pass = secret();
  codes.set(pass, { challenge, user: id, login });
  return page(200, signedIn(login, pass), forget);
}
export async function claim(request) {
  const { code, verifier } = await bodyOf(request, 1000);
  if (!isKey(code) || !isKey(verifier)) throw new Refusal(400, "Invalid code.");
  writable(); // avant de prendre le code : il ne sert qu'une fois
  const found = codes.take(code);
  if (!found || !same(hash(verifier), found.challenge)) throw new Refusal(400, "This sign-in has expired.");
  const token = secret();
  sql("INSERT INTO sessions (hash, user, seen) VALUES (?, ?, ?)").run(hash(token), found.user, Date.now());
  await saved();
  return { token, login: found.login, saved: Boolean(sql("SELECT 1 FROM saved WHERE user = ? AND key NOT IN ('mark', 'open') LIMIT 1").get(found.user)) };
}

// ---------- Fin ----------
export async function signOut(user) {
  sql("DELETE FROM sessions WHERE hash = ?").run(user.hash);
  await saved();
  return { ok: true };
}
// Partout à la fois : un ordinateur perdu ou resté ouvert.
export async function signOutAll(user) {
  sql("DELETE FROM sessions WHERE user = ?").run(user.id);
  await saved();
  return { ok: true };
}
// Efface dans la base puis dans toutes les sauvegardes. what : « account » ou « profile ».
export async function eraseEverywhere(what, user, work) {
  together(() => { noteErasure(what, user.id); work(); });
  await saved();
  // La personne est déjà effacée de la base. Si une sauvegarde résiste, c'est noté et retenté : sa demande n'échoue pas pour ça.
  try {
    finishErasures();
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)"); // et du journal d'écriture
  } catch (error) { console.error(`Effacement à terminer plus tard : ${error.message}`); }
}
export async function eraseAccount(user) {
  const dropFiles = filesOf(user);
  await forgetLinked(user.id);
  await eraseEverywhere("account", user, () => sql("DELETE FROM users WHERE id = ?").run(user.id));
  dropFiles();
  return { ok: true };
}
