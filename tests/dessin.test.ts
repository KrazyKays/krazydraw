import { expect, test } from 'vitest';
import {
  annuler,
  prolonger,
  toutEffacer,
  traitsVisibles,
  versFeuille,
  type Trait,
} from '../src/systems/dessin';

const rond: Trait = { couleur: 'rouge', epaisseur: 6, points: [[10, 10]] };
const carre: Trait = { couleur: 'bleu', epaisseur: 14, points: [[50, 50]] };

test('annuler retire le dernier trait dessiné', () => {
  expect(traitsVisibles(annuler([rond, carre]))).toEqual([rond]);
});

test('annuler sur une feuille vierge ne fait rien', () => {
  expect(annuler([])).toEqual([]);
});

test('tout effacer vide la feuille, et annuler la rétablit', () => {
  const effacee = toutEffacer([rond, carre]);
  expect(traitsVisibles(effacee)).toEqual([]);
  expect(traitsVisibles(annuler(effacee))).toEqual([rond, carre]);
});

test('après un effacement, seuls les nouveaux traits sont visibles', () => {
  expect(traitsVisibles([...toutEffacer([rond]), carre])).toEqual([carre]);
});

test('effacer deux fois ne demande qu’une annulation', () => {
  const effacee = toutEffacer(toutEffacer([rond]));
  expect(traitsVisibles(annuler(effacee))).toEqual([rond]);
});

test('un trait ignore les points trop proches et garde les autres', () => {
  const trait = prolonger(prolonger(rond, [11, 11], 3), [13, 14], 3);
  expect(trait.points).toEqual([
    [10, 10],
    [13, 14],
  ]);
});

test('le même endroit de la feuille a les mêmes coordonnées sur deux écrans différents', () => {
  const telephone = versFeuille({ x: 200, y: 300 }, { left: 0, top: 100, width: 400 }, 1000);
  const ordinateur = versFeuille({ x: 700, y: 450 }, { left: 300, top: 50, width: 800 }, 1000);
  expect(telephone).toEqual([500, 500]);
  expect(ordinateur).toEqual([500, 500]);
});
