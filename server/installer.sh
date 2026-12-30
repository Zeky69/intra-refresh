#!/usr/bin/env bash
# À lancer sur le Pi : demande les clés de l'application 42, démarre le serveur avec pm2 et branche Caddy.
# Ensuite, « sudo bash isoler.sh » lui donne son propre compte : c'est ainsi qu'il tourne, et que deployer.sh le trouve.
# On peut le relancer sans risque : ce qui est déjà fait est laissé tel quel.
set -euo pipefail
cd "$(dirname "$0")"
# NOM reste « 42beauty », comme la base de données : le changer perdrait le serveur déjà lancé.
NOM=42beauty; SITE=42intra.codeky.fr; PORT=4244; CADDY=/etc/caddy/Caddyfile
export PATH="$HOME/.nvm/versions/node/v22.23.5/bin:$PATH"

if [ ! -f .env ]; then
  echo "Colle les deux valeurs de ton application 42 (page « oauth/applications » de l'intra)."
  read -rp "UID : " id
  read -rsp "SECRET (rien ne s'affiche, c'est normal) : " cle; echo
  if [ -z "$id" ] || [ -z "$cle" ]; then echo "Il manque une valeur. Relance le script."; exit 1; fi
  (umask 077; printf 'CLIENT_ID=%s\nCLIENT_SECRET=%s\nPORT=%s\nPUBLIC_URL=https://%s\n' "$id" "$cle" "$PORT" "$SITE" > .env)
fi
# Un .env d'avant le changement de domaine garde l'ancienne adresse : on la met à jour.
if ! grep -q "^PUBLIC_URL=https://$SITE$" .env; then
  sed -i "s|^PUBLIC_URL=.*|PUBLIC_URL=https://$SITE|" .env
  echo "Adresse du site : https://$SITE. Ajoute https://$SITE/auth/callback dans ton application 42, et garde l'ancienne adresse à côté."
fi

if pm2 describe "$NOM" > /dev/null 2>&1; then pm2 restart "$NOM" > /dev/null; else pm2 start server.js --name "$NOM" --node-args="--env-file=.env" > /dev/null; fi
for _ in 1 2 3 4 5 6 7 8 9 10; do curl -fsS "http://127.0.0.1:$PORT/health" > /dev/null 2>&1 && pret=1 && break; sleep 1; done
if [ -z "${pret:-}" ]; then echo "Le serveur ne démarre pas :"; pm2 logs "$NOM" --lines 15 --nostream; exit 1; fi
pm2 save > /dev/null
echo "Serveur démarré."
grep -q "^SECRETS_42_KEY=." .env || echo "Le secret 42 expire chaque mois. Pour qu'il se renouvelle tout seul, ajoute ce projet à 42-secrets."

if grep -q "^$SITE {" "$CADDY"; then echo "Caddy connaît déjà $SITE."; else
  echo "Ajout de $SITE dans Caddy (mot de passe du Pi demandé)."
  sudo cp -p "$CADDY" "$CADDY.avant-$NOM"
  sudo tee -a "$CADDY" > /dev/null <<BLOC

$SITE {
	reverse_proxy localhost:$PORT {
		header_up X-Real-IP {remote_host}
	}

	log {
		output file /var/log/caddy/$SITE.log
		format json
	}

	tls {
		issuer acme
	}
}
BLOC
  # Vérifié avec le compte de Caddy : lancé en root, il créerait un journal que Caddy ne pourrait plus écrire.
  if ! sudo -u caddy caddy validate --adapter caddyfile --config "$CADDY" > /tmp/$NOM-caddy.log 2>&1; then
    sudo cp -p "$CADDY.avant-$NOM" "$CADDY"
    echo "Caddy refuse la configuration : l'ancienne est remise, tes autres sites n'ont pas bougé."; tail -3 /tmp/$NOM-caddy.log; exit 1
  fi
  sudo systemctl reload caddy
fi

for _ in $(seq 1 20); do curl -fsS "https://$SITE/health" > /dev/null 2>&1 && echo "C'est en ligne : https://$SITE" && exit 0; sleep 2; done
echo "Le serveur tourne, mais https://$SITE ne répond pas encore. Vérifie que le sous-domaine existe chez OVH, puis attends quelques minutes."
