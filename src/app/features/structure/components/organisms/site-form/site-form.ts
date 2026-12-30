import { booleanAttribute, Component, computed, input, linkedSignal, output } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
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
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { SiteValues } from '@core/school-structure/models/site';

const LONGEST_NAME = 50;
const DEFAULT_TIME_ZONE = 'Africa/Douala';

/** Un site : son nom et son fuseau horaire. */
@Component({
  selector: 'app-site-form',
  imports: [
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './site-form.html',
})
export class SiteForm {
  /** `null` pour une création. */
  readonly initial = input<SiteValues | null>(null);
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<SiteValues>();
  readonly abandon = output();

  private readonly values = linkedSignal<SiteValues>(() => ({
    name: this.initial()?.name ?? '',
    timeZone: this.initial()?.timeZone ?? DEFAULT_TIME_ZONE,
  }));
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.name, LONGEST_NAME);
    required(path.timeZone);
  });

  /** Tous les fuseaux que connaît le navigateur, et toujours celui du site. */
  protected readonly timeZones = computed(() =>
    [
      ...new Set([
        DEFAULT_TIME_ZONE,
        this.initial()?.timeZone ?? DEFAULT_TIME_ZONE,
        ...Intl.supportedValuesOf('timeZone'),
      ]),
    ].sort(),
  );

  protected readonly nameRefusal = computed(() => refusalFor(this.failure(), 'NAME_ALREADY_USED'));
  protected readonly timeZoneRefusal = computed(() =>
    refusalFor(this.failure(), 'TIME_ZONE_UNKNOWN'),
  );
  protected readonly refusal = computed(() =>
    this.nameRefusal() || this.timeZoneRefusal() ? null : this.failure(),
  );

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { name, timeZone } = this.values();
      this.save.emit({ name: name.trim(), timeZone });
    });
  }
}
