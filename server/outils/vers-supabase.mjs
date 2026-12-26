// Copie la base d'ici sur Supabase, puis vérifie. Le serveur doit être arrêté. Les tables : server/supabase/schema.sql.
//   node server/outils/vers-supabase.mjs                la première fois : refuse si Supabase a déjà des comptes
//   node server/outils/vers-supabase.mjs --remplacer    après une restauration : ce que Supabase contient est remplacé par la base d'ici
import "./reglages.mjs";
import { takeLock } from "../src/verrou.js";

const stop = (text) => { console.error(text); process.exit(1); };
if (!takeLock(0)) stop("Le serveur tourne. Arrête-le d'abord : pm2 stop 42beauty");
const { DatabaseSync } = await import("node:sqlite");
const { DATA } = await import("../src/config.js");
const { SCHEMA } = await import("../src/schema.js");
const { call, putFile, REMOTE } = await import("../src/supabase.js");
const { TABLES } = await import("../src/tables.js");
if (!REMOTE) stop("SUPABASE_URL et SUPABASE_SECRET_KEY manquent dans server/.env.");

const db = new DatabaseSync(DATA);
db.exec(`PRAGMA secure_delete = ON; ${SCHEMA}`);
const rows = (name) => db.prepare(`SELECT ${TABLES[name][0].join(", ")} FROM ${name}`).all().map((row) => ({ ...row }));
async function there() {
  const all = Object.fromEntries(Object.keys(TABLES).map((name) => [name, []]));
  for (let after = -1; after !== null;) {
    const page = await call("i42_dump", { after, most: 200 });
    for (const name of Object.keys(TABLES)) if (name === "counts") all.counts = page.counts; else all[name].push(...page[name]);
    after = page.last;
  }
  return all;
}

const before = await there().catch((error) => stop(`Supabase ne répond pas (${error.message}). La base d'ici n'a pas changé.`));
if ((before.users.length || before.counts.length) && !process.argv.includes("--remplacer")) stop(`Supabase a déjà des données (comptes : ${before.users.length}) : rien n'a été changé.`);

// Les images quittent la base pour le stockage de fichiers.
let files = 0;
for (const { user, kind, id, data } of db.prepare("SELECT user, kind, id, data FROM pictures WHERE data <> ''").all()) {
  const [, type, body] = data.match(/^data:([^;]+);base64,(.*)$/);
  await putFile(`${user}/${kind}-${id}`, type, Buffer.from(body, "base64"));
  files += 1;
}
// Cette ligne dit aussi au serveur que la copie a été faite (miroir.js). Le vrai total vient de GitHub.
if (!db.prepare("SELECT 1 FROM counts WHERE name = 'downloads'").get()) db.exec("INSERT INTO counts (name, n) VALUES ('downloads', 0)");
const ops = [
  ...before.users.map(({ id }) => ({ t: "users", k: { id }, row: null })),
  ...Object.keys(TABLES).flatMap((t) => rows(t).map((row) => ({ t, k: {}, row }))),
];
for (let i = 0; i < ops.length; i += 200) await call("i42_apply", { ops: ops.slice(i, i + 200) });

// Chaque ligne est comparée : Supabase doit avoir exactement la même chose.
const after = await there();
const flat = (list, name) => list.map((row) => JSON.stringify(TABLES[name][0].map((column) => row[column]))).sort().join("\n");
for (const name of Object.keys(TABLES)) if (flat(rows(name), name) !== flat(after[name], name)) stop(`La table ${name} n'est pas identique sur Supabase. La base d'ici n'a pas changé.`);
console.log(`Copie vérifiée. ${Object.keys(TABLES).map((name) => `${name} : ${after[name].length}`).join(", ")}, fichiers envoyés : ${files}`);
db.close();
