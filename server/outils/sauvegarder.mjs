// Fait une sauvegarde maintenant. Sans danger pendant que le serveur tourne.
//   node server/outils/sauvegarder.mjs
import "./reglages.mjs";
import { makeBackup } from "../src/backup.js";

try {
  const { path, accounts } = makeBackup();
  console.log(`Sauvegarde vérifiée (comptes : ${accounts}) : ${path}`);
} catch (error) {
  console.error(`Sauvegarde ratée : ${error.message}`);
  process.exitCode = 1;
}
