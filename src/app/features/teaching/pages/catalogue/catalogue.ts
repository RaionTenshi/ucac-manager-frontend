import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { PanelState } from '@core/forms/services/panel-state';
import { ApiFailure } from '@core/http/models/api-failure';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { pageTo } from '@core/routing/address-number';
import { localeOf } from '@shared/models/language';
import { Button } from '@shared/ui/atoms/button/button';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { ChoiceSwitch } from '@shared/ui/molecules/choice-switch/choice-switch';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { Pagination } from '@shared/ui/molecules/pagination/pagination';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { SearchBox } from '@shared/ui/molecules/search-box/search-box';
import { Segment } from '@shared/ui/molecules/segmented-bar/segment';
import { SegmentedBar } from '@shared/ui/molecules/segmented-bar/segmented-bar';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { UnitCard } from '../../components/molecules/unit-card/unit-card';
import { ModuleForm } from '../../components/organisms/module-form/module-form';
import { UnitForm, UnitFormValues } from '../../components/organisms/unit-form/unit-form';
import { VersionForm } from '../../components/organisms/version-form/version-form';
import { CourseModule, CourseModuleValues } from '../../models/course-module';
import { TeachingUnit } from '../../models/teaching-unit';
import { ModuleTitlePipe } from '../../pipes/module-title-pipe';
import { CatalogueView, readCatalogueAddress } from '../../services/catalogue-address';
import { CourseModuleApi } from '../../services/course-module-api';
import { TeachingUnitApi } from '../../services/teaching-unit-api';

type CataloguePanel =
  | { readonly kind: 'newUnit' | 'newModule' }
  | { readonly kind: 'editUnit' | 'version' | 'deleteUnit'; readonly unit: TeachingUnit }
  | { readonly kind: 'editModule' | 'deleteModule'; readonly module: CourseModule };

type CreditState = 'known' | 'missing';

const PAGE_LINES = 20;

/** P7 : les UE et les modules qui existent, et les crédits qui manquent encore. */
@Component({
  selector: 'app-catalogue',
  imports: [
    Button,
    ChoiceSwitch,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormPanel,
    Icon,
    ModuleForm,
    ModuleTitlePipe,
    Pagination,
    RouterLink,
    RuleNotice,
    SearchBox,
    SegmentedBar,
    Skeleton,
    TextLink,
    TranslocoPipe,
    UnitCard,
    UnitForm,
    VersionForm,
  ],
  providers: [ModuleTitlePipe],
  templateUrl: './catalogue.html',
})
export class Catalogue {
  private readonly moduleApi = inject(CourseModuleApi);
  private readonly unitApi = inject(TeachingUnitApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly titles = inject(ModuleTitlePipe);

  private readonly params = toSignal(this.route.queryParamMap);
  protected readonly address = computed(() => readCatalogueAddress(this.params()));

  private readonly unitPage = this.unitApi.unitsResource(() => {
    const { view, query, page } = this.address();
    return view === 'units' ? { query, page, size: PAGE_LINES } : undefined;
  });
  private readonly modulePage = this.moduleApi.modulesResource(() => {
    const { view, query, page, missing } = this.address();
    return view === 'modules'
      ? { query, page, size: PAGE_LINES, filters: { withoutCredit: missing || null } }
      : undefined;
  });
  /** Une ligne suffit : seul le total compte. */
  private readonly allModules = this.moduleApi.modulesResource(() => ({ page: 0, size: 1 }));
  private readonly missingModules = this.moduleApi.modulesResource(() => ({
    page: 0,
    size: 1,
    filters: { withoutCredit: true },
  }));
  private readonly resources = [
    this.unitPage,
    this.modulePage,
    this.allModules,
    this.missingModules,
  ];
  protected readonly failure = computed(() => firstFailureOf(this.resources));

  protected readonly units = computed(() => valueOf(this.unitPage));
  protected readonly modules = computed(() => valueOf(this.modulePage));
  protected readonly total = computed(
    () => (this.address().view === 'units' ? this.units() : this.modules())?.total ?? 0,
  );
  protected readonly pageCount = computed(() => Math.ceil(this.total() / PAGE_LINES));
  protected readonly filtered = computed(
    () => this.address().query !== '' || this.address().missing,
  );
  protected readonly segments = computed<readonly Segment<CreditState>[] | null>(() => {
    const all = valueOf(this.allModules)?.total;
    const missing = valueOf(this.missingModules)?.total;
    return all === undefined || missing === undefined
      ? null
      : [
          this.part('known', 'teaching.modules.withCredits', all - missing, false),
          this.part('missing', 'teaching.modules.withoutCredits', missing, true),
        ];
  });
  protected readonly viewOptions = computed(() => [
    { value: 'units' as const, label: this.text('teaching.units.title') },
    { value: 'modules' as const, label: this.text('teaching.modules.title') },
  ]);

  protected readonly canCreate = computed(() => this.account.can(PERMISSIONS.createCourses, {}));
  protected readonly canUpdate = computed(() => this.account.can(PERMISSIONS.updateCourses, {}));
  protected readonly canDelete = computed(() => this.account.can(PERMISSIONS.deleteCourses, {}));
  protected readonly canViewProgrammes = computed(() =>
    this.account.has(PERMISSIONS.viewProgrammes),
  );
  protected readonly online = inject(NetworkStatus).online;

  protected readonly panel = new PanelState<CataloguePanel>();
  protected readonly heading = computed(() => {
    const open = this.panel.current();
    switch (open?.kind) {
      case 'newUnit':
        return this.text('teaching.units.new');
      case 'newModule':
        return this.text('teaching.modules.new');
      case 'editUnit':
        return this.text('common.editNamed', { name: open.unit.number });
      case 'version':
        return this.text('teaching.units.versionNamed', { name: open.unit.number });
      case 'editModule':
        return this.text('teaching.modules.edit');
      case 'deleteUnit':
        return this.text('teaching.units.deleteQuestion', { name: open.unit.number });
      case 'deleteModule': {
        const name = this.titles.transform(open.module);
        return this.text('teaching.modules.deleteQuestion', { name });
      }
      default:
        return '';
    }
  });
  /** Choisir des modules demande de les connaître tous. */
  private readonly everyModule = this.moduleApi.everyModule(() =>
    ['newUnit', 'version'].includes(this.panel.current()?.kind ?? ''),
  );
  protected readonly moduleOptions = computed(
    () =>
      this.everyModule.items()?.map((one) => ({
        id: one.id,
        label: this.titles.transform(one),
      })) ?? null,
  );
  protected readonly optionsFailure = computed(() => firstFailureOf(this.everyModule.resources));
  /** L'UE qui vient de recevoir une nouvelle version : ses programmes sont à mettre à jour. */
  protected readonly renewed = signal<string | null>(null);

  canLeave(): boolean {
    return this.panel.canLeave();
  }

  protected changeView(view: CatalogueView): void {
    this.go({ view: view === 'units' ? null : view, query: null, credits: null, page: null });
  }

  protected chooseCredits(state: CreditState | null): void {
    this.go({
      view: 'modules',
      credits: state === 'missing' ? 'missing' : null,
      query: null,
      page: null,
    });
  }

  protected find(query: string): void {
    this.go({ query: query || null, page: null });
  }

  protected movePage(page: number): void {
    this.go({ page: pageTo(page) });
  }

  protected clear(): void {
    this.go({ query: null, credits: null, page: null });
  }

  protected createModule(values: CourseModuleValues): void {
    this.sendModule(this.moduleApi.create(values), 'teaching.done.moduleCreated');
  }

  /** Dans la liste des crédits qui manquent, on passe tout de suite au module suivant. */
  protected updateModule(module: CourseModule, values: CourseModuleValues): void {
    const list = this.modules()?.items ?? [];
    const next = this.address().missing
      ? list[list.findIndex((one) => one.id === module.id) + 1]
      : undefined;
    this.sendModule(this.moduleApi.update(module.id, values), 'teaching.done.saved', () => {
      if (next) {
        this.panel.open({ kind: 'editModule', module: next });
      }
    });
  }

  protected createUnit({ details, moduleIds }: UnitFormValues): void {
    this.sendUnit(this.unitApi.create(details, moduleIds), 'teaching.done.unitCreated');
  }

  protected correctUnit(unit: TeachingUnit, { details }: UnitFormValues): void {
    this.sendUnit(this.unitApi.correct(unit.id, details), 'teaching.done.saved');
  }

  protected createVersion(unit: TeachingUnit, moduleIds: readonly number[]): void {
    this.sendUnit(this.unitApi.createVersion(unit.id, moduleIds), 'teaching.done.version', () =>
      this.renewed.set(unit.number),
    );
  }

  protected deleteOpened(): void {
    const open = this.panel.current();
    if (open?.kind === 'deleteUnit') {
      this.sendUnit(this.unitApi.delete(open.unit.id), 'teaching.done.unitDeleted');
    } else if (open?.kind === 'deleteModule') {
      this.sendModule(this.moduleApi.delete(open.module.id), 'teaching.done.moduleDeleted');
    }
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  protected reloadOptions(): void {
    reloadAll(this.everyModule.resources);
  }

  private sendModule(
    action: ReturnType<CourseModuleApi['create']>,
    doneKey: string,
    then: () => void = () => undefined,
  ): void {
    void this.panel.run(
      action,
      (saved) => {
        this.finish(doneKey, this.titles.transform(saved));
        then();
      },
      this.refused,
    );
  }

  private sendUnit(
    action: ReturnType<TeachingUnitApi['create']>,
    doneKey: string,
    then: () => void = () => undefined,
  ): void {
    void this.panel.run(
      action,
      (saved) => {
        this.finish(doneKey, saved.number);
        then();
      },
      this.refused,
    );
  }

  private readonly refused = (failure: ApiFailure): void => {
    // Quelqu'un a supprimé ou remplacé l'élément entre-temps : la liste n'est plus vraie.
    if (failure.code === 'CATALOGUE_ITEM_ARCHIVED') {
      this.reload();
    }
  };

  private finish(key: string, name: string): void {
    this.confirmation.show(key, { name });
    this.renewed.set(null);
    this.reload();
  }

  private go(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
    });
  }

  private part(
    value: CreditState,
    key: string,
    count: number,
    selectable: boolean,
  ): Segment<CreditState> {
    const countText = count.toLocaleString(localeOf(this.transloco.activeLang()));
    return { value, label: this.text(key), count, countText, selectable };
  }

  private text(key: string, params: Record<string, string> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
