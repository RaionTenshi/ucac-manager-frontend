/** Le dessin est un carré de 100 unités de côté. */
export const DRAWING_SIZE = 100;

/** Place gardée autour du cercle, pour qu'il ne touche jamais le bord. */
const MARGIN = 1.1;
const LARGEST_BAR_SHARE = 0.4;
const DEFAULT_SPAN_METERS = 100;

export interface ScaleCircleLayout {
  /** Rayon du cercle, en unités du dessin. */
  readonly radius: number;
  /** Longueur de la barre d'échelle, en mètres : un nombre rond. */
  readonly barMeters: number;
  /** Largeur de la barre, en pourcentage du dessin. */
  readonly barPercent: number;
}

/** Le plus petit nombre rond (1, 2 ou 5, puis des zéros) au moins égal à `value`. */
function roundUp(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 5, 10].find((one) => one * power >= value) ?? 10;
  return step * power;
}

/** Le plus grand nombre rond au plus égal à `value`. */
function roundDown(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value));
  const step = [5, 2, 1].find((one) => one * power <= value) ?? 1;
  return step * power;
}

/**
 * @param radiusMeters le rayon à montrer
 * @param largestRadiusMeters le plus grand rayon du groupe : des cercles qui reçoivent la même
 * valeur sont à la même échelle, donc comparables à l'œil
 */
export function layoutScaleCircle(
  radiusMeters: number,
  largestRadiusMeters = radiusMeters,
): ScaleCircleLayout {
  const radius = Number.isFinite(radiusMeters) ? Math.max(radiusMeters, 0) : 0;
  const largest = Number.isFinite(largestRadiusMeters)
    ? Math.max(largestRadiusMeters, radius)
    : radius;
  const span = largest > 0 ? roundUp(largest * 2 * MARGIN) : DEFAULT_SPAN_METERS;
  const barMeters = roundDown(span * LARGEST_BAR_SHARE);
  return {
    radius: (radius / span) * DRAWING_SIZE,
    barMeters,
    barPercent: (barMeters / span) * 100,
  };
}
