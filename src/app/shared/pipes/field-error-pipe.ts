import { inject, Pipe, PipeTransform } from '@angular/core';
import { FieldState } from '@angular/forms/signals';
import { TranslocoService } from '@jsverse/transloco';

/** Le texte de chaque sorte d'erreur. Une sorte inconnue donne `forms.invalid`. */
const ERROR_KEYS: Readonly<Record<string, string>> = {
  required: 'forms.required',
  blank: 'forms.required',
  maxLength: 'forms.maxLength',
  min: 'forms.min',
  max: 'forms.max',
  integer: 'forms.integer',
  email: 'forms.email',
  past: 'forms.past',
  dateOrder: 'forms.dateOrder',
  endAfterStart: 'forms.endAfterStart',
  outsideDates: 'forms.outsideDates',
  yearOverlap: 'forms.yearOverlap',
  tooMany: 'forms.tooMany',
  positive: 'forms.positive',
  timeOrder: 'forms.timeOrder',
  mustBeFuture: 'forms.mustBeFuture',
  mustBePast: 'forms.mustBePast',
  outsideTimes: 'forms.outsideTimes',
  beforePlannedEnd: 'forms.beforePlannedEnd',
};

/**
 * L'erreur à montrer sous un champ, ou `null` : `field() | fieldError: serverMessage`.
 * Rien ne s'affiche avant que l'utilisateur ait quitté le champ ou envoyé le formulaire.
 */
@Pipe({ name: 'fieldError', pure: false })
export class FieldErrorPipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);

  transform(field: FieldState<unknown>, serverMessage: string | null = null): string | null {
    const error = field.touched() ? field.errors()[0] : undefined;
    if (!error) {
      return serverMessage;
    }
    // Les limites (min, max, maxLength) sont des propriétés de l'erreur : le texte s'en sert.
    return this.transloco.translate(ERROR_KEYS[error.kind] ?? 'forms.invalid', { ...error });
  }
}
