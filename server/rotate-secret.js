#!/usr/bin/env node
// Lancement manuel du renouvellement du secret 42 (depuis server/).
//   npm run rotate-secret               -> seulement si l'expiration est a moins de 48 h
//   npm run rotate-secret -- --force    -> va sur l'intra quoi qu'il arrive
//   npm run rotate-secret -- --dry-run  -> teste la connexion et la lecture, n'ecrit aucun secret
import { runSecretRotation } from "./secret-rotation.js";

const args = new Set(process.argv.slice(2));
// --dump : sauve la page intra brute dans data/42-intra-app-page.html (debug).
if (args.has("--dump")) process.env.SECRET_ROTATION_DUMP = "1";

try {
  const result = await runSecretRotation({
    force: args.has("--force") || args.has("--dry-run"),
    dryRun: args.has("--dry-run"),
  });
  console.log(JSON.stringify(result));
  if (result.action === "rotated" && !args.has("--dry-run")) {
    console.log("Le serveur en cours relira le .env tout seul ; pas besoin de le redemarrer.");
  }
} catch (err) {
  console.error(`[secret-rotation] ${err.message}`);
  process.exit(1);
}
