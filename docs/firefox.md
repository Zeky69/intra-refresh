# Publier Intra Refresh pour Firefox

> En ligne : [Intra Refresh sur le site des extensions de Firefox](https://addons.mozilla.org/firefox/addon/intra-refresh/), en version 2.7.1 au 27 décembre 2026. Pour la suite : **Upload a New Version** sur [la page des versions](https://addons.mozilla.org/en-US/developers/addon/intra-refresh/versions).

Firefox n'installe durablement que les extensions signées par Mozilla. La signature est gratuite, mais il faut un compte Mozilla.

1. Crée un compte sur [addons.mozilla.org/developers](https://addons.mozilla.org/developers/).
2. Clique sur **Submit a New Add-on** et choisis **On this site** (page publique, mises à jour automatiques).
3. Envoie `intra-refresh-firefox.zip`, généré à chaque release ou avec `node scripts/release.mjs`.
4. Renseigne la fiche avec les textes de [chrome-web-store.md](chrome-web-store.md), puis envoie.

Le site et les README mènent à cette fiche (`MOZILLA` dans `server/src/langues/liens.js`). Firefox met à jour l'extension depuis Mozilla : une version qui n'y est pas envoyée n'arrive à personne.

## Fiche à copier

**Fichier** : `server/public/intra-refresh-firefox.zip`. **Plateforme** : Firefox pour ordinateur seulement. **Code source à fournir** : oui, car `scripts/release.mjs` adapte le manifeste et les CSS. Joindre les fichiers de l'extension, `scripts/release.mjs`, `LICENSE` et un `README.md` avec la commande de construction, sans `server/` ni `propositions/`.

**Name** : Intra Refresh

**Summary** (anglais)

> A cleaner, customizable 42 intranet: 42 styles, movable cards, a faster cluster map and project list. Unofficial, made by a student.

**Summary** (français)

> Un intra 42 plus clair et à ton goût : 42 styles, des cartes à déplacer, une carte des clusters et une liste des projets plus rapides. Non officiel, fait par un étudiant.

**Description** (anglais)

> Intra Refresh restyles the intranet of the 42 school (intra.42.fr). You need a 42 student account to use it.
>
> - 42 site styles, dark or light
> - Change your profile piece by piece: picture frame, name, level bar, banner, background, pointer, and a style for each card
> - Keep any page or card exactly as 42 made it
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
> If you turn on "Voir le style des autres" (see other people's style), the add-on downloads two lists from https://42intra.codeky.fr: the shared profiles, and the logins of the people who are signed in to the add-on. When you open the profile of someone on that list, it asks the server for that person's style, so the server receives the login of the profile you opened. This request is not linked to your account.
>
> If you sign in with 42, the server stores your 42 login and its numeric ID, your settings and layouts, the banner and profile pictures you chose, your friends list, your notes and your tasks, so you can get them back in another browser. This data is hosted by Supabase in Ireland (European Union), with a working copy on our own server. Your 42 password is never seen by the add-on or the server, and the 42 access token is not kept.
>
> If you turn on sharing, your style, your chosen pictures and your profile layout, including the "About me" text, become visible to other users of the add-on. Notes, tasks and friends are never shared.
>
> If you sign in, a small mark next to your login tells other users of the add-on that you use it too. The add-on says so before and after you sign in, and nothing is shown before that. Your login is then in a list that anyone can request from the server. Deleting your account ("Tout effacer") removes it.
>
> "Partager mon style" (share my style) makes a link. The style is written after the "#" of that link, a part browsers do not send to servers, so our server does not receive it. It never contains your login or anything you wrote in your cards. Opening such a link loads one page of 42intra.codeky.fr, like any web page.
>
> "Tout sauvegarder" (back up everything) saves a file on your computer. It is not sent anywhere.
>
> The add-on keeps its own last 5 errors in your browser, without addresses or logins. They are never sent automatically. "Signaler un problème" (report a problem) first shows you a text (add-on version, browser, system, language, style, kind of page, last errors). If you choose to continue, it opens a pre-filled GitHub form with that text. GitHub receives the text when the form opens, and nothing is published until you confirm on GitHub.
>
> The server keeps a technical log of requests (IP address, date and address requested, which can include the login of a shared profile). It is used only for security and troubleshooting. Data is not sold, it is shared with no one except our hosting provider Supabase, and there are no ads or trackers.
>
> "Tout effacer" in the add-on deletes your account and everything saved on the server. Questions: https://github.com/Zeky69/intra-refresh/issues

**Notes for reviewers**

> The add-on only works on intra.42.fr, which needs a 42 student account, so most pages cannot be opened without one. Screenshots of every main page are in the listing. The code is not minified or bundled; the full project is at https://github.com/Zeky69/intra-refresh.
>
> Permissions: "storage" keeps settings. "declarativeNetRequestWithHostAccess" has one static rule that redirects projects.intra.42.fr/projects/list to the faster project list built by the add-on. Access to 42intra.codeky.fr is for the optional account and shared styles. A content script on 42intra.codeky.fr/style reads a style from the address fragment and shows it; it is applied only after a real click by the user.
>
> No request is sent to 42intra.codeky.fr until the matching data permission is granted: see allowed() in src/background/consent.js. Removing one of the account permissions signs the add-on out.

## Ce qui change par rapport à Chrome

Le code est le même. `scripts/release.mjs` adapte seulement l'emballage :

- `background.scripts` à la place du service worker ;
- l'identifiant `intra-refresh@42beauty.codeky.fr`, à ne plus changer après la première publication ;
- l'adresse interne des polices ;
- la déclaration de données : rien d'obligatoire. Firefox demande l'accord au moment de « Se connecter avec 42 » ou de « Voir le style des autres » ;
- la permission `alarms`, retirée car Firefox gère les mises à jour.
