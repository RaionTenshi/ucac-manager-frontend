import { ApiFailure } from '@core/http/models/api-failure';
import { SchoolClass } from '@core/school-structure/models/school-class';
import { Progression, YEAR_RESULTS, YearResult } from '@core/progressions/models/progression';
import { ResultCount } from '../models/result-count';

/** L'ordre des branches et des colonnes. Ce qui reste à décider vient en premier. */
export const RESULT_ORDER: readonly YearResult[] = YEAR_RESULTS;

/** Le plus grand groupe que l'API accepte. */
export const LARGEST_GROUP = 200;

/** Où en est une promotion : combien d'étudiants pour chaque résultat. */
export interface PromotionProgress {
  readonly promotionId: number;
  readonly promotionName: string;
  readonly className: string;
  readonly total: number;
  readonly undecided: number;
  readonly decided: number;
  readonly counts: Readonly<Record<YearResult, number>>;
}

/** Une ligne par promotion, dans l'ordre du serveur : de la première classe à la dernière. */
export function progressByPromotion(counts: readonly ResultCount[]): readonly PromotionProgress[] {
  const ids = [...new Set(counts.map((one) => one.promotionId))];
  return ids.flatMap((promotionId) => {
    const own = counts.filter((one) => one.promotionId === promotionId);
    const [first] = own;
    if (!first) {
      return [];
    }
    const countOf = (result: YearResult) =>
      own.filter((one) => one.result === result).reduce((sum, one) => sum + one.count, 0);
    const total = own.reduce((sum, one) => sum + one.count, 0);
    const undecided = countOf('ENROLLED');
    return [
      {
        promotionId,
        promotionName: first.promotionName,
        className: first.className,
        total,
        undecided,
        decided: total - undecided,
        counts: {
          ENROLLED: undecided,
          PROMOTED: countOf('PROMOTED'),
          REPEATING: countOf('REPEATING'),
          GRADUATED: countOf('GRADUATED'),
          LEFT: countOf('LEFT'),
        },
      },
    ];
  });
}

/**
 * Les résultats qu'on peut donner dans une classe (YEA-07). « Parti » n'y est jamais : un départ a
 * besoin d'une date et d'un motif. Sans la liste des classes, on propose tout et le serveur vérifie.
 */
export function possibleResults(
  level: number,
  classes: readonly Pick<SchoolClass, 'level'>[] | null,
): readonly YearResult[] {
  const canGoUp = classes?.some((one) => one.level === level + 1) ?? true;
  const isLast = classes ? classes.every((one) => one.level <= level) : true;
  return [
    ...(canGoUp ? (['PROMOTED'] as const) : []),
    'REPEATING',
    ...(isLast ? (['GRADUATED'] as const) : []),
    'ENROLLED',
  ];
}

export interface ConfirmationGroup {
  readonly result: YearResult;
  readonly studentIds: readonly number[];
}

/**
 * Les envois qui confirment ces étudiants avec leur résultat actuel. L'API accepte un seul résultat
 * par envoi, et 200 étudiants au plus.
 */
export function confirmationGroups(lines: readonly Progression[]): readonly ConfirmationGroup[] {
  return RESULT_ORDER.flatMap((result) => {
    const ids = lines
      .filter((line) => line.toConfirm && line.result === result)
      .map((line) => line.personId);
    const groups: ConfirmationGroup[] = [];
    for (let start = 0; start < ids.length; start += LARGEST_GROUP) {
      groups.push({ result, studentIds: ids.slice(start, start + LARGEST_GROUP) });
    }
    return groups;
  });
}

export interface RefusedStudent {
  readonly personId: number;
  readonly code: string | null;
}

/**
 * Qui le serveur refuse, et pourquoi. Il donne la place de l'étudiant dans l'envoi : « studentIds[3] ».
 * On ne se sert pas de son texte, qui est faux quand le nom manque.
 */
export function refusedStudents(
  failure: ApiFailure,
  studentIds: readonly number[],
): readonly RefusedStudent[] {
  return failure.details.flatMap((detail) => {
    const place = /^studentIds\[(\d+)\]$/.exec(detail.field ?? '')?.[1];
    const personId = place === undefined ? undefined : studentIds[Number(place)];
    return personId === undefined ? [] : [{ personId, code: detail.code ?? null }];
  });
}
