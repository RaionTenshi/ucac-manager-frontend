import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { currentYearOf } from '@core/academic-years/services/year-reading';
import { Confirmation } from '@core/feedback/services/confirmation';
import { LeaveQuestion } from '@core/forms/services/leave-question';
import { PanelState } from '@core/forms/services/panel-state';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FocusOnShow } from '@shared/directives/focus-on-show';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { StepTrail } from '@shared/ui/molecules/step-trail/step-trail';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { TypePicker } from '../../components/molecules/type-picker/type-picker';
import { ActivityForm } from '../../components/organisms/activity-form/activity-form';
import { ActivityValues } from '../../models/activity';
import { ActivityType } from '../../models/activity-type';
import { ModuleTitlePipe } from '../../pipes/module-title-pipe';
import { ActivityApi } from '../../services/activity-api';
import { ActivityChoices } from '../../services/activity-choices';
import { ActivityTypeApi } from '../../services/activity-type-api';

const TYPE_STEP = 0;
const WHO_STEP = 1;
const NAME_STEP = 2;

/** P4 : créer une activité en trois étapes (PRG-06). Rien n'est envoyé avant la dernière. */
@Component({
  selector: 'app-new-activity',
  imports: [
    ActivityForm,
    Breadcrumb,
    Button,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FocusOnShow,
    FormField,
    Icon,
    SelectInput,
    Skeleton,
    StepTrail,
    TranslocoPipe,
    TypePicker,
  ],
  providers: [ModuleTitlePipe],
  templateUrl: './new-activity.html',
  host: { '(window:beforeunload)': 'warnBeforeReload($event)' },
})
export class NewActivity {
  private readonly api = inject(ActivityApi);
  private readonly titles = inject(ModuleTitlePipe);
  private readonly confirmation = inject(Confirmation);
  private readonly router = inject(Router);

  protected readonly typeStep = TYPE_STEP;
  protected readonly whoStep = WHO_STEP;
  protected readonly nameStep = NAME_STEP;
  protected readonly step = signal(TYPE_STEP);
  protected readonly type = signal<ActivityType | null>(null);
  private readonly who = signal<ActivityValues | null>(null);
  private readonly finished = signal(false);

  private readonly yearList = inject(SchoolStructure).yearsResource();
  private readonly chosenYearId = signal<number | null>(null);
  /** On ne prépare rien dans une année fermée (GEN-06). */
  protected readonly years = computed(
    () => valueOf(this.yearList)?.filter((one) => one.state !== 'CLOSED') ?? [],
  );
  protected readonly year = computed(
    () => this.years().find((one) => one.id === this.chosenYearId()) ?? currentYearOf(this.years()),
  );
  private readonly typeList = inject(ActivityTypeApi).typesResource();
  protected readonly types = computed(() => valueOf(this.typeList));
  protected readonly noYear = computed(
    () => valueOf(this.yearList) !== null && this.years().length === 0,
  );

  protected readonly choices = new ActivityChoices({
    needed: () => true,
    year: () => this.year(),
    behaviour: () => this.type()?.behaviour ?? null,
  });
  private readonly resources = [this.yearList, this.typeList, ...this.choices.resources];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  protected readonly online = inject(NetworkStatus).online;
  protected readonly sending = new PanelState<never>();
  protected readonly leaving = new LeaveQuestion();
  private readonly dirty = computed(() => !this.finished() && this.type() !== null);

  /** Tout ce qui est déjà choisi, à relire avant de créer. */
  protected readonly summary = computed(() => {
    const who = this.who();
    const site = this.choices.sites()?.find((one) => one.id === who?.siteId);
    const lines = (this.choices.modules() ?? []).flatMap((one) =>
      one.units.flatMap((unit) => unit.modules),
    );
    const line = lines.find((one) => one.lineId === who?.programmeLineId);
    const groups = (this.choices.groups() ?? [])
      .flatMap((one) => one.groups)
      .filter((one) => who?.groupIds.includes(one.id));
    return [
      { key: 'teaching.fields.type', text: this.type()?.name },
      { key: 'structure.fields.year', text: this.year()?.name },
      {
        key: 'teaching.fields.classes',
        text: this.choices
          .chosenClasses()
          .map((one) => one.className)
          .join(', '),
      },
      { key: 'teaching.fields.site', text: site?.name },
      { key: 'teaching.fields.module', text: line && this.titles.transform(line) },
      { key: 'teaching.fields.groups', text: groups.map((one) => one.name).join(', ') },
      {
        key: 'teaching.fields.companies',
        text: who?.companyIds.length
          ? this.choices
              .chosenCompanies()
              .map((one) => one.name)
              .join(', ')
          : '',
      },
    ].filter((one) => !!one.text);
  });

  canLeave(): boolean | Promise<boolean> {
    if (this.sending.saving()) {
      return false;
    }
    return this.dirty() ? this.leaving.ask() : true;
  }

  protected warnBeforeReload(event: Event): void {
    if (this.dirty()) {
      event.preventDefault();
    }
  }

  protected goTo(step: number): void {
    this.sending.edited();
    this.step.set(step);
  }

  /** Les classes sont celles d'une année : en changer les oublie. */
  protected chooseYear(event: Event): void {
    if (event.target instanceof HTMLSelectElement) {
      this.chosenYearId.set(Number(event.target.value));
      this.choices.start([], this.choices.chosenCompanies());
    }
  }

  protected save(values: ActivityValues): void {
    if (this.step() === WHO_STEP) {
      this.who.set(values);
      this.goTo(NAME_STEP);
      return;
    }
    void this.sending.run(this.api.create(values), (activity) => {
      this.finished.set(true);
      this.confirmation.show('teaching.done.activityCreated', { name: activity.name });
      // La page de l'activité vide propose tout de suite de planifier des séances.
      void this.router.navigate(['/activities', activity.id]);
    });
  }

  protected reload(): void {
    reloadAll(this.resources);
  }
}
