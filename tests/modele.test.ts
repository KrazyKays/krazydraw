import { expect, test } from 'vitest';
import { dimensionsReduites, lireAdresseImage } from '../src/systems/modele';

test('accepte une adresse web, même entourée d’espaces', () => {
  expect(lireAdresseImage('  https://exemple.fr/chat.png?x=1\n')).toBe(
    'https://exemple.fr/chat.png?x=1',
  );
});

test('passe une adresse http en https', () => {
  expect(lireAdresseImage('http://exemple.fr/chat.png')).toBe('https://exemple.fr/chat.png');
});

test('accepte une image intégrée', () => {
  expect(lireAdresseImage('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
});

test.each(['', 'un chat', 'javascript:alert(1)', 'data:text/html,x', 'https://a b', 'https://'])(
  'refuse « %s »',
  (texte) => {
    expect(lireAdresseImage(texte)).toBeNull();
  },
);

test('réduit une grande photo en gardant ses proportions', () => {
  expect(dimensionsReduites(4000, 3000, 800)).toEqual({ largeur: 800, hauteur: 600 });
  expect(dimensionsReduites(3000, 4000, 800)).toEqual({ largeur: 600, hauteur: 800 });
});

test('n’agrandit pas une petite image', () => {
  expect(dimensionsReduites(200, 100, 800)).toEqual({ largeur: 200, hauteur: 100 });
});

test('une image très allongée garde au moins un pixel', () => {
  expect(dimensionsReduites(8000, 1, 800)).toEqual({ largeur: 800, hauteur: 1 });
});
