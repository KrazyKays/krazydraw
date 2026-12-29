/** Nombre d'erreurs détaillées dans le rapport `?debug=1` ; les suivantes sont seulement comptées. */
export const DEBUG_MAX_ERREURS = 10;

/** La feuille est un carré de 1000 × 1000 unités sur tous les écrans : les positions dictées correspondent. */
export const TAILLE_FEUILLE = 1000;
/** Cases par côté : un nombre impair donne une case centrale (C3). */
export const CASES_GRILLE = 5;

export const COULEURS = [
  { nom: 'Noir', code: '#1f1f1f' },
  { nom: 'Rouge', code: '#e03131' },
  { nom: 'Orange', code: '#f08c00' },
  { nom: 'Jaune', code: '#ffd43b' },
  { nom: 'Vert', code: '#2f9e44' },
  { nom: 'Bleu', code: '#1c7ed6' },
  { nom: 'Marron', code: '#8b5a2b' },
] as const;
export const COULEUR_FEUILLE = '#ffffff';

export const EPAISSEURS = [
  { nom: 'Trait fin', taille: 6 },
  { nom: 'Trait moyen', taille: 14 },
  { nom: 'Trait épais', taille: 32 },
] as const;
/** Diamètre des pastilles d'épaisseur : proche de la largeur du trait sur un téléphone. */
export const ECHELLE_PASTILLE = 0.7;
export const PASTILLE_MIN_PX = 4;
/** La gomme est plus large que le crayon de même épaisseur, pour effacer sans viser. */
export const FACTEUR_GOMME = 3;
/** Points plus rapprochés ignorés (en unités de la feuille) : tracé identique, sauvegarde plus légère. */
export const DISTANCE_MIN_POINTS = 3;

/** Côté du PNG partagé, en pixels. */
export const TAILLE_EXPORT = 1080;
/** Une photo est réduite à cette taille pour tenir dans le localStorage, commun à tous les jeux du site. */
export const TAILLE_MAX_MODELE = 800;
export const QUALITE_MODELE = 0.8;

export const DUREE_MESSAGE_MS = 5000;
/** Laisse au navigateur le temps de lire le fichier téléchargé avant de libérer la mémoire. */
export const DELAI_LIBERATION_MS = 10_000;
