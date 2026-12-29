// La page d'un style partagé (/style#code). Le site ne montre pas le style et ne le reçoit pas : l'extension le lit dans l'adresse et
// remplace le contenu de #i42-style (src/site/style.js). Sans elle, la page explique comment l'installer.
import { signature, tile } from "../../marque.js";
import { LANGS, NAMES, textsOf } from "../langues/index.js";
import { safe } from "./gabarit.js";

export function stylePage(lang) {
  const t = textsOf(lang).style;
  const here = (code) => (code === lang ? ` aria-current="page"` : "");
  const langs = LANGS.map((code) => `<a href="/style/${code}" lang="${code}" hreflang="${code}"${here(code)}>${NAMES[code]}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${safe(t.title)} · 42 Intra Refresh</title>
<meta name="theme-color" content="#062b2e">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="icon" href="/icon.png" sizes="128x128" type="image/png">
<link rel="stylesheet" href="/site.css">
</head>
<body class="gate">
<header class="wrap">
  <a class="brand" href="/${lang}">${tile("logo")}42 Intra Refresh</a>
  <nav><details class="langs"><summary aria-label="${NAMES[lang]}">${lang.toUpperCase()}</summary><div>${langs}</div></details></nav>
</header>
<main id="i42-style">
  <h1>${safe(t.title)}</h1>
  <p class="lead">${safe(t.lead)}</p>
  <ol class="turns">${t.steps.map((step) => `<li>${safe(step)}</li>`).join("")}</ol>
  <a class="get" href="/${lang}#install" target="_blank" rel="noopener">${safe(t.install)}</a>
  <p class="fine">${safe(t.already)}</p>
  <p class="fine">${safe(t.private)}</p>
</main>
${signature()}
<script src="/style.js" defer></script>
</body>
</html>`;
}
