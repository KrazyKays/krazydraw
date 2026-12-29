import { expect, test } from 'vitest';
import {
  chargerModele,
  chargerPartie,
  enregistrerModele,
  enregistrerPartie,
  type Partie,
} from '../src/systems/sauvegarde';

/** localStorage en mémoire, avec un quota en caractères comme le vrai. */
function creerStockage(contenu: Record<string, string> = {}, quota = Infinity) {
  const cles = new Map(Object.entries(contenu));
  return {
    cles,
    getItem: (cle: string) => cles.get(cle) ?? null,
    removeItem: (cle: string) => void cles.delete(cle),
    setItem: (cle: string, valeur: string) => {
      if (valeur.length > quota) throw new Error('QuotaExceededError');
      cles.set(cle, valeur);
    },
  };
}

const partie: Partie = {
  historique: [{ couleur: '#000', epaisseur: 6, points: [[1, 2]] }, 'effacer'],
  grille: true,
  modeleMasque: true,
};

test('une partie enregistrée se recharge à l’identique', () => {
  const stockage = creerStockage();
  expect(enregistrerPartie(stockage, partie)).toBe(true);
  expect(chargerPartie(stockage)).toEqual(partie);
});

test('ne touche qu’à ses propres clés, préfixées', () => {
  const stockage = creerStockage({ 'krazyspell.meta': 'intact' });
  enregistrerPartie(stockage, partie);
  enregistrerModele(stockage, 'https://exemple.fr/a.png');
  enregistrerModele(stockage, null);
  expect([...stockage.cles.keys()]).toEqual(['krazyspell.meta', 'krazydraw.partie']);
  expect(stockage.cles.get('krazyspell.meta')).toBe('intact');
});

test.each([
  ['absente', null],
  ['illisible', '{oups'],
  ['d’une autre version', '{"version":99,"data":{"historique":[]}}'],
  ['sans historique', '{"version":1,"data":{}}'],
  ['avec un trait cassé', '{"version":1,"data":{"historique":[{"points":[[1]]}]}}'],
])('une sauvegarde %s est ignorée', (_, valeur) => {
  const stockage = creerStockage(valeur === null ? {} : { 'krazydraw.partie': valeur });
  expect(chargerPartie(stockage)).toBeNull();
});

test('sans stockage accessible, le jeu démarre et signale l’échec d’écriture', () => {
  expect(chargerPartie(null)).toBeNull();
  expect(enregistrerPartie(null, partie)).toBe(false);
});

test('un modèle trop lourd est signalé, et l’ancien ne réapparaît pas', () => {
  const stockage = creerStockage({}, 100);
  expect(enregistrerModele(stockage, 'https://exemple.fr/a.png')).toBe(true);
  expect(enregistrerModele(stockage, 'x'.repeat(200))).toBe(false);
  expect(chargerModele(stockage)).toBeNull();
});
