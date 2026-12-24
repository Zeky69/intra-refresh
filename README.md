<div align="center">

<img src="icons/128.png" alt="Intra Refresh" width="88" height="88">

# Intra Refresh

**Un design moderne et des infos utiles pour l'intra 42, à personnaliser et à retrouver sur tous tes navigateurs.**

<p>
  <a href="https://github.com/Zeky69/intra-refresh/releases/latest">
    <img src="https://img.shields.io/github/v/release/Zeky69/intra-refresh?style=flat-square&label=version&color=00babc" alt="Dernière version">
  </a>
  <img src="https://img.shields.io/badge/manifest-v3-222328?style=flat-square" alt="Manifest V3">
  <img src="https://img.shields.io/badge/navigateurs-Chrome%20%C2%B7%20Brave%20%C2%B7%20Edge%20%C2%B7%20Opera%20%C2%B7%20Firefox-222328?style=flat-square" alt="Navigateurs compatibles">
</p>

<br>

<p>
  <a href="https://github.com/Zeky69/intra-refresh/releases/latest/download/intra-refresh.zip">
    <img src="docs/assets/btn-download-zip.svg" alt="Télécharger pour Chrome, Brave, Edge et Opera (.zip)" height="62">
  </a>
  &nbsp;
  <a href="https://github.com/Zeky69/intra-refresh/releases/latest/download/intra-refresh-firefox.zip">
    <img src="docs/assets/btn-download-firefox.svg" alt="Télécharger pour Firefox (.zip)" height="62">
  </a>
  <br><br>
  <a href="https://github.com/Zeky69/intra-refresh/releases/latest/download/intra-refresh.crx">
    <img src="docs/assets/btn-download-crx.svg" alt="Télécharger le paquet auto-MAJ (.crx)" height="62">
  </a>
  &nbsp;
  <a href="https://github.com/Zeky69/intra-refresh/releases/latest">
    <img src="docs/assets/btn-releases.svg" alt="Voir toutes les releases" height="62">
  </a>
</p>

<br>

<img src="server/public/img/origine.webp" alt="Aperçu d'Intra Refresh sur l'intra 42" width="100%">

</div>

---

## Fonctionnalités

- **18 styles complets** : *D'origine*, *Ligne*, *Relief*, *Verre*, *Contour*, *Nuances*, *Console*, *Suisse*, *Appareil*, *Porcelaine*, *Blocs*, *Billet*, *Plan*, *Crépuscule*, *Matrice*, *Graphite*, *Papier*, *Encre* — en mode sombre ou clair.
- **Chaque style se règle** : cartes, fond de page, teinte, polices, titres, arrondis, barres et calendrier. Chaque style garde ses propres réglages.
- **Page entièrement personnalisable** : réorganise, redimensionne et ajoute des cartes (bannière, milestones, projets, logtime calendar, compétences, notes, tâches, compte à rebours, liens rapides, amis…).
- **Couleur de coalition ou sur mesure** : adapte automatiquement l'accent à ta coalition ou choisis ta propre couleur, les arrondis et la densité.
- **Clusters & projets améliorés** : vue clusters modernisée, avec le choix du campus, et infos projets enrichies directement sur l'intra.
- **Holy Graph redessiné** : le tronc commun suit ta version du cursus (nouvelle ou ancienne), liens identiques au site, projets autour espacés pour ne jamais se toucher, le nom des projets reste affiché à tous les zooms, avec recherche, filtres par état et détails de chaque projet. « Customize graph » règle son apparence : noms dedans ou dehors, icônes ou notes, couleurs par branche, anneaux, tailles, fond et couleur des projets faits.
- **E-learning, boutique, FAQ et articles** : vignettes et cartes nettes, textes lisibles, étiquettes qui ne cachent plus les images.
- **Synchronisation & profils publics (42beauty)** : connecte-toi avec 42 pour retrouver ta mise en page sur tous tes navigateurs et, si tu le souhaites, montrer ton style aux autres étudiants *(tes notes, tâches et amis restent toujours privés)*.
- **Mises à jour automatiques** : notification directe dans la popup avec badge `MAJ` dès qu'une nouvelle release sort, et mise à jour auto native via `.crx` sur Linux / Chromium.

---

## Aperçu de quelques styles

<table>
  <tr>
    <td align="center" width="50%">
      <img src="server/public/img/verre.webp" alt="Style Verre"><br>
      <sub><b>Verre</b> — ta bannière floutée derrière des cartes translucides</sub>
    </td>
    <td align="center" width="50%">
      <img src="server/public/img/console.webp" alt="Style Console"><br>
      <sub><b>Console</b> — typographie code et segments nets</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="server/public/img/crepuscule.webp" alt="Style Crépuscule"><br>
      <sub><b>Crépuscule</b> — un grand dégradé derrière les cartes</sub>
    </td>
    <td align="center" width="50%">
      <img src="server/public/img/clusters.webp" alt="Vue Clusters"><br>
      <sub><b>Clusters</b> — carte des postes repensée</sub>
    </td>
  </tr>
</table>

---

## Installation

Choisis ton navigateur : [Chrome, Brave, Edge, Opera](#chrome-brave-edge-opera) · [Firefox](#firefox) · [Chromium sur Linux](#chromium-sur-linux-mises-à-jour-automatiques)

### Chrome, Brave, Edge, Opera

1. Clique sur **Télécharger l'extension (.zip)** ci-dessus et dézippe l'archive dans un dossier fixe.
2. Ouvre `chrome://extensions` *(ou `brave://extensions`, `edge://extensions`, `opera://extensions`)*.
3. Active le **Mode développeur** en haut à droite.
4. Clique sur **Charger l'extension non empaquetée** et sélectionne le dossier dézippé.

> **Mise à jour :** dès qu'une nouvelle version est publiée, un badge `MAJ` apparaît sur l'icône de l'extension. Télécharge le nouveau `.zip` depuis la popup, remplace les fichiers du dossier puis clique sur l'icône de rechargement dans `chrome://extensions`.

### Firefox

Il faut Firefox 140 ou plus récent, sur ordinateur.

1. Clique sur **Télécharger pour Firefox (.zip)** ci-dessus et garde le fichier tel quel, sans le dézipper.
2. Copie `about:debugging#/runtime/this-firefox` dans la barre d'adresse de Firefox.
3. Clique sur **Charger un module complémentaire temporaire…**, choisis le fichier, puis recharge l'intra.

> **À savoir :** Firefox retire l'extension quand tu le fermes, car Mozilla ne l'a pas encore signée. Il faut alors refaire les étapes 2 et 3. Connecte-toi avec 42 dans l'extension pour retrouver tes réglages.

### Chromium sur Linux (mises à jour automatiques)

1. Clique sur **Paquet auto-MAJ (.crx)** ci-dessus.
2. Ouvre `chrome://extensions`, active le **Mode développeur**, puis glisse-dépose `intra-refresh.crx` sur la page.
3. Les prochaines releases seront récupérées automatiquement via `updates.xml`.

---

## Publier une nouvelle version (mainteneur)

À chaque création de release GitHub (tag `vX.Y.Z`), le workflow [.github/workflows/release.yml](.github/workflows/release.yml) empaquette et attache automatiquement :

- `intra-refresh.zip` et `intra-refresh-vX.Y.Z.zip`
- `intra-refresh.crx` (signé avec le secret `CRX_PRIVATE_KEY`)
- `updates.xml`
- `intra-refresh-firefox.zip`

```bash
gh release create v2.6.0 --title "v2.6.0" --generate-notes
```

### Secret de l'application 42

Le secret de l'[application 42](https://profile.intra.42.fr/oauth/applications/81110) expire chaque mois. Le serveur le renouvelle tout seul : il vérifie au démarrage, chaque jour à minuit, et dès que 42 le refuse pendant une connexion. À moins de 48 h de l'expiration, il lit le « Next secret » sur l'intra et l'écrit dans `server/.env`, sans redémarrage.

Une seule fois, sur le Pi, enregistre tes identifiants intra dans `server/.env` (la double authentification n'est pas gérée) :

```bash
cd server && npm run set-intra-credentials
```

Pour tester sans changer le secret : `npm run rotate-secret -- --dry-run`. Pour tout couper : `SECRET_ROTATION=off` dans `server/.env`.
