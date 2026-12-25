// La page affichée quand la connexion avec 42 n'aboutit pas.
import { safe, shell } from "./gabarit.js";

export const problem = (reason) => shell("Sign-in failed", `
<h1>Sign-in failed</h1>
<p>${safe(reason)} Close this page and start again from the extension.</p>`);
