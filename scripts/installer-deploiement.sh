#!/usr/bin/env bash
# À lancer une fois, sur le Mac : autorise GitHub à mettre le site en ligne quand la branche « production » change.
#   scripts/installer-deploiement.sh
# Crée une clé SSH réservée à GitHub, l'autorise sur le Pi, et range les secrets dans l'environnement « production » du dépôt,
# qui ne s'ouvre que pour cette branche. Relançable : la clé précédente de GitHub est remplacée.
#
# Avant, dans la console Tailscale (login.tailscale.com) → Settings → OAuth clients : un client avec le droit « Auth Keys » en écriture
# et l'étiquette tag:ci. Celui du CRM convient si tu as gardé son secret ; sinon, crées-en un autre, les deux marchent côte à côte.
set -euo pipefail
cd "$(dirname "$0")/.."

HOTE=zekypi # le nom de scripts/deployer.sh
NOTE=github-actions-42intra
DEPOT=$(gh repo view --json nameWithOwner -q .nameWithOwner)
lire() { ssh -G "$HOTE" 2> /dev/null | awk -v cle="$1" '$1 == cle { print $2; exit }'; }
ADRESSE=$(lire hostname) PORT=$(lire port) COMPTE=intra42 # le compte du serveur : server/isoler.sh

[[ "$ADRESSE" =~ ^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\. || "$ADRESSE" == *.ts.net ]] || { echo "$HOTE pointe vers $ADRESSE, qui n'est pas une adresse Tailscale."; exit 1; }
ssh -l "$COMPTE" -o ConnectTimeout=10 "$HOTE" true 2> /dev/null || { echo "Le Pi ne répond pas au compte $COMPTE : Tailscale est-il connecté sur ce Mac, et isoler.sh a-t-il été lancé sur le Pi ?"; exit 1; }
# L'empreinte que ce Mac connaît déjà : en demander une nouvelle ferait confiance à n'importe qui.
CIBLE=$ADRESSE; [ "$PORT" = 22 ] || CIBLE="[$ADRESSE]:$PORT"
EMPREINTE=$(ssh-keygen -F "$CIBLE" | grep -v '^#' || true)
[ -n "$EMPREINTE" ] || { echo "Empreinte de $CIBLE absente de ~/.ssh/known_hosts : connecte-toi une fois avec « ssh $HOTE »."; exit 1; }

echo "Dépôt : $DEPOT. Serveur : $COMPTE@$ADRESSE."
echo "Colle le client OAuth de Tailscale (étiquette tag:ci). Le secret ne s'affiche pas et n'est pas gardé ici."
read -rp "Client ID : " TS_ID
read -rsp "Secret (tskey-client-…) : " TS_SECRET; echo
[ -n "$TS_ID" ] && [[ "$TS_SECRET" == tskey-client-* ]] || { echo "Identifiant ou secret incorrect : le secret commence par tskey-client-. Rien n'a changé."; exit 1; }

echo "1/3 L'environnement « production », réservé à la branche du même nom"
gh api -X PUT "repos/$DEPOT/environments/production" --input - > /dev/null <<< '{"deployment_branch_policy":{"protected_branches":false,"custom_branch_policies":true}}'
gh api "repos/$DEPOT/environments/production/deployment-branch-policies" --jq '.branch_policies[].name' | grep -qx production \
  || gh api -X POST "repos/$DEPOT/environments/production/deployment-branch-policies" -f name=production > /dev/null

echo "2/3 La clé de GitHub, autorisée sur le Pi (ni terminal, ni redirection)"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
ssh-keygen -t ed25519 -N '' -C "$NOTE" -f "$TMP/cle" -q
ssh -l "$COMPTE" "$HOTE" "set -e; f=~/.ssh/authorized_keys; cp -p \$f \$f.avant-$NOTE; { grep -v ' $NOTE\$' \$f.avant-$NOTE || true; printf 'restrict '; cat; } > \$f.neuf; chmod 600 \$f.neuf; mv \$f.neuf \$f" < "$TMP/cle.pub" 2> /dev/null
ssh -i "$TMP/cle" -o IdentitiesOnly=yes -o IdentityAgent=none -p "$PORT" "$COMPTE@$ADRESSE" true 2> /dev/null || { echo "La nouvelle clé n'ouvre pas le Pi. Tes accès habituels n'ont pas changé."; exit 1; }

echo "3/3 Les secrets, dans l'environnement « production »"
ranger() { gh secret set "$1" --repo "$DEPOT" --env production > /dev/null; }
ranger DEPLOY_SSH_KEY < "$TMP/cle"
printf '%s\n' "$EMPREINTE" | ranger DEPLOY_KNOWN_HOSTS
printf '%s' "$ADRESSE" | ranger DEPLOY_HOST
printf '%s' "$PORT" | ranger DEPLOY_PORT
printf '%s' "$COMPTE" | ranger DEPLOY_USER
printf '%s' "$TS_ID" | ranger TS_OAUTH_CLIENT_ID
printf '%s' "$TS_SECRET" | ranger TS_OAUTH_SECRET
unset TS_SECRET

echo "C'est installé. Mettre le site en ligne : git push origin main:production"
read -rp "Lancer un premier déploiement maintenant ? [o/N] " OUI
if [[ "$OUI" == [oO] ]]; then gh workflow run site.yml --repo "$DEPOT" --ref production; echo "C'est parti : https://github.com/$DEPOT/actions/workflows/site.yml"; fi
