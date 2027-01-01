import {
  booleanAttribute,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { ChangeComparison } from '@shared/ui/molecules/change-comparison/change-comparison';
import { compareLists } from '@shared/ui/molecules/change-comparison/compared-items';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import {
  FollowingSpecialty,
  ProgrammePlace,
  ProgrammeUnit,
  Semester,
} from '../../../models/programme-unit';
import { TeachingUnit } from '../../../models/teaching-unit';
import { ModuleTitlePipe } from '../../../pipes/module-title-pipe';
import { UnitPicker } from '../../molecules/unit-picker/unit-picker';

/** `add` : une UE et sa place. `move` : sa place. `replace` : une autre UE, à la même place. */
export type ProgrammeChange = 'add' | 'move' | 'replace';

export interface ProgrammeFormValues {
  readonly unitId: number;
  readonly place: ProgrammePlace;
}

/** Un changement dans le programme d'une classe. */
@Component({
  selector: 'app-programme-form',
  imports: [
    ChangeComparison,
    Checkbox,
    FieldErrorPipe,
    FormField,
    FormFooter,
    LabelledField,
    RuleNotice,
    SelectInput,
    TranslocoPipe,
    UnitPicker,
  ],
  providers: [ModuleTitlePipe],
  templateUrl: './programme-form.html',
})
export class ProgrammeForm {
  private readonly titles = inject(ModuleTitlePipe);

  readonly change = input.required<ProgrammeChange>();
  /** L'UE déplacée ou remplacée. `null` pour un ajout. */
  readonly current = input<ProgrammeUnit | null>(null);
  /** Les UE à proposer. `null` pendant leur chargement. */
  readonly units = input<readonly TeachingUnit[] | null>(null);
  /** Les semestres habituels de la classe, proposés d'abord. */
  readonly usualSemesters = input.required<readonly Semester[]>();
  readonly otherSemesters = input.required<readonly Semester[]>();
  /** Vide pour une classe sans spécialité : la question n'est alors pas posée. */
  readonly specialties = input<readonly FollowingSpecialty[]>([]);
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<ProgrammeFormValues>();
  readonly abandon = output();

  private readonly values = linkedSignal(() => ({
    unitId: null as number | null,
    semesterId: textOf(this.current()?.semester.id),
  }));
  protected readonly specialtyIds = linkedSignal<readonly number[]>(
    () => this.current()?.specialties.map((one) => one.id) ?? [],
  );
  protected readonly fields = form(this.values, (path) => {
    required(path.unitId, { when: () => this.change() !== 'move' });
    required(path.semesterId, { when: () => this.change() !== 'replace' });
  });
  /** Ce que le remplacement change dans les modules. */
  protected readonly comparison = computed(() => {
    const current = this.current();
    const next = this.units()?.find((one) => one.id === this.values().unitId);
    if (this.change() !== 'replace' || !current || !next) {
      return null;
    }
    return { current, next, lists: compareLists(this.labelled(current), this.labelled(next)) };
  });

  protected toggleSpecialty(id: number): void {
    this.specialtyIds.update((ids) =>
      ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id],
    );
  }

  protected send(event: Event): void {
    event.preventDefault();
    void sendForm(this.fields, () => {
      const unitId = this.values().unitId ?? this.current()?.unitId;
      if (unitId !== undefined) {
        this.save.emit({
          unitId,
          place: {
            semesterId: Number(this.values().semesterId),
            specialtyIds: this.specialtyIds(),
          },
        });
      }
    });
  }

  private labelled(unit: Pick<TeachingUnit, 'modules'>) {
    return unit.modules.map((one) => ({ id: one.id, label: this.titles.transform(one) }));
  }
}

function textOf(id: number | undefined): string {
  return id === undefined ? '' : String(id);
}
