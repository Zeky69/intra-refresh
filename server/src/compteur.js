// Le nombre de personnes affiché sur le site. Un navigateur compte une fois, à son premier téléchargement :
// c'est lui qui retient qu'il est compté (public/site.js). Le serveur n'ajoute que 1, sans noter qui.
import { sql } from "./database.js";

export const people = () => sql("SELECT n FROM counts WHERE name = 'downloads'").get()?.n ?? 0;
export function addOne() {
  sql("INSERT INTO counts (name, n) VALUES ('downloads', 1) ON CONFLICT (name) DO UPDATE SET n = n + 1").run();
  return { ok: true };
}
