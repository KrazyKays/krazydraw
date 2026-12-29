// Mode `?debug=1` : FPS, erreurs JS et bouton « Copier le rapport », affichés en DOM par-dessus le jeu.
// Importé en premier par main.ts pour capter aussi les erreurs de démarrage.
import { DEBUG_MAX_ERREURS } from './config';
import { ajouterErreur, formaterRapport } from './systems/rapport';

const actif = new URLSearchParams(location.search).get('debug') === '1';
let erreurs: string[] = [];

function rapport(): string {
  return formaterRapport({
    version: __APP_VERSION__,
    userAgent: navigator.userAgent,
    ecran: {
      largeur: window.innerWidth,
      hauteur: window.innerHeight,
      ratioPixels: window.devicePixelRatio,
    },
    erreurs,
  });
}

function installer(): void {
  const panneau = document.createElement('div');
  panneau.id = 'debug';
  const etat = document.createElement('pre');
  const bouton = document.createElement('button');
  bouton.textContent = 'Copier le rapport';
  const secours = document.createElement('textarea');
  secours.readOnly = true;
  secours.hidden = true;
  panneau.append(etat, bouton, secours);
  document.body.append(panneau);

  const noter = (message: string) => {
    erreurs = ajouterErreur(erreurs, message, DEBUG_MAX_ERREURS);
    afficher();
  };
  window.addEventListener('error', (e) => noter(`${e.message} (${e.filename}:${e.lineno})`));
  window.addEventListener('unhandledrejection', (e) =>
    noter(`Promesse rejetée : ${String(e.reason)}`),
  );

  let fps = 0;
  function afficher(): void {
    etat.textContent = [`v${__APP_VERSION__} · ${fps} FPS`, ...erreurs].join('\n');
  }

  let images = 0;
  let debut = performance.now();
  function compterImage(maintenant: number): void {
    images++;
    if (maintenant - debut >= 1000) {
      fps = Math.round((images * 1000) / (maintenant - debut));
      images = 0;
      debut = maintenant;
      afficher();
    }
    requestAnimationFrame(compterImage);
  }

  bouton.addEventListener('click', () => {
    const texte = rapport();
    // Appel synchrone (Safari exige le geste) ; sans contexte sécurisé, navigator.clipboard est absent.
    const copie =
      navigator.clipboard?.writeText(texte) ?? Promise.reject(new Error('presse-papiers absent'));
    copie
      .then(() => {
        bouton.textContent = 'Copié !';
        setTimeout(() => (bouton.textContent = 'Copier le rapport'), 1500);
      })
      // Presse-papiers refusé (navigateur, iframe) : on montre le texte à copier à la main.
      .catch(() => {
        secours.value = texte;
        secours.hidden = false;
        secours.select();
      });
  });

  afficher();
  requestAnimationFrame(compterImage);
}

if (actif) installer();
