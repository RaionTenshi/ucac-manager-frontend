import { Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { OwnSignature } from '../../../models/own-presence';
import { SIGNATURE_LOOKS, signatureStateOf } from '../../../services/signature-state';

const TONE_CLASSES: Readonly<Partial<Record<string, string>>> = {
  success: 'text-success',
  danger: 'text-danger',
  warning: 'text-warning',
};

/** Les signatures d'une séance pour un étudiant : faite et à quelle heure, manquée, ou à venir. */
@Component({
  selector: 'app-signature-cards',
  imports: [Icon, LocalNumberPipe, TranslocoPipe],
  templateUrl: './signature-cards.html',
  host: { class: 'block' },
})
export class SignatureCards {
  readonly label = input.required<string>();
  readonly signatures = input.required<readonly OwnSignature[]>();
  /** Celle qu'on peut encore faire maintenant. */
  readonly openNumber = input<number | null>(null);

  protected readonly cards = computed(() =>
    this.signatures().map((one) => {
      const look = SIGNATURE_LOOKS[signatureStateOf(one, this.openNumber() === one.number)];
      return {
        ...one,
        look,
        color: TONE_CLASSES[look.tone] ?? 'text-content-muted',
        time: one.signedAt && schoolClockOf(one.signedAt).time,
      };
    }),
  );
}
