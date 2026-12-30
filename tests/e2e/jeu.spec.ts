import { type Page, expect, test } from '@playwright/test';

/** Image de test : fond rouge, 40 × 20. */
const SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="red"/></svg>';
const ADRESSE = 'https://images.test/modele.svg';

let erreurs: string[] = [];

test.beforeEach(async ({ page }) => {
  erreurs = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  await page.route('https://images.test/**', (route) =>
    route.request().url() === ADRESSE
      ? route.fulfill({ contentType: 'image/svg+xml', body: SVG })
      : route.fulfill({ status: 404 }),
  );
  await page.goto('./');
});

test.afterEach(() => expect(erreurs).toEqual([]));

async function suivre(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Je suis les instructions' }).click();
}

async function guider(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Je guide' }).click();
  await page.locator('#adresse').fill(ADRESSE);
  await page.getByRole('button', { name: 'Utiliser cette adresse' }).click();
  await expect(page.locator('#modele-image')).toBeVisible();
}

/** Trace une ligne ; coordonnées en fraction de la feuille. */
async function tracer(page: Page, de: [number, number], a: [number, number]): Promise<void> {
  const boite = await page.locator('#dessin').boundingBox();
  if (!boite) throw new Error('feuille absente');
  const point = ([x, y]: [number, number]) =>
    [boite.x + x * boite.width, boite.y + y * boite.height] as const;
  await page.mouse.move(...point(de));
  await page.mouse.down();
  await page.mouse.move(...point(a), { steps: 8 });
  await page.mouse.up();
}

/** Couleur [r, v, b] de la feuille à une position donnée en fraction. */
function couleur(page: Page, x: number, y: number): Promise<number[]> {
  return page.locator('#dessin').evaluate(
    (canvas: HTMLCanvasElement, [fx, fy]) => {
      const ctx = canvas.getContext('2d');
      const pixel = ctx?.getImageData(fx * canvas.width, fy * canvas.height, 1, 1).data ?? [];
      return [...pixel].slice(0, 3);
    },
    [x, y] as const,
  );
}

const BLANC = [255, 255, 255];
const NOIR = [31, 31, 31];
const ROUGE = [224, 49, 49];

test('dessiner, changer de couleur, gommer, annuler, effacer', async ({ page }) => {
  await suivre(page);
  await tracer(page, [0.1, 0.5], [0.9, 0.5]);
  expect(await couleur(page, 0.5, 0.5)).toEqual(NOIR);

  await page.getByRole('button', { name: 'Rouge' }).click();
  await tracer(page, [0.1, 0.2], [0.9, 0.2]);
  expect(await couleur(page, 0.5, 0.2)).toEqual(ROUGE);

  await page.getByRole('button', { name: 'Gomme' }).click();
  await tracer(page, [0.5, 0.1], [0.5, 0.3]);
  expect(await couleur(page, 0.5, 0.2)).toEqual(BLANC);

  await page.getByRole('button', { name: 'Annuler' }).click();
  expect(await couleur(page, 0.5, 0.2)).toEqual(ROUGE);

  await page.getByRole('button', { name: 'Tout effacer' }).click();
  expect(await couleur(page, 0.5, 0.5)).toEqual(BLANC);
  await page.getByRole('button', { name: 'Annuler' }).click();
  expect(await couleur(page, 0.5, 0.5)).toEqual(NOIR);
});

test('au doigt : le geste dessine, un second doigt est ignoré', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'écran tactile seulement');
  await suivre(page);
  const boite = await page.locator('#dessin').boundingBox();
  if (!boite) throw new Error('feuille absente');
  const doigt = (id: number, x: number, y: number) => ({
    id,
    x: boite.x + x * boite.width,
    y: boite.y + y * boite.height,
  });
  const cdp = await page.context().newCDPSession(page);
  const toucher = (type: 'touchStart' | 'touchMove' | 'touchEnd', touchPoints: object[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: touchPoints as never });

  await toucher('touchStart', [doigt(0, 0.5, 0.1)]);
  await toucher('touchStart', [doigt(0, 0.5, 0.1), doigt(1, 0.1, 0.9)]);
  for (const y of [0.3, 0.5, 0.7, 0.9]) {
    await toucher('touchMove', [doigt(0, 0.5, y), doigt(1, 0.1, 0.9)]);
  }
  await toucher('touchEnd', []);

  await expect.poll(() => couleur(page, 0.5, 0.6)).toEqual(NOIR);
  expect(await couleur(page, 0.1, 0.9)).toEqual(BLANC);
});

test('la partie survit à un rechargement, modèle toujours masqué', async ({ page }) => {
  await guider(page);
  await tracer(page, [0.1, 0.5], [0.9, 0.5]);
  await page.getByRole('button', { name: 'Grille' }).click();
  await page.locator('#modele').click();
  await expect(page.locator('#modele-image')).toBeHidden();

  await page.reload();
  await expect(page.locator('#aide')).toBeHidden();
  await expect(page.locator('#grille')).toBeVisible();
  await expect(page.locator('#modele-image')).toBeHidden();
  await expect.poll(() => couleur(page, 0.5, 0.52)).not.toEqual([0, 0, 0]);
  expect(await couleur(page, 0.5, 0.5)).toEqual(NOIR);

  await page.locator('#modele').click();
  await expect(page.locator('#modele-image')).toBeVisible();
});

test('modèle : adresse refusée, puis fichier, puis image collée', async ({ page }) => {
  await page.getByRole('button', { name: 'Je guide' }).click();
  await page.locator('#adresse').fill('un chat');
  await page.getByRole('button', { name: 'Utiliser cette adresse' }).click();
  await expect(page.locator('#erreur-modele')).toContainText('https://');
  await page.locator('#adresse').fill('https://images.test/absente.png');
  await page.getByRole('button', { name: 'Utiliser cette adresse' }).click();
  await expect(page.locator('#erreur-modele')).toContainText('ne donne pas d’image');

  const image = { name: 'photo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG) };
  await page.locator('#fichier').setInputFiles(image);
  await expect(page.locator('#choix-modele')).toBeHidden();
  await expect(page.locator('#modele-image')).toHaveAttribute('src', /^data:image\/jpeg/);

  await page.getByRole('button', { name: 'Modèle', exact: true }).click();
  await page.getByRole('button', { name: 'Retirer le modèle' }).click();
  await expect(page.locator('#modele-image')).toBeHidden();

  await page.evaluate((svg) => {
    const clipboardData = new DataTransfer();
    clipboardData.items.add(new File([svg], 'collee.svg', { type: 'image/svg+xml' }));
    document.dispatchEvent(new ClipboardEvent('paste', { clipboardData }));
  }, SVG);
  await expect(page.locator('#modele-image')).toBeVisible();
});

test('un modèle masqué ne se dévoile que sur demande à la révélation', async ({ page }) => {
  await guider(page);
  await page.locator('#modele').click();
  await page.getByRole('button', { name: 'Révéler' }).click();
  await expect(page.locator('#revelation')).toBeVisible();
  await expect(page.locator('#revelation-modele')).toBeHidden();
  await page.getByRole('button', { name: 'Montrer le modèle' }).click();
  await expect(page.locator('#revelation-modele')).toBeVisible();
});

test('fermer la fenêtre abandonne un modèle lent', async ({ page }) => {
  let repondre = () => {};
  const attente = new Promise<void>((fin) => (repondre = fin));
  await page.route('https://images.test/lente.svg', async (route) => {
    await attente;
    await route.fulfill({ contentType: 'image/svg+xml', body: SVG });
  });
  await page.getByRole('button', { name: 'Je guide' }).click();
  await page.locator('#adresse').fill('https://images.test/lente.svg');
  await page.getByRole('button', { name: 'Utiliser cette adresse' }).click();
  await expect(page.locator('#chargement')).toBeVisible();
  await page.getByRole('button', { name: 'Fermer' }).click();
  await page.getByRole('button', { name: 'Révéler' }).click();
  await expect(page.locator('#revelation')).toBeVisible();

  const reponse = page.waitForResponse('https://images.test/lente.svg');
  repondre();
  await (await reponse).finished();
  await page.waitForTimeout(200); // laisse à l'image le temps de se charger dans la page
  await expect(page.locator('#revelation')).toBeVisible();
  await expect(page.locator('#revelation-modele')).toBeHidden();
  await expect(page.locator('#modele-image')).toBeHidden();
});

test('le bouton « Coller » prend l’image du presse-papiers', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Je guide' }).click();
  await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    const image = await new Promise<Blob | null>((fin) => canvas.toBlob(fin));
    if (image) await navigator.clipboard.write([new ClipboardItem({ 'image/png': image })]);
  });
  await page.getByRole('button', { name: 'Coller une image copiée' }).click();
  await expect(page.locator('#modele-image')).toHaveAttribute('src', /^data:image\/jpeg/);
});

test('révélation, téléchargement, puis nouvelle partie', async ({ page }, testInfo) => {
  await guider(page);
  await page.getByRole('button', { name: 'Grille' }).click();
  await tracer(page, [0.2, 0.2], [0.8, 0.8]);
  await page.screenshot({ path: `test-results/captures/${testInfo.project.name}-jeu.png` });

  await page.getByRole('button', { name: 'Révéler' }).click();
  await expect(page.locator('#revelation-dessin')).toBeVisible();
  await expect(page.locator('#revelation-modele')).toBeVisible();
  await page.screenshot({ path: `test-results/captures/${testInfo.project.name}-revelation.png` });

  // Chromium sans interface ne sait pas partager un fichier : on couvre le repli.
  const telechargement = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger mon dessin' }).click();
  expect((await telechargement).suggestedFilename()).toBe('krazydraw.png');

  page.on('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Nouvelle partie' }).click();
  await expect(page.locator('#aide')).toBeVisible();
  await suivre(page);
  expect(await couleur(page, 0.5, 0.5)).toEqual(BLANC);
  await expect(page.locator('#modele-image')).toBeHidden();
});

test('« Nouveau » recommence de zéro depuis la feuille, après confirmation', async ({ page }) => {
  await guider(page);
  await tracer(page, [0.1, 0.5], [0.9, 0.5]);

  page.once('dialog', (d) => void d.dismiss());
  await page.getByRole('button', { name: 'Nouveau' }).click();
  expect(await couleur(page, 0.5, 0.5)).toEqual(NOIR);
  await expect(page.locator('#modele-image')).toBeVisible();

  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Nouveau' }).click();
  await expect(page.locator('#aide')).toBeVisible();
  await suivre(page);
  await page.reload();
  await expect(page.locator('#modele-image')).toBeHidden();
  expect(await couleur(page, 0.5, 0.5)).toEqual(BLANC);
  await expect(page.getByRole('button', { name: 'Annuler' })).toBeDisabled();
});

test('« Copier mon dessin » met le PNG dans le presse-papiers', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await suivre(page);
  await tracer(page, [0.1, 0.5], [0.9, 0.5]);
  await page.getByRole('button', { name: 'Révéler' }).click();
  await page.getByRole('button', { name: 'Copier mon dessin' }).click();
  await expect(page.getByRole('button', { name: 'Copié !' })).toBeVisible();

  const pixel = await page.evaluate(async () => {
    const [contenu] = await navigator.clipboard.read();
    if (!contenu) return null;
    const image = await createImageBitmap(await contenu.getType('image/png'));
    const ctx = new OffscreenCanvas(image.width, image.height).getContext('2d');
    ctx?.drawImage(image, 0, 0);
    const milieu = ctx?.getImageData(image.width / 2, image.height / 2, 1, 1).data ?? [];
    return [...milieu].slice(0, 3);
  });
  expect(pixel).toEqual(NOIR);
});

test('tout tient à l’écran, sur petit téléphone, en paysage et sur ordinateur', async ({
  page,
}, testInfo) => {
  await guider(page);
  for (const [width, height] of [
    [320, 568],
    [360, 560],
    [375, 553],
    [393, 660],
    [430, 932],
    [568, 320],
    [740, 340],
    [820, 1180],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.screenshot({
      path: `test-results/captures/${testInfo.project.name}-${width}x${height}.png`,
    });
    const problemes = await page.evaluate(() =>
      [...document.querySelectorAll('main button, #feuille')].flatMap((el) => {
        const { left, top, right, bottom, width, height } = el.getBoundingClientRect();
        // Chaque zone garde ses boutons : déborder sur la voisine les rendrait intouchables.
        const zone = el.closest('section')?.getBoundingClientRect() ?? new DOMRect();
        const dehors =
          left < zone.left - 0.5 ||
          top < zone.top - 0.5 ||
          right > zone.right + 0.5 ||
          bottom > zone.bottom + 0.5 ||
          right > innerWidth + 0.5 ||
          bottom > innerHeight + 0.5;
        const nom = el.id || el.ariaLabel || el.textContent;
        return dehors || width < 44 || height < 44 || el.scrollWidth > el.clientWidth
          ? [`${nom} ${width}×${height}`]
          : [];
      }),
    );
    expect(problemes, `${width}×${height}`).toEqual([]);
    const feuille = await page.locator('#dessin').boundingBox();
    expect(feuille?.width).toBeCloseTo(feuille?.height ?? 0, 0);
    expect(feuille?.width).toBeGreaterThan(Math.min(width, height) * 0.75);
  }

  // Paysage très bas : le dernier outil s'atteint en défilant.
  await page.setViewportSize({ width: 667, height: 280 });
  await page.getByRole('button', { name: 'Grille' }).click();
  await expect(page.locator('#grille')).toBeVisible();
});
