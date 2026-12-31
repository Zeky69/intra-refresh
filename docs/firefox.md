# Publier 42 Intra Refresh pour Firefox

> En ligne : [42 Intra Refresh sur le site des extensions de Firefox](https://addons.mozilla.org/firefox/addon/intra-refresh/), 2.10.0 et fiche à jour depuis le 27 décembre 2026. À la main : **Upload a New Version** sur [la page des versions](https://addons.mozilla.org/en-US/developers/addon/intra-refresh/versions).

Firefox n'installe durablement que les extensions signées par Mozilla. La signature est gratuite, mais il faut un compte Mozilla.

1. Crée un compte sur [addons.mozilla.org/developers](https://addons.mozilla.org/developers/).
2. Clique sur **Submit a New Add-on** et choisis **On this site** (page publique, mises à jour automatiques).
3. Envoie `intra-refresh-firefox.zip`, généré à chaque release ou avec `node scripts/release.mjs`.
4. Renseigne la fiche avec les textes de [chrome-web-store.md](chrome-web-store.md), puis envoie.

Le site et les README mènent à cette fiche (`MOZILLA` dans `server/src/langues/liens.js`). Firefox met à jour l'extension depuis Mozilla : une version qui n'y est pas envoyée n'arrive à personne.

## Envoi automatique

Chaque release GitHub envoie la version à Mozilla avec son code source (`scripts/publish-amo.mjs`), dès que ces deux secrets existent. Sans eux, l'étape est ignorée.

1. Crée une clé sur [la page des clés de Mozilla](https://addons.mozilla.org/en-US/developers/addon/api/key/).
2. Enregistre ses deux parties ; chaque commande demande la valeur sans l'afficher.

```bash
gh secret set AMO_JWT_ISSUER --repo Zeky69/intra-refresh
```

```bash
gh secret set AMO_JWT_SECRET --repo Zeky69/intra-refresh
```

La fiche (textes et images) se change toujours à la main.

## Fiche à copier

**Fichier** : `server/public/intra-refresh-firefox.zip`. **Plateforme** : Firefox pour ordinateur seulement. **Code source à fournir** : oui, car `scripts/release.mjs` adapte le manifeste et les CSS. Joindre les fichiers de l'extension, `scripts/release.mjs`, `LICENSE` et un `README.md` avec la commande de construction, sans `server/` ni `propositions/`.

**Name** : 42 Intra Refresh

**Summary** (anglais)

> Make the 42 intranet yours: 57 styles, movable cards, a profile you decorate, clearer clusters and projects. Unofficial, made by a student.

**Summary** (français)

> L'intra 42 à ta façon : 57 styles, des cartes à déplacer, un profil à décorer, des clusters et des projets plus clairs. Non officiel, fait par un étudiant.

**Description** (anglais, avec du Markdown simple)

> Make the 42 intra yours.
>
> 42 Intra Refresh is a free extension with 57 themes for the 42 school intranet. It gives intra.42.fr a clean, modern look, then lets you change almost everything about it. Nothing you use on the intra is removed. You need a 42 account, and Firefox 146 or newer on a computer.
>
> **57 styles, one click**
> Glass, neon, paper, comic, pixel, stained glass, deep space… dark or light, in any colour. Fine-tune each one: cards, background, fonts, titles, corners and bars.
>
> **A profile nobody else has**
>
> - Full themes with their own opening, picture frame, banner and page: anime, manga, sakura, koi, phoenix, oni, sky whale, dragon, kitsune, exo-armour, breaking wave, frozen time
> - 3D designs for your picture and your banner: crumpled paper, golden repair, morpho butterflies, black hole, liquid metal…
> - Living banners: planets, a volcano, mountains, an arcade game…
> - Name effects: gold, chrome, ice, fire, neon
> - Your own banner and profile picture
> - Stickers, drawings, moving backgrounds and pointers
>
> **A page you build yourself**
> Click a card to change it, drag it to move it, pull its edges to resize it. Add milestones, projects, logtime, skills, notes, tasks, countdowns, quick links or friends.
>
> **Easier to use, every day**
>
> - Clusters you can read at a glance
> - Coalition pages with their own colours
> - A redrawn Holy Graph, with search and filters
> - Project details right on the intra
> - Quick search with ⌘K or Ctrl+K: a page, a project or a person
>
> **Your page follows you (optional)**
> Sign in with 42 to find your page in all your browsers and, if you like, show your style to other people who use 42 Intra Refresh.
>
> **Privacy**
>
> - No ads, no third-party tracking
> - Your password and 42 access token are never stored
> - When you create an account, others see your profile and everything you put on it, even notes, tasks and friends. What is not on it stays private, and you can turn sharing off at any time
> - Once you sign in, a small mark next to your login tells other users that you use 42 Intra Refresh
> - "Erase everything" deletes your account and its data from the server
>
> Website: https://42intra.codeky.fr
> Free and open source: https://github.com/Zeky69/intra-refresh
>
> Unofficial add-on, made by a student. Not affiliated with 42.

**Catégories** : Appearance, Social & Communication

**Licence** : MIT

**Homepage** : https://42intra.codeky.fr

**Support website** : https://github.com/Zeky69/intra-refresh/issues

**Icône** : [icons/128.png](../icons/128.png)

**Captures** : [1-hero](store/1-hero.png), [2-openings](store/2-openings.png), [3-profile](store/3-profile.png), [4-styles](store/4-styles.png), [5-editor](store/5-editor.png) et [6-home](store/6-home.png) : celles du Chrome Web Store, plus l'accueil, avec des personnes inventées.

**Privacy policy** : cocher la case et coller ceci.

> 42 Intra Refresh sends nothing to its server until you agree in Firefox's own data prompt. You can withdraw that agreement at any time in the add-on's settings.
>
> If you turn on "Voir le style des autres" (see other people's style), the add-on downloads two lists from https://42intra.codeky.fr: the shared profiles, and the logins of the people who are signed in to the add-on. When you open the profile of someone on that list, it asks the server for that person's style, so the server receives the login of the profile you opened. This request is not linked to your account.
>
> If you sign in with 42, the server stores your 42 login and its numeric ID, your settings and layouts, the banner and profile pictures you chose, your friends list, your notes and your tasks, so you can get them back in another browser. This data is hosted by Supabase in Ireland (European Union), with a working copy on our own server. Your 42 password is never seen by the add-on or the server, and the 42 access token is not kept.
>
> When you create an account, sharing is on: the sign-in invitation in the add-on says so, and you can turn it off at any time. While it is on, your style, your chosen pictures and your profile layout, including the "About me" text, become visible to other users of the add-on, together with the content of every card you put on your profile: notes, tasks, timer, goal and friends list included. The content of a card that is not on your profile is never sent to others. Accounts created before version 2.15 are asked first: until they agree, those cards stay private.
>
> If your shared profile uses a picture or a website icon given by a link, our server fetches it (50 MB at most) and keeps it for a day. The website that hosts it does not learn who opens your profile. On your own pages, your browser loads it directly from that website.
>
> If you sign in, a small mark next to your login tells other users of the add-on that you use it too. The add-on says so before and after you sign in, and nothing is shown before that. Your login is then in a list that anyone can request from the server. Deleting your account ("Tout effacer") removes it.
>
> "Partager mon style" (share my style) makes a link. The style is written after the "#" of that link, a part browsers do not send to servers, so our server does not receive it. It never contains your login or anything you wrote in your cards. Opening such a link loads one page of 42intra.codeky.fr, like any web page.
>
> "Tout sauvegarder" (back up everything) saves a file on your computer. It is not sent anywhere.
>
> The add-on keeps its own last 5 errors in your browser, without addresses or logins. They are never sent automatically. "Signaler un problème" (report a problem) first shows you a text (add-on version, browser, system, language, style, kind of page, last errors). If you choose to continue, it opens a pre-filled GitHub form with that text. GitHub receives the text when the form opens, and nothing is published until you confirm on GitHub.
>
> The server keeps a technical log of requests (IP address, date and address requested, which can include the login of a shared profile). It is kept for one week at most and used only for security and troubleshooting. Data is not sold, it is shared with no one except our hosting provider Supabase, and there are no ads or trackers.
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
