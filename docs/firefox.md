# Publier Intra Refresh pour Firefox

> Envoyée à Mozilla le 24 décembre 2026 (version 2.7.1, en attente de vérification). Pour la suite : **Upload a New Version** sur [la page des versions](https://addons.mozilla.org/en-US/developers/addon/intra-refresh/versions).

Firefox n'installe durablement que les extensions signées par Mozilla. La signature est gratuite, mais il faut un compte Mozilla.

1. Crée un compte sur [addons.mozilla.org/developers](https://addons.mozilla.org/developers/).
2. Clique sur **Submit a New Add-on** et choisis **On this site** (page publique, mises à jour automatiques).
3. Envoie `intra-refresh-firefox.zip`, généré à chaque release ou avec `node scripts/release.mjs`.
4. Renseigne la fiche avec les textes de [chrome-web-store.md](chrome-web-store.md), puis envoie.

Une fois acceptée, remplace dans `server/pages.js` les étapes `stepsFirefox` et le bouton par le lien de la fiche.

## Fiche à copier

**Fichier** : `server/public/intra-refresh-firefox.zip`. **Plateforme** : Firefox pour ordinateur seulement. **Code source à fournir** : oui, car `scripts/release.mjs` adapte le manifeste et les CSS. Joindre les fichiers de l'extension, `scripts/release.mjs`, `LICENSE` et un `README.md` avec la commande de construction, sans `server/` ni `propositions/`.

**Name** : Intra Refresh

**Summary** (anglais)

> A cleaner, customizable 42 intranet: 18 styles, movable cards, a faster cluster map and project list. Unofficial, made by a student.

**Summary** (français)

> Un intra 42 plus clair et à ton goût : 18 styles, des cartes à déplacer, une carte des clusters et une liste des projets plus rapides. Non officiel, fait par un étudiant.

**Description** (anglais)

> Intra Refresh restyles the intranet of the 42 school (intra.42.fr). You need a 42 student account to use it.
>
> - 15 site styles, dark or light
> - Move, resize, hide and restyle every card on your home page and on profiles
> - Extra cards: friends online, finished projects, notes, tasks, countdown and more
> - A cluster map you can zoom, with a short profile when you point at someone
> - A project list and project pages that load faster and are easier to read
>
> Signing in is optional. If you sign in with 42, your page follows you in all your browsers, and you can choose to show your style to other users.
>
> This add-on is not affiliated with or endorsed by 42.

**Catégories** : Appearance, Social & Communication

**Licence** : MIT

**Support website** : https://github.com/Zeky69/intra-refresh/issues

**Captures** : les images de [docs/firefox](firefox/), avec des personnes inventées.

**Privacy policy** : cocher la case et coller ceci.

> Intra Refresh sends nothing to its server until you agree in Firefox's own data prompt. You can withdraw that agreement at any time in the add-on's settings.
>
> If you turn on "Voir le style des autres" (see other people's style), the add-on downloads the list of shared profiles from https://42beauty.codeky.fr. When you open the profile of someone on that list, it asks the server for that person's style, so the server receives the login of the profile you opened. This request is not linked to your account.
>
> If you sign in with 42, the server stores your 42 login and its numeric ID, your settings and layouts, your friends list, your notes and your tasks, so you can get them back in another browser. Your 42 password is never seen by the add-on or the server, and the 42 access token is not kept.
>
> If you turn on sharing, your style and your profile layout, including the "About me" text, become visible to other users of the add-on. Notes, tasks and friends are never shared.
>
> The server keeps a technical log of requests (IP address, date and address requested, which can include the login of a shared profile). It is used only for security and troubleshooting. Data is not sold or given to anyone, and there are no ads or trackers.
>
> "Tout effacer" in the add-on deletes your account and everything saved on the server. Questions: https://github.com/Zeky69/intra-refresh/issues

**Notes for reviewers**

> The add-on only works on intra.42.fr, which needs a 42 student account, so most pages cannot be opened without one. Screenshots of every main page are in the listing. The code is not minified or bundled; the full project is at https://github.com/Zeky69/intra-refresh.
>
> Permissions: "storage" keeps settings. "declarativeNetRequestWithHostAccess" has one static rule that redirects projects.intra.42.fr/projects/list to the faster project list built by the add-on. Access to 42beauty.codeky.fr is for the optional account and shared styles.
>
> No request is sent to 42beauty.codeky.fr until the matching data permission is granted: see allowed() in background.js. Removing the permission signs the add-on out.

## Ce qui change par rapport à Chrome

Le code est le même. `scripts/release.mjs` adapte seulement l'emballage :

- `background.scripts` à la place du service worker ;
- l'identifiant `intra-refresh@42beauty.codeky.fr`, à ne plus changer après la première publication ;
- l'adresse interne des polices ;
- la déclaration de données : rien d'obligatoire. Firefox demande l'accord au moment de « Se connecter avec 42 » ou de « Voir le style des autres » ;
- la permission `alarms`, retirée car Firefox gère les mises à jour.
