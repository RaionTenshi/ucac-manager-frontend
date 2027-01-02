/** L'intensité d'une case, de 0 (rien) à 5 (le plus). */
export const HEAT_LEVELS = [0, 1, 2, 3, 4, 5] as const;
export type HeatLevel = (typeof HEAT_LEVELS)[number];

export const HEAT_CLASSES: Readonly<Record<HeatLevel, string>> = {
  0: 'bg-track',
  1: 'bg-heat-1',
  2: 'bg-heat-2',
  3: 'bg-heat-3',
  4: 'bg-heat-4',
  5: 'bg-heat-5',
};

/** Coupe de 0 à `max` en cinq parts égales. Une petite valeur se voit quand même. */
export function heatLevelOf(value: number, max: number): HeatLevel {
  if (value <= 0 || max <= 0) {
    return 0;
  }
  return HEAT_LEVELS[Math.min(Math.ceil((value / max) * 5), 5)] ?? 5;
}
