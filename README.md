# 🧑‍🚀 Orbite

**Un suivi d'habitudes gratuit et libre, où tes vraies habitudes font avancer ton astronaute.**

Chaque habitude cochée te donne de l'XP et lance une attaque contre les aliens de l'espace. Chaque journée te rapporte une capsule d'équipement. Mais rien n'avance si tu n'agis pas dans la vraie vie : on coche, puis on ferme l'app.

- 🎯 **Accueil à choix** : « Qu'est-ce que tu veux changer? » puis quelques questions à cliquer. Pas besoin d'écrire.
- 🌱 **Habitudes à prendre** (marcher, lire, boire de l'eau…) et 🚭 **habitudes à arrêter** (fumer, alcool…) avec un chrono, l'argent économisé, un bouton « J'ai une envie » et un bouton « J'ai rechuté » sans culpabilisation.
- 🔥 **Séries avec jour de grâce** : un oubli par semaine ne casse pas ta série.
- 🚀 **Le jeu** : XP et niveaux, expédition de secteur en secteur, gardiens de planète, capsules bronze, argent et or, équipement qui s'équipe tout seul, poussière d'étoile pour l'améliorer, succès.
- 👨‍👩‍👧 **Plusieurs comptes** sur un même serveur.
- 🔒 **Tes données chez toi** : une seule base SQLite, export JSON en 1 clic, aucun pisteur.
- 📱 **S'installe comme une app** sur le téléphone (PWA).

## Installer avec Docker

```bash
git clone https://github.com/OWNER/orbite.git
cd orbite
docker compose up -d
```

Ouvre ensuite http://localhost:3000.

| Variable | Défaut | Rôle |
|---|---|---|
| `ORIGIN` | — | Adresse publique du site (ex. `https://habitudes.mondomaine.com`). **Obligatoire** derrière un nom de domaine. |
| `ALLOW_REGISTRATION` | `true` | `true` = inscriptions ouvertes · `first` = seulement le premier compte · `false` = fermées |
| `PORT` | `3000` | Port d'écoute |
| `DATA_DIR` | `/data` | Dossier de la base SQLite |

**Sauvegarde** : copie le fichier `orbite.db` du volume `/data`.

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

## Licence

[AGPL-3.0](LICENSE). Libre et gratuit pour toujours. Si quelqu'un en fait un service en ligne modifié, il doit partager son code.
