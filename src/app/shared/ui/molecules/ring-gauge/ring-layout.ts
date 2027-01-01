export interface GaugeRing {
  /** Textes déjà traduits. */
  readonly label: string;
  readonly valueText: string;
  readonly value: number;
}

export interface DrawnRing extends GaugeRing {
  readonly radius: number;
  /** La part remplie, de 0 à 100. */
  readonly percent: number;
}

const LARGEST_RADIUS = 43;
const RING_STEP = 14;

/** Des anneaux du plus grand au plus petit. Au-delà du maximum, l'anneau est plein : le texte dit tout. */
export function layoutRings(rings: readonly GaugeRing[], max: number): readonly DrawnRing[] {
  return rings.map((ring, place) => ({
    ...ring,
    radius: LARGEST_RADIUS - place * RING_STEP,
    percent: max > 0 ? Math.min(Math.max(ring.value / max, 0), 1) * 100 : 0,
  }));
}
