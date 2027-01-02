/**
 * Dans les anciennes données, une valeur inconnue est parfois écrite en toutes lettres :
 * « nonrenseigne », « Non-renseigné ». Ce n'est pas une vraie valeur.
 */
const PLACEHOLDER = /^non[\s_-]*renseign[eé]e?s?$/i;
/** Le même mot dans un nom complet, et le « null » que le serveur écrit à la place d'un vide. */
const MISSING_PART = /(^|\s)(non[\s_-]*renseign[eé]e?s?|null)(?=\s|$)/gi;

/** Le texte, ou `null` s'il ne dit rien. */
export function knownText(text: string | null): string | null {
  const value = text?.trim() ?? '';
  return value === '' || PLACEHOLDER.test(value) ? null : value;
}

/** Un nom complet assemblé par le serveur, sans ses morceaux manquants. Vide s'il n'en reste rien. */
export function knownName(name: string): string {
  return name.replace(MISSING_PART, ' ').replace(/\s+/g, ' ').trim();
}
