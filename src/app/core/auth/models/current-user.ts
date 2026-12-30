import { Language } from '@shared/models/language';
import { Grant } from './grant';

export type Situation = 'STUDENT' | 'STAFF' | 'PARENT';

export interface CurrentUser {
  readonly accountId: number;
  readonly personId: number;
  readonly firstName: string | null;
  readonly lastName: string | null;
  readonly email: string | null;
  readonly language: Language;
  readonly situations: readonly Situation[];
  readonly administrator: boolean;
  readonly grants: readonly Grant[];
}
