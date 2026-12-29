# Le serveur

Le site et l'API tournent sur le Pi, dans `~/Documents/42beauty`, lancés par pm2 sous le nom `42beauty`. Première installation : `server/installer.sh`, sur le Pi. Les commandes « sur le Pi » se tapent dans `~/Documents/42beauty`.

## Mettre en production

| Où tu pousses | Ce qui se passe |
| --- | --- |
| `main` | Les tests, rien d'autre. Rien n'est mis en ligne |
| `production` | Le site et l'API sont mis en ligne ([site.yml](../.github/workflows/site.yml)), si un de leurs fichiers a changé |
| Une release GitHub | L'extension part au Chrome Web Store et chez Mozilla ([release.yml](../.github/workflows/release.yml)) |

Le site, avec tout ce qui est sur `main` :

```sh
git push origin main:production
```

Pour relancer sans rien changer : onglet Actions → « Site en production » → Run workflow, branche `production`. Pour revenir en arrière : `git revert` sur `main`, puis la même commande.

GitHub rejoint le Pi par Tailscale. À installer une fois, depuis le Mac : `scripts/installer-deploiement.sh`.

## Déployer à la main

Depuis le Mac, dans le dossier du projet :

```sh
scripts/deployer.sh                  # montre ce qui serait envoyé
scripts/deployer.sh --pour-de-vrai   # envoie et relance
```

Le script copie le code en place, envoie le nouveau, sauvegarde les comptes, puis relance. Si le serveur ne répond pas, l'ancien code revient tout seul. `.env` et `data/` ne sont jamais touchés.

## Où sont les données

**Sur Supabase** (projet en Irlande) : les comptes, sessions, réglages, profils et le total des téléchargements dans les tables `i42_…`, les images dans le stockage de fichiers `pictures`. Seul le serveur y a accès, avec `SUPABASE_URL` et `SUPABASE_SECRET_KEY` dans son `.env`. Les tables sont décrites dans [server/supabase/schema.sql](../server/supabase/schema.sql).

**Sur le Pi**, dans `server/data/`, une copie de travail pour répondre en quelques millisecondes :

- Au démarrage, elle est refaite à partir de Supabase.
- Chaque changement est écrit sur Supabase avant la réponse. S'il n'y arrive pas, l'extension reçoit une erreur et réessaie plus tard.
- Supabase en panne ou en pause : le site et les profils partagés marchent encore, les changements attendent, et le serveur réessaie tout seul. `/health` donne alors `"storage": false`.
- Un seul serveur à la fois doit avoir ces deux clés. Sans elles, tout reste dans `server/data/`, comme sur ton Mac.

| Dans `server/data/` | Contenu |
| --- | --- |
| `42beauty.db` | La base : comptes, réglages, dispositions, profils publics, empreintes des images |
| `sauvegardes/` | Une copie vérifiée par jour : les 7 derniers jours, puis une par semaine pendant 4 semaines. L'heure du nom est en temps universel |
| `mises-de-cote/` | Les bases remplacées par une restauration. Rien ne les supprime tout seul |
| `effacements.json` | N'existe que si un effacement n'a pas pu atteindre une copie. Le serveur réessaie toutes les heures |

## Sauvegarder

Rien à faire : le serveur s'en occupe chaque jour. Pour en faire une maintenant, sur le Pi, même quand il tourne :

```sh
node server/outils/sauvegarder.mjs
```

`https://42intra.codeky.fr/health` donne la date de la dernière sauvegarde réussie (`backup`). Si elle a plus d'un jour, regarde `pm2 logs 42beauty`.

Les sauvegardes sont sur la même carte que la base : elles ne protègent pas d'une carte morte.

## Restaurer

Si la base est abîmée ou absente au démarrage, le serveur remet tout seul la dernière sauvegarde valide et l'écrit dans son journal. Avec Supabase, elle est ensuite remplacée par ce qui est là-bas. Une base saine n'est jamais remplacée par une sauvegarde toute seule. Si elle s'abîme pendant qu'il tourne, relance-le : `pm2 restart 42beauty`.

À la main, sur le Pi :

```sh
node server/outils/restaurer.mjs             # liste les sauvegardes
pm2 stop 42beauty
node server/outils/restaurer.mjs <fichier>   # l'ancienne base est mise de côté
node server/outils/vers-supabase.mjs --remplacer   # avec Supabase : met cette base à la place de ce qui est là-bas
pm2 restart 42beauty
```

N'écrase pas la base avec `cp` : l'outil fait aussi en sorte que les navigateurs ne reculent pas et que personne d'effacé ne revienne.

Après une restauration, chaque navigateur garde ses réglages et renvoie ce que la sauvegarde avait oublié. Une personne inscrite ou reconnectée depuis la sauvegarde devra se reconnecter, et un profil partagé depuis devra être partagé de nouveau.

## Effacer

« Tout effacer » retire la personne de Supabase (données et images), de la base, de toutes les sauvegardes et des bases mises de côté. Ne plus partager son profil le retire partout aussi. Seule exception : une base mise de côté trop abîmée pour être modifiée. Le journal donne alors son nom ; supprime-la quand elle ne sert plus.

## Images

| Adresse | Rôle |
| --- | --- |
| `GET`, `PUT` ou `DELETE /api/pictures/banner` (ou `photo`) | Son image, avec un compte : `{ data: "data:image/webp;base64,…" }` |
| `GET /api/profiles/login/pictures/empreinte` | L'image d'un profil partagé, sans compte |

- Les réglages (`deco.pictures`) et le profil partagé ne portent que l'empreinte de l'image. Elle n'est publique que si le profil partagé la porte ; ne plus partager la cache tout de suite.
- WebP, JPEG, PNG ou GIF seulement. L'extension réduit l'image avant l'envoi (160 Ko visés pour la bannière, 40 Ko pour la photo), ce qui retire aussi le lieu et la date écrits par l'appareil photo ; un GIF de 3 Mo au plus part tel quel, un plus lourd est allégé en WebP animé (`board/gif.js`).
- La limite est à trois endroits : `PICTURE_MAX` (`shared/clean.js`), le corps accepté (`router.js`) et `file_size_limit` du stockage Supabase. Pour changer celle de Supabase, relance la fin de `schema.sql`, avant de déployer le serveur.
- Déploie le serveur avant l'extension. Devant un ancien serveur, les images restent dans le navigateur de la personne.

## Marque à côté du login

Elle dit, sur un profil, que la personne utilise 42 Intra Refresh. Elle vaut pour tous les comptes, sans réglage pour la masquer. Chacun en est informé avant qu'elle s'affiche : avant et juste après la connexion, ou dans la fenêtre de l'extension pour les comptes plus anciens.

| Adresse | Rôle |
| --- | --- |
| `PUT /api/mark` | La personne connectée vient d'être informée : elle entre dans la liste |
| `GET /api/marks` | Les logins des personnes informées, sans compte |

- C'est noté dans la table `saved`, sous le nom `mark` : rien à ajouter sur Supabase. La synchronisation ne le lit ni ne l'écrit comme un réglage ; elle rend `mark` à part (`false` : pas encore informée).
- « Tout effacer » la retire, comme le reste du compte.
- Déploie le serveur avant l'extension. Devant un ancien serveur, l'extension ne montre ni marque ni encart.

## Chiffres du site

« N personnes utilisent 42 Intra Refresh · N téléchargements » :

- **Personnes** : les comptes connectés avec 42, un par personne. « Tout effacer » en retire un.
- **Téléchargements** : le total de GitHub pour tous les `.zip` et `.crx` de toutes les versions, relu toutes les heures. Il compte aussi quelqu'un qui télécharge deux fois, et les mises à jour automatiques du `.crx`.

**La version du Chrome Web Store** est relue toutes les dix minutes, à l'adresse où Chrome cherche ses mises à jour ([server/src/store.js](../server/src/store.js)). Si elle est plus ancienne que la dernière release GitHub, le site propose les deux. Sinon, seulement le Store. Rien à faire à la main.

## Tester

```sh
node --test "tests/unit/server/*.test.mjs"
```
