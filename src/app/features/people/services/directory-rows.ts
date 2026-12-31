import { YEAR_RESULT_LOOKS } from '@core/progressions/models/year-result-looks';
import { PersonName } from '@shared/models/person-name';
import { StatusLook } from '@shared/models/status-look';
import { StaffMember } from '../models/contract';
import { PersonSummary } from '../models/person';
import { StudentSummary } from '../models/student';
import {
  CONTRACT_STATE_LOOKS,
  CONTRACT_TYPE_KEYS,
  SITUATION_ICONS,
  SITUATION_KEYS,
} from '../models/text-keys';

/** Une case : un texte tel quel, une clé à traduire ou un jour à écrire. `null` : rien à montrer. */
export type DirectoryCell = {
  readonly kind: 'text' | 'key' | 'date';
  readonly value: string;
} | null;

/** Une ligne de l'annuaire, la même forme pour les trois listes. */
export interface DirectoryRow {
  readonly personId: number;
  readonly name: PersonName;
  readonly cells: readonly DirectoryCell[];
  readonly statuses: readonly StatusLook[];
}

/** Les colonnes entre le nom et l'état, dans le même ordre que les cases. */
export const STUDENT_COLUMNS = [
  'people.fields.matricule',
  'people.fields.promotion',
  'people.fields.class',
] as const;
export const STAFF_COLUMNS = [
  'people.fields.contractType',
  'people.fields.endDate',
  'people.record.email',
] as const;
export const EVERYONE_COLUMNS = ['people.fields.birthDate', 'people.record.email'] as const;

export function studentRow(student: StudentSummary): DirectoryRow {
  return {
    personId: student.personId,
    name: student,
    cells: [text(student.matricule), text(student.promotionName), text(student.className)],
    // Sans place dans l'année ouverte, c'est un ancien étudiant.
    statuses: [student.result ? YEAR_RESULT_LOOKS[student.result] : FORMER_STUDENT],
  };
}

export function staffRow(member: StaffMember): DirectoryRow {
  return {
    personId: member.personId,
    name: member,
    cells: [
      { kind: 'key', value: CONTRACT_TYPE_KEYS[member.contractType] },
      endCell(member),
      text(member.email),
    ],
    statuses: [CONTRACT_STATE_LOOKS[member.contractState]],
  };
}

export function personRow(person: PersonSummary): DirectoryRow {
  return {
    personId: person.id,
    name: person,
    cells: [
      person.birthDate === null ? null : { kind: 'date', value: person.birthDate },
      text(person.email),
    ],
    statuses: person.situations.map((situation) => ({
      key: SITUATION_KEYS[situation],
      icon: SITUATION_ICONS[situation],
      tone: 'inactive',
    })),
  };
}

const FORMER_STUDENT: StatusLook = { key: 'people.former', tone: 'inactive', icon: 'clock' };

function text(value: string | null): DirectoryCell {
  return value === null ? null : { kind: 'text', value };
}

/** Un vacataire sans fin connue est un dossier à compléter. Un permanent n'a pas de fin. */
function endCell(member: StaffMember): DirectoryCell {
  if (member.contractEndDate !== null) {
    return { kind: 'date', value: member.contractEndDate };
  }
  return member.contractType === 'VACATAIRE' ? { kind: 'key', value: 'people.toComplete' } : null;
}
