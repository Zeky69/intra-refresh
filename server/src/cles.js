// Sans les clés de l'application 42, le serveur s'arrête tout de suite. Importé en premier : la base n'est pas encore touchée.
import { CLIENT_ID, CLIENT_SECRET } from "./config.js";

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("CLIENT_ID et CLIENT_SECRET manquent : remplis server/.env (modèle : server/.env.example).");
  process.exit(1);
}
