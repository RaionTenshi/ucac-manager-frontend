import { IconName } from '../../atoms/icon/icon-names';

export interface StoryEvent {
  readonly id: string;
  readonly icon: IconName;
  /** Textes affichés, déjà traduits. */
  readonly date: string;
  readonly title: string;
  readonly detail: string | null;
}
