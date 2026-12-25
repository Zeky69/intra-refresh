# Publier Intra Refresh sur le Chrome Web Store

Ce guide résume les étapes (une seule fois) pour publier **Intra Refresh** sur le Chrome Web Store et activer la **publication automatique à chaque release GitHub**.

---

## 1. Première soumission manuelle (obligatoire une seule fois)

1. Ouvre le [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) et règle les frais d'inscription uniques (5 $).
2. Clique sur **Nouvel élément** et importe le fichier **`intra-refresh.zip`** généré par ta dernière release GitHub *(le script de release retire automatiquement `http://localhost:4242/*` pour passer la revue sans souci)*.
3. Renseigne la fiche :
   - **Catégorie** : *Productivité* ou *Outils de développement*
   - **Icône** : `icons/128.png`
   - **Captures d'écran** : convertis quelques aperçus de `server/public/img/` en PNG `1280×800`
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
  > Reads project information on the 42 Intra and communicates with the optional 42beauty sync/public-profile server when the user chooses to sign in or view public styles. On `https://42intra.codeky.fr/style`, a content script reads a shared style from the address fragment (never sent to the server) and applies it only after the user clicks.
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

## 3. Mettre le bouton « Ajouter à Chrome » dans le README

Une fois l'extension approuvée, remplace le bouton principal dans [README.md](../README.md) par le bouton déjà prêt (`docs/assets/btn-chrome-web-store.svg`) pointant vers l'URL de ta fiche Chrome Web Store :

```html
<a href="https://chromewebstore.google.com/detail/intra-refresh/TON_ITEM_ID">
  <img src="docs/assets/btn-chrome-web-store.svg" alt="Ajouter à Chrome" height="62">
</a>
```
