import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { LeaveQuestion } from '@core/forms/services/leave-question';
import { PanelState } from '@core/forms/services/panel-state';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FileDrop } from '@shared/ui/molecules/file-drop/file-drop';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { ImportErrorSheet } from '../../components/organisms/import-error-sheet/import-error-sheet';
import { IMPORT_COLUMNS } from '../../models/import-column';
import { IMPORT_COLUMN_KEYS } from '../../models/text-keys';
import { enrolmentYears } from '@core/enrolment/services/enrolment-choices';
import { faultySheetOf, FileProblem, fileProblemOf } from '../../services/import-sheet';
import { StudentApi } from '../../services/student-api';

const PROBLEM_KEYS: Readonly<Record<FileProblem, string>> = {
  type: 'people.import.wrongType',
  size: 'people.import.tooHeavy',
  empty: 'people.import.empty',
};

/** Les modèles vides, un par langue. Leurs colonnes sont celles que le backend accepte. */
const FRENCH_MODEL = 'models/etudiants-modele.xlsx';
const ENGLISH_MODEL = 'models/students-template.xlsx';

/** P5 : créer beaucoup d'étudiants avec un fichier Excel. Tout, ou rien (USR-13). */
@Component({
  selector: 'app-student-import',
  imports: [
    Breadcrumb,
    Button,
    ButtonLink,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FileDrop,
    FormField,
    Icon,
    ImportErrorSheet,
    LocalNumberPipe,
    RouterLink,
    RuleNotice,
    SelectInput,
    Skeleton,
    TextLink,
    TranslocoPipe,
  ],
  templateUrl: './student-import.html',
  host: { '(window:beforeunload)': 'warnBeforeReload($event)' },
})
export class StudentImport {
  private readonly api = inject(StudentApi);
  private readonly transloco = inject(TranslocoService);
  private readonly online = inject(NetworkStatus).online;
  private readonly yearList = inject(SchoolStructure).yearsResource();

  protected readonly years = computed(() => {
    const years = valueOf(this.yearList);
    return years && enrolmentYears(years);
  });
  protected readonly yearsFailure = computed(() => firstFailureOf([this.yearList]));
  protected readonly yearId = linkedSignal(() => this.years()?.[0]?.id);

  protected readonly file = signal<File | null>(null);
  protected readonly fileProblem = signal<FileProblem | null>(null);
  protected readonly created = signal<number | null>(null);
  protected readonly sending = new PanelState<never>();
  protected readonly leaving = new LeaveQuestion();

  /** Les erreurs ligne par ligne, si le refus en donne. */
  protected readonly sheet = computed(() => {
    const sheet = faultySheetOf(this.sending.failure()?.details ?? []);
    return sheet.errorCount > 0 ? sheet : null;
  });
  /**
   * Sans réponse du serveur, on ne sait pas si les étudiants existent. L'app ne renvoie jamais le
   * fichier toute seule : elle dit de vérifier dans l'annuaire.
   */
  protected readonly outcomeUnknown = computed(() => this.sending.failure()?.code === null);
  protected readonly modelLink = computed(() =>
    this.transloco.activeLang() === 'fr' ? FRENCH_MODEL : ENGLISH_MODEL,
  );
  protected readonly offlineReason = computed(() =>
    this.online()
      ? null
      : this.transloco.translate<string>('offline.action', {}, this.transloco.activeLang()),
  );

  protected readonly problemKeys = PROBLEM_KEYS;
  protected readonly columnKeys = IMPORT_COLUMNS.map((column) => IMPORT_COLUMN_KEYS[column]);

  canLeave(): boolean | Promise<boolean> {
    return this.file() === null || this.leaving.ask();
  }

  protected chooseFile(file: File): void {
    const problem = fileProblemOf(file);
    this.sending.edited();
    this.fileProblem.set(problem);
    this.file.set(problem === null ? file : null);
  }

  protected send(): void {
    const file = this.file();
    const yearId = this.yearId();
    if (!file || yearId === undefined) {
      return;
    }
    void this.sending.run(this.api.importFile(file, yearId), (created) => {
      this.file.set(null);
      this.created.set(created);
    });
  }

  protected startAgain(): void {
    this.created.set(null);
  }

  protected reloadYears(): void {
    this.yearList.reload();
  }

  protected warnBeforeReload(event: Event): void {
    if (this.sending.saving()) {
      event.preventDefault();
    }
  }
}
