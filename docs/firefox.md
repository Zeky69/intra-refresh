# Publier Intra Refresh pour Firefox

Firefox n'installe durablement que les extensions signées par Mozilla. La signature est gratuite, mais il faut un compte Mozilla.

1. Crée un compte sur [addons.mozilla.org/developers](https://addons.mozilla.org/developers/).
2. Clique sur **Submit a New Add-on** et choisis **On this site** (page publique, mises à jour automatiques).
3. Envoie `intra-refresh-firefox.zip`, généré à chaque release ou avec `node scripts/release.mjs`.
4. Renseigne la fiche avec les textes de [chrome-web-store.md](chrome-web-store.md), puis envoie.

Une fois acceptée, remplace dans `server/pages.js` les étapes `stepsFirefox` et le bouton par le lien de la fiche.

## Ce qui change par rapport à Chrome

Le code est le même. `scripts/release.mjs` adapte seulement l'emballage :

- `background.scripts` à la place du service worker ;
- l'identifiant `intra-refresh@42beauty.codeky.fr`, à ne plus changer après la première publication ;
- l'adresse interne des polices ;
- la déclaration de données : rien d'obligatoire. Firefox demande l'accord au moment de « Se connecter avec 42 ».
