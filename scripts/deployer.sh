#!/usr/bin/env bash
# Envoie le site et l'API sur le Pi, puis relance le serveur. S'il ne répond pas, l'ancien code est remis tout seul.
#   scripts/deployer.sh                   montre ce qui serait envoyé, sans rien changer
#   scripts/deployer.sh --pour-de-vrai    envoie et relance
# Ne touche jamais à .env ni à data/ (la base et ses sauvegardes), et ne supprime aucun fichier sur le Pi.
set -euo pipefail
cd "$(dirname "$0")/.."

HOTE=zekypi
COMPTE=intra42                      # le compte du serveur, à part des autres projets : server/isoler.sh
DOSSIER=app                         # depuis son dossier, /srv/42intra
COPIES=copies                       # le code remplacé, à côté : les trois dernières fois
NOM=42intra.service
NODE=node/bin

mode=${1:---essai}
case "$mode" in
  --essai | --pour-de-vrai) ;;
  *) echo "Options : --essai (par défaut) ou --pour-de-vrai"; exit 2 ;;
esac

# Seulement ce que le serveur lit : lui-même, ce qu'il partage avec l'extension (réglages et arrivées), et le manifeste pour le numéro de version.
A_ENVOYER=(manifest.json src/shared src/effects/signature server)
SANS=(--exclude=.env --exclude=/server/data --exclude=node_modules --exclude=.DS_Store)
envoyer() { rsync -e "ssh -l $COMPTE" -rlptzR "${SANS[@]}" "$@" "${A_ENVOYER[@]}" "$HOTE:$DOSSIER/"; }
# Lance sur le Pi le script reçu en entrée. Dedans, sudo et node reçoivent « < /dev/null » : ils pourraient sinon avaler la suite du script.
sur_le_pi() { ssh -l "$COMPTE" "$HOTE" bash -s -- "$DOSSIER" "$COPIES" "$NOM" "$NODE" "$@"; }

for fichier in "${A_ENVOYER[@]}" server/server.js; do
  [ -e "$fichier" ] || { echo "Il manque $fichier : rien n'est envoyé."; exit 1; }
done
while IFS= read -r fichier; do node --check "$fichier"; done < <(find server src/shared src/effects/signature -name data -prune -o -name node_modules -prune -o \( -name '*.js' -o -name '*.mjs' \) -print)

if [ "$mode" = --essai ]; then
  echo "Essai : voici ce qui serait envoyé. Rien ne change sur le Pi."
  envoyer --dry-run -i
  echo "Pour le faire : scripts/deployer.sh --pour-de-vrai"
  exit 0
fi

# Relance le serveur et attend sa réponse. Il doit répondre encore trois secondes après : un plantage au démarrage se verrait.
relancer() {
  sur_le_pi <<'PI'
set -euo pipefail
cd "$HOME/$1"
port=$(sed -n 's/^PORT=\([0-9]*\).*/\1/p' server/.env | tail -1)
repond() { curl -fsS --max-time 5 "http://127.0.0.1:${port:-4242}/health" 2> /dev/null | grep -q '"ok":true'; }
sudo -n /usr/bin/systemctl restart "$3" < /dev/null
for _ in $(seq 1 20); do
  if repond; then sleep 3; repond && exit 0; fi
  sleep 1
done
sudo -n /usr/bin/journalctl -u "$3" -n 20 --no-pager < /dev/null || true
exit 1
PI
}
revenir() {
  echo "Je remets l'ancien code."
  sur_le_pi "$copie" <<'PI'
set -euo pipefail
cp -Rp "$HOME/$2/$5/." "$HOME/$1/"
PI
  if relancer; then echo "L'ancien serveur tourne de nouveau. Rien n'est perdu."; else echo "L'ancien serveur ne répond pas non plus : regarde « sudo journalctl -u $NOM » sur le Pi."; fi
  exit 1
}

copie=$(date +%Y-%m-%d_%H-%M-%S)
echo "1/4 Copie du code en place ($COPIES/$copie)"
sur_le_pi "$copie" <<'PI'
set -euo pipefail
[ -f "$HOME/$1/server/server.js" ] || { echo "Pas de serveur dans $1 : lance d'abord installer.sh puis isoler.sh sur le Pi."; exit 1; }
mkdir -p "$HOME/$2/$5"
cd "$HOME/$1"
tar cf - --exclude=./server/.env --exclude=./server/data --exclude=node_modules . | tar xf - -C "$HOME/$2/$5"
[ -s "$HOME/$2/$5/server/server.js" ]
# Les copies d'avant les trois dernières s'en vont. Leur nom est une date : rien d'autre dans ce dossier n'est touché.
cd "$HOME/$2"
find . -maxdepth 1 -type d -name '20[0-9][0-9]-*_*' | sort -r | tail -n +4 | while IFS= read -r vieille; do rm -rf "$vieille"; done
PI

echo "2/4 Envoi"
envoyer || revenir

echo "3/4 Sauvegarde des comptes, avant que le nouveau code y touche"
sur_le_pi <<'PI' || revenir
set -euo pipefail
export PATH="$HOME/$4:$PATH"
node "$HOME/$1/server/outils/sauvegarder.mjs" < /dev/null
PI

echo "4/4 Relance"
relancer || revenir
echo "En ligne, et il répond."
