// Remet une sauvegarde à la place de la base. Le serveur doit être arrêté. L'ancienne base est mise de côté, jamais effacée.
//   node server/outils/restaurer.mjs              liste les sauvegardes
//   node server/outils/restaurer.mjs <fichier>    en remet une (son nom suffit)
import { FROM } from "./reglages.mjs";
import { existsSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { ASIDE, BACKUPS, copiesIn, inspect, timeOf } from "../src/copies.js";
import { restore } from "../src/restauration.js";
import { takeLock } from "../src/verrou.js";

const OUTSIDE = "--copie-exterieure";
const args = process.argv.slice(2);
const [wanted] = args.filter((arg) => arg !== OUTSIDE);
const stop = (text) => { console.error(text); process.exit(1); };

function show(title, folder) {
  const paths = copiesIn(folder);
  if (!paths.length) return;
  console.log(title);
  for (const path of paths) {
    let state;
    try { state = `comptes : ${inspect(path) ?? 0}`; } catch (error) { state = `INUTILISABLE (${error.message})`; }
    console.log(`  ${basename(path)}   ${new Date(timeOf(basename(path))).toLocaleString("fr-FR")}   ${state}`);
  }
}
if (!wanted) {
  if (!copiesIn(BACKUPS).length) console.log(`Aucune sauvegarde dans ${BACKUPS}`);
  show("Sauvegardes, la plus récente en premier :", BACKUPS);
  show("Bases mises de côté par une restauration :", ASIDE);
  console.log("Pour en remettre une : node server/outils/restaurer.mjs <fichier>");
  process.exit(0);
}

const path = [resolve(BACKUPS, wanted), resolve(ASIDE, wanted), resolve(FROM, wanted)].find((one) => existsSync(one));
if (!path) stop(`Fichier introuvable : ${wanted}. Sans argument, la commande liste les sauvegardes.`);
// « Tout effacer » n'a pu atteindre que les copies de ces deux dossiers.
if (![BACKUPS, ASIDE].includes(dirname(path)) && !args.includes(OUTSIDE)) {
  stop(`Ce fichier n'est pas dans ${BACKUPS} : des personnes qui ont tout effacé depuis pourraient y être encore, et revenir.\n`
    + `Si c'est bien ce que tu veux, ajoute ${OUTSIDE}.`);
}
try { if (inspect(path) === null) stop("Ce fichier ne contient aucun compte : rien n'a été changé."); } catch (error) {
  stop(`Ce fichier est inutilisable (${error.message}) : rien n'a été changé.`);
}
if (!takeLock(0)) stop("Le serveur tourne. Arrête-le d'abord : pm2 stop 42beauty");
try {
  const { accounts, aside } = restore(path);
  console.log(`Base remise (comptes : ${accounts}) depuis ${basename(path)}.`);
  if (aside) console.log(`L'ancienne est gardée ici : ${aside}`);
  if (process.env.SUPABASE_URL) console.log("Puis envoie-la sur Supabase, sinon le serveur reprendra ce qui est là-bas : node server/outils/vers-supabase.mjs --remplacer");
  console.log("Relance le serveur : pm2 restart 42beauty");
} catch (error) { stop(`Restauration ratée : ${error.message}`); }
