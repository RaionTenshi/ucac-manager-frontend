import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { wholeNumber } from '@core/routing/address-number';
import { SchoolStructure } from '@core/school-structure/services/school-structure';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { Segment } from '@shared/ui/molecules/segmented-bar/segment';
import { SegmentedBar } from '@shared/ui/molecules/segmented-bar/segmented-bar';
import { Comparison } from '@shared/ui/organisms/comparison-grid/comparison';
import { ComparisonGrid } from '@shared/ui/organisms/comparison-grid/comparison-grid';
import { plain } from '@shared/ui/organisms/search-select/search-options';
import { SearchSelect } from '@shared/ui/organisms/search-select/search-select';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { RoleCard } from '../../components/molecules/role-card/role-card';
import { Role } from '../../models/role';
import { SCOPE_LOOKS } from '../../models/scope-looks';
import { RightTextPipe } from '../../pipes/right-text-pipe';
import { ScopeTextPipe } from '../../pipes/scope-text-pipe';
import { AccessRights } from '../../services/access-rights';
import { groupByDomain, isWithoutEffect } from '../../services/right-reading';
import { RoleApi } from '../../services/role-api';
import { ScopeTargets } from '../../services/scope-targets';

const VIEWS = ['cards', 'compare', 'deleted'] as const;
type RoleView = (typeof VIEWS)[number];
type Effect = 'useful' | 'useless';

/** Au-delà, les colonnes ne tiendraient plus sur un écran. */
const MOST_COMPARED = 4;

/** C4 : quels rôles existent, et que permettent-ils ? */
@Component({
  selector: 'app-role-list',
  imports: [
    Button,
    ButtonLink,
    ChoiceSwitch,
    ComparisonGrid,
    ContentPage,
    EmptyState,
    ErrorState,
    Icon,
    RoleCard,
    RouterLink,
    SearchBox,
    SearchSelect,
    SegmentedBar,
    Skeleton,
    TextLink,
    TranslocoPipe,
  ],
  providers: [RightTextPipe, ScopeTextPipe],
  templateUrl: './role-list.html',
})
export class RoleList {
  private readonly api = inject(RoleApi);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly rightText = inject(RightTextPipe);
  private readonly scopeText = inject(ScopeTextPipe);
  protected readonly access = inject(AccessRights);

  private readonly address = toSignal(this.route.queryParamMap);
  protected readonly view = computed<RoleView>(
    () => VIEWS.find((one) => one === this.address()?.get('view')) ?? 'cards',
  );
  private readonly roleList = this.api.rolesResource(
    () => true,
    () => this.view() === 'deleted',
  );
  private readonly rightList = this.api.rightsResource();
  private readonly rights = computed(() => valueOf(this.rightList));
  protected readonly failure = computed(() => firstFailureOf([this.roleList, this.rightList]));

  private readonly roles = computed(() =>
    valueOf(this.roleList)?.filter((role) => role.deleted === (this.view() === 'deleted')),
  );
  protected readonly loaded = computed(() => !!this.roles() && !!this.rights());
  protected readonly query = signal('');
  protected readonly effect = signal<Effect | null>(null);
  protected readonly cards = computed(() =>
    (this.roles() ?? [])
      .map((role) => ({ role, withoutEffect: isWithoutEffect(role, this.rights() ?? []) }))
      .filter(({ role }) => plain(role.name).includes(plain(this.query()))),
  );
  protected readonly shownCards = computed(() => {
    const effect = this.effect();
    return this.view() === 'deleted' || effect === null
      ? this.cards()
      : this.cards().filter((one) => one.withoutEffect === (effect === 'useless'));
  });
  protected readonly segments = computed<readonly Segment<Effect>[]>(() => {
    const useless = this.cards().filter((one) => one.withoutEffect).length;
    return [
      this.part('useful', 'accounts.roles.withEffect', this.cards().length - useless),
      this.part('useless', 'accounts.roles.withoutEffect', useless),
    ];
  });
  protected readonly viewOptions = computed(() => [
    { value: 'cards' as const, label: this.text('accounts.roles.cards') },
    { value: 'compare' as const, label: this.text('accounts.roles.compare') },
  ]);

  /** Les rôles comparés sont dans l'adresse : le lien se partage. */
  protected readonly comparedIds = linkedSignal<readonly number[]>(() =>
    (this.address()?.get('roles') ?? '')
      .split(',')
      .map((id) => wholeNumber(id, 1))
      .filter((id) => id !== null)
      .slice(0, MOST_COMPARED),
  );
  protected readonly roleOptions = computed(
    () => this.roles()?.map((role) => ({ id: role.id, label: role.name })) ?? null,
  );
  private readonly targets = new ScopeTargets(
    inject(SchoolStructure),
    () => this.view() === 'compare' && this.access.canViewStructure(),
  );
  protected readonly comparison = computed<Comparison | null>(() => {
    const roles = this.comparedIds()
      .map((id) => this.roles()?.find((one) => one.id === id))
      .filter((one) => one !== undefined);
    return roles.length < 2 ? null : this.compare(roles);
  });

  protected changeView(view: RoleView): void {
    this.go({ view: view === 'cards' ? null : view });
  }

  /** Un cinquième choix est ignoré : la liste revient aux quatre premiers. */
  protected chooseCompared(ids: readonly number[]): void {
    const kept = ids.slice(0, MOST_COMPARED);
    this.comparedIds.set(kept);
    this.go({ roles: kept.length > 0 ? kept.join(',') : null });
  }

  protected clear(): void {
    this.query.set('');
    this.effect.set(null);
  }

  protected reload(): void {
    reloadAll([this.roleList, this.rightList]);
  }

  private compare(roles: readonly Role[]): Comparison {
    const rights = this.rights() ?? [];
    // Une ligne n'est utile que si au moins un des rôles a ce droit.
    const codes = rights
      .map((right) => right.code)
      .filter((code) =>
        roles.some((role) => role.allRights || role.grants.some((one) => one.permission === code)),
      );
    return {
      columns: roles.map((role) => ({ id: role.id, label: role.name })),
      groups: groupByDomain(codes, (code) => code).map((group) => ({
        label: this.text(group.domain.key),
        rows: group.items.map((code) => ({
          id: code,
          label: this.rightText.transform(code, rights),
          cells: roles.map((role) => this.cellOf(role, code)),
        })),
      })),
    };
  }

  private cellOf(role: Role, code: string) {
    const grant = role.allRights
      ? { scope: 'SCHOOL' as const, targetId: null }
      : role.grants.find((one) => one.permission === code);
    return grant
      ? {
          icon: SCOPE_LOOKS[grant.scope].icon,
          label: this.scopeText.transform(grant, this.targets.lists()),
        }
      : null;
  }

  private go(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }

  private part(value: Effect, key: string, count: number): Segment<Effect> {
    return { value, label: this.text(key), count, countText: String(count), selectable: true };
  }

  private text(key: string): string {
    return this.transloco.translate(key, {}, this.transloco.activeLang());
  }
}
