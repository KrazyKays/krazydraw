import { type Page, expect, test } from '@playwright/test';

function releverErreurs(page: Page): string[] {
  const erreurs: string[] = [];
  page.on('console', (m) => m.type() === 'error' && erreurs.push(m.text()));
  page.on('pageerror', (e) => erreurs.push(e.message));
  return erreurs;
}

test('le jeu se charge sans erreur console et affiche sa version', async ({ page }, testInfo) => {
  const erreurs = releverErreurs(page);
  await page.goto('./');
  await expect(page.locator('#version')).toHaveText(/^Version [0-9a-f]{7,}$/);
  await expect(page.locator('#version')).toBeVisible();
  await expect(page.locator('#debug')).toHaveCount(0);
  await page.screenshot({ path: `test-results/captures/${testInfo.project.name}.png` });
  expect(erreurs).toEqual([]);
});

test('?debug=1 affiche une erreur JS et la met dans le rapport copié', async ({
  page,
  context,
}, testInfo) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const erreurs = releverErreurs(page);
  await page.goto('./?debug=1');
  // La fenêtre d'aide du premier lancement bloque le panneau tant qu'elle est ouverte.
  await page.getByRole('button', { name: 'Je suis les instructions' }).click();
  await expect(page.locator('#debug pre')).toContainText(/[1-9]\d* FPS/);
  expect(erreurs).toEqual([]);

  await page.evaluate(() => {
    setTimeout(() => {
      throw new Error('panne simulée');
    });
  });
  await expect(page.locator('#debug pre')).toContainText('panne simulée');
  await page.getByRole('button', { name: 'Copier le rapport' }).click();
  await expect(page.getByRole('button', { name: 'Copié !' })).toBeVisible();
  const rapport = await page.evaluate(() => navigator.clipboard.readText());
  expect(rapport).toMatch(/^KrazyDraw [0-9a-f]{7,}\n/);
  expect(rapport).toContain('panne simulée');
  await page.screenshot({ path: `test-results/captures/${testInfo.project.name}-debug.png` });
});
