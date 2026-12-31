import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { TrainingPath } from '@core/progressions/models/progression';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';

/** Choisir le PFI d'un étudiant. Sa dominante en découle (YEA-13). */
@Component({
  selector: 'app-training-path-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TranslocoPipe,
  ],
  templateUrl: './training-path-form.html',
})
export class TrainingPathForm {
  /** Déjà traduit. */
  readonly studentName = input.required<string>();
  /** Pour que le choix se vide quand on passe à l'étudiant suivant. */
  readonly studentId = input.required<number>();
  readonly current = input.required<TrainingPath | null>();
  /** `null` pendant leur chargement. */
  readonly paths = input.required<readonly TrainingPath[] | null>();
  /** Clé du texte du bouton. */
  readonly submitLabel = input.required<string>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<number>();
  readonly abandon = output();

  private readonly values = linkedSignal({
    source: () => ({ student: this.studentId(), path: this.current()?.id }),
    computation: ({ path }) => ({ pathId: path === undefined ? '' : String(path) }),
  });
  protected readonly fields = form(this.values, (path) => required(path.pathId));

  /** Rangés par dominante, comme les étudiants les connaissent. */
  protected readonly groups = computed(() => {
    const paths = this.paths() ?? [];
    const names = [...new Set(paths.map((one) => one.specialtyName))];
    return names
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({
        name,
        paths: paths
          .filter((one) => one.specialtyName === name)
          .sort((a, b) => a.name.localeCompare(b.name)),
      }));
  });

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => this.save.emit(Number(this.values().pathId)));
  }
}
