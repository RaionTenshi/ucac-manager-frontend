import { Component, computed, inject, input, linkedSignal, OnInit, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Observable, of, switchMap } from 'rxjs';
import { Grant } from '@core/auth/models/grant';
import { Confirmation } from '@core/feedback/services/confirmation';
import { LeaveQuestion } from '@core/forms/services/leave-question';
import { PanelState } from '@core/forms/services/panel-state';
import { refusalFor } from '@core/forms/services/refusal-for';
import { sendForm } from '@core/forms/services/send-form';
import { requiredText } from '@core/forms/services/text-rules';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { toRouteId } from '@core/routing/route-id';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { FieldErrorPipe } from '@shared/pipes/field-error-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { Checkbox } from '@shared/ui/atoms/checkbox/checkbox';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextInput } from '@shared/ui/atoms/text-input/text-input';
import { ActionBar } from '@shared/ui/molecules/action-bar/action-bar';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { DisclosureSection } from '@shared/ui/molecules/disclosure-section/disclosure-section';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField as LabelledField } from '@shared/ui/molecules/form-field/form-field';
import { FormFooter } from '@shared/ui/molecules/form-footer/form-footer';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { plain } from '@shared/ui/organisms/search-select/search-options';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { ChangesSummary } from '../../components/organisms/changes-summary/changes-summary';
import {
  CopyRequest,
  CopyRightsForm,
} from '../../components/organisms/copy-rights-form/copy-rights-form';
import { DomainRights } from '../../components/organisms/domain-rights/domain-rights';
import { LONGEST_ROLE_NAME } from '../../components/organisms/role-name-form/role-name-form';
import { Right, Role } from '../../models/role';
import { RightTextPipe } from '../../pipes/right-text-pipe';
import { AccessRights } from '../../services/access-rights';
import { copyGrants } from '../../services/grant-copy';
import { DomainGroup, groupByDomain } from '../../services/right-reading';
import { RoleApi } from '../../services/role-api';
import { GrantChoice, RoleDraft, sameGrants } from '../../services/role-draft';
import { ScopeTargets } from '../../services/scope-targets';

/** Des droits laissés de côté : ce qui les a écartés, et leurs codes. */
interface Aside {
  readonly key: string;
  readonly codes: readonly string[];
}

/** C6 : jusqu'où va ce rôle ? Un nouveau rôle, ou les droits d'un rôle qui existe. */
@Component({
  selector: 'app-role-rights',
  imports: [
    ActionBar,
    Breadcrumb,
    Button,
    ChangesSummary,
    Checkbox,
    ConfirmDialog,
    ContentPage,
    CopyRightsForm,
    DisclosureSection,
    DomainRights,
    EmptyState,
    ErrorState,
    FieldErrorPipe,
    FormField,
    FormFooter,
    FormPanel,
    Icon,
    LabelledField,
    RightTextPipe,
    RuleNotice,
    SearchBox,
    Skeleton,
    TextInput,
    TranslocoPipe,
  ],
  providers: [RightTextPipe],
  templateUrl: './role-rights.html',
  host: { '(window:beforeunload)': 'warnBeforeReload($event)' },
})
export class RoleRights implements OnInit {
  private readonly api = inject(RoleApi);
  private readonly access = inject(AccessRights);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly rightText = inject(RightTextPipe);
  private readonly router = inject(Router);
  private readonly online = inject(NetworkStatus).online;

  /** Absent pour un nouveau rôle. */
  readonly roleId = input(undefined, { transform: toRouteId });
  /** Le rôle à copier, pour un nouveau rôle. */
  readonly from = input(undefined, { transform: toRouteId });

  protected readonly isNew = computed(() => this.roleId() === undefined);
  private readonly roleRead = this.api.roleResource(this.roleId);
  private readonly sourceRead = this.api.roleResource(() =>
    this.isNew() ? this.from() : undefined,
  );
  private readonly rightList = this.api.rightsResource();
  protected readonly role = computed(() => valueOf(this.roleRead));
  protected readonly rights = computed(() => valueOf(this.rightList) ?? []);
  protected readonly failure = computed(() => firstFailureOf([this.roleRead, this.rightList]));
  protected readonly ready = computed(
    () => valueOf(this.rightList) !== null && (this.isNew() || this.role() !== null),
  );
  /** Pourquoi ce rôle ne peut pas changer. L'adresse peut être ouverte sans passer par sa page. */
  protected readonly lockedKey = computed(() => {
    if (this.role()?.allRights) {
      return 'accounts.role.allRightsHelp';
    }
    return this.role()?.deleted ? 'accounts.rightsPage.deleted' : null;
  });
  protected readonly targets = new ScopeTargets(
    inject(SchoolStructure),
    this.access.canViewStructure,
  );
  protected readonly mayGive = (grant: Grant): boolean => this.access.mayGive(grant);

  /** Un rôle relu donne un nouveau brouillon, qui repart de ses droits. */
  protected readonly draft = computed(() => new RoleDraft(this.role()?.grants));

  private readonly values = signal({ name: '', staffOnly: false });
  protected readonly fields = form(this.values, (path) =>
    requiredText(path.name, LONGEST_ROLE_NAME),
  );

  protected readonly query = signal('');
  private readonly opened = signal<ReadonlySet<string>>(new Set());
  /** Un droit que l'app n'utilise pas ne se montre que si le rôle l'a déjà. */
  private readonly offered = computed(() =>
    this.rights().filter(
      (right) => right.used || this.draft().initial.some((one) => one.permission === right.code),
    ),
  );
  protected readonly groups = computed(() => {
    // La recherche porte sur les textes : elle recommence quand la langue change.
    this.transloco.activeLang();
    return groupByDomain(
      this.offered().filter((right) =>
        plain(this.rightText.transform(right.code, this.rights())).includes(plain(this.query())),
      ),
      (right) => right.code,
    );
  });
  /** Montrés après un premier essai d'enregistrer, pas avant. */
  private readonly checked = signal(false);
  protected readonly missing = computed(() => (this.checked() ? this.draft().incomplete() : []));
  protected readonly refused = signal<readonly string[]>([]);
  protected readonly aside = signal<Aside | null>(null);

  protected readonly panel = new PanelState<'copy' | 'save'>();
  protected readonly leaving = new LeaveQuestion();
  private readonly finished = signal(false);
  private readonly roleList = this.api.rolesResource(() => this.panel.current() === 'copy');
  /** « Copier ce rôle » ne propose que lui. Sinon, tous les rôles qui ont des droits. */
  protected readonly copySources = computed<readonly Role[] | null>(() => {
    // Sans la liste des droits et des promotions, on ne saurait pas quoi reprendre.
    if (!this.ready() || (this.access.canViewStructure() && !this.targets.lists().PROMOTION)) {
      return null;
    }
    const source = valueOf(this.sourceRead);
    return source
      ? [source]
      : (valueOf(this.roleList)?.filter(
          (role) => role.grants.length > 0 && role.id !== this.roleId(),
        ) ?? null);
  });
  private readonly holderList = this.api.holdersResource(() =>
    this.access.canAssign() ? this.roleId() : undefined,
  );
  protected readonly holderCount = computed(
    () => valueOf(this.holderList)?.filter((one) => one.state === 'CURRENT').length ?? null,
  );

  protected readonly nameRefusal = computed(() =>
    refusalFor(this.lastFailure(), 'NAME_ALREADY_USED'),
  );
  /** Le dernier refus reste lisible dans la page, une fois le panneau fermé. */
  protected readonly lastFailure = signal<ApiFailure | null>(null);
  /** Quelqu'un d'autre a changé le rôle entre-temps : enregistrer effacerait son travail. */
  protected readonly outdated = signal(false);
  protected readonly offlineReason = computed(() =>
    this.online() ? null : this.text('offline.action'),
  );
  protected readonly status = computed(() => {
    const { added, removed, changed } = this.draft().changes();
    const missing = this.draft().incomplete().length;
    return missing > 0
      ? this.text('accounts.rightsPage.toComplete', { count: missing })
      : this.text('accounts.rightsPage.status', {
          added: added.length,
          changed: changed.length,
          removed: removed.length,
        });
  });
  protected readonly nothingToSave = computed(() => !this.isNew() && !this.draft().dirty());

  protected readonly startsFromCopy = linkedSignal(() => this.isNew() && this.from() !== undefined);

  ngOnInit(): void {
    if (this.startsFromCopy()) {
      this.startCopy();
    }
  }

  canLeave(): boolean | Promise<boolean> {
    if (this.panel.saving()) {
      return false;
    }
    return this.hasSomethingToLose() ? this.leaving.ask() : true;
  }

  protected warnBeforeReload(event: Event): void {
    if (this.hasSomethingToLose()) {
      event.preventDefault();
    }
  }

  protected isOpen(group: DomainGroup<Right>): boolean {
    return (
      this.query() !== '' ||
      this.opened().has(group.domain.prefix) ||
      group.items.some(({ code }) => this.missing().includes(code) || this.refused().includes(code))
    );
  }

  protected setOpen(prefix: string, open: boolean): void {
    this.opened.update((all) => {
      const others = [...all].filter((one) => one !== prefix);
      return new Set(open ? [...others, prefix] : others);
    });
  }

  protected countIn(group: DomainGroup<Right>): string {
    return this.text('accounts.rightsPage.countIn', {
      count: group.items.filter(({ code }) => this.draft().choices().has(code)).length,
      total: group.items.length,
    });
  }

  protected spread(group: DomainGroup<Right>, choice: GrantChoice): void {
    const codes = this.draft().spread(group.items, choice);
    this.aside.set(codes.length > 0 ? { key: 'accounts.rightsPage.keptScope', codes } : null);
  }

  protected startCopy(): void {
    this.panel.open('copy');
  }

  protected copy({ role, promotionId }: CopyRequest): void {
    const { grants, leftAside } = copyGrants(role, promotionId, this.rights(), this.mayGive);
    this.draft().add(grants);
    this.aside.set(
      leftAside.length > 0 ? { key: 'accounts.copy.leftAside', codes: leftAside } : null,
    );
    this.startsFromCopy.set(false);
    this.panel.close();
  }

  /** Les différences d'abord. Un nouveau rôle a aussi besoin d'un nom. */
  protected review(event: Event): void {
    event.preventDefault();
    this.checked.set(true);
    const open = () => {
      if (this.draft().incomplete().length === 0) {
        this.lastFailure.set(null);
        this.panel.open('save');
      }
    };
    if (this.isNew()) {
      void sendForm(this.fields, open);
    } else {
      open();
    }
  }

  protected save(): void {
    void this.panel.run(
      this.request(),
      (role) => {
        if (role === null) {
          this.outdated.set(true);
          return;
        }
        this.finished.set(true);
        this.confirmation.show(
          this.isNew() ? 'accounts.done.roleCreated' : 'accounts.done.rightsSaved',
          { name: role.name },
        );
        void this.router.navigate(['/roles', role.id]);
      },
      (failure) => {
        this.lastFailure.set(failure);
        if (failure.code === 'SCOPE_WITHOUT_EFFECT') {
          this.refused.set(failure.details.map((one) => one.field).filter((one) => one !== null));
        }
      },
    );
  }

  protected edited(): void {
    this.refused.set([]);
    this.lastFailure.set(null);
  }

  /** Reprend le rôle tel qu'il est maintenant. Les changements de cette page sont perdus. */
  protected readAgain(): void {
    this.outdated.set(false);
    this.checked.set(false);
    this.roleRead.reload();
  }

  protected reload(): void {
    reloadAll([this.roleRead, this.rightList]);
  }

  /** `null` si le rôle a changé depuis son ouverture : l'API ne le vérifie pas elle-même. */
  private request(): Observable<Role | null> {
    const id = this.roleId();
    const grants = this.draft().grants();
    if (id === undefined) {
      const { name, staffOnly } = this.values();
      return this.api.create({ name: name.trim(), staffOnly }, grants);
    }
    return this.api
      .role(id)
      .pipe(
        switchMap((latest) =>
          sameGrants(latest.grants, this.draft().initial)
            ? this.api.replaceGrants(id, grants)
            : of(null),
        ),
      );
  }

  private hasSomethingToLose(): boolean {
    return !this.finished() && (this.draft().dirty() || this.fields().dirty());
  }

  private text(key: string, params: Readonly<Record<string, unknown>> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
