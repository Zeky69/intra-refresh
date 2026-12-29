// La page affichée après la connexion avec 42. connect.js, dans l'extension, y lit le code et termine.
import { safe, shell } from "./gabarit.js";

export const signedIn = (login, code) => shell("Signed in", `
<div id="i42-connect" data-code="${safe(code)}">
<h1>Hello ${safe(login)}</h1>
<p role="status">42 Intra Refresh is finishing the sign-in. If nothing happens, reload the extension and try again.</p>
</div>`);
