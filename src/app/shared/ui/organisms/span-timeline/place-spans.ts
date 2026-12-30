/** Une période : un contrat, par exemple. Les jours sont écrits « 2026-10-01 ». */
export interface Span {
  readonly id: number;
  /** Texte affiché, déjà traduit. */
  readonly label: string;
  /** `null` : on ne sait pas quand elle commence. */
  readonly start: string | null;
  /** `null` : elle n'a pas de fin, ou on ne la connaît pas. */
  readonly end: string | null;
}

export interface PlacedSpan {
  readonly id: number;
  readonly label: string;
  /** Sa place sur la ligne, en pour cent. */
  readonly left: number;
  readonly width: number;
  /** Le bord s'efface : on ne connaît pas ce côté, ou il n'existe pas. */
  readonly openStart: boolean;
  readonly openEnd: boolean;
}

export interface PlacedSpans {
  readonly spans: readonly PlacedSpan[];
  /** La place d'aujourd'hui, en pour cent. */
  readonly today: number;
  /** Les années écrites sous la ligne. */
  readonly years: readonly { readonly name: string; readonly left: number }[];
}

const DAY_MS = 86_400_000;
/** Un peu de place avant et après, pour que les bords se voient. */
const MARGIN_DAYS = 90;
/** Plus d'années que cela ne se liraient plus : on n'en écrit alors qu'une partie. */
const MOST_YEARS = 8;
/** Une période très courte garde une largeur visible. */
const SMALLEST_WIDTH = 1;

/** Calcule où dessiner chaque période, de la première connue jusqu'à aujourd'hui ou plus loin. */
export function placeSpans(spans: readonly Span[], today: string): PlacedSpans {
  const days = [today, ...spans.flatMap((one) => [one.start, one.end])]
    .filter((day) => day !== null)
    .map((day) => Date.parse(day));
  const from = Math.min(...days) - MARGIN_DAYS * DAY_MS;
  const to = Math.max(...days) + MARGIN_DAYS * DAY_MS;
  const place = (time: number) => ((time - from) / (to - from)) * 100;

  return {
    today: place(Date.parse(today)),
    years: yearsBetween(from, to).map((year) => ({
      name: String(year),
      left: place(Date.UTC(year, 0, 1)),
    })),
    spans: spans.map((one) => {
      const left = one.start === null ? 0 : place(Date.parse(one.start));
      const right = one.end === null ? 100 : place(Date.parse(one.end) + DAY_MS);
      return {
        id: one.id,
        label: one.label,
        left,
        width: Math.max(right - left, SMALLEST_WIDTH),
        openStart: one.start === null,
        openEnd: one.end === null,
      };
    }),
  };
}

/** Les années dont le 1er janvier tombe sur la ligne. */
function yearsBetween(from: number, to: number): readonly number[] {
  const first = new Date(from).getUTCFullYear() + 1;
  const count = new Date(to).getUTCFullYear() - first + 1;
  const step = Math.ceil(count / MOST_YEARS);
  return Array.from({ length: Math.max(count, 0) }, (_one, index) => first + index).filter(
    (_year, index) => index % step === 0,
  );
}
