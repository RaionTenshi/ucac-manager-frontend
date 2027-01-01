import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, max, maxLength, min, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { CourseModuleValues } from '../../../models/course-module';

/** Les limites de l'API. */
const LONGEST_TITLE = 255;
const MOST_CREDITS = 60;

/** Un module. Ses crédits peuvent manquer, mais une fois dans une UE, ils ne changent plus. */
@Component({
  selector: 'app-module-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './module-form.html',
})
export class ModuleForm {
  /** `null` pour une création. */
  readonly initial = input<CourseModuleValues | null>(null);
  /** « Enregistrer », ou « Enregistrer et passer au suivant ». */
  readonly submitLabel = input.required<string>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<CourseModuleValues>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => ({
    title: this.initial()?.title ?? '',
    titleEn: this.initial()?.titleEn ?? '',
    credits: this.initial()?.credits ?? null,
  }));
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.title, LONGEST_TITLE);
    maxLength(path.titleEn, LONGEST_TITLE);
    min(path.credits, 1);
    max(path.credits, MOST_CREDITS);
    validate(path.credits, ({ value }) =>
      value() === null || Number.isInteger(value()) ? undefined : { kind: 'integer' },
    );
  });

  protected readonly titleRefusal = computed(() => refusalFor(this.failure(), 'NAME_ALREADY_USED'));
  protected readonly creditRefusal = computed(() => refusalFor(this.failure(), 'CREDIT_LOCKED'));
  protected readonly refusal = computed(() =>
    this.titleRefusal() || this.creditRefusal() ? null : this.failure(),
  );

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { title, titleEn, credits } = this.values();
      this.save.emit({ title: title.trim(), titleEn: titleEn.trim() || null, credits });
    });
  }
}
