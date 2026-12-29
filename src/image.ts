// Chargement d'une image modèle dans le navigateur.
import { COULEUR_FEUILLE, QUALITE_MODELE, TAILLE_MAX_MODELE } from './config';
import { dimensionsReduites } from './systems/modele';

export function chargerImage(adresse: string): Promise<HTMLImageElement> {
  return new Promise((fin, echec) => {
    const image = new Image();
    // Beaucoup de sites refusent leurs images quand la page d'origine est indiquée.
    image.referrerPolicy = 'no-referrer';
    image.onload = () => fin(image);
    image.onerror = () => echec(new Error('image illisible'));
    image.src = adresse;
  });
}

/** Réduit un fichier image et le convertit en adresse `data:`, conservable en localStorage. */
export async function reduireFichier(fichier: Blob): Promise<string> {
  const adresse = URL.createObjectURL(fichier);
  try {
    const image = await chargerImage(adresse);
    // Un SVG sans dimensions annonce 0 : on le rend à la taille maximale.
    const { largeur, hauteur } = dimensionsReduites(
      image.naturalWidth || TAILLE_MAX_MODELE,
      image.naturalHeight || TAILLE_MAX_MODELE,
      TAILLE_MAX_MODELE,
    );
    const canvas = document.createElement('canvas');
    canvas.width = largeur;
    canvas.height = hauteur;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas indisponible');
    // Le JPEG n'a pas de transparence : sans fond, elle deviendrait noire.
    ctx.fillStyle = COULEUR_FEUILLE;
    ctx.fillRect(0, 0, largeur, hauteur);
    ctx.drawImage(image, 0, 0, largeur, hauteur);
    return canvas.toDataURL('image/jpeg', QUALITE_MODELE);
  } finally {
    URL.revokeObjectURL(adresse);
  }
}
