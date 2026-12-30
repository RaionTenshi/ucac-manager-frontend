import { Situation } from '@core/auth/models/current-user';
import { IconName } from '@shared/ui/atoms/icon/icon-names';
import { StatusTone } from '@shared/ui/atoms/status-chip/status-chip';
import { ContractState, ContractType } from './contract';
import { ParentKind } from './family';
import { ImportColumn } from './import-column';
import { Gap } from './incomplete-record';
import { Sex } from './person';
import { YearResult } from './student';

/*
 * Le texte à traduire pour chaque mot que donne l'API. Des tableaux complets, et jamais une clé
 * fabriquée en collant des morceaux : ainsi TypeScript signale un oubli.
 */

export const SEX_KEYS: Readonly<Record<Sex, string>> = {
  MALE: 'people.sex.male',
  FEMALE: 'people.sex.female',
};

export const SITUATION_KEYS: Readonly<Record<Situation, string>> = {
  STUDENT: 'people.situation.student',
  STAFF: 'people.situation.staff',
  PARENT: 'people.situation.parent',
};

export const SITUATION_ICONS: Readonly<Record<Situation, IconName>> = {
  STUDENT: 'graduation-cap',
  STAFF: 'briefcase',
  PARENT: 'house',
};

export const CONTRACT_TYPE_KEYS: Readonly<Record<ContractType, string>> = {
  PERMANENT: 'people.contractType.permanent',
  VACATAIRE: 'people.contractType.vacataire',
};

export const PARENT_KIND_KEYS: Readonly<Record<ParentKind, string>> = {
  FATHER: 'people.parentKind.father',
  MOTHER: 'people.parentKind.mother',
  GUARDIAN: 'people.parentKind.guardian',
};

export const GAP_KEYS: Readonly<Record<Gap, string>> = {
  MATRICULE: 'people.gap.matricule',
  PROGRESSION: 'people.gap.progression',
  START_DATE: 'people.gap.startDate',
  END_DATE: 'people.gap.endDate',
  CATEGORY: 'people.gap.category',
  OUTSIDE_POSITION: 'people.gap.outsidePosition',
  HOURLY_RATE: 'people.gap.hourlyRate',
};

/** Un état : son texte, sa couleur et son dessin, toujours les trois ensemble. */
export interface StatusLook {
  readonly key: string;
  readonly tone: StatusTone;
  readonly icon: IconName;
}

export const CONTRACT_STATE_LOOKS: Readonly<Record<ContractState, StatusLook>> = {
  ACTIVE: { key: 'people.contractState.active', tone: 'success', icon: 'check-circle' },
  PLANNED: { key: 'people.contractState.planned', tone: 'info', icon: 'clock' },
  ENDED: { key: 'people.contractState.ended', tone: 'inactive', icon: 'x' },
};

export const YEAR_RESULT_LOOKS: Readonly<Record<YearResult, StatusLook>> = {
  ENROLLED: { key: 'people.result.enrolled', tone: 'success', icon: 'check-circle' },
  PROMOTED: { key: 'people.result.promoted', tone: 'success', icon: 'stairs' },
  REPEATING: { key: 'people.result.repeating', tone: 'warning', icon: 'arrow-clockwise' },
  GRADUATED: { key: 'people.result.graduated', tone: 'success', icon: 'graduation-cap' },
  LEFT: { key: 'people.result.left', tone: 'inactive', icon: 'sign-out' },
};

export const IMPORT_COLUMN_KEYS: Readonly<Record<ImportColumn, string>> = {
  matricule: 'people.fields.matricule',
  lastName: 'people.fields.lastName',
  firstName: 'people.fields.firstName',
  sex: 'people.fields.sex',
  birthDate: 'people.fields.birthDate',
  birthPlace: 'people.fields.birthPlace',
  email: 'people.record.email',
  phone: 'people.record.phone',
  promotion: 'people.fields.promotion',
  site: 'people.fields.site',
};
