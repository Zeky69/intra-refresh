// Les profils publics : ce que les autres voient quand une personne partage le style de son profil.
import { eraseEverywhere } from "./auth.js";
import { sql } from "./database.js";
import { Refusal } from "./http.js";
import { isOpen } from "./marques.js";
import { saved } from "./miroir.js";
import { cleanProfile } from "./partage.js";
import { forgetLinked } from "./relais.js";

export async function publish(user, body) {
  const profile = cleanProfile(body, { open: isOpen(user) });
  if (!profile) throw new Refusal(400, "Invalid profile.");
  sql(`INSERT INTO profiles (user, body, rev) VALUES (?, ?, ?)
    ON CONFLICT (user) DO UPDATE SET body = excluded.body, rev = excluded.rev WHERE body <> excluded.body`)
    .run(user.id, JSON.stringify(profile), Date.now());
  await saved();
  return { public: true };
}
export async function unpublish(user) {
  await forgetLinked(user.id);
  await eraseEverywhere("profile", user, () => sql("DELETE FROM profiles WHERE user = ?").run(user.id));
  return { public: false };
}

// La liste entière, pas une question par profil : le serveur n'apprend pas quels profils tu regardes.
export const profileList = () => Object.fromEntries(
  sql("SELECT u.login, p.rev FROM profiles p JOIN users u ON u.id = p.user").all().map(({ login, rev }) => [login, rev]),
);
export function profileOf(login) {
  const found = sql("SELECT p.body, p.rev FROM profiles p JOIN users u ON u.id = p.user WHERE u.login = ?").get(login.toLowerCase());
  return found && { rev: found.rev, ...JSON.parse(found.body) };
}
