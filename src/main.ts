// debug en premier : il doit écouter les erreurs avant le démarrage du jeu.
import './debug';
import {
  CASES_GRILLE,
  COULEURS,
  COULEUR_FEUILLE,
  DELAI_LIBERATION_MS,
  DUREE_MESSAGE_MS,
  ECHELLE_PASTILLE,
  EPAISSEURS,
  FACTEUR_GOMME,
  PASTILLE_MIN_PX,
} from './config';
import { exporterPng, installerFeuille } from './feuille';
import { chargerImage, reduireFichier } from './image';
import { annuler, toutEffacer, traitsVisibles, type Historique } from './systems/dessin';
import { lireAdresseImage } from './systems/modele';
import {
  chargerModele,
  chargerPartie,
  enregistrerModele,
  enregistrerPartie,
  type Partie,
} from './systems/sauvegarde';

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const trouve = document.getElementById(id);
  if (!trouve) throw new Error(`#${id} absent de la page`);
  return trouve as T;
}

const aide = element<HTMLDialogElement>('aide');
const choixModele = element<HTMLDialogElement>('choix-modele');
const revelation = element<HTMLDialogElement>('revelation');
const vignette = element<HTMLButtonElement>('modele');
const vignetteImage = element<HTMLImageElement>('modele-image');
const erreurModele = element('erreur-modele');
const champAdresse = element<HTMLInputElement>('adresse');
const champFichier = element<HTMLInputElement>('fichier');

// --- Partie et sauvegarde ---

/** Le navigateur peut interdire le stockage (réglages de confidentialité) en levant une erreur. */
function ouvrirStockage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const stockage = ouvrirStockage();
const partieSauvee = chargerPartie(stockage);
let partie: Partie = partieSauvee ?? { historique: [], grille: false, modeleMasque: false };
let modele: string | null = null;
let echecSignale = false;

function verifierSauvegarde(reussie: boolean): void {
  if (reussie || echecSignale) return;
  echecSignale = true;
  afficherMessage('Sauvegarde impossible : ne ferme pas la page avant la fin de la partie.');
}

function modifier(changement: Partial<Partie>): void {
  partie = { ...partie, ...changement };
  verifierSauvegarde(enregistrerPartie(stockage, partie));
  afficher();
}

let minuterieMessage = 0;
function afficherMessage(texte: string): void {
  const message = element('message');
  message.textContent = texte;
  message.hidden = false;
  clearTimeout(minuterieMessage);
  minuterieMessage = window.setTimeout(() => (message.hidden = true), DUREE_MESSAGE_MS);
}

// --- Outils ---

let couleur: string = COULEURS[0].code;
let epaisseur: number = EPAISSEURS[1].taille;
let gomme = false;

const redessiner = installerFeuille(element<HTMLCanvasElement>('dessin'), {
  traits: () => traitsVisibles(partie.historique),
  crayon: () =>
    gomme
      ? { couleur: COULEUR_FEUILLE, epaisseur: epaisseur * FACTEUR_GOMME }
      : { couleur, epaisseur },
  surTrait: (trait) => changerDessin([...partie.historique, trait]),
});

function changerDessin(historique: Historique): void {
  modifier({ historique });
  redessiner();
}

function creerChoix(parent: string, nom: string, style: Partial<CSSStyleDeclaration>) {
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.ariaLabel = bouton.title = nom;
  const pastille = document.createElement('span');
  pastille.className = 'pastille';
  Object.assign(pastille.style, style);
  bouton.append(pastille);
  element(parent).append(bouton);
  return bouton;
}

const boutonsCouleur = COULEURS.map(({ nom, code }) => {
  const bouton = creerChoix('couleurs', nom, { background: code });
  bouton.addEventListener('click', () => {
    couleur = code;
    gomme = false;
    afficher();
  });
  return { bouton, code };
});

const boutonsEpaisseur = EPAISSEURS.map(({ nom, taille }) => {
  const diametre = `${Math.max(PASTILLE_MIN_PX, taille * ECHELLE_PASTILLE)}px`;
  const bouton = creerChoix('epaisseurs', nom, { width: diametre, height: diametre });
  bouton.addEventListener('click', () => {
    epaisseur = taille;
    afficher();
  });
  return { bouton, taille };
});

element('gomme').addEventListener('click', () => {
  gomme = !gomme;
  afficher();
});
element('annuler').addEventListener('click', () => changerDessin(annuler(partie.historique)));
element('effacer').addEventListener('click', () => {
  changerDessin(toutEffacer(partie.historique));
  afficherMessage('Feuille effacée. « Annuler » la rétablit.');
});
element('bouton-grille').addEventListener('click', () => modifier({ grille: !partie.grille }));

document.addEventListener('keydown', (e) => {
  const dansUneFenetre = document.querySelector('dialog[open]') !== null;
  if (dansUneFenetre || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.key.toLowerCase() !== 'z') {
    return;
  }
  e.preventDefault();
  changerDessin(annuler(partie.historique));
});

const grille = element('grille');
grille.style.gridTemplate = `repeat(${CASES_GRILLE}, 1fr) / repeat(${CASES_GRILLE}, 1fr)`;
for (let ligne = 1; ligne <= CASES_GRILLE; ligne++) {
  for (let colonne = 0; colonne < CASES_GRILLE; colonne++) {
    const repere = document.createElement('span');
    repere.textContent = `${String.fromCharCode(65 + colonne)}${ligne}`;
    grille.append(repere);
  }
}

// --- Modèle ---

let demandeModele = 0;

/** Charge un modèle ; seule la dernière demande compte, une image lente ne remplace pas la suivante. */
async function utiliserModele(source: string | Blob): Promise<void> {
  const demande = ++demandeModele;
  erreurModele.textContent = '';
  element('chargement').hidden = false;
  try {
    const adresse = typeof source === 'string' ? source : await reduireFichier(source);
    await chargerImage(adresse);
    if (demande !== demandeModele) return;
    definirModele(adresse);
    fermerFenetres();
  } catch {
    if (demande !== demandeModele) return;
    signalerErreurModele(
      typeof source === 'string'
        ? 'Cette adresse ne donne pas d’image, ou le site la bloque. Copie plutôt l’image elle-même, ou enregistre-la et passe par la galerie.'
        : 'Ce fichier n’est pas une image lisible.',
    );
  } finally {
    if (demande === demandeModele) element('chargement').hidden = true;
  }
}

function definirModele(adresse: string | null): void {
  modele = adresse;
  if (adresse) vignetteImage.src = adresse;
  else vignetteImage.removeAttribute('src');
  verifierSauvegarde(enregistrerModele(stockage, adresse));
  modifier({ modeleMasque: false });
}

function signalerErreurModele(texte: string): void {
  ouvrirChoixModele();
  erreurModele.textContent = texte;
}

function utiliserTexte(texte: string): void {
  const adresse = lireAdresseImage(texte);
  if (adresse) void utiliserModele(adresse);
  else signalerErreurModele('Il faut une adresse complète d’image, qui commence par https://');
}

function ouvrirChoixModele(): void {
  if (choixModele.open) return;
  fermerFenetres();
  erreurModele.textContent = '';
  champAdresse.value = '';
  element('retirer-modele').hidden = modele === null;
  choixModele.showModal();
}

// Au rechargement, une image prise sur un site peut ne plus répondre.
vignetteImage.addEventListener('error', () =>
  afficherMessage('Le modèle ne s’affiche plus. Choisis-le à nouveau avec « Modèle ».'),
);
vignette.addEventListener('click', () => modifier({ modeleMasque: !partie.modeleMasque }));
element('ouvrir-modele').addEventListener('click', ouvrirChoixModele);
/** Oublie l'image en cours de chargement : elle ne doit pas s'imposer plus tard. */
function abandonnerModele(): void {
  demandeModele++;
  element('chargement').hidden = true;
}
// Échap ou geste retour. Pas « close » : asynchrone, il annulerait une demande faite juste après.
choixModele.addEventListener('cancel', abandonnerModele);
element('retirer-modele').addEventListener('click', () => {
  abandonnerModele();
  definirModele(null);
  choixModele.close();
});
element('formulaire-adresse').addEventListener('submit', (e) => {
  e.preventDefault();
  utiliserTexte(champAdresse.value);
});
champFichier.addEventListener('change', () => {
  const fichier = champFichier.files?.[0];
  if (fichier) void utiliserModele(fichier);
  // Permet de rechoisir le même fichier ensuite.
  champFichier.value = '';
});

const boutonColler = element('coller');
boutonColler.hidden = !navigator.clipboard?.read;
boutonColler.addEventListener('click', async () => {
  try {
    for (const contenu of await navigator.clipboard.read()) {
      const type = contenu.types.find((t) => t.startsWith('image/'));
      if (type) return await utiliserModele(await contenu.getType(type));
      if (contenu.types.includes('text/plain')) {
        return utiliserTexte(await (await contenu.getType('text/plain')).text());
      }
    }
    signalerErreurModele('Le presse-papiers ne contient pas d’image.');
  } catch {
    signalerErreurModele('Le navigateur a refusé l’accès au presse-papiers. Passe par la galerie.');
  }
});

// Ctrl+V n'importe où dans le jeu ; un texte collé dans le champ d'adresse suit son cours normal.
document.addEventListener('paste', (e) => {
  const image = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
  if (image) {
    e.preventDefault();
    void utiliserModele(image);
  } else if (e.target !== champAdresse) {
    const adresse = lireAdresseImage(e.clipboardData?.getData('text/plain') ?? '');
    if (adresse) void utiliserModele(adresse);
  }
});

// --- Révélation ---

let png: File | null = null;

async function ouvrirRevelation(): Promise<void> {
  const blob = await exporterPng(traitsVisibles(partie.historique));
  if (!blob || document.querySelector('dialog[open]')) return;
  png = new File([blob], 'krazydraw.png', { type: 'image/png' });
  const image = element<HTMLImageElement>('revelation-dessin');
  URL.revokeObjectURL(image.src);
  image.src = URL.createObjectURL(blob);

  element('revelation-cadre-modele').hidden = modele === null;
  if (modele) element<HTMLImageElement>('revelation-modele').src = modele;
  // Dans la même pièce, un modèle masqué ne se dévoile que sur demande.
  montrerModeleRevele(!partie.modeleMasque);
  element('revelation-texte').textContent = modele
    ? 'Laisse d’abord le suiveur deviner, puis montre-lui le modèle.'
    : 'Alors, qu’as-tu dessiné ? Dis-le à voix haute, puis comparez vos deux écrans.';
  element('partager').textContent = peutPartager(png)
    ? 'Partager mon dessin'
    : 'Télécharger mon dessin';
  revelation.showModal();
}

function montrerModeleRevele(visible: boolean): void {
  element('revelation-modele').hidden = !visible;
  element('montrer-modele').hidden = visible;
}

function peutPartager(fichier: File): boolean {
  return navigator.canShare?.({ files: [fichier] }) ?? false;
}

function telecharger(fichier: File): void {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(fichier);
  lien.download = fichier.name;
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), DELAI_LIBERATION_MS);
}

element('ouvrir-revelation').addEventListener('click', () => void ouvrirRevelation());
element('montrer-modele').addEventListener('click', () => montrerModeleRevele(true));
element('partager').addEventListener('click', async () => {
  if (!png) return;
  if (!peutPartager(png)) return telecharger(png);
  try {
    await navigator.share({ files: [png] });
  } catch (erreur) {
    // AbortError : le joueur a fermé le menu de partage, rien à faire.
    if (!(erreur instanceof DOMException && erreur.name === 'AbortError')) telecharger(png);
  }
});
const boutonCopier = element('copier');
boutonCopier.hidden = !navigator.clipboard?.write;
boutonCopier.addEventListener('click', async () => {
  if (!png) return;
  // Retour dans le bouton : la fenêtre recouvre les messages habituels.
  const libelle = 'Copier mon dessin';
  try {
    await navigator.clipboard.write([new ClipboardItem({ [png.type]: png })]);
    boutonCopier.textContent = 'Copié !';
  } catch {
    boutonCopier.textContent = 'Copie refusée par le navigateur';
  }
  setTimeout(() => (boutonCopier.textContent = libelle), DUREE_MESSAGE_MS);
});
function recommencer(): void {
  if (!window.confirm('Effacer le dessin et le modèle pour recommencer ?')) return;
  abandonnerModele();
  definirModele(null);
  changerDessin([]);
  revelation.close();
  aide.showModal();
}
element('nouvelle-partie').addEventListener('click', recommencer);
element('nouveau').addEventListener('click', recommencer);

// --- Fenêtres ---

function fermerFenetres(): void {
  for (const fenetre of [aide, choixModele, revelation]) fenetre.close();
}

for (const bouton of document.querySelectorAll('[data-fermer]')) {
  bouton.addEventListener('click', () => {
    abandonnerModele();
    fermerFenetres();
  });
}
element('ouvrir-aide').addEventListener('click', () => aide.showModal());
element('role-guide').addEventListener('click', ouvrirChoixModele);
element('role-suiveur').addEventListener('click', () => aide.close());
// L'aide ne s'ouvre seule qu'au premier lancement : la fermer enregistre une partie.
aide.addEventListener('close', () => modifier({}));

// --- Affichage ---

function afficher(): void {
  for (const { bouton, code } of boutonsCouleur) {
    bouton.ariaPressed = String(!gomme && code === couleur);
  }
  for (const { bouton, taille } of boutonsEpaisseur) {
    bouton.ariaPressed = String(taille === epaisseur);
  }
  element('gomme').ariaPressed = String(gomme);
  element('bouton-grille').ariaPressed = String(partie.grille);
  grille.hidden = !partie.grille;
  element<HTMLButtonElement>('annuler').disabled = partie.historique.length === 0;
  element<HTMLButtonElement>('effacer').disabled = traitsVisibles(partie.historique).length === 0;

  vignette.disabled = modele === null;
  vignetteImage.hidden = modele === null || partie.modeleMasque;
  vignette.title = modele === null ? '' : 'Toucher pour masquer ou afficher le modèle';
  element('modele-texte').textContent =
    modele === null
      ? 'Pas de modèle : dessine ce qu’on te décrit.'
      : partie.modeleMasque
        ? 'Modèle masqué. Touche ici pour le voir.'
        : '';
}

element('version').textContent = `Version ${__APP_VERSION__}`;
const modeleSauve = chargerModele(stockage);
if (modeleSauve) {
  modele = modeleSauve;
  vignetteImage.src = modeleSauve;
}
afficher();
if (!partieSauvee) aide.showModal();
