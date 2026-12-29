// Dessin : un historique d'actions, dont on déduit les traits visibles.

export type Point = readonly [x: number, y: number];

export interface Trait {
  couleur: string;
  epaisseur: number;
  points: readonly Point[];
}

/** « effacer » est une action comme une autre : « Annuler » rétablit la feuille. */
export type Action = Trait | 'effacer';
export type Historique = readonly Action[];

export function traitsVisibles(historique: Historique): Trait[] {
  return historique
    .slice(historique.lastIndexOf('effacer') + 1)
    .filter((action) => action !== 'effacer');
}

export function toutEffacer(historique: Historique): Historique {
  return traitsVisibles(historique).length === 0 ? historique : [...historique, 'effacer'];
}

export function annuler(historique: Historique): Historique {
  return historique.slice(0, -1);
}

/** Ajoute un point au trait, sauf s'il est à moins de `distanceMin` du précédent. */
export function prolonger(trait: Trait, point: Point, distanceMin: number): Trait {
  const dernier = trait.points.at(-1);
  if (dernier && Math.hypot(point[0] - dernier[0], point[1] - dernier[1]) < distanceMin) {
    return trait;
  }
  return { ...trait, points: [...trait.points, point] };
}

/** Convertit une position à l'écran en unités de la feuille, arrondies pour alléger la sauvegarde. */
export function versFeuille(
  ecran: { x: number; y: number },
  cadre: { left: number; top: number; width: number },
  taille: number,
): Point {
  const echelle = taille / cadre.width;
  return [
    Math.round((ecran.x - cadre.left) * echelle),
    Math.round((ecran.y - cadre.top) * echelle),
  ];
}
