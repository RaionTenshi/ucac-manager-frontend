import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { ACCOUNT_STATE_LOOKS } from '@core/accounts/models/account-state-looks';
import { PersonAccount } from '@core/accounts/services/person-account';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { calendarDayOf } from '@core/calendar/services/calendar-day';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { studentTargetOf, withoutReasons } from '@core/progressions/services/path-reading';
import { StudentPath } from '@core/progressions/services/student-path';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { StatusChip } from '@shared/ui/atoms/status-chip/status-chip';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { ReadinessItem } from '@shared/ui/molecules/readiness-checklist/readiness-item';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { Span } from '@shared/ui/organisms/span-timeline/place-spans';
import { SpanTimeline } from '@shared/ui/organisms/span-timeline/span-timeline';
import { StoryEvent } from '@shared/ui/organisms/story-timeline/story-event';
import { StoryTimeline } from '@shared/ui/organisms/story-timeline/story-timeline';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { ContractCard } from '../../components/molecules/contract-card/contract-card';
import { ContractForm } from '../../components/organisms/contract-form/contract-form';
import { DatesForm } from '../../components/organisms/dates-form/dates-form';
import { DuplicateNotice } from '../../components/organisms/duplicate-notice/duplicate-notice';
import { EndParentForm } from '../../components/organisms/end-parent-form/end-parent-form';
import { ExpertiseForm } from '../../components/organisms/expertise-form/expertise-form';
import { FamilyView } from '../../components/organisms/family-view/family-view';
import { IdentityForm } from '../../components/organisms/identity-form/identity-form';
import { ParentForm } from '../../components/organisms/parent-form/parent-form';
import { PersonPicker } from '../../components/organisms/person-picker/person-picker';
import { QualificationForm } from '../../components/organisms/qualification-form/qualification-form';
import { RecordHeader } from '../../components/organisms/record-header/record-header';
import { TerminationForm } from '../../components/organisms/termination-form/termination-form';
import { TermsForm } from '../../components/organisms/terms-form/terms-form';
import {
  Contract,
  ContractDates,
  ContractValues,
  TerminationValues,
  TermsValues,
} from '../../models/contract';
import { ExpertiseValues } from '../../models/expertise';
import { FamilyLink, ParentKind, ParentLinkValues } from '../../models/family';
import { Person, PersonValues } from '../../models/person';
import { ContractApi, TerminationCheck } from '../../services/contract-api';
import { CONTRACT_TYPE_KEYS } from '../../models/text-keys';
import {
  ContractDraft,
  latestFirst,
  renewalOf,
  terminationObstacleOf,
} from '../../services/contract-rules';
import { DuplicateCheck } from '../../services/duplicate-check';
import { FamilyApi } from '../../services/family-api';
import { availableKinds, replacementsFor } from '../../services/family-rules';
import { lifeStoryOf } from '../../services/life-story';
import { PersonApi } from '../../services/person-api';
import { PersonChoice } from '../../services/person-choice';
import { SkillApi } from '../../services/skill-api';
import { StoryText } from '../../services/story-text';
import { StudentApi } from '../../services/student-api';

type RecordPanel =
  | { readonly kind: 'identity' | 'addParent' | 'qualifications' | 'expertise' }
  | { readonly kind: 'contract'; readonly initial: ContractDraft | null }
  | { readonly kind: 'terms' | 'dates' | 'terminate'; readonly contract: Contract }
  | { readonly kind: 'correctParent' | 'endParent'; readonly link: FamilyLink };

const PANEL_KEYS: Readonly<Record<RecordPanel['kind'], string>> = {
  identity: 'people.record.editIdentity',
  addParent: 'people.family.add',
  qualifications: 'people.skills.qualifications',
  expertise: 'people.skills.expertise',
  contract: 'people.contract.new',
  terms: 'people.contract.editTerms',
  dates: 'people.contract.completeDates',
  terminate: 'people.contract.terminate',
  correctParent: 'people.family.correct',
  endParent: 'people.family.end',
};

/** P2 : qui est cette personne, et quelle est son histoire à l'école. */
@Component({
  selector: 'app-person-record',
  imports: [
    Breadcrumb,
    Button,
    ConfirmDialog,
    ContentPage,
    ContractCard,
    ContractForm,
    DatesForm,
    DuplicateNotice,
    EmptyState,
    EndParentForm,
    ErrorState,
    ExpertiseForm,
    FamilyView,
    FormPanel,
    FullNamePipe,
    Icon,
    IdentityForm,
    LocalDatePipe,
    NgTemplateOutlet,
    ParentForm,
    PersonPicker,
    QualificationForm,
    RecordHeader,
    RouterLink,
    Skeleton,
    SpanTimeline,
    StatusChip,
    StoryTimeline,
    TerminationForm,
    TermsForm,
    TextLink,
    TranslocoPipe,
  ],
  // La page écrit aussi des dates et des noms dans des phrases : elle se sert des mêmes pipes.
  providers: [FullNamePipe, LocalDatePipe, StoryText],
  templateUrl: './person-record.html',
})
export class PersonRecord {
  private readonly api = inject(PersonApi);
  private readonly studentApi = inject(StudentApi);
  private readonly contractApi = inject(ContractApi);
  private readonly familyApi = inject(FamilyApi);
  private readonly skillApi = inject(SkillApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly storyText = inject(StoryText);
  private readonly names = inject(FullNamePipe);
  private readonly dates = inject(LocalDatePipe);

  readonly personId = input.required({ transform: numberAttribute });

  protected readonly today = calendarDayOf(new Date());
  private readonly isSelf = computed(() => this.account.user()?.personId === this.personId());
  private readonly viewsStudents = computed(() => this.account.has(PERMISSIONS.viewStudents));
  private readonly viewsStaff = computed(() => this.account.can(PERMISSIONS.viewStaff, {}));
  protected readonly canViewDirectory = computed(
    () => this.viewsStudents() || this.account.has(PERMISSIONS.viewStaff),
  );

  private readonly personRecord = this.api.personResource(this.personId);
  protected readonly person = computed(() => valueOf(this.personRecord));
  protected readonly failure = computed(() => firstFailureOf([this.personRecord]));
  protected readonly personName = computed(() => {
    const person = this.person();
    return person ? this.names.transform(person) : '';
  });
  private readonly isStudent = computed(() => this.is('STUDENT'));
  protected readonly isStaff = computed(() => this.is('STAFF'));

  /** Chaque lecture n'est demandée que si elle a un sens, et si l'utilisateur y a droit. */
  private readonly studentRecord = this.studentApi.studentResource(() =>
    this.idIf(this.isStudent() && (this.viewsStudents() || this.isSelf())),
  );
  private readonly progressionList = inject(StudentPath).pathResource(() =>
    this.idIf(
      this.isStudent() && (this.account.has(PERMISSIONS.viewProgressions) || this.isSelf()),
    ),
  );
  protected readonly contractList = this.contractApi.contractsResource(() =>
    this.idIf(this.viewsStaff()),
  );
  protected readonly showsParents = computed(() => this.isStudent() && this.viewsStudents());
  protected readonly parentList = this.familyApi.parentsResource(() =>
    this.idIf(this.showsParents()),
  );
  protected readonly showsChildren = computed(() => this.is('PARENT') && this.viewsStudents());
  protected readonly childList = this.familyApi.childrenResource(() =>
    this.idIf(this.showsChildren()),
  );

  private readonly canViewAccounts = computed(() =>
    [PERMISSIONS.inviteUsers, PERMISSIONS.viewAccounts, PERMISSIONS.assignRoles].some((one) =>
      this.account.can(one, {}),
    ),
  );
  private readonly personAccount = inject(PersonAccount).accountResource(() =>
    this.idIf(this.canViewAccounts()),
  );
  /** L'état du compte. Quelqu'un sans compte est « non invité », comme dans la liste des comptes. */
  protected readonly accountStatus = computed(() => {
    const found = valueOf(this.personAccount);
    const account = found?.items[0];
    return found && { id: account?.id, look: ACCOUNT_STATE_LOOKS[account?.state ?? 'NOT_INVITED'] };
  });

  protected readonly matricule = computed(() => valueOf(this.studentRecord)?.matricule ?? null);
  private readonly progressions = computed(() => {
    const path = valueOf(this.progressionList) ?? [];
    const seesReasons = this.account.can(PERMISSIONS.viewProgressions, studentTargetOf(path));
    return seesReasons ? path : withoutReasons(path);
  });
  /** Le parcours complet a sa page, dans le module « Années ». */
  protected readonly hasPath = computed(() => this.progressions().length > 0);
  protected readonly canOpenTimetable = computed(
    () =>
      this.isStudent() &&
      (this.isSelf() || this.account.can(PERMISSIONS.viewTimetables, this.target())),
  );
  protected readonly canOpenPresence = computed(
    () =>
      this.isStudent() &&
      (this.isSelf() || this.account.can(PERMISSIONS.viewPresence, this.target())),
  );
  /** Ses propres heures ont leur page. Celles des autres demandent un droit. */
  protected readonly hoursLink = computed(() => {
    if (!this.isStaff()) {
      return null;
    }
    if (this.isSelf()) {
      return { path: '/hours/me', query: {} };
    }
    return this.account.has(PERMISSIONS.viewHours)
      ? { path: '/hours', query: { person: this.personId() } }
      : null;
  });
  protected readonly contracts = computed(() => {
    const contracts = valueOf(this.contractList);
    return contracts && latestFirst(contracts);
  });
  protected readonly parents = computed(() => valueOf(this.parentList));
  protected readonly children = computed(() => valueOf(this.childList));

  protected readonly showsSkills = computed(
    () => this.viewsStaff() && (this.isStaff() || !!this.contracts()?.length),
  );
  private readonly qualificationList = this.skillApi.personQualificationsResource(() =>
    this.idIf(this.showsSkills()),
  );
  private readonly expertiseOfPerson = this.skillApi.personExpertiseResource(() =>
    this.idIf(this.showsSkills()),
  );
  protected readonly skills = computed(() => {
    const qualifications = valueOf(this.qualificationList);
    const expertise = valueOf(this.expertiseOfPerson);
    return qualifications && expertise ? { qualifications, expertise } : null;
  });

  protected readonly contractsFailure = computed(() => firstFailureOf([this.contractList]));
  protected readonly parentsFailure = computed(() => firstFailureOf([this.parentList]));
  protected readonly childrenFailure = computed(() => firstFailureOf([this.childList]));
  protected readonly skillsFailure = computed(() =>
    firstFailureOf([this.qualificationList, this.expertiseOfPerson]),
  );
  protected readonly storyFailure = computed(() =>
    firstFailureOf([this.progressionList, this.contractList]),
  );

  private readonly target = computed(() => studentTargetOf(this.progressions()));
  protected readonly canUpdateStudent = computed(
    () => this.isStudent() && this.account.can(PERMISSIONS.updateStudents, this.target()),
  );
  protected readonly canUpdateContract = computed(() =>
    this.account.can(PERMISSIONS.updateStaff, {}),
  );
  protected readonly canCreateContract = computed(() =>
    this.account.can(PERMISSIONS.createStaff, {}),
  );
  protected readonly canManageExpertise = computed(() =>
    this.account.can(PERMISSIONS.manageExpertise, {}),
  );
  protected readonly canEditIdentity = computed(
    () =>
      this.canUpdateStudent() ||
      this.canUpdateContract() ||
      this.account.can(PERMISSIONS.updateStudents, {}),
  );
  /** Aussi pour un ancien étudiant sans contrat : c'est ici qu'il devient vacataire (USR-01). */
  protected readonly showsContracts = computed(
    () =>
      this.viewsStaff() &&
      (this.isStaff() || !!this.contracts()?.length || this.canCreateContract()),
  );

  protected readonly story = computed<readonly StoryEvent[] | null>(() => {
    // Au premier chargement, on attend les deux lectures : la moitié d'une histoire serait fausse.
    const isIncomplete = [this.progressionList, this.contractList].some(
      (one) => one.status() === 'loading',
    );
    return isIncomplete
      ? null
      : lifeStoryOf(this.progressions(), this.contracts() ?? [], this.today).map((event) =>
          this.storyText.write(event),
        );
  });
  protected readonly spans = computed<readonly Span[]>(() =>
    (this.contracts() ?? []).map((contract) => ({
      id: contract.id,
      label: this.text(CONTRACT_TYPE_KEYS[contract.type]),
      start: contract.startDate,
      end: contract.endDate,
    })),
  );

  protected readonly panel = new PanelState<RecordPanel>();
  private readonly online = inject(NetworkStatus).online;
  protected readonly offlineReason = computed(() =>
    this.online() ? null : this.text('offline.action'),
  );

  /** Les listes de choix ne sont lues qu'à l'ouverture d'un panneau qui s'en sert. */
  protected readonly nationalityList = this.api.nationalities(
    () => this.viewsStudents() || this.viewsStaff(),
  );
  protected readonly nationalityNames = computed(() =>
    (this.nationalityList.items() ?? [])
      .filter((one) => this.person()?.nationalityIds.includes(one.id))
      .map((one) => one.label)
      .join(', '),
  );
  private readonly categoryList = this.contractApi.categoriesResource(() =>
    this.isOpen('contract', 'terms'),
  );
  protected readonly categories = computed(() => valueOf(this.categoryList));
  private readonly qualificationChoices = this.skillApi.qualificationsResource(() =>
    this.isOpen('qualifications'),
  );
  protected readonly qualificationOptions = computed(() => valueOf(this.qualificationChoices));
  protected readonly expertiseList = this.skillApi.expertiseAreas(() => this.isOpen('expertise'));
  protected readonly optionsFailure = computed(() =>
    firstFailureOf([this.qualificationChoices, ...this.expertiseList.resources]),
  );
  protected readonly contractFormFailure = computed(
    () => this.panel.failure() ?? firstFailureOf([this.categoryList]),
  );

  /** La fin de contrat : le jour choisi, les séances qui restent après, puis la confirmation. */
  private readonly check = signal<TerminationCheck | undefined>(undefined);
  protected readonly blockingList = this.contractApi.blockingSessionsResource(this.check);
  protected readonly termination = signal<TerminationValues | null>(null);
  protected readonly blockingItems = computed<readonly ReadinessItem[] | null>(
    () =>
      valueOf(this.blockingList)?.map((session) => ({
        id: session.id,
        label: session.activityName,
        detail: this.text('people.termination.session', {
          day: this.dates.transform(session.day),
          start: schoolClockOf(session.start).time,
          end: schoolClockOf(session.end).time,
        }),
        ready: false,
        link: { label: this.text('timetable.openSession'), path: ['/sessions', session.id] },
      })) ?? null,
  );
  protected readonly terminationFailure = computed(
    () => this.panel.failure() ?? firstFailureOf([this.blockingList]),
  );

  protected readonly parentChoice = new PersonChoice(this.api);
  protected readonly parentValues = signal<ParentLinkValues | null>(null);
  protected readonly duplicates = new DuplicateCheck(this.api);
  protected readonly isDuplicate = computed(() => DuplicateCheck.concerns(this.panel.failure()));
  protected readonly parentName = computed(() => {
    const name = this.parentChoice.name();
    return name ? this.names.transform(name) : '';
  });
  protected readonly hasActiveParent = computed(
    () => this.parents()?.some((one) => one.active) ?? false,
  );
  protected readonly freeKinds = computed(() => availableKinds(this.parents() ?? []));

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected panelHeading(open: RecordPanel): string {
    return this.text(PANEL_KEYS[open.kind]);
  }

  protected renew(contract: Contract): void {
    this.panel.open({ kind: 'contract', initial: renewalOf(contract) });
  }

  /** Sans date de début, le serveur refuserait : on la demande d'abord. */
  protected startTermination(contract: Contract): void {
    this.check.set(undefined);
    this.termination.set(null);
    const kind = terminationObstacleOf(contract) === 'startMissing' ? 'dates' : 'terminate';
    this.panel.open({ kind, contract });
  }

  protected checkSessions(contract: Contract, endDate: string | null): void {
    this.check.set(endDate === null ? undefined : { contractId: contract.id, endDate });
  }

  protected cancelTermination(): void {
    if (!this.panel.saving()) {
      this.termination.set(null);
    }
  }

  protected terminate(values: TerminationValues): void {
    const open = this.panel.current();
    if (open?.kind !== 'terminate') {
      return;
    }
    void this.panel.run(
      this.contractApi.terminate(open.contract.id, values),
      () => {
        this.termination.set(null);
        this.contractsChanged('people.done.terminated');
      },
      () => {
        // Le refus se lit dans le panneau. Une séance a pu être ajoutée entre-temps.
        this.termination.set(null);
        this.blockingList.reload();
      },
    );
  }

  protected saveIdentity(values: PersonValues): void {
    void this.panel.run(this.api.update(this.personId(), values), () => {
      this.confirmation.show('people.done.saved', {
        name: `${values.firstName} ${values.lastName}`,
      });
      this.personRecord.reload();
      this.studentRecord.reload();
      if (this.isSelf()) {
        this.account.reload();
      }
    });
  }

  protected createContract(values: ContractValues): void {
    void this.panel.run(this.contractApi.createContract(this.personId(), values), () => {
      this.contractsChanged('people.done.contractCreated');
      this.personRecord.reload();
    });
  }

  protected saveTerms(contract: Contract, values: TermsValues): void {
    void this.panel.run(this.contractApi.updateTerms(contract.id, values), () =>
      this.contractsChanged('people.done.contractSaved'),
    );
  }

  protected saveDates(contract: Contract, values: ContractDates): void {
    void this.panel.run(this.contractApi.completeDates(contract.id, values), () =>
      this.contractsChanged('people.done.contractSaved'),
    );
  }

  protected startParent(): void {
    this.parentChoice.reset();
    this.parentValues.set(null);
    this.duplicates.clear();
    this.panel.open({ kind: 'addParent' });
  }

  protected saveNewParent(values: ParentLinkValues): void {
    this.parentValues.set(values);
    this.linkParent(false);
  }

  /** C'était bien la même personne : on la relie au lieu d'en créer une deuxième. */
  protected linkExisting(person: Person): void {
    this.parentChoice.choose(person);
    this.linkParent(false);
  }

  protected linkParent(confirmDuplicate: boolean): void {
    const reference = this.parentChoice.reference();
    const values = this.parentValues();
    if (!reference || !values) {
      return;
    }
    void this.panel.run(
      this.familyApi.addParent(this.personId(), { ...values, ...reference }, confirmDuplicate),
      () => this.parentsChanged('people.done.parentAdded', this.parentName()),
      (failure: ApiFailure) => {
        if (DuplicateCheck.concerns(failure)) {
          void this.duplicates.examine(failure);
        }
      },
    );
  }

  protected kindsFor(link: FamilyLink): readonly ParentKind[] {
    return availableKinds(this.parents() ?? [], link.personId);
  }

  protected replacementsOf(link: FamilyLink): readonly FamilyLink[] {
    return replacementsFor(link, this.parents() ?? []);
  }

  protected correctParent(link: FamilyLink, values: ParentLinkValues): void {
    void this.panel.run(this.familyApi.changeParent(this.personId(), link.personId, values), () =>
      this.parentsChanged('people.done.saved', this.names.transform(link)),
    );
  }

  protected endParent(link: FamilyLink, newMainContactId: number | null): void {
    void this.panel.run(
      this.familyApi.endLink(this.personId(), link.personId, newMainContactId),
      () => this.parentsChanged('people.done.parentEnded', this.names.transform(link)),
    );
  }

  protected saveQualifications(ids: readonly number[]): void {
    void this.panel.run(this.skillApi.saveQualifications(this.personId(), ids), () =>
      this.skillsChanged(),
    );
  }

  protected saveExpertise(areas: readonly ExpertiseValues[]): void {
    void this.panel.run(this.skillApi.saveExpertise(this.personId(), areas), () =>
      this.skillsChanged(),
    );
  }

  protected reload(): void {
    reloadAll([this.personRecord, this.studentRecord, this.progressionList, this.contractList]);
  }

  protected reloadSkills(): void {
    reloadAll([this.qualificationList, this.expertiseOfPerson]);
  }

  protected reloadOptions(): void {
    reloadAll([this.qualificationChoices, ...this.expertiseList.resources]);
  }

  private contractsChanged(key: string): void {
    this.confirmation.show(key, { name: this.personName() });
    this.contractList.reload();
  }

  private parentsChanged(key: string, name: string): void {
    this.confirmation.show(key, { name });
    this.parentList.reload();
  }

  private skillsChanged(): void {
    this.confirmation.show('people.done.saved', { name: this.personName() });
    this.reloadSkills();
  }

  private is(situation: Person['situations'][number]): boolean {
    return this.person()?.situations.includes(situation) ?? false;
  }

  private idIf(needed: boolean): number | undefined {
    return needed ? this.personId() : undefined;
  }

  private isOpen(...kinds: readonly RecordPanel['kind'][]): boolean {
    const open = this.panel.current();
    return open !== null && kinds.includes(open.kind);
  }

  private text(key: string, params: Record<string, string> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
