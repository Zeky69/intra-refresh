# Architecture

Pas d'étape de construction : le dossier du dépôt se charge tel quel dans le navigateur, et le code publié est celui qu'on lit ici.

## Dossiers

| Dossier | Rôle |
| --- | --- |
| `src/shared/` | Utilisé par l'extension **et** le serveur : adresses, styles, textes traduits, filtre des profils publics, styles à partager et sauvegardes |
| `src/core/` | Socle de toutes les pages de l'intra : outils DOM, réglages, thème, boucle de rendu, journal d'erreurs |
| `src/intra/` | Ce qui est redessiné sur les pages communes : barre du haut, notifications, logtime, niveau, feedback… |
| `src/profile/` | Accueil et profils : amis, compte, frise de la V3, et la marque à côté du login de ceux qui ont un compte (`badge.js`) |
| `src/cards/` | Les cartes et leurs styles |
| `src/board/` | La page à la carte et le mode « Customize », avec ses panneaux : une carte, la photo, le nom, le niveau, le style, le fond, le pointeur |
| `src/effects/` | Les effets : fonds vivants, dessins de bannière, cadres, nom, barres, survol, souris, pointeur (voir [effets.md](effets.md)) |
| `src/deco/` | Ce qu'on pose sur son profil : autocollants, dessin sur la bannière (voir [effets.md](effets.md)) |
| `src/deco/` | Ce que la personne pose sur son profil : autocollants, dessin, image de bannière et photo |
| `src/coalitions/` | Les quatre pages de coalition : toutes, une seule, tous ses points, comparer. `read.js` lit la page du site, `pages.js` et `compare.js` la redessinent, `start.js` pose notre page et cache les blocs remplacés sans les modifier |
| `src/clusters/`, `src/projects/`, `src/graph/` | Clusters, liste et page des projets, récapitulatif avant l'envoi d'une correction (`projects/evaluation.js` : il lit, ne répond et n'envoie jamais), Holy Graph |
| `src/v3/` | Le profil v3. `tag.js` pose sur les blocs du site les repères de l'ancien profil, `read.js` lit ce que la v3 écrit autrement, `cards.js` ajuste quelques cartes |
| `src/tour/` | Le tuto : trois cartes à la première installation (`start.js`), et une carte montrée une fois sur la v3 (`v3.js`), qui mène aussi au retour à l'ancien profil (`switch.js` sur le réglage de l'intra). Il montre les boutons, il ne clique jamais |
| `src/palette/` | Recherche rapide (Cmd+K) |
| `src/background/` | Seul endroit qui parle au serveur : compte, synchronisation, mises à jour |
| `src/popup/` | La fenêtre de l'extension |
| `src/site/` | Scripts posés sur 42intra.codeky.fr : connexion, aperçu d'un style partagé |
| `src/styles/` | Toutes les feuilles de style |
| `server/` | Le site et l'API |
| `tests/` | Tests unitaires et tests dans un vrai navigateur |

## Règles

- **Un fichier, un sujet**, 300 lignes au plus en général. Le premier commentaire dit à quoi il sert.
- **Scripts de contenu** (tout ce qui est dans `content_scripts` du manifeste) : des scripts classiques, car le navigateur n'y accepte pas les modules. Chaque fichier est une fonction immédiate qui prend ses outils dans `I42` et y pose ce qu'il offre :

  ```js
  // Holy Graph : lecture des projets.
  (() => {
    const { el } = I42.dom;
    const G = I42.graph;        // l'espace de ce dossier, créé par son premier fichier
    function read() { … }
    Object.assign(G, { read });
  })();
  ```

- L'état partagé d'un dossier est un seul objet (`G.state`), jamais une variable recopiée : une copie ne suivrait pas les changements.
- Ce qu'un fichier utilise d'un fichier chargé **après** lui se lit au moment de l'appel (`G.draw()`), pas au chargement.
- **Ajouter un fichier** : l'inscrire dans `scripts/manifeste.mjs`, à sa place dans l'ordre, puis `npm run manifeste`. `content_scripts` ne se modifie jamais à la main.
- **Un seul bloc de scripts par site**, complet. Chrome ne garantit pas l'ordre entre deux blocs : après une mise à jour, l'un pouvait passer avant le socle.
- **`background`, `popup`, `server`, `scripts`, `tests`** : des modules, avec `import` et `export`.
- Les calculs sans page (dates, objectifs, filtres, tri) vont dans des fichiers à part, testés dans `tests/unit/`.
- Jamais de `innerHTML` avec un texte venu de l'intra : `I42.dom.el`.
- CSS : l'ordre des feuilles dans `scripts/manifeste.mjs` compte.
- **Vitesse, CSS** : pas de `:has()` sur la page entière ni sur ses grands blocs, et jamais de `[class*=…]` dans un `:has()`. Le navigateur recalcule sinon toute la page à chaque ajout. `src/core/flags.js` pose une classe à la place (`i42-charted`, `i42-of-logtime`…).
- **Vitesse, CSS et `<html>`** : une règle qui finit par `*` (ou par un `:not()`, un `:is()` seul) et qui dépend d'un attribut de `<html>` fait recalculer toute la page dès que cet attribut change. Viser une classe, ou donner à l'effet son propre attribut (`data-i42-pointer`). Pas de `::selection` sur chaque élément non plus : sur la racine seule.
- **Vitesse, panneau de « Customize »** : un clic ne refait pas le panneau. Galeries, sections, onglets, couleurs et curseurs restent en place (`keep`, `tiles`, `section` dans `src/board/ui.js`) ; seuls leur valeur et leur action changent. L'action se passe donc à chaque dessin, jamais gardée dans une fermeture. Une vignette est dessinée quand elle approche de l'écran (`lazy`), quelques-unes par image. `tests/e2e/vitesse.test.mjs` le vérifie.
- **Vitesse, chargement** : tout est posé d'un coup avant le premier affichage (`first` dans `src/core/loop.js`) : les fonctions de `onScan`, les cartes, puis ce qui mesure la page (`onScan(fn, { measures: true })`). Une fonction qui lit une taille ou un style s'inscrit avec `measures`. Un élément déjà en place se met à jour, il ne se remplace pas : retirer un bloc fait recalculer tous ceux qui le suivent. Ce qui part plus tard (couche d'arrivée) se pose après `<body>`.
- **À la demande** : les feuilles des styles, des bords et des motifs, les effets et l'éditeur ne sont pas donnés à toutes les pages. `src/core/late.js` (`I42.late.need(…)`) les demande quand une page en porte, avant son premier affichage. Ses feuilles sont dans la liste `LIST` de ce fichier ; ses scripts sont rangés en paquets par `PACKS` dans `scripts/manifeste.mjs`, qui écrit `src/late/*.js`. Un nouveau style : l'ajouter à `LIST`. Un nouvel effet : vérifier qu'il tombe dans le bon paquet, et ne rien lui prendre dans un autre sans le charger. Un choix fait en cours de route attend sa feuille (`theme.js`, `render.js`). Firefox reçoit tout d'avance : ce chargement n'y a pas été essayé.
- **Vitesse, scripts** : lire toutes les tailles d'abord, tout écrire ensuite. Alterner les deux recalcule la page à chaque fois.
- **Vitesse, animations** : une page au repos doit dormir. Une animation CSS n'utilise que `transform` et `opacity`, que la carte graphique déplace seule. Dans un SVG, écrire `transform: translate(…)`, jamais `translate:`, `scale:` ou `rotate:` : ces trois-là repeignent tout le dessin à chaque image. Ne pas animer un élément placé dans un autre élément animé : mettre les deux mouvements sur le même. Deux `@keyframes` n'ont jamais le même nom. `tests/unit/animations.test.mjs` et `tests/e2e/vitesse.test.mjs` le vérifient.
- **Vitesse, boucle commune** : tout dessin répété passe par `I42.fx.loop(fn, fps)` (`src/core/live.js`), qui espace les images quand la machine peine. Sans `fps`, la fonction suit l'écran : à garder pour ce qui suit la souris. Les animations CSS sans fin qui doivent être repeintes (`background-position`, `stroke-dashoffset`, masques) sont prises en main par `src/core/pace.js` : 30 fois par seconde au plus, rien hors de l'écran.
- **Une seule copie par page** : `src/core/alone.js`, premier script de chaque page. Avec deux copies installées (.zip et Chrome Web Store), la première signe la page (`data-i42-copy`), l'autre s'arrête.
- **Affichage du premier coup** : une photo se pose sans passer par les initiales (`kit.image`), et son adresse est gardée d'une visite à l'autre. Une image choisie pas encore lue laisse sa place vide (`I42.pictures.waiting`). Une bannière redessinée est habillée dans la même image (`I42.scanNow`). `tests/e2e/chargement.test.mjs` le vérifie.
- **Une carte ne se refait pas sous le doigt** : la carte de profil (`keep` dans `cards/site/banner.js`) ne remplace que les morceaux qui changent quand la photo ou « depuis 1 h 24 » arrive (`board/card.js`). Un clic commencé aboutit et le clavier garde sa place.
- **Invitation à se connecter** : `src/shared/join.js` dit si elle se montre en grand, sur une ligne ou pas ; la fenêtre (`popup/join.js`) et la pastille de l'icône (`background/badge.js`) le lisent toutes les deux. « Continuer sans compte » la réduit trois jours. Rien n'est jamais bloqué sans compte.
- **Carte `whole: true`** : toujours montrée en entier, elle prend la hauteur de son contenu et ne défile pas (Milestones).
- **Arrivée sur un profil** : la couche se pose tout de suite, puis l'arrivée attend que la page soit calme (chargée, 8 images de suite à l'heure ; 3,5 s au plus) pour ne jamais saccader (`src/effects/arrive/stage.js`). Elle ne passe jamais par-dessus une page qu'on lit déjà.
- **CSS : tout est dans `@scope (:root) to (.i42-plain) { … }`**, pour s'arrêter aux cartes gardées d'origine. La racine s'y écrit `html:where(:scope).i42`, jamais `html.i42`. Les `@keyframes` restent dehors. Seules la grille, l'édition et `board/plain.css` entrent dans ces cartes. C'est ce qui demande Firefox 146 (`scripts/release.mjs`).

## Le profil v3

- `profile-v3.intra.42.fr` reçoit presque les mêmes fichiers que l'ancien profil (`SITES["profile-v3"]` dans `scripts/manifeste.mjs`). `I42.onV3` dit qu'on y est, `I42.onProfiles` qu'on est sur l'un des deux.
- **C'est une application React** : ne jamais déplacer, remplacer ni retirer un de ses éléments. On ajoute des classes, des attributs, et nos éléments (`i42-v3-add`) à la fin d'un bloc. Tout se refait à chaque passage de `onScan`, sans rien écrire si c'est déjà en place.
- Les blocs d'origine sont ceux de la v3, habillés par `styles/pages/v3.css`. La disposition, les styles et les effets enregistrés sont **les mêmes** que sur l'ancien profil : une nouvelle carte doit marcher sur les deux.
- Une carte qui lit la page a sa lecture v3 dans `src/v3/read.js` (mêmes données rendues). Une donnée absente de la v3 se demande à `I42.PROFILE`, avec `credentials: "include"`.
- Compétences et expertises n'existent pas sur la v3 : ces cartes sont posées par `tag.js`, et ne se voient qu'ajoutées à la page.
- La v3 change de page sans recharger : `tag.js` recharge alors.
- **Compte passé en v3** : l'ancien accueil et `/users/<login>` (page et `?ams=true`) renvoient vers la v3, et une demande faite depuis une page échoue. `/skills`, `/goals`, `/coalitions`, `/searches/search.json`, `/events/<id>`, le logtime et les clusters répondent toujours. `I42.person.user` se rabat sur la recherche : login, photo et place, sans nom ni niveau.
- La carte de profil a deux versions d'origine : « Profile v3 » (`s: "panels"`, les blocs du site) et « Classic » (redessinée). Une disposition sans style écrit vient de l'ancien profil : elle s'ouvre en « Classic » (`kept`, dans `board/state.js`).
- `tests/fixtures/v3.mjs` et `v3.css` recopient sa structure et ses classes, relevées le 30/12/2026. `tests/e2e/profil-v3.test.mjs` la vérifie.

## Images et icônes venues d'ailleurs

- `deco.pictures` porte une empreinte (l'image est gardée ici et sur le compte) **ou un lien https** (`pictureLink`, dans `shared/clean.js`) : rien n'est copié, l'hébergeur voit les visiteurs du profil, et un lien mort rend l'image du site. Le serveur et l'extension doivent avoir le même `clean.js` pour que les autres voient ces liens.
- « Shortcuts » demande l'icône d'un site au site lui-même (`cards/site-icons.js`), jamais à un service tiers. Une page de 42 a son icône, prise dans la police d'icônes de 42 (`intra/icons.js`) : jamais un dessin inventé.

## Garder l'intra d'origine

- **Une page** : le réglage `plain`, `{ clusters: true, … }`, avec les genres de page de `src/core/errors.js` (`PAGES`). `I42.state.on` dit si l'extension agit sur la page ouverte : c'est lui qu'un script doit regarder et suivre, pas le réglage `on`.
- **Une carte du site** : son option `skin: "plain"` lui donne la classe `i42-plain`. Un script qui modifie une carte doit laisser celles-là tranquilles. Les cartes ajoutées par l'extension n'ont pas de version d'origine.
