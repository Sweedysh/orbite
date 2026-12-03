# 🧑‍🚀 Orbite

**Un suivi d'habitudes gratuit et libre, où tes vraies habitudes font avancer ton astronaute.**

Chaque habitude cochée te donne de l'XP et lance une attaque contre les aliens de l'espace. Chaque journée te rapporte une capsule d'équipement. Mais rien n'avance si tu n'agis pas dans la vraie vie : on coche, puis on ferme l'app.

- 🎯 **Accueil à choix** : « Qu'est-ce que tu veux changer? » parmi **40 objectifs** en 5 catégories (Arrêter, Santé, Corps, Esprit, Productivité), puis quelques questions à cliquer. Pas besoin d'écrire.
- 🌱 **Habitudes à prendre** (marcher, lire, boire de l'eau…) et 🚭 **habitudes à arrêter** (fumer, alcool, pornographie, malbouffe, boissons énergisantes, vapoteuse, jeux d'argent…) avec un chrono, l'argent économisé, un bouton « J'ai une envie » et un bouton « J'ai rechuté » sans culpabilisation.
- 🔥 **Séries avec jour de grâce** : un oubli par semaine ne casse pas ta série.
- 🚀 **Le jeu** : chaque habitude ou tâche donne une **charge ⚡** ; c'est toi qui déclenches l'attaque (rafale, combo, coup final). Expédition de secteur en secteur, gardiens de planète, **boss de la semaine**, capsules bronze/argent/or, **paliers de séries** (7, 30, 100, 365 jours) avec objets garantis, équipement auto-équipé, poussière d'étoile, succès.
- ✅ **Tâches ponctuelles** : les choses à faire une seule fois rapportent aussi de l'XP.
- 👨‍👩‍👧 **Plusieurs comptes** sur un même serveur.
- 🔒 **Tes données chez toi** : une seule base SQLite, export JSON en 1 clic, aucun pisteur.
- 🔑 **Mot de passe oublié sans courriel** : 8 codes de récupération à usage unique donnés à l'inscription. Aucune adresse courriel demandée.
- 🛡️ **Sécurité** : blocage après 5 mauvais mots de passe, limite d'inscriptions, politique de sécurité du contenu (CSP) et en-têtes de sécurité.
- 🎨 **Apparence** : 6 thèmes (Bleu royal, Nébuleuse, Aurore, Supernova, Pixel rétro, Doux pastel), polices Orbitron + Exo 2 hébergées localement, aliens et boss générés en SVG (chaque secteur a sa créature), équipement illustré, effets sonores synthétisés (optionnels), 18 astronautes au choix.
- 📱 **S’installe comme une app** sur le téléphone (PWA).

## Installer avec Docker

```bash
git clone https://github.com/Sweedysh/orbite.git
cd orbite
docker compose up -d
```

Ouvre ensuite http://localhost:3000.

| Variable | Défaut | Rôle |
|---|---|---|
| `ORIGIN` | — | Adresse publique du site. Inutile derrière un reverse proxy qui envoie `X-Forwarded-Proto` (Nginx Proxy Manager, Caddy, Traefik). |
| `ORBITE_BIND` / `ORBITE_PORT` | `0.0.0.0` / `3000` | Adresse et port d'écoute sur la machine |
| `ALLOW_REGISTRATION` | `true` | `true` = inscriptions ouvertes · `first` = seulement le premier compte · `false` = fermées |
| `PORT` | `3000` | Port d'écoute |
| `DATA_DIR` | `/data` | Dossier de la base SQLite |
| `DEV_TOOLS` | `false` | `true` = boutons de test (recommencer la journée, remettre les succès ou toute la progression à zéro, +100 XP). **Jamais en production.** |
| `LOG_REQUESTS` | `false` | `true` = journal de chaque visite |
| `ADDRESS_HEADER` | `x-real-ip` (compose) | En-tête qui contient la vraie IP du visiteur derrière le proxy |
| `RATE_LIMITS` | activé | `off` = désactive les limites d'essais (tests automatiques seulement) |

**Sauvegarde** : copie le fichier `orbite.db` du volume `/data`.

## Environnement de test (Docker séparé)

Pour essayer une version sans toucher à une installation existante : conteneur `orbite-test`, port **3100**, volume et réseau dédiés.

```bash
./scripts/test-env.sh up      # construit l'image (lance aussi les tests) et démarre
./scripts/test-env.sh smoke   # test de bout en bout (compte jetable, coches, capsule…)
./scripts/test-env.sh logs    # journaux
./scripts/test-env.sh db      # ouvre la base avec sqlite3
./scripts/test-env.sh reset   # supprime le conteneur ET les données de test
```

Versions figées dans l'image : **Node.js 24.23.0** (Alpine 3.24), avec **SQLite 3.54.1** intégré (`node:sqlite`), plus l'outil `sqlite3`.

## Développer

Il faut Node.js 24 ou plus récent.

```bash
npm install
npm run dev      # serveur de développement
npm test         # tests des règles du jeu
npm run check    # vérification des types
```

### Où sont les choses

| Fichier | Contenu |
|---|---|
| `src/lib/goals.ts` | Les objectifs de l'accueil et leurs questions. **Le plus simple pour contribuer!** |
| `src/lib/game.ts` | Les règles du jeu : XP, niveaux, aliens, capsules, séries |
| `src/lib/server/player.ts` | Les actions du joueur (cocher, ouvrir une capsule…) |
| `src/lib/server/db.ts` | La base SQLite et ses migrations |
| `src/app.css` | Les thèmes (variables CSS) |

## Philosophie

Orbite est fait pour que tu passes **moins** de temps sur ton téléphone :
- aucune récompense pour le simple fait d'ouvrir l'app ;
- pas de minuterie qui te force à revenir, pas de notifications de jeu ;
- une seule capsule par jour ;
- l'équipement s'équipe tout seul : pas d'inventaire à gérer.

## App Android

L'app Android (dossier `android/`, faite avec [Capacitor](https://capacitorjs.com)) ouvre le site de production dans une vraie app : icône, écran de démarrage, plein écran, page « hors ligne ».

```bash
# Prérequis : JDK 21, Android SDK (API 37), et une clé de signature dans android/keystore.properties
ORBITE_APP_URL=https://ton-domaine.com ./scripts/build-android.sh   # → dist/orbite-X.Y.Z.apk et .aab
node scripts/app-assets.mjs && npx capacitor-assets generate --android   # régénérer icônes et écran de démarrage
```

## Licence

[AGPL-3.0](LICENSE). Libre et gratuit pour toujours. Si quelqu'un en fait un service en ligne modifié, il doit partager son code.
