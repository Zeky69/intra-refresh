// La marque à côté du login : elle dit que la personne utilise Intra Refresh. Elle vaut pour tous les comptes, dès que la personne en a été informée :
// l'extension le dit ici. C'est rangé dans « saved », sous un nom que la synchronisation n'accepte pas et ne rend pas.
import { sql } from "./database.js";
import { saved } from "./miroir.js";
import { PUT } from "./retour.js";

export async function informed(user) {
  sql(PUT).run(user.id, "mark", "true", 0);
  await saved();
  return { mark: true };
}
// « open » : la personne sait que tout ce qu'elle pose sur son profil partagé est public (notes, tâches, amis…). Avant, le serveur retire ces cartes :
// les comptes d'avant la 2.15 avaient lu qu'elles ne seraient jamais partagées. Même rangement que la marque.
export async function opened(user) {
  sql(PUT).run(user.id, "open", "true", 0);
  await saved();
  return { open: true };
}
export const isOpen = (user) => Boolean(sql("SELECT 1 FROM saved WHERE user = ? AND key = 'open'").get(user.id));
export const isInformed = (user) => Boolean(sql("SELECT 1 FROM saved WHERE user = ? AND key = 'mark'").get(user.id));
// La liste entière, comme celle des profils : le serveur n'apprend pas quels profils tu regardes. « #7 » : un compte dont le login a été repris.
export const markList = () => sql(`SELECT u.login FROM users u CROSS JOIN saved s ON s.user = u.id AND s.key = 'mark'
  WHERE u.login NOT LIKE '#%'`).all().map(({ login }) => login);
