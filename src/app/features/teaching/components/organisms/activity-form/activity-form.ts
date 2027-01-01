import {
  booleanAttribute,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { form, FormField, max, required, validate } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { Activity, ActivityValues } from '../../../models/activity';
import { ActivityType } from '../../../models/activity-type';
import { ProgrammeClass } from '../../../models/programme-class';
import { ModuleTitlePipe } from '../../../pipes/module-title-pipe';
import { ActivityChoices } from '../../../services/activity-choices';
import { LONGEST_ACTIVITY_NAME, MOST_HOURS } from '../../../services/activity-limits';
import { CompanyPicker } from '../company-picker/company-picker';

/** `who` : qui participe. `name` : le nom et les heures. `all` : tout, pour un changement. */
export type ActivityFormPart = 'who' | 'name' | 'all';

/** Une activité : seulement ce que son type demande (PRG-06 à PRG-08, PRG-18). */
@Component({
  selector: 'app-activity-form',
  imports: [
    Checkbox,
    CompanyPicker,
    FieldErrorPipe,
    FormField,
    FormFooter,
    Icon,
    LabelledField,
    ModuleTitlePipe,
    RuleNotice,
    SelectInput,
    Skeleton,
    TextInput,
    TranslocoPipe,
  ],
  providers: [ModuleTitlePipe],
  templateUrl: './activity-form.html',
})
export class ActivityForm {
  private readonly titles = inject(ModuleTitlePipe);

  readonly part = input.required<ActivityFormPart>();
  /** `null` pour une création. */
  readonly initial = input<Activity | null>(null);
  readonly type = input.required<ActivityType>();
  /** Les types proposés pour un changement. Vide : le type ne change pas. */
  readonly types = input<readonly ActivityType[]>([]);
  /** Les classes, les sites et le reste : la page les lit. */
  readonly choices = input.required<ActivityChoices>();
  readonly submitLabel = input.required<string>();
  readonly saving = input(false, { transform: booleanAttribute });
  readonly failure = input<ApiFailure | null>(null);
  readonly blockedReason = input<string | null>(null);

  readonly save = output<ActivityValues>();
  readonly abandon = output();
  readonly chooseType = output<ActivityType>();

  protected readonly asksWho = computed(() => this.part() !== 'name');
  protected readonly asksName = computed(() => this.part() !== 'who');
  protected readonly behaviour = computed(() => this.type().behaviour);

  private readonly values = linkedSignal(() => ({
    siteId: textOf(this.initial()?.site.id),
    lineId: textOf(this.initial()?.module?.lineId),
    groupIds: this.initial()?.groups.map((one) => one.id) ?? ([] as readonly number[]),
    name: this.initial()?.name ?? '',
    plannedHours: this.initial()?.plannedHours ?? null,
  }));
  protected readonly fields = form(this.values, (path) => {
    required(path.siteId);
    validate(path.lineId, ({ value }) =>
      !this.behaviour().withModule || this.knowsLine(value()) ? undefined : { kind: 'required' },
    );
    requiredText(path.name, LONGEST_ACTIVITY_NAME, this.asksName);
    max(path.plannedHours, MOST_HOURS);
    validate(path.plannedHours, ({ value }) =>
      (value() ?? 1) > 0 ? undefined : { kind: 'positive' },
    );
  });
  /** Ces deux choix vivent dans la page, car ils changent ce qu'elle lit. */
  private readonly tried = linkedSignal({ source: this.part, computation: () => false });
  protected readonly classMissing = computed(
    () => this.asksWho() && this.choices().chosenIds().length === 0,
  );
  protected readonly companyMissing = computed(
    () =>
      this.asksWho() &&
      this.behaviour().withCompany &&
      this.choices().chosenCompanies().length === 0,
  );
  protected readonly showsMissing = this.tried.asReadonly();

  /** Le module actuel reste proposé tant que la liste n'est pas lue. */
  protected readonly currentModule = computed(() => {
    const current = this.initial()?.module ?? null;
    return this.choices().modules() ? null : current;
  });
  protected readonly classOptions = computed(() => {
    const chosen = this.choices().chosenClasses();
    return (
      this.choices()
        .classes()
        ?.map((schoolClass) => ({
          schoolClass,
          checked: chosen.includes(schoolClass),
          // Toutes les classes d'une activité sont du même département (PRG-08).
          disabled: chosen.some(
            (one) => one.target.departmentId !== schoolClass.target.departmentId,
          ),
        })) ?? null
    );
  });

  protected toggleClass({ placementId }: ProgrammeClass): void {
    this.choices().toggleClass(placementId);
  }

  protected toggleGroup(id: number): void {
    this.values.update((all) => ({
      ...all,
      groupIds: all.groupIds.includes(id)
        ? all.groupIds.filter((one) => one !== id)
        : [...all.groupIds, id],
    }));
  }

  protected isGroupChosen(id: number): boolean {
    return this.values().groupIds.includes(id);
  }

  protected changeType(event: Event): void {
    const id = event.target instanceof HTMLSelectElement ? Number(event.target.value) : null;
    const type = this.types().find((one) => one.id === id);
    if (type) {
      this.chooseType.emit(type);
    }
  }

  /** Un cours porte souvent le nom de son module : on le propose, sans effacer un nom déjà écrit. */
  protected suggestName(): void {
    const line = this.lines().find((one) => String(one.lineId) === this.values().lineId);
    if (line && this.values().name === '') {
      this.values.update((all) => ({ ...all, name: this.titles.transform(line) }));
    }
  }

  protected send(event: Event): void {
    event.preventDefault();
    this.tried.set(true);
    void sendForm(this.fields, () => {
      if (!this.classMissing() && !this.companyMissing()) {
        this.save.emit(this.toValues());
      }
    });
  }

  private toValues(): ActivityValues {
    const { siteId, lineId, groupIds, name, plannedHours } = this.values();
    const { withModule, inGroups, withCompany } = this.behaviour();
    const groups = this.choices().groups();
    return {
      name: name.trim(),
      typeId: this.type().id,
      siteId: Number(siteId),
      placementIds: this.choices().chosenIds(),
      programmeLineId: withModule ? Number(lineId) : null,
      // Un groupe d'une classe qu'on vient de décocher ne participe plus.
      groupIds: inGroups
        ? groupIds.filter(
            (id) => !groups || groups.some((one) => one.groups.some((group) => group.id === id)),
          )
        : [],
      companyIds: withCompany
        ? this.choices()
            .chosenCompanies()
            .map((one) => one.id)
        : [],
      plannedHours,
    };
  }

  private lines() {
    const units = (this.choices().modules() ?? []).flatMap((one) => one.units);
    return units.flatMap((unit) => unit.modules);
  }

  private knowsLine(lineId: string): boolean {
    return (
      lineId !== '' &&
      (lineId === textOf(this.currentModule()?.lineId) ||
        this.lines().some((one) => String(one.lineId) === lineId))
    );
  }
}

function textOf(id: number | undefined): string {
  return id === undefined ? '' : String(id);
}
