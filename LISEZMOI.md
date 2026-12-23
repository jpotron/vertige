# Vertige — base jump en montagne

**Jouer : https://jpotron.github.io/vertige/** · **Application Android : https://github.com/jpotron/vertige/releases/latest**

Jeu 3D pour téléphone (et PC) : sauter à 2 000 m, voler en combinaison ailée dans le canyon, ouvrir le parachute, se poser sur la cible.

**Commandes** — glisser le doigt : gauche/droite pour tourner, pousser pour plonger, tirer pour planer (ou freiner sous voile). Bouton « Ouvrir » pour le parachute. Sur PC : flèches (ou ZQSD), Espace pour sauter et ouvrir, R pour recommencer, Échap pour le menu.

**Trois parcours, choisis en vol** — le grand canyon ; la Vallée blanche, à droite dès la première bifurcation ; la Faille, un passage étroit à gauche qui rejoint le canyon plus bas (+800 points).

**Points** — frôler la roche (moins de 25 m, 12 m, 6 m), passer sous l'arche, ouvrir bas, se poser près du centre et en douceur.

- `js/monde.js` décor · `js/perso.js` sauteur et tissus · `js/vol.js` physique · `js/jeu.js` caméra, commandes, interface · `js/sons.js` · `js/cri.js` le « Yahooo ! »
- Refaire la montagne : `node outils/generer-terrain.js` (environ 2 min), puis ouvrir `http://localhost:8775/outils/atelier.html?quoi=cartes` ; changer ensuite `VERSION` dans `sw.js`.
- Essais : ouvrir avec `?test&fige` et charger `outils/essai.js`.
- Application Android : voir `app-android/LISEZMOI.md`.

Ressources : textures et ciel Poly Haven (CC0), corps et animations Quaternius (CC0), sapins EZ-Tree (MIT), three.js (MIT).
