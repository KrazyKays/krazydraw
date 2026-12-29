# Bons et mauvais tests (Vitest)

Adapté de Matt Pocock (voir `.claude/CREDITS.md`).

## Bon : comportement observable
```ts
test('annuler retire le dernier trait dessiné', () => {
  const dessin = ajouterTrait(ajouterTrait(dessinVide, rond), carre);
  expect(annuler(dessin).traits).toEqual([rond]);
});
```
Interface publique uniquement, décrit le QUOI, une assertion logique.

## Mauvais : détail d'implémentation
```ts
test('annuler appelle copierHistorique', () => {
  const spy = vi.spyOn(interne, 'copierHistorique');
  annuler(dessin);
  expect(spy).toHaveBeenCalled();
});
```
Signaux : mock d'un module interne, nombre ou ordre d'appels, nom qui décrit le COMMENT.

## Mauvais : tautologique
```ts
test('le score additionne les points', () => {
  const points = [10, 5];
  expect(score(points)).toBe(points.reduce((a, b) => a + b, 0)); // recalcule comme le code
});
```
## Bon : attendu indépendant
```ts
test('le score additionne les points', () => {
  expect(score([10, 5])).toBe(15);
});
```

## Hasard et temps
Injecter un générateur à graine (`creerRng(42)`) et un `delta` explicite plutôt que `Math.random()` / l'horloge réelle : les tests restent déterministes.
