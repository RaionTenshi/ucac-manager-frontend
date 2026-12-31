import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { YEAR_RESULT_LOOKS } from '@core/progressions/models/year-result-looks';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { IconName } from '@shared/ui/atoms/icon/icon-names';
import { StoryEvent } from '@shared/ui/organisms/story-timeline/story-event';
import { CONTRACT_TYPE_KEYS } from '../models/text-keys';
import { LifeEvent } from './life-story';

const ICONS: Readonly<Record<LifeEvent['kind'], IconName>> = {
  enrolment: 'graduation-cap',
  departure: 'sign-out',
  return: 'arrow-clockwise',
  contractStart: 'briefcase',
  contractEnd: 'prohibit',
};

/**
 * Écrit chaque moment de la vie d'une personne dans la langue affichée. Fourni par la page qui s'en
 * sert, avec `LocalDatePipe`.
 */
@Injectable()
export class StoryText {
  private readonly transloco = inject(TranslocoService);
  private readonly dates = inject(LocalDatePipe);

  write(event: LifeEvent): StoryEvent {
    return {
      id: event.id,
      icon: ICONS[event.kind],
      date: this.dates.transform(event.date) || this.text('people.story.dateUnknown'),
      title: this.titleOf(event),
      detail: this.detailOf(event),
    };
  }

  private titleOf(event: LifeEvent): string {
    switch (event.kind) {
      case 'enrolment':
        return this.text('people.story.enrolment', {
          className: event.className,
          promotion: event.promotionName,
        });
      case 'departure':
        return this.text('people.story.departure');
      case 'return':
        return this.text('people.story.return');
      case 'contractStart':
        return this.text(
          event.planned ? 'people.story.contractPlanned' : 'people.story.contractStart',
          { type: this.text(CONTRACT_TYPE_KEYS[event.type]) },
        );
      case 'contractEnd':
        return this.text(
          event.planned ? 'people.story.contractEndPlanned' : 'people.story.contractEnd',
          { type: this.text(CONTRACT_TYPE_KEYS[event.type]) },
        );
    }
  }

  private detailOf(event: LifeEvent): string | null {
    if (event.kind !== 'enrolment') {
      return event.reason;
    }
    return [event.siteName, event.trainingPath, this.text(YEAR_RESULT_LOOKS[event.result].key)]
      .filter((part) => part !== null)
      .join(' · ');
  }

  private text(key: string, params: Record<string, string> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
