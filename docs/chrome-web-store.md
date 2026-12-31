# Publier 42 Intra Refresh sur le Chrome Web Store

Ce guide résume les étapes (une seule fois) pour publier **42 Intra Refresh** sur le Chrome Web Store et activer la **publication automatique à chaque release GitHub**.

---

## 1. Première soumission manuelle (obligatoire une seule fois)

1. Ouvre le [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) et règle les frais d'inscription uniques (5 $).
2. Clique sur **Nouvel élément** et importe le fichier **`intra-refresh.zip`** généré par ta dernière release GitHub *(le script de release retire automatiquement `http://localhost:4242/*` pour passer la revue sans souci)*.
3. Renseigne la fiche :
   - **Catégorie** : *Productivité* ou *Outils de développement*
   - **Images** et **description** : voir la section 3
   - **Politique de confidentialité** : `https://42intra.codeky.fr/`

### Justifications des permissions (à copier-coller dans l'onglet *Confidentialité*)

- **Single purpose** :
  > Modernizes the 42 Intra interface (`*.intra.42.fr`) with customizable themes, dashboard layout editing, cluster/project enhancements, and optional cross-browser preference sync via 42beauty.
- **`storage`** :
  > Stores user theme preferences, dashboard layout, notes, tasks, the add-on's own last 5 errors (without addresses or logins, never sent automatically), and optional sync session token locally and via `chrome.storage.sync`.
- **`alarms`** :
  > Periodically checks for updates when the extension is installed outside the Chrome Web Store.
- **`declarativeNetRequestWithHostAccess`** :
  > Adjusts headers required for reading project details on `https://projects.intra.42.fr/*`.
- **Host permissions (`https://projects.intra.42.fr/*`, `https://42intra.codeky.fr/*`)** :
  > Reads project information on the 42 Intra and communicates with the optional 42beauty sync/public-profile server when the user chooses to sign in or view public styles. A mark next to the login tells other users of the extension that a signed-in person uses it too; the user is told before it appears. On `https://42intra.codeky.fr/style`, a content script reads a shared style from the address fragment (never sent to the server) and applies it only after the user clicks.
- **Remote code** : **Non** *(tous les scripts sont inclus dans le paquet)*.

4. Clique sur **Soumettre pour examen**. Note ton **ID d'élément** (`CWS_ITEM_ID`, les 32 lettres dans l'URL du dashboard) et ton **Publisher ID** (`CWS_PUBLISHER_ID`, dans *Compte* sur le dashboard).

---

## 2. Activer la publication automatique à chaque release GitHub

Dès que ces 3 secrets sont ajoutés, [.github/workflows/release.yml](../.github/workflows/release.yml) enverra et soumettra automatiquement chaque nouvelle release GitHub sur le Chrome Web Store via l'API v2 ([scripts/publish-cws.mjs](../scripts/publish-cws.mjs)).

1. Dans [Google Cloud Console](https://console.cloud.google.com/), crée (ou choisis) un projet et active l'API **Chrome Web Store API**.
2. Va dans **IAM et administration → Comptes de service → Créer un compte de service** :
   - Crée une clé JSON (`cws-sa.json`) et télécharge-la.
   - Copie l'adresse e-mail du compte de service (`...@...iam.gserviceaccount.com`).
3. Dans le **Chrome Web Store Developer Dashboard → Compte**, autorise ce compte de service à publier pour ton éditeur.
4. Enregistre les 3 secrets sur ton dépôt GitHub :

```bash
gh secret set CWS_PUBLISHER_ID --repo Zeky69/intra-refresh
gh secret set CWS_ITEM_ID --repo Zeky69/intra-refresh
gh secret set CWS_SERVICE_ACCOUNT --repo Zeky69/intra-refresh < cws-sa.json
rm cws-sa.json
```

---

## 3. Envoyer une version à la main

La fiche : <https://chromewebstore.google.com/detail/intra-refresh/kghacgoengjdfhnpkjieeemmeelpokjl>

1. Dans le [tableau de bord](https://chrome.google.com/webstore/devconsole), ouvre 42 Intra Refresh, puis **Package → Upload New Package** et choisis `intra-refresh.zip`.
2. Mets à jour **Store listing** et **Privacy practices** si quelque chose a changé.
3. Clique sur **Submit for Review**. La version en ligne reste disponible pendant l'examen.

### Description à copier (anglais)

```text
Make the 42 intra yours.

42 Intra Refresh is a free extension with 57 themes for the 42 school intranet. It gives intra.42.fr a clean, modern look, then lets you change almost everything about it. Nothing you use on the intra is removed. You need a 42 account.

57 STYLES, ONE CLICK
Glass, neon, paper, comic, pixel, stained glass, deep space… dark or light, in any colour. Fine-tune each one: cards, background, fonts, titles, corners and bars.

A PROFILE NOBODY ELSE HAS
• Full themes with their own opening, picture frame, banner and page: anime, manga, sakura, koi, phoenix, oni, sky whale, dragon, kitsune, exo-armour, breaking wave, frozen time
• 3D designs for your picture and your banner: crumpled paper, golden repair, morpho butterflies, black hole, liquid metal…
• Living banners: planets, a volcano, mountains, an arcade game…
• Name effects: gold, chrome, ice, fire, neon
• Your own banner and profile picture
• Stickers, drawings, moving backgrounds and pointers

A PAGE YOU BUILD YOURSELF
Click a card to change it, drag it to move it, pull its edges to resize it. Add milestones, projects, logtime, skills, notes, tasks, countdowns, quick links or friends.

EASIER TO USE, EVERY DAY
• Clusters you can read at a glance
• A redrawn Holy Graph, with search and filters
• Project details right on the intra
• Quick search with ⌘K or Ctrl+K

YOUR PAGE FOLLOWS YOU (OPTIONAL)
Sign in with 42 to find your page in all your browsers and, if you like, show your style to other people who use 42 Intra Refresh.

PRIVACY
• No ads, no third-party tracking
• Your password and 42 access token are never stored
• When you create an account, others see your profile and everything you put on it, even notes, tasks and friends. What is not on it stays private, and you can turn sharing off at any time
• Once you sign in, a small mark next to your login tells other users that you use 42 Intra Refresh
• "Erase everything" deletes your account and its data from the server

Free and open source: https://github.com/Zeky69/intra-refresh
Unofficial extension, made by a student. Not affiliated with 42.
```

Le résumé court vient du paquet (`_locales/en/messages.json`), déjà en anglais.

### Images à envoyer

| Champ du tableau de bord | Fichier |
| --- | --- |
| Store icon | [icon-128.png](store/icon-128.png) |
| Screenshots, dans cet ordre | [1-hero](store/1-hero.png), [2-openings](store/2-openings.png), [3-profile](store/3-profile.png), [4-styles](store/4-styles.png), [5-editor](store/5-editor.png) (cinq au plus) |
| Global promo video | un lien YouTube : le Store n'accepte aucune image animée |
| Small promo tile | [promo-440x280.png](store/promo-440x280.png) |
| Marquee promo tile | [marquee-1400x560.png](store/marquee-1400x560.png) |

Ce sont de vraies captures de l'extension, avec des personnes inventées.

- **Site web** et **politique de confidentialité** : `https://42intra.codeky.fr/`

Le bouton « Ajouter à Chrome » des README et du site pointe déjà vers la fiche (adresse du site : [liens.js](../server/src/langues/liens.js)).
