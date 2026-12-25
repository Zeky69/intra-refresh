# Le serveur

Le site et l'API tournent sur le Pi, dans `~/Documents/42beauty`, lancés par pm2 sous le nom `42beauty`. Première installation : `server/installer.sh`, sur le Pi. Les commandes « sur le Pi » se tapent dans `~/Documents/42beauty`.

## Déployer

Depuis le Mac, dans le dossier du projet :

```sh
scripts/deployer.sh                  # montre ce qui serait envoyé
scripts/deployer.sh --pour-de-vrai   # envoie et relance
```

Le script copie le code en place, envoie le nouveau, sauvegarde les comptes, puis relance. Si le serveur ne répond pas, l'ancien code revient tout seul. `.env` et `data/` ne sont jamais touchés.

## Où sont les données

| Dans `server/data/` | Contenu |
| --- | --- |
| `42beauty.db` | La base : comptes, réglages, dispositions, profils publics, images choisies (deux au plus par compte, 1 Mo chacune) |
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

Si la base est abîmée ou absente au démarrage, le serveur remet tout seul la dernière sauvegarde valide et l'écrit dans son journal. Une base saine n'est jamais remplacée toute seule. Si elle s'abîme pendant qu'il tourne, relance-le : `pm2 restart 42beauty`.

À la main, sur le Pi :

```sh
node server/outils/restaurer.mjs             # liste les sauvegardes
pm2 stop 42beauty
node server/outils/restaurer.mjs <fichier>   # l'ancienne base est mise de côté
pm2 restart 42beauty
```

N'écrase pas la base avec `cp` : l'outil fait aussi en sorte que les navigateurs ne reculent pas et que personne d'effacé ne revienne.

Après une restauration, chaque navigateur garde ses réglages et renvoie ce que la sauvegarde avait oublié. Une personne inscrite ou reconnectée depuis la sauvegarde devra se reconnecter, et un profil partagé depuis devra être partagé de nouveau.

## Effacer

« Tout effacer » retire la personne de la base, de toutes les sauvegardes et des bases mises de côté. Ne plus partager son profil le retire partout aussi. Seule exception : une base mise de côté trop abîmée pour être modifiée. Le journal donne alors son nom ; supprime-la quand elle ne sert plus.

## Images

| Adresse | Rôle |
| --- | --- |
| `GET`, `PUT` ou `DELETE /api/pictures/banner` (ou `photo`) | Son image, avec un compte : `{ data: "data:image/webp;base64,…" }` |
| `GET /api/profiles/login/pictures/empreinte` | L'image d'un profil partagé, sans compte |

- Les réglages (`deco.pictures`) et le profil partagé ne portent que l'empreinte de l'image. Elle n'est publique que si le profil partagé la porte ; ne plus partager la cache tout de suite.
- WebP, JPEG, PNG ou GIF seulement. L'extension réduit l'image avant l'envoi, ce qui retire aussi le lieu et la date écrits par l'appareil photo ; un GIF de moins de 1 Mo part tel quel.
- Déploie le serveur avant l'extension. Devant un ancien serveur, les images restent dans le navigateur de la personne.

## Tester

```sh
node --test "tests/unit/server/*.test.mjs"
```
