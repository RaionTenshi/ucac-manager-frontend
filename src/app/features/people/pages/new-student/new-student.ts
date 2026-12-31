import { Component, computed, inject, linkedSignal } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Confirmation } from '@core/feedback/services/confirmation';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FocusOnShow } from '@shared/directives/focus-on-show';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { StepTrail } from '@shared/ui/molecules/step-trail/step-trail';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { DuplicateNotice } from '../../components/organisms/duplicate-notice/duplicate-notice';
import { EnrolmentForm } from '../../components/organisms/enrolment-form/enrolment-form';
import { IdentityForm } from '../../components/organisms/identity-form/identity-form';
import { PersonPicker } from '../../components/organisms/person-picker/person-picker';
import { EnrolmentValues } from '../../models/student';
import { Arrival, DETAILS_STEP, PERSON_STEP, REVIEW_STEP } from '../../services/arrival';
import { enrolmentYears, promotionChoices } from '@core/enrolment/services/enrolment-choices';
import { PersonApi } from '../../services/person-api';
import { StudentApi } from '../../services/student-api';

/** P3 : créer un étudiant et l'inscrire en même temps (USR-04). */
@Component({
  selector: 'app-new-student',
  imports: [
    Breadcrumb,
    Button,
    ConfirmDialog,
    ContentPage,
    DuplicateNotice,
    EmptyState,
    EnrolmentForm,
    ErrorState,
    FocusOnShow,
    Icon,
    IdentityForm,
    InitialsAvatar,
    PersonPicker,
    RuleNotice,
    Skeleton,
    StepTrail,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './new-student.html',
  host: { '(window:beforeunload)': 'arrival.warnBeforeReload($event)' },
})
export class NewStudent {
  private readonly personApi = inject(PersonApi);
  private readonly studentApi = inject(StudentApi);
  private readonly structure = inject(SchoolStructure);
  private readonly names = inject(FullNamePipe);
  private readonly transloco = inject(TranslocoService);
  private readonly confirmation = inject(Confirmation);
  private readonly router = inject(Router);
  private readonly online = inject(NetworkStatus).online;

  protected readonly personStep = PERSON_STEP;
  protected readonly detailsStep = DETAILS_STEP;
  protected readonly reviewStep = REVIEW_STEP;
  protected readonly arrival = new Arrival<EnrolmentValues>(this.personApi);

  protected readonly nationalityList = this.personApi.nationalities(() => true);
  protected readonly nationalityFailure = computed(() =>
    firstFailureOf(this.nationalityList.resources),
  );

  private readonly yearList = this.structure.yearsResource();
  private readonly departmentList = this.structure.departmentsResource();
  private readonly siteList = this.structure.sitesResource();
  private readonly years = computed(() => enrolmentYears(valueOf(this.yearList) ?? []));
  protected readonly yearId = linkedSignal(() => this.years()[0]?.id);
  protected readonly departmentId = linkedSignal(() => valueOf(this.departmentList)?.items[0]?.id);
  private readonly promotionList = this.structure.promotionsResource(this.departmentId);
  private readonly classList = this.structure.classesResource(this.departmentId);
  private readonly placementList = this.structure.yearPlacementsResource(this.yearId);

  protected readonly promotions = computed(() => {
    const promotions = valueOf(this.promotionList);
    const classes = valueOf(this.classList);
    const placements = valueOf(this.placementList);
    return promotions && classes && placements
      ? promotionChoices(promotions.items, classes.items, placements)
      : null;
  });
  protected readonly structureView = computed(() => {
    const years = valueOf(this.yearList) && this.years();
    const departments = valueOf(this.departmentList)?.items;
    const sites = valueOf(this.siteList)?.items;
    return years && departments && sites
      ? { years, departments, sites, departmentId: this.departmentId() ?? 0 }
      : null;
  });
  private readonly structureResources = [
    this.yearList,
    this.departmentList,
    this.siteList,
    this.promotionList,
    this.classList,
    this.placementList,
  ];
  protected readonly structureFailure = computed(() => firstFailureOf(this.structureResources));

  protected readonly personName = computed(() => {
    const name = this.arrival.choice.name();
    return name ? this.names.transform(name) : '';
  });
  /** Le résumé montre des noms, pas des numéros. */
  protected readonly review = computed(() => {
    const details = this.arrival.details();
    return (
      details && {
        year: this.years().find((one) => one.id === details.academicYearId)?.name,
        promotion: this.promotions()?.find((one) => one.id === details.promotionId)?.label,
        site: this.structureView()?.sites.find((one) => one.id === details.siteId)?.name,
      }
    );
  });
  protected readonly offlineReason = computed(() =>
    this.online()
      ? null
      : this.transloco.translate<string>('offline.action', {}, this.transloco.activeLang()),
  );

  canLeave(): boolean | Promise<boolean> {
    return this.arrival.canLeave();
  }

  protected send(confirmDuplicate: boolean): void {
    this.arrival.send(
      (person, enrolment) => this.studentApi.create({ ...enrolment, ...person }, confirmDuplicate),
      (student) => {
        this.confirmation.show('people.done.studentCreated', { name: this.personName() });
        void this.router.navigate(['/people', student.personId]);
      },
    );
  }

  protected reloadStructure(): void {
    reloadAll(this.structureResources);
  }
}
