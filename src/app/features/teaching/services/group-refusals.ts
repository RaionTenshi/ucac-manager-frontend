import { ApiFailure } from '@core/http/models/api-failure';
import { GroupMembers } from '../models/class-group';

const STUDENT_PLACE = /^groups\[(\d+)\]\.studentIds\[(\d+)\]$/;

/** Une ligne d'un refus : l'étudiant si l'envoi le désigne, et ce que dit le serveur. */
export interface GroupRefusal {
  readonly studentId: number | null;
  readonly text: string;
}

/** Le serveur désigne un étudiant par sa place dans l'envoi : on retrouve lequel. */
export function groupRefusalsOf(
  failure: ApiFailure | null,
  sent: readonly GroupMembers[],
): readonly GroupRefusal[] {
  return (failure?.details ?? []).map(({ field, message }) => {
    const [, group, student] = STUDENT_PLACE.exec(field ?? '') ?? [];
    const studentId = sent[Number(group)]?.studentIds[Number(student)] ?? null;
    return { studentId, text: message };
  });
}
