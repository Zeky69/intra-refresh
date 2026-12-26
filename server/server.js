// 42beauty : connexion avec 42, synchronisation des réglages, profils publics. Aucune dépendance (Node 22.13 ou plus).
// Le reste est dans src/ : router.js dit quelle adresse fait quoi. Sauvegardes : voir docs/serveur.md.
import "./src/cles.js";
import { createServer } from "node:http";
import { scheduleBackups } from "./src/backup.js";
import { countDownloads } from "./src/compteur.js";
import { PORT, PUBLIC_URL } from "./src/config.js";
import { db } from "./src/database.js";
import { send, sendError } from "./src/http.js";
import { openMirror } from "./src/miroir.js";
import { answer } from "./src/router.js";
import { followStore } from "./src/store.js";

const server = createServer(async (request, response) => {
  try { send(response, await answer(request)); } catch (error) { sendError(response, error); }
});
server.requestTimeout = 20000;

function leave(code) {
  try { db.close(); } catch {} // déjà fermée
  process.exit(code);
}
// Une erreur imprévue laisse le serveur dans un état douteux : elle est écrite au journal, la base est fermée, et pm2 relance.
for (const kind of ["uncaughtException", "unhandledRejection"]) {
  process.on(kind, (error) => { console.error(`Erreur imprévue (${kind}), le serveur s'arrête :`, error); leave(1); });
}
// Arrêt demandé : les réponses en cours se terminent. pm2 coupe tout au bout de 1,6 seconde, la base est donc fermée avant.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    server.close(() => leave(0));
    server.closeIdleConnections();
    setTimeout(leave, 1200, 0).unref();
  });
}

await openMirror();
server.listen(Number(PORT), "127.0.0.1", () => {
  console.log(`42beauty : ${PUBLIC_URL} (port ${PORT})`);
  scheduleBackups();
  countDownloads();
  followStore();
});
