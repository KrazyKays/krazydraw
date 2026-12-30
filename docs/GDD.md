# KrazyDraw — Game Design Document

## 1. Concept
- Une page web où l'on peut dessiner, et afficher en petit un **modèle** de dessin.
- Jeu **à deux**, chacun avec sa page ouverte sur son appareil, dans la même pièce ou à distance avec un appel.
- **Le guide** a le modèle : il le dessine en décrivant ses formes. **Le suiveur** dessine ce qu'il entend, sans le modèle, et essaie de deviner à la fin ce que c'est.
- Aucun serveur : les deux pages ne communiquent pas, tout passe par la voix.

## 2. Règles en vigueur (première version, 2026-12-29)
- **Feuille** : carrée, 1000 × 1000 unités sur tous les écrans, pour que les positions dictées correspondent.
- **Grille** : optionnelle, 5 × 5, de A1 à E5 (C3 au centre), par-dessus le dessin. Elle n'apparaît pas dans le dessin partagé.
- **Outils** : crayon en 7 couleurs et 3 épaisseurs, gomme (3 fois plus large que le crayon), annuler, tout effacer (annulable).
- **Modèle** : galerie ou appareil photo, image collée, ou adresse d'image. Un toucher sur la vignette le masque ou l'affiche ; il reste masqué après un rechargement.
- **Révélation** : dessin et modèle côte à côte chez le guide, dessin seul chez le suiveur. Un modèle masqué reste caché jusqu'à « Montrer le modèle », pour laisser deviner. On compare en posant les deux écrans côte à côte, en copiant son dessin (PNG dans le presse-papiers), ou en le partageant (téléchargement si le partage n'existe pas).
- **Reprise** : le dessin, la grille et le modèle sont conservés si la page se ferme. « Nouveau » (menu) ou « Nouvelle partie » (révélation) efface tout, après confirmation, et repropose le choix du rôle.

## 3. Points à décider
- Style visuel et sons : aujourd'hui sobre et muet.

Idées pour plus tard, non validées : modèles intégrés par difficulté, chrono, mots interdits, formes géométriques seulement, un seul trait, replay accéléré, liaison entre les deux appareils.
