#!/usr/bin/env bash
# À lancer sur le Pi, une fois, avec sudo : donne au serveur son propre compte, à l'écart des autres projets.
#   sudo bash isoler.sh
# Avant : 42beauty tournait avec le compte zekypi, comme les autres. Une faille chez l'un d'eux donnait accès à la base et à ses clés.
# Après : le compte « intra42 » a son dossier (/srv/42intra), que les autres ne peuvent pas lire. Le serveur n'écrit que dans ses données
# et ne peut pas joindre les appareils de la maison. GitHub ne peut plus ouvrir que ce compte.
# Si le nouveau serveur ne répond pas, l'ancien est relancé. Relançable : ce qui est déjà fait est laissé tel quel.
set -euo pipefail

ANCIEN=${ANCIEN:-zekypi}                         # le compte d'avant
VIEUX=/home/$ANCIEN/Documents/42beauty
COPIES=/home/$ANCIEN/Documents/42beauty-copies
NODE=/home/$ANCIEN/.nvm/versions/node/v22.23.5/bin
COMPTE=intra42
MAISON=/srv/42intra
APP=$MAISON/app
SERVICE=42intra.service
PORT=4244
CLE_CI=github-actions-42intra                    # la note de la clé de GitHub (scripts/installer-deploiement.sh)
SSHD=/etc/ssh/sshd_config.d/10-durcissement.conf
CADDY=/etc/caddy/Caddyfile

[ "$(id -u)" = 0 ] || { echo "À lancer avec sudo : sudo bash $0"; exit 1; }
cd /
ancien_pm2() { sudo -u "$ANCIEN" -H env PATH="$NODE:/usr/bin:/bin" pm2 "$@" < /dev/null; }
repond() { curl -fsS --max-time 5 "http://127.0.0.1:$PORT/health" 2> /dev/null | grep -q '"ok":true'; }
attendre() { for _ in $(seq 1 30); do if repond; then sleep 3; repond && return 0; fi; sleep 1; done; return 1; }

echo "1/6 Le compte $COMPTE"
if ! id "$COMPTE" > /dev/null 2>&1; then
  useradd --home-dir "$MAISON" --create-home --shell /bin/bash --user-group "$COMPTE"
  usermod -p '*' "$COMPTE" # aucun mot de passe : seulement par clé SSH
fi
chmod 700 "$MAISON"
install -d -o "$COMPTE" -g "$COMPTE" -m 755 "$MAISON/node" "$MAISON/node/bin"
[ -x "$MAISON/node/bin/node" ] || install -o root -g root -m 755 "$NODE/node" "$MAISON/node/bin/node"

echo "2/6 Le service"
cat > "/etc/systemd/system/$SERVICE" <<UNITE
[Unit]
Description=42 Intra Refresh (site et API)
After=network-online.target
Wants=network-online.target

[Service]
User=$COMPTE
Group=$COMPTE
WorkingDirectory=$APP/server
ExecStart=$MAISON/node/bin/node --env-file=.env server.js
Restart=always
RestartSec=2
TimeoutStopSec=5
UMask=0077
# Il lit son code, et n'écrit que ses données. Les autres dossiers personnels lui sont invisibles.
ProtectSystem=strict
ReadWritePaths=$APP/server/data
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
NoNewPrivileges=true
CapabilityBoundingSet=
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectKernelLogs=true
ProtectControlGroups=true
ProtectClock=true
ProtectHostname=true
RestrictSUIDSGID=true
RestrictNamespaces=true
RestrictRealtime=true
LockPersonality=true
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6 AF_NETLINK
# Ni la maison ni Tailscale. Cette machine reste joignable : Caddy, 42-secrets et le DNS y sont.
IPAddressDeny=10.0.0.0/8 100.64.0.0/10 169.254.0.0/16 172.16.0.0/12 192.168.0.0/16 fc00::/7 fe80::/10
MemoryMax=1500M

[Install]
WantedBy=multi-user.target
UNITE
systemctl daemon-reload
# Le déploiement ne peut lancer que ces deux commandes-là, mot pour mot.
cat > /tmp/42intra-sudoers <<DROITS
$COMPTE ALL=(root) NOPASSWD: /usr/bin/systemctl restart $SERVICE, /usr/bin/journalctl -u $SERVICE -n 20 --no-pager
DROITS
visudo -cqf /tmp/42intra-sudoers
install -o root -g root -m 440 /tmp/42intra-sudoers /etc/sudoers.d/42intra
rm /tmp/42intra-sudoers

echo "3/6 Le code et les données (le site s'arrête quelques secondes)"
if [ ! -f "$APP/server/server.js" ]; then
  [ -f "$VIEUX/server/server.js" ] && [ -f "$VIEUX/server/.env" ] || { echo "Rien à déplacer dans $VIEUX."; exit 1; }
  ancien_pm2 stop 42beauty > /dev/null
  revenir() {
    echo "Quelque chose a échoué : je relance l'ancien serveur."
    systemctl disable --now "$SERVICE" > /dev/null 2>&1 || true
    if [ -d "$APP" ]; then mv "$APP" "$MAISON/app-ratee-$(date +%s)"; fi
    ancien_pm2 start 42beauty > /dev/null
  }
  trap revenir ERR
  install -d -m 700 "$APP"
  cp -a "$VIEUX/manifest.json" "$VIEUX/src" "$VIEUX/server" "$APP/"
  diff -r "$VIEUX/server" "$APP/server" > /dev/null
  chown -R "$COMPTE:$COMPTE" "$APP"
  chmod 600 "$APP/server/.env"
  chmod 700 "$APP/server/data"
  systemctl enable "$SERVICE" > /dev/null 2>&1
  systemctl restart "$SERVICE"
  attendre || { journalctl -u "$SERVICE" -n 20 --no-pager; false; }
  trap - ERR
  ancien_pm2 delete 42beauty > /dev/null
  ancien_pm2 save > /dev/null
  echo "Le serveur tourne avec le compte $COMPTE."
else
  systemctl enable "$SERVICE" > /dev/null 2>&1
  systemctl restart "$SERVICE"
  attendre || { journalctl -u "$SERVICE" -n 20 --no-pager; exit 1; }
  echo "Déjà déplacé : le serveur est relancé."
fi

echo "4/6 Les clés SSH : tes accès, et la clé de GitHub qui quitte le compte $ANCIEN"
CLES=/home/$ANCIEN/.ssh/authorized_keys
install -d -o "$COMPTE" -g "$COMPTE" -m 700 "$MAISON/.ssh"
touch "$MAISON/.ssh/authorized_keys"
{ cat "$MAISON/.ssh/authorized_keys"; grep -E "^ssh-|^ecdsa-|^sk-| $CLE_CI\$" "$CLES" || true; } | awk 'NF && !vu[$0]++' > "$MAISON/.ssh/neuf"
mv "$MAISON/.ssh/neuf" "$MAISON/.ssh/authorized_keys"
chown "$COMPTE:$COMPTE" "$MAISON/.ssh/authorized_keys"
chmod 600 "$MAISON/.ssh/authorized_keys"
if [ -f "$SSHD" ] && grep -q '^AllowUsers ' "$SSHD" && ! grep -Eq "^AllowUsers .*\b$COMPTE\b" "$SSHD"; then
  cp -p "$SSHD" "/root/$(basename "$SSHD").avant-$COMPTE"
  sed -i "s/^AllowUsers .*/& $COMPTE/" "$SSHD"
  if sshd -t; then systemctl reload ssh 2> /dev/null || systemctl reload sshd; else
    cp -p "/root/$(basename "$SSHD").avant-$COMPTE" "$SSHD"; echo "sshd refuse le changement : l'ancien réglage est remis."; exit 1
  fi
fi
if grep -q " $CLE_CI\$" "$CLES"; then
  cp -p "$CLES" "$CLES.avant-$COMPTE"
  sed -i "/ $CLE_CI\$/d" "$CLES"
fi

echo "5/6 Les journaux de Caddy : une semaine au plus"
# Un fichier par jour, gardé six jours une fois fermé : sept jours en tout. Seulement pour les deux adresses de ce site.
if grep -Eq '^[[:space:]]*output file /var/log/caddy/42(intra|beauty)\.codeky\.fr\.log$' "$CADDY"; then
  cp -p "$CADDY" "$CADDY.avant-journaux"
  sed -Ei 's#^([[:space:]]*)(output file /var/log/caddy/42(intra|beauty)\.codeky\.fr\.log)$#\1\2 {\n\1\troll_at 00:00\n\1\troll_keep_for 144h\n\1}#' "$CADDY"
  # Vérifié avec le compte de Caddy : lancé en root, il créerait un journal que Caddy ne pourrait plus écrire.
  if sudo -u caddy caddy validate --adapter caddyfile --config "$CADDY" > /dev/null 2>&1; then systemctl reload caddy; else
    cp -p "$CADDY.avant-journaux" "$CADDY"; echo "Caddy refuse le changement : l'ancienne configuration est remise."; exit 1
  fi
fi

echo "6/6 L'ancien dossier"
if [ -d "$VIEUX" ]; then
  echo "$VIEUX contient encore les clés et une copie de la base. Tant qu'il est là, les autres projets peuvent les lire."
  read -rp "Le supprimer, avec $COPIES (anciennes versions du code) ? [o/N] " OUI
  if [[ "$OUI" == [oO] ]]; then rm -rf "$VIEUX" "$COPIES"; echo "Supprimé."; else echo "Gardé. Relance ce script pour le supprimer plus tard."; fi
fi
echo "C'est fait."
