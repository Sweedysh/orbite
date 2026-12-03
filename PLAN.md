# Orbite — Plan

> Nom de travail : **Orbite** (modifiable). Gratuit, open source (GitHub), auto-hébergeable en **un seul conteneur Docker**.

## ✅ Décisions (2026-12-01)
- **Style** : système de thèmes ; **Bleu royal** (sombre) par défaut, **Doux pastel** en option.
- **Comptes** : **plusieurs comptes** par installation.
- **Jeu v1** : **XP + niveaux + séries + jours de grâce + succès** (compagnon plus tard).
- **Techno** : **SvelteKit + SQLite** (SQLite intégré à Node 24), une seule image Docker.
- **Univers** : **espace** (astronaute, aliens, planètes).
- **Licence** : **AGPL-3.0** (compatible avec une version payante plus tard, voir §10).

## 1. Vision en une phrase
Un site web (mobile d'abord, installable comme une « app » via PWA) où tu choisis ce que tu veux changer, où on te pose quelques questions à choix, puis où tu coches tes habitudes chaque jour pour gagner de l'XP, monter de niveau et débloquer des succès.

## 2. Principes
- **Simple** : pas plus de 4 onglets (Aujourd'hui · Progrès · Ajouter · Succès).
- **Jamais de texte à taper si on peut cliquer** : l'accueil et l'ajout d'habitude, c'est que des choix.
- **Bienveillant** : rater un jour ne détruit pas tout (jours de grâce, on parle de « rechute », pas d'« échec »).
- **Tes données t'appartiennent** : tout est sur ton serveur, export JSON/CSV en 1 clic, aucun pisteur.

## 3. Deux types d'habitudes
| Type | Exemple | Comment ça marche |
|---|---|---|
| **À construire** | Marcher, lire, boire de l'eau | Case à cocher ou compteur (5/8 verres). Fréquence : tous les jours, X fois/semaine, jours précis. |
| **À arrêter** | Fumer, alcool, écrans | Chronomètre « depuis X jours », argent économisé, bouton « j'ai une envie » (affiche tes raisons + exercice de respiration de 1 min), bouton « j'ai rechuté » (remet le compteur sans punition, garde le record). |

## 4. Parcours d'accueil (onboarding)
1. « Qu'est-ce que tu veux changer? » → grille de 10 objectifs (choisir 1 à 3).
2. Pour chaque objectif, 2 à 4 questions **à choix** (ex. fumer : combien/jour, d'un coup ou graduel, prix du paquet, pourquoi).
3. On génère automatiquement les habitudes de départ (modifiables).
4. Rappel quotidien : à quelle heure? (choix)

Les objectifs et leurs questions sont dans un fichier JSON/YAML → facile d'en ajouter, et la communauté GitHub peut en proposer.

## 5. Le côté « jeu » (léger, façon idle/RPG, mais sans rendre accro)
- **XP & niveaux** : chaque habitude complétée = 10 XP + bonus de série (max +10). Titres : Cadet → Recrue → Pilote → … → Légende stellaire.
- **Expédition** : ton astronaute avance de secteur en secteur. **Chaque habitude complétée = une attaque** égale à ta puissance. Tous les 10 secteurs, un gardien de planète (3× plus solide). Rien n'avance sans habitude réelle.
- **Capsule du jour** : bronze (≥ 1 habitude), argent (≥ 50 %), or (100 %). Elle contient un objet (casque, combinaison, propulseur, blaster, gadget ; commun → légendaire) et de la poussière d'étoile. On ouvre celle d'hier, ou celle d'aujourd'hui dès qu'elle est en or.
- **Équipement** : le meilleur s'équipe tout seul. La poussière d'étoile sert à l'améliorer (+10 % par niveau). Les objets en trop se recyclent en un clic.
- **Séries 🔥** avec 1 jour de grâce par semaine. **Succès** : 13 au départ.
- **Garde-fous anti-accroche** : aucune récompense pour juste ouvrir l'app, pas de minuterie, pas de notifications de jeu, 1 capsule/jour, inventaire automatique.

## 6. Écrans (voir `maquettes/index.html`)
1. Accueil — choix des objectifs
2. Questions à choix par objectif
3. Aujourd'hui (écran principal)
4. Détail d'une habitude (calendrier, record, paliers)
5. Profil & succès
6. Animation montée de niveau

## 7. Technique (recommandation, à confirmer)
- **SvelteKit** (front + back dans le même projet, léger et rapide) — alternative : Next.js.
- **SQLite** (un seul fichier, zéro config, sauvegarde = copier le fichier).
- **PWA** : s'installe sur l'écran d'accueil du téléphone, notifications push web pour les rappels.
- **Docker** : 1 image, 1 volume `/data`. Démarrage :
  ```bash
  docker run -d -p 3000:3000 -v habits:/data ghcr.io/<toi>/<nom>:latest
  ```
- **i18n** : français d'abord, anglais ensuite (fichiers de traduction).
- Licence : **MIT** ou **AGPL-3.0** (à choisir).

## 8. Étapes
| # | Étape | Contenu |
|---|---|---|
| 1 | Fondations | Projet, base SQLite, comptes, Docker, CI GitHub |
| 2 | Cœur | Onboarding à choix, habitudes à construire/arrêter, écran Aujourd'hui |
| 3 | Jeu | XP, niveaux, séries, jours de grâce, succès, animations |
| 4 | Progrès | Calendrier, stats, export des données |
| 5 | Finition | PWA + rappels, thème clair/sombre, README + captures, publication GitHub/GHCR |

## 9. Idées bonus (plus tard)
- Défis entre amis / famille sur le même serveur.
- Journal d'humeur en 1 clic (😞😐🙂😄) pour voir le lien humeur ↔ habitudes.
- Mode « hors ligne » complet.
- Import depuis d'autres apps (CSV).

## 10. Si un jour tu veux une version payante
Tant que tu es le seul auteur du code, tu peux toujours :
- vendre un **hébergement** (« Orbite Cloud ») : les gens paient pour ne pas avoir à installer le serveur ;
- vendre une **licence commerciale** à une entreprise qui ne veut pas des obligations de l'AGPL (double licence) ;
- garder des **extras payants** dans un projet séparé.

Si des contributeurs externes envoient du code, il faudra leur faire accepter un accord de contribution (CLA) pour garder ces options. L'AGPL empêche surtout qu'un concurrent prenne ton code et en fasse un service fermé.

## 11. Prochaines étapes choisies (2026-12-03)
**Sécurité**
- [x] ~~Courriel / SMTP~~ : abandonné (Bell bloque l'envoi de courriels depuis une connexion résidentielle)
- [x] « Mot de passe oublié » avec **codes de récupération** (8 codes à usage unique, aucun courriel)

**Jeu**
- [x] Attaque déclenchée par le joueur : chaque habitude = 1 charge ⚡, bouton « Attaquer » (rafale, combo, coup final)
- [x] Bonus de longues séries : paliers 7 / 30 / 100 / 365 jours → capsule spéciale garantie, titre, badge
- [x] Boss de la semaine : gros boss le lundi, vaincu en réussissant sa semaine, récompense le dimanche
- [x] Tâches ponctuelles (à faire une seule fois, donnent de l'XP)

**Apparence**
- [x] Nouveaux thèmes : Nébuleuse, Aurore, Supernova, Pixel rétro
- [x] Polices Orbitron (titres, chiffres) + Exo 2 (texte), hébergées localement
- [x] Vraies illustrations SVG (aliens, boss, équipement) à la place des emojis
- [x] Effets sonores courts, désactivés par défaut

**Fait le 2026-12-03** : choix de l'astronaute (18 combinaisons), en-tête sans salutation, compte « debug », changement de mot de passe, désactivation et suppression du compte, bouton « Ajouter » dans la liste du jour.
