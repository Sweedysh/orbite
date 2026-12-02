#!/usr/bin/env sh
# Test de bout en bout : crée un compte jetable et vérifie le parcours principal.
# Usage : ./scripts/smoke.sh http://localhost:3100
set -eu
B="${1:-http://localhost:3100}"
J="$(mktemp)"; trap 'rm -f "$J"' EXIT
U="test$(date +%s)$$"
fails=0
c() { curl -s -b "$J" -c "$J" -H "Origin: $B" -H 'x-sveltekit-action: true' "$@"; }
expect() { if echo "$2" | grep -qF -- "$3"; then echo "  ✓ $1"; else echo "  ✗ $1 : $2"; fails=$((fails + 1)); fi; }

echo "Test de $B"
expect "redirige vers la connexion" "$(curl -s -o /dev/null -w '%{redirect_url}' "$B/")" "/connexion"
expect "création de compte" "$(c -X POST "$B/connexion?/register" --data-urlencode name=Test --data-urlencode username="$U" --data-urlencode password=motdepasse1 --data-urlencode tz=America/Toronto)" "/bienvenue"
P='{"goals":["smoke","water"],"answers":{"smoke":{"perDay":["8"],"pack":["15"],"why":["Ma santé"]},"water":{"glasses":["4"]}}}'
expect "accueil (objectifs)" "$(c -X POST "$B/bienvenue" --data-urlencode "payload=$P")" "bienvenue"
# Numéros des habitudes créées (lus dans l'export) : 1re = sans fumer, 2e = eau.
IDS="$(curl -s -b "$J" "$B/export" | grep -o '"id":[0-9]*,"user_id"' | grep -o '[0-9]*' | head -2)"
SMOKE="$(echo "$IDS" | sed -n 1p)"; WATER="$(echo "$IDS" | sed -n 2p)"
expect "cocher une habitude" "$(c -X POST "$B/?/plus" -d id="$SMOKE")" '\"check\"'
for i in 1 2 3; do c -X POST "$B/?/plus" -d id="$WATER" >/dev/null; done
expect "verre d'eau 4/4 → journée parfaite" "$(c -X POST "$B/?/plus" -d id="$WATER")" "perfect_day"
expect "ouvrir la capsule or" "$(c -X POST "$B/?/capsule" -d x=1)" '\"or\"'
expect "pas de 2e capsule" "$(c -X POST "$B/?/capsule" -d x=1)" '"failure"'
expect "rechute" "$(c -X POST "$B/?/relapse" -d id="$SMOKE")" '\"relapse\"'
for p in / /progres /ajouter /hangar /reglages; do
	expect "page $p" "$(curl -s -b "$J" -o /dev/null -w '%{http_code}' "$B$p")" "200"
done
expect "export JSON" "$(curl -s -b "$J" "$B/export")" '"habits"'

[ "$fails" -eq 0 ] && echo "Tout est OK ✅" || { echo "$fails échec(s) ❌"; exit 1; }
