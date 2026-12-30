/**
 * L'adresse complète d'une page de l'app. Une adresse qui mène ailleurs donne l'accueil : sans cela,
 * un lien piégé pourrait envoyer l'utilisateur sur un faux site juste après sa connexion.
 */
export function internalUrl(path: string, origin: string): string {
  try {
    const url = new URL(path, origin);
    return url.origin === origin ? url.href : `${origin}/`;
  } catch {
    return `${origin}/`;
  }
}
