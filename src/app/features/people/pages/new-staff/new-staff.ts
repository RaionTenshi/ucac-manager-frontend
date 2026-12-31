import { Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Confirmation } from '@core/feedback/services/confirmation';
import { firstFailureOf, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { LocalDatePipe } from '@shared/pipes/local-date-pipe';
import { LocalNumberPipe } from '@shared/pipes/local-number-pipe';
import { FocusOnShow } from '@shared/directives/focus-on-show';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { InitialsAvatar } from '@shared/ui/atoms/initials-avatar/initials-avatar';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { StepTrail } from '@shared/ui/molecules/step-trail/step-trail';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { ContractForm } from '../../components/organisms/contract-form/contract-form';
import { DuplicateNotice } from '../../components/organisms/duplicate-notice/duplicate-notice';
import { IdentityForm } from '../../components/organisms/identity-form/identity-form';
import { PersonPicker } from '../../components/organisms/person-picker/person-picker';
import { ContractValues } from '../../models/contract';
import { CONTRACT_TYPE_KEYS } from '../../models/text-keys';
import { Arrival, DETAILS_STEP, PERSON_STEP, REVIEW_STEP } from '../../services/arrival';
import { ContractApi } from '../../services/contract-api';
import { PersonApi } from '../../services/person-api';

/** P4 : créer un membre du personnel avec son contrat (USR-06). */
@Component({
  selector: 'app-new-staff',
  imports: [
    Breadcrumb,
    Button,
    ConfirmDialog,
    ContentPage,
    ContractForm,
    DuplicateNotice,
    FocusOnShow,
    Icon,
    IdentityForm,
    InitialsAvatar,
    LocalDatePipe,
    LocalNumberPipe,
    PersonPicker,
    RuleNotice,
    StepTrail,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './new-staff.html',
  host: { '(window:beforeunload)': 'arrival.warnBeforeReload($event)' },
})
export class NewStaff {
  private readonly personApi = inject(PersonApi);
  private readonly contractApi = inject(ContractApi);
  private readonly names = inject(FullNamePipe);
  private readonly transloco = inject(TranslocoService);
  private readonly confirmation = inject(Confirmation);
  private readonly router = inject(Router);
  private readonly online = inject(NetworkStatus).online;

  protected readonly personStep = PERSON_STEP;
  protected readonly detailsStep = DETAILS_STEP;
  protected readonly reviewStep = REVIEW_STEP;
  protected readonly typeKeys = CONTRACT_TYPE_KEYS;
  protected readonly arrival = new Arrival<ContractValues>(this.personApi);

  protected readonly nationalityList = this.personApi.nationalities(() => true);
  protected readonly nationalityFailure = computed(() =>
    firstFailureOf(this.nationalityList.resources),
  );
  private readonly categoryList = this.contractApi.categoriesResource(() => true);
  protected readonly categories = computed(() => valueOf(this.categoryList));
  protected readonly categoriesFailure = computed(() => firstFailureOf([this.categoryList]));

  protected readonly personName = computed(() => {
    const name = this.arrival.choice.name();
    return name ? this.names.transform(name) : '';
  });
  protected readonly categoryName = computed(() => {
    const id = this.arrival.details()?.vacataireTerms?.categoryId;
    return this.categories()?.find((one) => one.id === id)?.label ?? '';
  });
  protected readonly offlineReason = computed(() =>
    this.online()
      ? null
      : this.transloco.translate<string>('offline.action', {}, this.transloco.activeLang()),
  );

  canLeave(): boolean | Promise<boolean> {
    return this.arrival.canLeave();
  }

  /** La personne et le contrat partent en un seul appel : tout est créé, ou rien. */
  protected send(confirmDuplicate: boolean): void {
    this.arrival.send(
      (person, contract) => this.contractApi.createStaff({ ...person, contract }, confirmDuplicate),
      (person) => {
        this.confirmation.show('people.done.staffCreated', { name: this.personName() });
        void this.router.navigate(['/people', person.id]);
      },
    );
  }
}
