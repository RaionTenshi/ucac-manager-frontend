import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { LIST_SIZE } from '@core/http/services/list-params';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { GapCard } from '../../components/molecules/gap-card/gap-card';
import { DatesForm } from '../../components/organisms/dates-form/dates-form';
import { MatriculeForm } from '../../components/organisms/matricule-form/matricule-form';
import { TermsForm } from '../../components/organisms/terms-form/terms-form';
import { Contract, ContractDates, TermsValues } from '../../models/contract';
import { CONTRACT_GAPS, Gap, IncompleteRecord, STUDENT_GAPS } from '../../models/incomplete-record';
import { GAP_KEYS } from '../../models/text-keys';
import { CompletionApi } from '../../services/completion-api';
import { ContractApi } from '../../services/contract-api';
import { StudentApi } from '../../services/student-api';

/** P6 : les valeurs qui manquent dans les anciennes données, à compléter une par une (MIG-02). */
@Component({
  selector: 'app-records-to-complete',
  imports: [
    Breadcrumb,
    Button,
    ContentPage,
    DatesForm,
    EmptyState,
    ErrorState,
    FormPanel,
    FullNamePipe,
    GapCard,
    Icon,
    LocalNumberPipe,
    MatriculeForm,
    Pagination,
    RouterLink,
    Skeleton,
    TermsForm,
    TextLink,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './records-to-complete.html',
})
export class RecordsToComplete {
  private readonly api = inject(CompletionApi);
  private readonly studentApi = inject(StudentApi);
  private readonly contractApi = inject(ContractApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly names = inject(FullNamePipe);
  private readonly online = inject(NetworkStatus).online;

  protected readonly canUpdateStudents = computed(() =>
    this.account.has(PERMISSIONS.updateStudents),
  );
  protected readonly canUpdateStaff = computed(() => this.account.can(PERMISSIONS.updateStaff, {}));

  /** Un compteur par valeur, selon les droits. Les droits sont connus avant d'ouvrir la page. */
  private readonly counters = [
    ...(this.account.has(PERMISSIONS.viewStudents) ? STUDENT_GAPS : []),
    ...(this.account.can(PERMISSIONS.viewStaff, {}) ? CONTRACT_GAPS : []),
  ].map((gap) => ({
    gap,
    page: this.api.incompleteResource(() => ({ missing: gap, page: 0, size: 1 })),
  }));
  protected readonly countsFailure = computed(() =>
    firstFailureOf(this.counters.map((one) => one.page)),
  );
  protected readonly counts = computed(() => {
    const counts = this.counters.flatMap(({ gap, page }) => {
      const count = valueOf(page)?.total;
      return count === undefined ? [] : [{ gap, count }];
    });
    return counts.length === this.counters.length ? counts : null;
  });
  protected readonly allComplete = computed(
    () => this.counts()?.every((one) => one.count === 0) ?? false,
  );

  private readonly chosen = signal<Gap | null>(null);
  /** Sans choix, on commence par ce qui manque encore. */
  protected readonly selected = linkedSignal<Gap | null>(
    () => this.chosen() ?? this.counts()?.find((one) => one.count > 0)?.gap ?? null,
  );
  protected readonly page = linkedSignal({ source: this.selected, computation: () => 0 });
  protected readonly list = this.api.incompleteResource(() => {
    const missing = this.selected();
    return missing === null ? undefined : { missing, page: this.page() };
  });
  protected readonly records = computed(() => valueOf(this.list));
  protected readonly listFailure = computed(() => firstFailureOf([this.list]));
  protected readonly pageCount = computed(() =>
    Math.ceil((this.records()?.total ?? 0) / LIST_SIZE),
  );

  /** Le dossier qu'on complète : dans sa ligne pour un matricule, dans un panneau pour un contrat. */
  protected readonly panel = new PanelState<IncompleteRecord>();
  private readonly contractList = this.contractApi.contractsResource(() => {
    const open = this.panel.current();
    return open?.contractId ? open.personId : undefined;
  });
  protected readonly contract = computed(
    () =>
      valueOf(this.contractList)?.find((one) => one.id === this.panel.current()?.contractId) ??
      null,
  );
  protected readonly completesDates = computed(
    () => this.selected() === 'START_DATE' || this.selected() === 'END_DATE',
  );
  private readonly categoryList = this.contractApi.categoriesResource(
    () => !!this.panel.current()?.contractId && !this.completesDates(),
  );
  protected readonly categories = computed(() => valueOf(this.categoryList));
  protected readonly contractFailure = computed(() =>
    firstFailureOf([this.contractList, this.categoryList]),
  );

  protected readonly gapKeys = GAP_KEYS;
  protected readonly offlineReason = computed(() =>
    this.online()
      ? null
      : this.transloco.translate<string>('offline.action', {}, this.transloco.activeLang()),
  );

  canLeave(): boolean {
    // Un matricule se tape dans la liste : aucun panneau à fermer.
    return !this.panel.current()?.contractId || this.panel.canLeave();
  }

  protected show(gap: Gap): void {
    this.chosen.set(gap);
  }

  protected isSaving(record: IncompleteRecord): boolean {
    return this.panel.saving() && this.panel.current()?.personId === record.personId;
  }

  protected matriculeRefusal(record: IncompleteRecord): string | null {
    const failure = this.panel.failure();
    return failure && this.panel.current()?.personId === record.personId
      ? (failure.message ??
          this.transloco.translate(failure.fallbackKey, {}, this.transloco.activeLang()))
      : null;
  }

  protected saveMatricule(record: IncompleteRecord, matricule: string): void {
    if (this.panel.saving()) {
      return;
    }
    this.panel.open(record);
    void this.panel.run(this.studentApi.setMatricule(record.personId, matricule), () =>
      this.finish(record),
    );
  }

  protected openContract(record: IncompleteRecord): void {
    this.panel.open(record);
  }

  protected saveDates(contract: Contract, values: ContractDates): void {
    this.save(this.contractApi.completeDates(contract.id, values));
  }

  protected saveTerms(contract: Contract, values: TermsValues): void {
    this.save(this.contractApi.updateTerms(contract.id, values));
  }

  protected reloadCounts(): void {
    reloadAll(this.counters.map((one) => one.page));
  }

  protected reloadContract(): void {
    reloadAll([this.contractList, this.categoryList]);
  }

  private save(action: ReturnType<ContractApi['updateTerms']>): void {
    const record = this.panel.current();
    if (record) {
      void this.panel.run(action, () => this.finish(record));
    }
  }

  /** La ligne disparaît quand le serveur l'a confirmé : on relit la liste et les nombres. */
  private finish(record: IncompleteRecord): void {
    this.confirmation.show('people.done.saved', { name: this.names.transform(record) });
    if (this.records()?.items.length === 1 && this.page() > 0) {
      this.page.update((page) => page - 1);
    } else {
      this.list.reload();
    }
    this.reloadCounts();
  }
}
