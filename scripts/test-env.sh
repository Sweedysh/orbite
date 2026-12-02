#!/usr/bin/env sh
# Gère le Docker de test d'Orbite (séparé de toute autre installation).
#   ./scripts/test-env.sh up      construit et démarre (port 3100 par défaut)
#   ./scripts/test-env.sh smoke   lance le test de bout en bout contre le conteneur
#   ./scripts/test-env.sh logs    affiche les journaux
#   ./scripts/test-env.sh db      ouvre la base SQLite dans le conteneur
#   ./scripts/test-env.sh reset   supprime le conteneur ET ses données de test
#   ./scripts/test-env.sh down    arrête le conteneur (garde les données)
set -eu
cd "$(dirname "$0")/.."
# Réglages locaux (adresse réseau de la machine, etc.) : fichier .env, non versionné.
[ -f .env ] && . ./.env
PORT="${ORBITE_TEST_PORT:-3100}"
URL="${ORBITE_TEST_ORIGIN:-http://localhost:$PORT}"
DC="docker compose -f compose.test.yaml"

case "${1:-}" in
	up)
		$DC up -d --build
		echo "Attente du démarrage..."
		for i in $(seq 1 30); do
			curl -sf -o /dev/null "$URL/connexion" && { echo "Orbite (test) : $URL"; exit 0; }
			sleep 1
		done
		echo "Le conteneur ne répond pas. Journaux :"; $DC logs --tail 50; exit 1 ;;
	smoke) ./scripts/smoke.sh "$URL" ;;
	logs) $DC logs -f ;;
	db) docker exec -it orbite-test sqlite3 /data/orbite.db ;;
	reset) $DC down -v ;;
	down) $DC down ;;
	*) sed -n '2,9p' "$0"; exit 1 ;;
esac
