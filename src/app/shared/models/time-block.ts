import { IconName } from '@shared/ui/atoms/icon/icon-names';
import { StatusTone } from '@shared/ui/atoms/status-chip/status-chip';

/** À venir, en cours, passé, annulé, ou qui n'a pas eu lieu. */
export type BlockPhase = 'upcoming' | 'running' | 'past' | 'cancelled' | 'missed';

/** Un moment à poser sur un calendrier. Tous les textes sont déjà traduits. */
export interface TimeBlock {
  readonly id: number;
  /** « 2027-01-12 » */
  readonly day: string;
  /** En minutes depuis minuit : 08:30 s'écrit 510. */
  readonly start: number;
  readonly end: number;
  readonly title: string;
  readonly times: string;
  readonly kind: string;
  readonly kindIcon: IconName;
  /** Avec qui, et pour qui. */
  readonly people: string;
  readonly audience: string;
  readonly phase: BlockPhase;
  readonly phaseText: string;
  readonly phaseIcon: IconName;
  readonly phaseTone: StatusTone;
  /** Le temps qui reste, ou pourquoi il est annulé. */
  readonly note: string | null;
  /** Le seul bloc sombre de la page : celui qui est en cours. */
  readonly highlighted: boolean;
}
