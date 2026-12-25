# Architecture

Pas d'étape de construction : le dossier du dépôt se charge tel quel dans le navigateur, et le code publié est celui qu'on lit ici.

## Dossiers

| Dossier | Rôle |
| --- | --- |
| `src/shared/` | Utilisé par l'extension **et** le serveur : adresses, styles, textes traduits, filtre des profils publics, styles à partager et sauvegardes |
| `src/core/` | Socle de toutes les pages de l'intra : outils DOM, réglages, thème, boucle de rendu, journal d'erreurs |
| `src/intra/` | Ce qui est redessiné sur les pages communes : barre du haut, notifications, logtime, niveau, feedback… |
| `src/profile/` | Accueil et profils : amis, compte, frise de la V3 |
| `src/cards/` | Les cartes et leurs styles |
| `src/board/` | La page à la carte et le mode « Customize », avec ses panneaux : une carte, la photo, le nom, le niveau, le style, le fond, le pointeur |
| `src/effects/` | Les effets : fonds vivants, dessins de bannière, cadres, nom, barres, survol, souris, pointeur (voir [effets.md](effets.md)) |
| `src/deco/` | Ce qu'on pose sur son profil : autocollants, dessin sur la bannière (voir [effets.md](effets.md)) |
| `src/deco/` | Ce que la personne pose sur son profil : autocollants, dessin, image de bannière et photo |
| `src/clusters/`, `src/projects/`, `src/graph/` | Clusters, liste et page des projets, Holy Graph |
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
- **Vitesse, scripts** : lire toutes les tailles d'abord, tout écrire ensuite. Alterner les deux recalcule la page à chaque fois.
- **Arrivée sur un profil** : 1,5 s, tout de suite ou pas du tout (`src/effects/arrive/`). Elle ne passe jamais par-dessus une page qu'on lit déjà.
- **CSS : tout est dans `@scope (:root) to (.i42-plain) { … }`**, pour s'arrêter aux cartes gardées d'origine. La racine s'y écrit `html:where(:scope).i42`, jamais `html.i42`. Les `@keyframes` restent dehors. Seules la grille, l'édition et `board/plain.css` entrent dans ces cartes. C'est ce qui demande Firefox 146 (`scripts/release.mjs`).

## Garder l'intra d'origine

- **Une page** : le réglage `plain`, `{ clusters: true, … }`, avec les genres de page de `src/core/errors.js` (`PAGES`). `I42.state.on` dit si l'extension agit sur la page ouverte : c'est lui qu'un script doit regarder et suivre, pas le réglage `on`.
- **Une carte du site** : son option `skin: "plain"` lui donne la classe `i42-plain`. Un script qui modifie une carte doit laisser celles-là tranquilles. Les cartes ajoutées par l'extension n'ont pas de version d'origine.
