// Feuille de dessin : tracé sur canvas et capture du doigt ou de la souris.
import { COULEUR_FEUILLE, DISTANCE_MIN_POINTS, TAILLE_EXPORT, TAILLE_FEUILLE } from './config';
import { prolonger, versFeuille, type Trait } from './systems/dessin';

/** Trace un trait lissé. `depuis` : nombre de points déjà tracés, pour ne dessiner que la suite. */
function tracer(ctx: CanvasRenderingContext2D, trait: Trait, depuis = 0): void {
  const reprise = Math.max(0, depuis - 2);
  const [premier, ...suite] = trait.points.slice(reprise);
  if (!premier) return;
  ctx.strokeStyle = ctx.fillStyle = trait.couleur;
  ctx.lineWidth = trait.epaisseur;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  if (suite.length === 0) {
    ctx.arc(premier[0], premier[1], trait.epaisseur / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Courbes passant par les milieux des segments, chaque point servant de point de contrôle.
  let precedent = premier;
  ctx.moveTo(...precedent);
  suite.forEach((point, i) => {
    const mx = (precedent[0] + point[0]) / 2;
    const my = (precedent[1] + point[1]) / 2;
    if (i === 0 && reprise > 0) ctx.moveTo(mx, my);
    else ctx.quadraticCurveTo(precedent[0], precedent[1], mx, my);
    precedent = point;
  });
  ctx.lineTo(...precedent);
  ctx.stroke();
}

function peindre(canvas: HTMLCanvasElement, traits: readonly Trait[]): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const echelle = canvas.width / TAILLE_FEUILLE;
  ctx.setTransform(echelle, 0, 0, echelle, 0, 0);
  ctx.fillStyle = COULEUR_FEUILLE;
  ctx.fillRect(0, 0, TAILLE_FEUILLE, TAILLE_FEUILLE);
  for (const trait of traits) tracer(ctx, trait);
}

export function exporterPng(traits: readonly Trait[]): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TAILLE_EXPORT;
  peindre(canvas, traits);
  return new Promise((fin) => canvas.toBlob(fin, 'image/png'));
}

interface OptionsFeuille {
  traits: () => readonly Trait[];
  crayon: () => { couleur: string; epaisseur: number };
  surTrait: (trait: Trait) => void;
}

/** Branche le canvas et renvoie la fonction qui le redessine. */
export function installerFeuille(canvas: HTMLCanvasElement, options: OptionsFeuille): () => void {
  let enCours: { pointeur: number; trait: Trait } | null = null;

  const redessiner = () =>
    peindre(canvas, enCours ? [...options.traits(), enCours.trait] : options.traits());

  const position = (e: PointerEvent) =>
    versFeuille({ x: e.clientX, y: e.clientY }, canvas.getBoundingClientRect(), TAILLE_FEUILLE);

  canvas.addEventListener('pointerdown', (e) => {
    // Un seul doigt dessine : la paume ou un second doigt ne doivent pas ajouter de trait.
    if (enCours || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    enCours = { pointeur: e.pointerId, trait: { ...options.crayon(), points: [position(e)] } };
    redessiner();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== enCours?.pointeur) return;
    const dejaTraces = enCours.trait.points.length;
    // Positions intermédiaires d'un geste rapide ; absentes des anciens Safari.
    const fusionnes = e.getCoalescedEvents?.() ?? [];
    for (const etape of fusionnes.length > 0 ? fusionnes : [e]) {
      enCours.trait = prolonger(enCours.trait, position(etape), DISTANCE_MIN_POINTS);
    }
    const ctx = canvas.getContext('2d');
    if (ctx && enCours.trait.points.length > dejaTraces) tracer(ctx, enCours.trait, dejaTraces);
  });

  const terminer = (e: PointerEvent) => {
    if (e.pointerId !== enCours?.pointeur) return;
    const { trait } = enCours;
    enCours = null;
    options.surTrait(trait);
  };
  // Plusieurs signaux pour une même fin : en rater un bloquerait tous les traits suivants.
  canvas.addEventListener('pointerup', terminer);
  canvas.addEventListener('pointercancel', terminer);
  canvas.addEventListener('lostpointercapture', terminer);

  new ResizeObserver(() => {
    const cote = Math.round(canvas.clientWidth * window.devicePixelRatio);
    if (cote === 0 || cote === canvas.width) return;
    canvas.width = canvas.height = cote;
    redessiner();
  }).observe(canvas);

  return redessiner;
}
