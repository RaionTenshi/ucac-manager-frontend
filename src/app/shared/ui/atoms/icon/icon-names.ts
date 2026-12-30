/** Les icônes de `public/icons.svg`. Un test vérifie que les deux listes sont identiques. */
export const ICON_NAMES = [
  'arrow-clockwise',
  'building-office',
  'buildings',
  'caret-down',
  'caret-right',
  'check-circle',
  'clock',
  'crosshair',
  'graduation-cap',
  'info',
  'list',
  'lock',
  'map-pin',
  'pencil-simple',
  'plus',
  'sign-out',
  'squares-four',
  'stairs',
  'translate',
  'trash',
  'tree-structure',
  'warning-circle',
  'wifi-slash',
  'x',
] as const;

export type IconName = (typeof ICON_NAMES)[number];
