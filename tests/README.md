# Tests

Ils disent, avant de publier, si une modification a cassé quelque chose. Ils tournent aussi sur GitHub à chaque envoi, et une version ne part que s'ils passent.

## Lancer

```sh
npm ci                              # une seule fois
npx playwright install chromium     # une seule fois
npm test                            # tout
npm run test:unit                   # les calculs et les fichiers, environ 2 secondes
npm run test:e2e                    # dans un vrai navigateur, 1 à 2 minutes
node --test tests/e2e/clusters.test.mjs                            # un seul fichier
node --test --test-name-pattern="zoom" tests/e2e/clusters.test.mjs # un seul test
```

`I42_EXT=/un/autre/dossier npm run test:e2e` teste une autre copie de l'extension.

## Ce qu'il y a dedans

| Dossier | Contenu |
| --- | --- |
| `unit/` | Fonctions sans page, langues, manifeste, paquet publié |
| `e2e/` | Un fichier par sujet, dans Chromium avec l'extension chargée |
| `e2e/lib/` | Ouvrir l'extension, faux intra, faux serveur 42intra |
| `fixtures/` | Le faux intra : `monde.mjs` (personnes et projets inventés), `pages.mjs` (les pages), `site.css` |

Le navigateur n'a pas accès au réseau : le vrai intra et le vrai serveur ne sont jamais contactés.

## Ajouter un test

```js
import { PROFIL, navigateur } from "./lib/index.mjs";
const { essai } = navigateur();

essai("le calendrier se cache quand on le coupe", { sync: { calendar: false } }, async ({ ouvrir }) => {
  const page = await ouvrir(PROFIL);
  await page.locator(".i42-logtime").waitFor({ state: "hidden" });
});
```

- `sync` et `local` : les réglages enregistrés avant d'ouvrir la page. `intra` : ce que le faux intra doit montrer (`place`, `niveau`, `cursus`, `titres`).
- Le test reçoit aussi `intra` (`casser("/skills")`, `repondre("/skills", { status: 500 })`), `serveur` (`partager(login, profil)`, `enPanne`), `stockage` et `popup` (son adresse).
- Chaque test part d'un navigateur vide. Il échoue tout seul si l'extension produit une erreur, écrit sur l'intra ou demande une adresse inconnue.
- Vérifie ce que la personne voit : un texte, un bouton, une place. Pas le nom d'un fichier ou d'une fonction, qui peut changer.
- Attends un résultat (`waitFor`, `jusqua`) plutôt qu'une durée.

## Règle : jamais de capture du vrai intra

Rien de copié du vrai site n'entre ici : ni page enregistrée, ni login, ni photo, ni CSS, ni script. Si l'intra change, écris à la main dans `fixtures/pages.mjs` le plus petit bloc qui a la même forme, avec des personnes inventées et des dates calculées depuis aujourd'hui.
