// Les outils visent la même base que le serveur : ils lisent server/.env, et comprennent un DATA relatif comme lui.
// À importer en premier.
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SERVER = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const FROM = process.cwd(); // d'où la commande est lancée : les fichiers donnés en argument partent de là
process.chdir(SERVER);
if (existsSync(".env")) process.loadEnvFile(".env");
