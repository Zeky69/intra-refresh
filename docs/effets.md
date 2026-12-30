# Personnaliser : styles, effets, décoration

Tout se règle dans « Customize », morceau par morceau. Rien n'est allumé au départ.

| Quoi | Où c'est rangé | Où ça se règle |
|---|---|---|
| Style de l'intra | `look`, `shade`, `accent`, `tunes`, `fx`… | « Style » sur l'accueil, et le popup |
| Style du profil | `profileStyle` (`{}` : comme l'intra) | « Style » sur le profil |
| Style d'une carte | ses options : `skin`, `light`, `edge`, `motif`, `round`, `font`, `bar`, `barh`, `ring`, `cell` | un clic sur la carte, onglet « Look » |
| Carte d'origine | son option `skin: "plain"` | « 42's own », dans les styles de la carte |
| Page d'origine | `plain = { clusters: true, … }` | la fenêtre de l'extension |
| Effets | `fx = { frame: "neon", frameColor: "#d1579b", … }` | photo, nom et bannière : la carte de profil, dans son onglet ; « Effects » : le fond, l'arrivée sur le profil, le pointeur |
| Autocollants, dessin | `deco` | « Stickers », sur le profil |

`src/core/settings.js` choisit l'apparence de la page, `src/core/live.js` démarre les effets choisis et arrête les autres. Les autres voient tout ce qui est sur un profil partagé.

## Ajouter un choix à une famille d'effets

1. **La liste** : `src/shared/effects.js`, dans le groupe qui convient : `nom:English name`. Le nom : des lettres minuscules, 16 au plus. Le menu montre un titre par groupe.
2. **L'effet** : tout en CSS si possible, dans `src/styles/effects/` (`html.i42[data-i42-fx~="bg-nom"] … { … }`). Sinon, un script dans `src/effects/` ; ce que rend la fonction remet tout comme avant :

   ```js
   I42.fx.add("bg", { nom: () => { const stop = I42.fx.loop(draw, 30); return () => { stop(); … }; } });
   ```

3. **La vignette** : un dessin de 96 × 60, dans un des fichiers `src/board/art-*.js`, avec `B.addArt("bg", { nom: () => [formes] })`. Sans dessin, celui de « None » est montré.

Un détail (`bgColor`, `bgSpeed`…) se lit avec `I42.fx.more("bgSpeed", 100)`. Son nom commence par celui de sa famille : l'effet repart alors tout seul quand il change. Il se déclare dans `FX` de `src/shared/clean.js`, comme une nouvelle famille, sinon il n'est ni partagé ni sauvegardé.

### Particularités

- **Fond (`bg`)** : `I42.fx.backdrop({ fps, setup, step, draw })` prête la toile. Prendre ses couleurs avec `pen("accent", part)` : elles restent assez pâles pour qu'un texte se lise dessus. `pen.keep` dit le contraste à garder : bas sur l'accueil et le profil, où le texte est dans des cartes, 4,5 ailleurs. « See-through cards » (`seeCards`) rend les cartes un peu transparentes.
- **Bannière (`cover`)** : une fonction dans `I42.covers.draw`, dessinée une fois ; le mouvement est en CSS, à la vitesse `--cv-pace`. `cover/start.js` empile le dessin en feuilles : ce qui ne bouge pas n'est peint qu'une fois. Un grand groupe qui glisse en entier (pluie, colonnes de Code rain) passe par `I42.covers.lift(groupe, { x, y, w, h })`, qui en fait une feuille à lui.
- **Arrivée (`arrive`)** : jouée une fois à l'ouverture d'un profil, jamais en mouvement réduit ni sans carte graphique. Un clic, une touche ou un défilement la termine, et la page est libre 4 secondes au plus après son départ. Au chargement, elle attend une page calme, cachée par sa couche. `I42.arrive.play("nom")` la rejoue.
- **Designs en 3D (`src/effects/signature/`)** : vingt, chacun en cadre et en arrivée dans la même matière. Quinze ont aussi leur bannière : papier froissé, réparation à l'or (kintsugi), papillons morpho, dragon, temps figé (`eclats`), déferlante, exo-armure, kitsune, anime, manga, phénix, sakura, koï, oni et baleine céleste (`baleine`, qui reprend la peinture des nuages d’`anime-ciel.js`) ; tous ont aussi leur style de page, sauf les trois premiers (le kintsugi en a un, dessiné à part). `I42.signature.add("mercure", { time, colour, span, fine, ground, make(G, kind) })` : `make` rend la fonction qui dessine une image. `engine.js` donne la scène en haute lumière, le halo et les tons de cinéma ; `common.js`, le bruit et les reflets du studio ; `start.js` pose la toile autour de la photo, joue l'arrivée, et baisse la finesse si la machine ralentit. Deux toiles au plus à la fois, trois avec une bannière. Sans carte graphique : un anneau simple.
- **Beaucoup de pièces à construire** : ne pas tout calculer au premier dessin, la page se figerait. Écrire le calcul en fonction génératrice, un `yield` toutes les quelques pièces, et rendre `Object.assign(dessiner, { ready: tools.work(calcul()) })`. Le moteur avance un peu à chaque image (`I42.signature.pace`), l'arrivée d'abord. Modèles : `eclats.js`, `armure.js`. Quand c'est la carte graphique qui travaille (un masque sculpté, calculé une fois), découper en bandes : `O.moulage`, dans `oni-matiere.js`.
- **De gros dessins** : dans un fichier `.json` à côté, lu avec `fetch(chrome.runtime.getURL(…))` seulement quand le thème se montre (`manga-matiere.js`), jamais dans un script chargé sur toutes les pages.
- **Bannières en 3D (`src/effects/cover/matters.js`)** : `make(G, "cover")` rend le dessin de la bannière, avec `s.room` (le vide où montrer le plus beau, de 0 à 1), `s.unit` (la taille de référence en pixels, pour que rien ne grossisse sur une bannière haute) et `s.seed` (tiré du login). Le décor est calculé une fois ; ensuite seule la lumière, ou les papillons, bouge, à 20, 24 ou 30 images par seconde. Elle dort hors de l'écran et une fois figée. Sans carte graphique : un dessin SVG dans le même esprit.
  L'éclairage de studio (`studio.js`) vient de « Studio Small 09 », Poly Haven, licence CC0. Une nouvelle vignette va dans `board/art-signatures.js`.
- **Pointeur (`cursor`, `mouse`)** : à la personne, pas à la page. « Where » le met partout ou sur une seule page : aucun réglage de plus, les mêmes valeurs sont écrites dans `fx` et dans `profileStyle.fx` (`toKeep` et `onePointer`, `core/settings.js`). Chez quelqu'un qui n'en a pas choisi, on garde le sien.
- **Nom (`name`)** : le vrai texte ne change jamais, ni sa largeur.
- **Autocollants** : les dessins sont dans `src/deco/stickers-art*.js`, rangés par thème ; `m` est le mouvement de chacun.

## Ajouter un bord, un motif, une barre, un anneau ou une forme de jour

Ce sont des options de carte, pas des effets de page.

| Quoi | La liste | Le dessin |
|---|---|---|
| Bord (`edge`) | `I42_EDGES`, `src/shared/effects.js` | `.i42-edge.e-nom`, `src/styles/effects/edges-*.css` |
| Motif (`motif`) | `I42_MOTIFS`, même fichier | `.i42-motif.m-nom`, `src/styles/effects/motifs-*.css` |
| Barre (`bar`) | `I42_BARS`, même fichier | `src/styles/effects/bars*.css` |
| Anneau (`ring`), jour (`cell`) | `RINGS` et `DAYS`, `src/board/panel-card.js` | `src/styles/effects/rings.css` |

`src/board/card-decor.js` pose un calque par bord et par motif. Il donne la couleur choisie (`--e-ink`, `--m-ink`) et la force (`--e-k`, `--m-k`). Les vignettes des bords et des motifs sont les vrais calques, en petit : rien à dessiner en plus.

## Ajouter un style

1. Ses valeurs dans `src/styles/looks/values-N.css`, sa vignette dans `mini-N.css`, ce qui lui est propre dans `details-N.css` (N : un chiffre, ou le nom du style).
2. Son nom dans `src/shared/looks.js`, et dans les sept langues (`STYLES` de `langs.js`, `looks` de chaque fichier de `langs/`).
3. `npm run styles` : écrit `src/styles/looks/skins.css`, la version « une seule carte » de tous les détails. Ne pas la modifier à la main.

## Figer, choisir une couleur, recadrer

- **Figer un effet :** `fx.nameStill`, `frameStill`, `coverStill` et `bgStill` pour le profil ; `edgeStill`, `motifStill`, `barStill` et `ringStill` pour une carte ; `tune.motion: "still"` pour un style qui bouge. En CSS, `styles/effects/still.css` coupe les animations : un effet doit donc rester beau sans elles, comme pour `prefers-reduced-motion`. En JavaScript, demander `I42.fx.still("name")`, jamais `calm()` seul.
- **Couleurs grises et blanches :** elles n'ont pas de teinte. Une couleur dérivée ne doit jamais imposer sa dose de couleur, sinon le blanc devient rose : écrire `min(.15, c * 8)` au lieu de `.15`. `tests/unit/couleurs.test.mjs` le vérifie.
- **Palette et curseurs :** la palette de Chrome partage le fil de la page. Tout champ qu'on fait glisser passe par `B.gentle` (`board/gentle.js`) : un aperçu léger pendant le geste, le vrai réglage à la pause.
- **Un GIF :** gardé tel quel jusqu'à 3 Mo. Plus lourd, `board/gif.js` en fait un WebP animé de 3 Mo au plus, ou refuse avec un message.
- **Recadrer une image :** `board/crop.js`. La position est dans `deco.crop` (millièmes) ; le zoom refait l'image à partir de l'originale, gardée seulement dans ce navigateur (`pictureSources`).
