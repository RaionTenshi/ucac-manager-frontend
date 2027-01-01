import {
  booleanAttribute,
  Component,
  computed,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { form, FormField, max, min, required, validate } from '@angular/forms/signals';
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
import { Coordinates } from '@shared/models/coordinates';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { ScaleCircle } from '@shared/ui/atoms/scale-circle/scale-circle';
import { BuildingValues } from '@core/school-structure/models/building';

const LONGEST_NAME = 100;
/** Les cercles plus petits se dessinent à cette échelle, pour qu'on les voie grandir. */
const SMALLEST_SCALE_METERS = 100;
/** Environ 10 cm : plus de chiffres n'apporterait rien. */
const POSITION_DECIMALS = 6;

interface BuildingFormValues {
  readonly name: string;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly signingRadiusMeters: number | null;
}

/** Un bâtiment : son nom, sa position et la distance où l'on peut signer. */
@Component({
  selector: 'app-building-form',
  imports: [
    Button,
    FieldErrorPipe,
    FormField,
    FormFooter,
    Icon,
    LabelledField,
    RuleNotice,
    ScaleCircle,
    TextInput,
    TranslocoPipe,
  ],
  templateUrl: './building-form.html',
})
export class BuildingForm {
  /** `null` pour une création. */
  readonly initial = input<BuildingValues | null>(null);
  /** Demande la position de l'appareil. Fournie par la page. */
  readonly locate = input.required<() => Promise<Coordinates>>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<BuildingValues>();
  readonly abandon = output();
  /** Un champ a changé sans que l'utilisateur ait tapé. */
  readonly fill = output();

  protected readonly locating = signal(false);
  protected readonly locationFailed = signal(false);

  private readonly values = linkedSignal<BuildingFormValues>(() => {
    const initial = this.initial();
    return {
      name: initial?.name ?? '',
      latitude: initial?.latitude ?? null,
      longitude: initial?.longitude ?? null,
      signingRadiusMeters: initial?.signingRadiusMeters ?? null,
    };
  });
  protected readonly fields = form(this.values, (path) => {
    requiredText(path.name, LONGEST_NAME);
    required(path.latitude);
    min(path.latitude, -90);
    max(path.latitude, 90);
    required(path.longitude);
    min(path.longitude, -180);
    max(path.longitude, 180);
    required(path.signingRadiusMeters);
    min(path.signingRadiusMeters, 1);
    validate(path.signingRadiusMeters, ({ value }) =>
      value() === null || Number.isInteger(value()) ? undefined : { kind: 'integer' },
    );
  });

  /** Le cercle suit la saisie. */
  protected readonly radius = computed(() => Math.max(this.values().signingRadiusMeters ?? 0, 0));
  protected readonly scale = computed(() => Math.max(this.radius(), SMALLEST_SCALE_METERS));

  protected readonly nameRefusal = computed(() => refusalFor(this.failure(), 'NAME_ALREADY_USED'));
  protected readonly refusal = computed(() => (this.nameRefusal() ? null : this.failure()));

  protected async fillPosition(): Promise<void> {
    this.locating.set(true);
    this.locationFailed.set(false);
    try {
      const { latitude, longitude } = await this.locate()();
      this.values.update((values) => ({
        ...values,
        latitude: Number(latitude.toFixed(POSITION_DECIMALS)),
        longitude: Number(longitude.toFixed(POSITION_DECIMALS)),
      }));
      this.fill.emit();
    } catch {
      this.locationFailed.set(true);
    } finally {
      this.locating.set(false);
    }
  }

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const { name, latitude, longitude, signingRadiusMeters } = this.values();
      if (latitude !== null && longitude !== null && signingRadiusMeters !== null) {
        this.save.emit({ name: name.trim(), latitude, longitude, signingRadiusMeters });
      }
    });
  }
}
