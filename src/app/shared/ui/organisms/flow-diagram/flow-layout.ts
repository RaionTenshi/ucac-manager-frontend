/** Le dessin : 100 de large, et 100 de haut pour chaque branche. Il s'étire à la taille de l'écran. */
export const FLOW_WIDTH = 100;
export const ROW_HEIGHT = 100;

/** Une branche qui reçoit tout le monde ne touche pas ses voisines. */
const LARGEST_BAND = 80;
const SOURCE_WIDTH = 8;

export interface FlowBand {
  /** La place de la branche dans la liste : elle donne sa couleur et sa ligne. */
  readonly index: number;
  readonly path: string;
}

export interface FlowLayout {
  readonly height: number;
  readonly bands: readonly FlowBand[];
}

/**
 * Un ruban par branche, du groupe de départ vers sa ligne. Son épaisseur est la même des deux côtés,
 * à la même échelle pour tous : un ruban deux fois plus épais veut dire deux fois plus de personnes.
 */
export function layoutFlow(counts: readonly number[]): FlowLayout {
  const height = counts.length * ROW_HEIGHT;
  const total = counts.reduce((sum, count) => sum + count, 0);
  let sourceY = (height - LARGEST_BAND) / 2;
  const bands = counts.flatMap((count, index) => {
    if (count <= 0) {
      return [];
    }
    const thickness = (count / total) * LARGEST_BAND;
    const targetY = (index + 0.5) * ROW_HEIGHT - thickness / 2;
    const band = { index, path: ribbon(sourceY, targetY, thickness) };
    sourceY += thickness;
    return [band];
  });
  return { height, bands };
}

function ribbon(from: number, to: number, thickness: number): string {
  const middle = (SOURCE_WIDTH + FLOW_WIDTH) / 2;
  return [
    `M0 ${from}H${SOURCE_WIDTH}`,
    `C${middle} ${from} ${middle} ${to} ${FLOW_WIDTH} ${to}`,
    `V${to + thickness}`,
    `C${middle} ${to + thickness} ${middle} ${from + thickness} ${SOURCE_WIDTH} ${from + thickness}`,
    'H0Z',
  ].join('');
}
