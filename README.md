# Le Laboratoire des Balances — v3 : Phase 2 « La commande de Charlie »

Atelier WebXR pour les élèves de CE2, sur ordinateur, tablette ou casque VR (Meta Quest).
La v3 ajoute une seconde mission à la Phase 1, sans rien reconstruire : la même usine, la même balance, les mêmes boutons.

## Menu

Au lancement, « Jouer ! » ouvre le menu :
- **Phase 1** : les balances (4 défis, comme avant).
- **Phase 2** : la commande de Charlie (5 étapes, environ 5 à 7 minutes).

## Manipuler les portions en Phase 2 (plus simple pour les enfants)

- **Toucher pour prendre, toucher pour poser** : pas besoin de maintenir le doigt ou la gâchette. Une première touche prend la portion, la deuxième la pose à l'endroit touché.
- **Cibles plus grandes** : chaque portion a une zone de saisie élargie, invisible, plus facile à toucher.
- **Plateaux et bol plus accessibles** : la portion est acceptée dans un rayon plus large autour du plateau et du bol.
- **Pas de perte** : une portion lâchée hors de la table, du bol et de la balance retourne sur son étagère.
- **Guide visuel** : pendant la pesée, l'anneau doré du bol pulse pour montrer où verser.
- En VR, la gâchette fait la même chose : une pression pour prendre, une pression pour poser.

La Phase 1 garde son mode habituel (maintenir pour déplacer, relâcher pour poser).

## Phase 2 : déroulé

1. **La commande** : Charlie demande 500 g de cacao, 250 g de sucre et 250 g de lait en poudre.
2. **Les ingrédients** : prendre des portions sur le garde-manger (à gauche) et les poser sur la table de travail. Il y a des petites et des grosses portions : il faut choisir les bonnes.
3. **La pesée** : pour chaque ingrédient, poser les portions sur la balance. Le texte du tableau indique en direct s'il manque du chocolat, s'il y en a trop, ou s'il reste un autre ingrédient sur la balance. Quand la pesée est juste, verser dans le bol. Si on verse trop, « Vider le bol » efface seulement cet ingrédient.
4. **Le mélange** : appuyer sur « Mélanger » (le bol tourne, des étincelles apparaissent). Puis deux questions : le poids total (500 + 250 + 250), puis les kilogrammes (1 000 g = 1 kg). Les indices arrivent progressivement, après les erreurs.
5. **La validation** : la préparation est comparée à la commande, puis le badge est affiché. Le score dépend du nombre d'erreurs : 3 étoiles sans erreur, 2 jusqu'à deux erreurs, 1 au-delà.

Les étapes sont suivies par cinq étoiles 3D sur le tableau.

## Si la page reste bloquée ou ne réagit pas

1. **Ouvrir le projet avec un serveur**, plutôt qu'en double-cliquant sur `index.html` : `python3 -m http.server 8000`, puis http://localhost:8000. Ou utiliser l'adresse Vercel.
2. **Lire le bandeau** en haut de l'écran s'il apparaît. Il indique le fichier ou l'erreur en cause.
3. **A-Frame bloqué** (pare-feu scolaire, hors ligne) : suivre `js/vendor/LISEZ-MOI.txt` pour installer la copie locale.
4. **Vérifier avec les outils du navigateur** (touche F12, onglet « Console ») : toute erreur rouge y est affichée.
5. La page ne bloque plus les clics pendant le chargement. Si la scène ne s'ouvre pas, le bandeau le signale.

## Lancer en local

```
cd labo-balances-v3
python3 -m http.server 8000
```
Puis ouvrir http://localhost:8000. Une connexion internet est nécessaire (A-Frame et la police Fredoka).

## Tester

1. **Logique (sans navigateur)** : `node tests/run-tests.js`. Chaque ligne doit afficher OK (47 tests : Phase 1 et Phase 2).
2. **Navigateur (ordinateur)** : cliquer sur « Jouer ! », puis « Phase 2 ». Faire glisser les portions du garde-manger vers la table, puis vers la balance et le bol.
3. **Casque (Quest)** : mettre le projet en ligne (`npx vercel --prod`, adresse HTTPS), ouvrir l'adresse dans le navigateur du casque, cliquer sur **Entrer en VR**. La gâchette attrape les portions et presse les boutons.

## Mettre en ligne (Vercel)

- Ligne de commande : dans le dossier du projet, `npx vercel --prod`.
- GitHub : pousser le dossier, puis l'importer dans Vercel (framework « Other », sans commande de build).

## Musique de fond

Placer un fichier MP3 dont vous avez les droits dans `audio/music.mp3`. Sans fichier, une mélodie synthétisée prend le relais.

## Structure

```
index.html            page, écran de chargement, interface HTML
audio/                musique de fond (fichier à fournir)
js/config.js          masses, couleurs, tailles
js/balance-logic.js   calculs de la balance (sans A-Frame)
js/challenges.js      missions de la Phase 1 et validation
js/phase2-logic.js    recette, pesées, bol, quiz, bilan (sans A-Frame)
js/lab.js             poids, balance, saisie, zones de dépôt (bol), VR
js/star.js            étoile 3D de progression
js/font-fix.js        texte 3D accentué (police Fredoka)
js/game.js            menu, Phase 1, tableau 3D, boutons, sons, modes
js/phase2.js          Phase 2 : garde-manger, bol, 5 étapes, badge
js/extras.js          mascotte Choco, confettis, surbrillance
js/decor2.js          décor : fontaine, tapis roulant, lampes
js/wonka-world.js     décor : rivière, arche, sucettes, champignons
js/wonka-right.js     décor : ascenseur de verre, machine à Gobstoppers, bateau
tests/run-tests.js    tests de la logique (Phase 1 et Phase 2)
```

## Limites connues

- La mise en page 3D (textes, garde-manger visible depuis la position de départ, bol) n'a pas pu être contrôlée dans un navigateur au moment de la rédaction : à vérifier avant une démonstration.
- La durée de 5 à 7 minutes est une estimation, pas une mesure.
- Les performances sur casque autonome n'ont pas été mesurées ; l'ombre portée n'a volontairement pas été ajoutée.
- Les noms « Willy Wonka » et « Golden Ticket » sont des marques : à vérifier pour l'usage prévu.
- La musique MP3 n'est pas incluse.
# Willy_Wonka
# Willy_Wonka
# Willy_Wonka
# Willy_Wonka
# Willy_Wonka
