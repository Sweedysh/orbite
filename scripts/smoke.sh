#!/usr/bin/env sh
# Test de bout en bout : crée un compte jetable et vérifie le parcours principal.
# Usage : ./scripts/smoke.sh http://localhost:3100
#         SMOKE_HOST=orbit.exemple.com ./scripts/smoke.sh http://192.168.1.10:3000   (simule un reverse proxy HTTPS)
set -eu
B="${1:-http://localhost:3100}"
J="$(mktemp)"; trap 'rm -f "$J" "$J.cookie" "$J.headers"' EXIT
U="smoketest$(date +%s)$$"
fails=0
g() {
	if [ -n "${SMOKE_HOST:-}" ]; then
		# Proxy simulé : on parle HTTP, donc curl refuse le cookie « Secure ». On le gère nous-mêmes.
		H="$J.headers"; C="$(cat "$J.cookie" 2>/dev/null || true)"
		if [ -n "$C" ]; then curl -s -D "$H" -H "Cookie: $C" -H "Host: $SMOKE_HOST" -H "X-Forwarded-Proto: https" "$@"
		else curl -s -D "$H" -H "Host: $SMOKE_HOST" -H "X-Forwarded-Proto: https" "$@"; fi
		N="$(grep -i '^set-cookie: orbite_session=' "$H" | sed 's/^[^:]*: //; s/;.*//' | tr -d '\r' | tail -1)"
		[ -n "$N" ] && echo "$N" > "$J.cookie"
		return 0
	fi
	curl -s -b "$J" -c "$J" "$@"
}
ORIGIN="${SMOKE_HOST:+https://$SMOKE_HOST}"; ORIGIN="${ORIGIN:-$B}"
c() { g -H "Origin: $ORIGIN" -H 'x-sveltekit-action: true' "$@"; }
expect() { if echo "$2" | grep -qF -- "$3"; then echo "  ✓ $1"; else echo "  ✗ $1 : $2"; fails=$((fails + 1)); fi; }

echo "Test de $B"
expect "redirige vers la connexion" "$(g -o /dev/null -w '%{redirect_url}' "$B/")" "/connexion"
expect "création de compte" "$(c -X POST "$B/connexion?/register" --data-urlencode name=Test --data-urlencode username="$U" --data-urlencode password=motdepasse1 --data-urlencode tz=America/Toronto)" "/codes"
P='{"goals":["smoke","water"],"answers":{"smoke":{"perDay":["8"],"pack":["15"],"why":["Ma santé"]},"water":{"glasses":["4"]}}}'
expect "codes de récupération" "$(g -o /dev/null -w '%{http_code}' "$B/codes?nouveau")" "200"
expect "accueil (objectifs)" "$(c -X POST "$B/bienvenue" --data-urlencode "payload=$P")" "bienvenue"
# Numéros des habitudes créées (lus dans l'export) : 1re = sans fumer, 2e = eau.
IDS="$(g "$B/export" | grep -o '"id":[0-9]*,"user_id"' | grep -o '[0-9]*' | head -2)"
SMOKE="$(echo "$IDS" | sed -n 1p)"; WATER="$(echo "$IDS" | sed -n 2p)"
expect "cocher une habitude" "$(c -X POST "$B/?/plus" -d id="$SMOKE")" '\"check\"'
for i in 1 2 3; do c -X POST "$B/?/plus" -d id="$WATER" >/dev/null; done
expect "verre d'eau 4/4 → journée parfaite" "$(c -X POST "$B/?/plus" -d id="$WATER")" "perfect_day"
expect "ouvrir la capsule or" "$(c -X POST "$B/?/capsule" -d x=1)" '\"or\"'
expect "pas de 2e capsule" "$(c -X POST "$B/?/capsule" -d x=1)" '"failure"'
expect "rechute" "$(c -X POST "$B/?/relapse" -d id="$SMOKE")" '\"relapse\"'
for p in / /progres /ajouter /hangar /reglages; do
	expect "page $p" "$(g -o /dev/null -w '%{http_code}' "$B$p")" "200"
done
expect "export JSON" "$(g "$B/export")" '"habits"'

[ "$fails" -eq 0 ] && echo "Tout est OK ✅" || { echo "$fails échec(s) ❌"; exit 1; }
