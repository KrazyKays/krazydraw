# KrazyDraw — Game Design Document

État au 2026-12-29 : le code ne contient qu'une page provisoire (nom, version, mode `?debug=1`). Ce document note ce que le propriétaire a décrit, puis ce qui reste à décider avec `/grilling`.

## 1. Concept (décrit par le propriétaire)
- Une page web où l'on peut dessiner, et afficher en petit un **modèle** de dessin, à partir d'une image copiée ou d'une URL d'image.
- Jeu **à deux**, chacun avec sa page ouverte en local.
- L'un dessine et décrit les formes qu'il fait. L'autre suit les instructions **sans avoir le modèle** et essaie de deviner à la fin ce que c'est.

## 2. Points à décider
Aucune des propositions ci-dessous n'est validée.

| Question | Proposition de l'agent |
|---|---|
| Même pièce ou à distance ? | Prévoir les deux : modèle masquable et partage du dessin |
| Comment comparer à la fin ? | Écrans côte à côte, plus un bouton de partage, sans serveur |
| Contenu de la première version ? | Feuille, outils, modèle, grille optionnelle et révélation |
| Proportions de la feuille ? | Identiques sur tous les écrans, pour que les positions décrites correspondent |
| Outils de dessin ? | Crayon, quelques couleurs, 3 épaisseurs, gomme, annuler, tout effacer |
| Autres sources du modèle ? | Galerie et appareil photo, en plus du collage et de l'URL |
| Le dessin est-il conservé après fermeture ? | À discuter |
| Style visuel et sons ? | À discuter |

Idées pour plus tard, non validées : modèles intégrés par difficulté, chrono, mots interdits, formes géométriques seulement, un seul trait, replay accéléré, liaison entre les deux appareils.
