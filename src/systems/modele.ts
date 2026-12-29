// Modèle : ce qu'on accepte comme image et à quelle taille on la garde.

/** Adresse d'image utilisable, ou null. http devient https : le site bloque le contenu non sécurisé. */
export function lireAdresseImage(texte: string): string | null {
  const adresse = texte.trim();
  if (adresse.startsWith('data:image/')) return adresse;
  if (!/^https?:\/\/\S+$/i.test(adresse) || !URL.canParse(adresse)) return null;
  return adresse.replace(/^http:/i, 'https:');
}

/** Réduit une image pour que son plus grand côté ne dépasse pas `max`, sans jamais l'agrandir. */
export function dimensionsReduites(
  largeur: number,
  hauteur: number,
  max: number,
): { largeur: number; hauteur: number } {
  const echelle = Math.min(1, max / Math.max(largeur, hauteur));
  return {
    largeur: Math.max(1, Math.round(largeur * echelle)),
    hauteur: Math.max(1, Math.round(hauteur * echelle)),
  };
}
