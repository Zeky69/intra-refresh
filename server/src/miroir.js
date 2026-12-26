// Supabase garde les données ; la base locale en est la copie de travail, pour répondre tout de suite.
// - Au démarrage, la copie est refaite à partir de Supabase.
// - Chaque écriture se fait ici, puis part là-bas AVANT la réponse (saved). Si elle n'arrive pas : réponse 503, et la copie est refaite.
// - Supabase injoignable : on lit la dernière copie, et on refuse d'écrire. Personne n'est déconnecté.
// Un seul serveur à la fois écrit dans Supabase.
import { db, sql, together } from "./database.js";
import { Refusal } from "./http.js";
import { call, dropFiles, REMOTE } from "./supabase.js";
import { TABLES } from "./tables.js";

const HOUR = 36e5;
const AGAIN = 10000;
const PAGE = 200; // comptes par paquet
let up = !REMOTE;
export const isUp = () => up;
const away = () => new Refusal(503, "Storage is unavailable. Try again in a moment.");
export const writable = () => { if (!up) throw away(); };

// ---------- Ce qui change ici est noté, ligne par ligne ----------
if (REMOTE) {
  db.exec("CREATE TEMP TABLE changed (n INTEGER PRIMARY KEY, t TEXT NOT NULL, a, b, UNIQUE (t, a, b))");
  for (const [name, [, keys]] of Object.entries(TABLES)) {
    for (const [event, row] of [["INSERT", "new"], ["UPDATE", "new"], ["DELETE", "old"]]) {
      db.exec(`CREATE TEMP TRIGGER ${name}_${event} AFTER ${event} ON main.${name} BEGIN
        INSERT OR IGNORE INTO changed (t, a, b) VALUES ('${name}', ${row}.${keys[0]}, ${keys[1] ? `${row}.${keys[1]}` : "''"}); END`);
    }
  }
}
function drain() {
  const list = sql("SELECT t, a, b FROM changed ORDER BY n").all();
  if (list.length) sql("DELETE FROM changed").run();
  return list.map(({ t, a, b }) => {
    const [columns, keys] = TABLES[t];
    const row = sql(`SELECT ${columns.join(", ")} FROM ${t} WHERE ${keys.map((key) => `${key} = ?`).join(" AND ")}`).get(...[a, b].slice(0, keys.length));
    return { t, k: Object.fromEntries(keys.map((key, i) => [key, [a, b][i]])), row: row ? { ...row } : null };
  });
}

// ---------- Envoyer ----------
let queue = [];
let sending = null;
async function send() {
  try {
    while (queue.length) {
      const ops = queue;
      queue = [];
      // Deux essais : refaire les mêmes changements ne change rien.
      await call("i42_apply", { ops }).catch(() => call("i42_apply", { ops }));
    }
  } catch (error) {
    console.error(`Écriture refusée par Supabase (${error.message}). La copie locale va être refaite.`);
    queue = [];
    up = false;
    setTimeout(reopen, 1000).unref();
    throw away();
  } finally { sending = null; }
}
// À attendre avant de répondre à une demande qui a écrit. Les écritures arrivées ensemble partent ensemble.
export async function saved() {
  if (!REMOTE) return;
  writable();
  queue.push(...drain());
  if (!sending && !queue.length) return;
  sending ??= send();
  await sending;
}

// ---------- Reprendre tout ----------
async function load() {
  const all = Object.fromEntries(Object.keys(TABLES).map((name) => [name, []]));
  for (let after = -1; after !== null;) {
    const page = await call("i42_dump", { after, most: PAGE });
    for (const name of Object.keys(TABLES)) if (name !== "counts") all[name].push(...page[name]);
    all.counts = page.counts;
    after = page.last;
  }
  // Sans cette ligne, les données n'ont jamais été copiées là-bas : ne surtout pas vider la base d'ici.
  if (!all.counts.length) throw new Error("Supabase est vide : lance d'abord node server/outils/vers-supabase.mjs");
  together(() => {
    db.exec("DELETE FROM users; DELETE FROM counts");
    for (const [name, [columns]] of Object.entries(TABLES)) {
      const [names, marks] = name === "pictures" ? [[...columns, "data"], "?, ?, ?, ''"] : [columns, columns.map(() => "?").join(", ")];
      const put = db.prepare(`INSERT INTO ${name} (${names.join(", ")}) VALUES (${marks})`);
      for (const row of all[name]) put.run(...columns.map((column) => row[column]));
    }
    db.exec("DELETE FROM changed");
  });
  up = true;
  return all.users.length;
}
let opening = null;
function reopen() {
  opening ??= load()
    .then((n) => console.log(`Supabase : copie à jour (comptes : ${n})`))
    .catch((error) => { console.error(`Supabase injoignable (${error.message}), nouvel essai dans ${AGAIN / 1000} s.`); setTimeout(reopen, AGAIN).unref(); })
    .finally(() => { opening = null; });
  return opening;
}

// Toutes les heures : les images qui ne sont plus à personne s'en vont, et ce qui a changé sans demande (sessions finies) part aussi.
async function tidy() {
  if (!up) return;
  try {
    await saved();
    const lost = await call("i42_orphans");
    if (lost.length) { await dropFiles(lost); console.log(`Images sans propriétaire effacées : ${lost.length}`); }
  } catch (error) { console.error(`Ménage Supabase remis à plus tard : ${error.message}`); }
}
export async function openMirror() {
  if (!REMOTE) return;
  await reopen();
  setInterval(tidy, HOUR).unref();
}
