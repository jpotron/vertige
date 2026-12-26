# Vertige — base jump en montagne

**Jouer : https://jpotron.github.io/vertige/** · **Application Android : https://github.com/jpotron/vertige/releases/latest**

Jeu 3D pour téléphone (et PC) : sauter à 2 000 ou 4 000 m, voler en combinaison ailée dans les canyons, ouvrir le parachute, se poser sur la cible.

**Commandes** — glisser le doigt : gauche/droite pour tourner, pousser pour plonger, tirer pour planer (ou freiner sous voile). Bouton « Ouvrir » pour le parachute. Sur PC : flèches (ou ZQSD), Espace pour sauter et ouvrir, R pour recommencer, Échap pour le menu.

**Deux montagnes, au choix dans le menu**

*Les Trois Canyons* (départ à 2 000 m), trois parcours choisis en vol — le grand canyon ; la Vallée blanche, à droite dès la première bifurcation ; la Faille, un passage étroit à gauche qui rejoint le canyon plus bas (+800 points).

*Les Dents du Diable* (départ à 4 000 m, 6 km de vol), six passages périlleux : la Fissure, la Grotte aux cristaux, le Chas de l’aiguille, les Crocs, la Gueule du Diable, sous la passerelle. Chacun rapporte des points et relance le sauteur ; +5 000 pour les six dans le même saut. La gorge permet de tous les éviter.

**À deux** — bouton « À deux » du menu, sur deux téléphones reliés au même Wi-Fi (ou l’un au partage de connexion de l’autre). L’un crée le saut et montre un QR code, l’autre le vise puis montre le sien : la liaison est directe, sans serveur ni compte. Les deux sautent en même temps au bout du compte à rebours. Partenaire en bleu, agrandi de loin et suivi d’une fumée bleue ; celui qui est derrière rattrape un peu, et la caméra recule pour garder les deux à l’image. +200 points toutes les deux secondes de vol côte à côte, meilleur score de la manche gagnant. Celui qui a fini regarde l’autre voler ; on ne repart que si les deux sont d’accord.

**Points** — frôler la roche (moins de 25 m, 12 m, 6 m), passer sous l'arche, ouvrir bas, se poser près du centre et en douceur.

- `js/cartes.js` réglages des deux montagnes · `js/effets.js` neige soulevée et oiseaux · `js/monde.js` décor · `js/image.js` niveaux d’image et ambiances · `js/perso.js` sauteur et tissus · `js/vol.js` physique · `js/jeu.js` caméra, commandes, interface · `js/duo.js` saut à deux · `js/salon.js`, `js/liaison.js`, `js/qr.js` mise en relation des deux téléphones · `js/sons.js` · `js/cri.js` le « Yahooo ! »
- `moteur/` : moteur d’image commun à tous les jeux (vraie lumière, ombres du soleil, halos, œil qui s’habitue, réglage de la fluidité). **Ne pas modifier ici** : c’est une copie de `E:\JM\Claude\Moteur commun\moteur` ; corriger là-bas, puis `node outils/partage.mjs copie vertige`. three.js garde la scène et les animations ; `moteur/trois.js` fait le pont.
- Quatre niveaux d’image (Légère, Moyenne, Belle, Ultra), choisis d’après la puce ou dans le menu ; la finesse s’ajuste pendant le saut.
- Refaire une montagne : `node outils/generer-terrain.js 1` ou `2` (environ 1 min), puis ouvrir `http://localhost:8775/outils/atelier.html?quoi=cartes&carte=1` ou `2` ; attention, refaire la première replace les sapins au hasard ; changer ensuite `VERSION` dans `sw.js`, et le numéro à la fin du nom des fichiers modifiés (`relief2.jpg`…) pour que les téléphones ne gardent pas l’ancien.
- Refaire la matière de falaise : `node outils/generer-falaise.js` puis `atelier.html?quoi=falaise` ; les épicéas : `atelier.html?quoi=sapin`.
- Essais : ouvrir avec `?test&fige`, puis dans la console `await import('/outils/charge.js')` ; `cote(['bord','canyon'])` enregistre des vues dans `outils/captures/` ; `vite(()=>legende())` enchaîne les six passages, `vite(()=>maladroit(4))` fait sauter un joueur maladroit.
- Contrôles rapides (moins d’une minute, serveur lancé) : `sh outils/planche.sh index.html ultra essai 1` (huit vues de la montagne 1 ou 2, toujours les mêmes, dans `outils/captures/`), `sh outils/vitesse.sh index.html leger` (temps de la puce graphique), `sh outils/cadence.sh index.html` (images par seconde en vrai).
- Essai à deux sur un seul PC : `http://localhost:8775/outils/duo.html`, puis dans la console `await D.relie(); await D.part(); D.avance(20)` (faux Wi-Fi réglable) ou `await D.branche()` (vraie liaison, QR codes filmés par de fausses caméras) ; `await D.mesure(1)` dit pendant quelle part du vol chacun voit l’autre. Changer `VERSION` dans `js/liaison.js` si le contenu des messages change.
- Application Android : voir `app-android/LISEZMOI.md`.
- Logo : photo prise dans le jeu (`outils/logo.js`), puis `outils/logo.py`, qui fabrique toutes les tailles.

Ressources : textures et ciel Poly Haven (CC0), corps et animations Quaternius (CC0), three.js (MIT).
