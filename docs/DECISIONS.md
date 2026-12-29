# Décisions

Une ligne par décision non triviale : `AAAA-MM-JJ — décision — raison`.

- 2026-12-29 — Méthode de travail reprise de KrazyKays/krazyspell (commit `35d09a5`) : skills, personas, règle de simplicité, hook, permissions, CI et déploiement Pages — même façon de travailler sur les jeux du propriétaire ; détail des sources dans `.claude/CREDITS.md`.
- 2026-12-29 — TypeScript + Vite + Canvas natif, sans moteur de jeu — dessiner au doigt et afficher une image n'a pas besoin de Phaser ; règle `phaser.md` de la référence écartée pour la même raison.
- 2026-12-29 — TypeScript 6.0.x épinglé — repris de la référence : typescript-eslint 8.x y est noté incompatible avec TypeScript 7.
- 2026-12-29 — Budget JS initial de 100 Ko gzip (600 dans la référence) — sans Phaser, un dépassement signalerait une dépendance de trop.
- 2026-12-29 — Blocage du push sur `main` élargi dans `.claude/settings.json` (`-u origin main`, `HEAD:main`, `--force` placé en fin de commande) — la référence ne bloquait que la forme `git push origin main`.
- 2026-12-29 — Livraison automatique après chaque développement demandé, une fois la PR d'installation mergée avec l'accord du propriétaire — demande du propriétaire.
- 2026-12-29 — Première version : sans serveur, modèle masquable, comparaison écran contre écran et partage du PNG — validé par le propriétaire.
- 2026-12-29 — Feuille carrée en coordonnées fixes — même repère pour les deux joueurs, et seule forme à l'aise en portrait comme en paysage.
- 2026-12-29 — Gomme = trait blanc, grille en DOM par-dessus le canvas — annulation et sauvegarde sans cas particulier, et la grille ne s'efface pas.
- 2026-12-29 — Photo modèle réduite à 800 px en JPEG dans `krazydraw.modele`, à part du dessin (`krazydraw.partie`) — quota localStorage partagé avec les autres jeux ; le dessin est réécrit à chaque trait. Une image par adresse n'est gardée que sous forme d'adresse : les sites interdisent en général d'en lire les pixels.
