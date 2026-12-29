// Partie en cours, en localStorage versionné. Le modèle a sa propre clé : une image est lourde,
// et le dessin est réécrit à chaque trait.
import type { Action, Historique } from './dessin';

const CLE_PARTIE = 'krazydraw.partie';
const CLE_MODELE = 'krazydraw.modele';
const VERSION = 1;

export interface Partie {
  historique: Historique;
  grille: boolean;
  modeleMasque: boolean;
}

type Stockage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function lire(stockage: Stockage | null, cle: string): unknown {
  try {
    const save = JSON.parse(stockage?.getItem(cle) ?? 'null') as {
      version?: unknown;
      data?: unknown;
    } | null;
    return save?.version === VERSION ? save.data : null;
  } catch {
    return null;
  }
}

/** Faux si l'écriture a échoué (quota plein, stockage interdit). */
function ecrire(stockage: Stockage | null, cle: string, data: unknown): boolean {
  if (!stockage) return false;
  try {
    stockage.setItem(cle, JSON.stringify({ version: VERSION, data }));
    return true;
  } catch {
    return false;
  }
}

function estPoint(p: unknown): boolean {
  return Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number');
}

function estAction(a: unknown): a is Action {
  if (a === 'effacer') return true;
  if (typeof a !== 'object' || a === null) return false;
  const { couleur, epaisseur, points } = a as Record<string, unknown>;
  return (
    typeof couleur === 'string' &&
    typeof epaisseur === 'number' &&
    Array.isArray(points) &&
    points.length > 0 &&
    points.every(estPoint)
  );
}

export function chargerPartie(stockage: Stockage | null): Partie | null {
  const data = lire(stockage, CLE_PARTIE) as Partial<Record<keyof Partie, unknown>> | null;
  if (!Array.isArray(data?.historique) || !data.historique.every(estAction)) return null;
  return {
    historique: data.historique,
    grille: data.grille === true,
    modeleMasque: data.modeleMasque === true,
  };
}

export function enregistrerPartie(stockage: Stockage | null, partie: Partie): boolean {
  return ecrire(stockage, CLE_PARTIE, partie);
}

export function chargerModele(stockage: Stockage | null): string | null {
  const data = lire(stockage, CLE_MODELE);
  return typeof data === 'string' ? data : null;
}

export function enregistrerModele(stockage: Stockage | null, modele: string | null): boolean {
  // Retirer d'abord : si la nouvelle image ne tient pas, l'ancienne ne doit pas réapparaître.
  try {
    stockage?.removeItem(CLE_MODELE);
  } catch {
    return false;
  }
  return modele === null || ecrire(stockage, CLE_MODELE, modele);
}
