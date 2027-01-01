import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { of, switchMap } from 'rxjs';
import { PERMISSIONS } from '@core/auth/models/permission';
import { CurrentAccount } from '@core/auth/services/current-account';
import { Confirmation } from '@core/feedback/services/confirmation';
import { LeaveQuestion } from '@core/forms/services/leave-question';
import { PanelState } from '@core/forms/services/panel-state';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { NetworkStatus } from '@core/pwa/services/network-status';
import { toRouteId } from '@core/routing/route-id';
import { FullNamePipe } from '@shared/pipes/full-name-pipe';
import { Button } from '@shared/ui/atoms/button/button';
import { ButtonLink } from '@shared/ui/atoms/button/button-link';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { SelectInput } from '@shared/ui/atoms/select-input/select-input';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { ActionBar } from '@shared/ui/molecules/action-bar/action-bar';
import { Breadcrumb } from '@shared/ui/molecules/breadcrumb/breadcrumb';
import { EmptyState } from '@shared/ui/molecules/empty-state/empty-state';
import { ErrorState } from '@shared/ui/molecules/error-state/error-state';
import { FormField } from '@shared/ui/molecules/form-field/form-field';
import { RuleNotice } from '@shared/ui/molecules/rule-notice/rule-notice';
import { ConfirmDialog } from '@shared/ui/organisms/confirm-dialog/confirm-dialog';
import { FormPanel } from '@shared/ui/organisms/form-panel/form-panel';
import { BoardColumn, GroupBoard } from '@shared/ui/organisms/group-board/group-board';
import { ContentPage } from '@shared/ui/templates/content-page/content-page';
import { GroupForm } from '../../components/organisms/group-form/group-form';
import { ClassGroup, GroupMembers, GroupValues } from '../../models/class-group';
import { ClassChoice } from '../../services/class-choice';
import { GroupApi } from '../../services/group-api';
import {
  changesIn,
  draftOf,
  GroupPurpose,
  groupsFor,
  moveStudents,
  purposesOf,
  rivalsOf,
  sameGroups,
} from '../../services/group-draft';
import { groupRefusalsOf } from '../../services/group-refusals';
import { ProgrammeApi } from '../../services/programme-api';

type GroupPanel =
  | { readonly kind: 'new'; readonly group: null }
  | { readonly kind: 'edit' | 'delete'; readonly group: ClassGroup };

/** La valeur du choix « Sans groupe » dans une liste déroulante. */
const NO_GROUP = 'none';

/** P9 : les groupes de Prosit d'une classe (PRG-16, PRG-17). */
@Component({
  selector: 'app-class-groups',
  imports: [
    ActionBar,
    Breadcrumb,
    Button,
    ButtonLink,
    ConfirmDialog,
    ContentPage,
    EmptyState,
    ErrorState,
    FormField,
    FormPanel,
    GroupBoard,
    GroupForm,
    Icon,
    RouterLink,
    RuleNotice,
    SelectInput,
    Skeleton,
    TranslocoPipe,
  ],
  providers: [FullNamePipe],
  templateUrl: './class-groups.html',
})
export class ClassGroups {
  private readonly api = inject(GroupApi);
  private readonly account = inject(CurrentAccount);
  private readonly confirmation = inject(Confirmation);
  private readonly transloco = inject(TranslocoService);
  private readonly names = inject(FullNamePipe);

  readonly placementId = input.required({ transform: toRouteId });
  readonly year = input(undefined, { transform: toRouteId });
  readonly student = input(undefined, { transform: toRouteId });

  protected readonly choice = new ClassChoice({
    placementId: this.placementId,
    yearId: this.year,
    studentId: this.student,
  });
  protected readonly shown = this.choice.shown;
  /** Voit tous les groupes. Sans ce droit, le serveur ne donne que celui de l'étudiant. */
  protected readonly seesAll = computed(() => this.canDo(PERMISSIONS.viewGroups));
  private readonly isOpen = computed(() => (this.shown()?.yearState ?? 'CLOSED') !== 'CLOSED');
  protected readonly canCreate = computed(
    () => this.isOpen() && this.canDo(PERMISSIONS.createGroups),
  );
  protected readonly canChange = computed(
    () => this.isOpen() && this.canDo(PERMISSIONS.updateGroups),
  );

  private readonly list = this.api.groupsResource(this.placementId);
  protected readonly groups = computed(() => valueOf(this.list));
  /** Savoir qui n'a pas de groupe demande de voir les parcours de la promotion. */
  protected readonly canReadStudents = computed(() => this.canDo(PERMISSIONS.viewProgressions));
  private readonly lines = this.api.students(() => {
    const shown = this.shown();
    const promotionId = shown?.target.promotionId;
    return shown && promotionId !== undefined && this.seesAll() && this.canReadStudents()
      ? { yearId: shown.yearId, promotionId }
      : undefined;
  });
  private readonly programme = inject(ProgrammeApi).programmeResource(() =>
    this.canCreate() || this.canChange() ? this.placementId() : undefined,
  );
  protected readonly units = computed(() => valueOf(this.programme) ?? []);
  private readonly resources = [
    ...this.choice.resources,
    this.list,
    ...this.lines.resources,
    this.programme,
  ];
  protected readonly failure = computed(() => firstFailureOf(this.resources));
  protected readonly ready = computed(
    () =>
      this.groups() !== null &&
      this.choice.classes() !== null &&
      (!this.seesAll() || !this.canReadStudents() || this.lines.items() !== null),
  );

  /** Un étudiant parti reste dans son groupe, mais on n'en place pas un nouveau. */
  private readonly present = computed(() =>
    (this.lines.items() ?? []).filter((one) => one.result !== 'LEFT'),
  );
  private readonly nameById = computed(() => {
    const known = new Map<number, string>();
    for (const one of [
      ...(this.groups() ?? []).flatMap((group) => group.members),
      ...(this.lines.items() ?? []),
    ]) {
      known.set(one.personId, this.names.transform(one));
    }
    return known;
  });

  protected readonly purposes = computed(() => purposesOf(this.groups() ?? []));
  private readonly askedPurpose = signal('');
  protected readonly purpose = computed(
    () =>
      this.purposes().find((one) => one.key === this.askedPurpose()) ?? {
        key: '',
        units: [],
      },
  );
  private readonly purposeGroups = computed(() =>
    groupsFor(this.purpose().key, this.groups() ?? []),
  );

  /** Ce qui est préparé. Une nouvelle lecture repart de ce que dit le serveur. */
  private readonly draft = linkedSignal(() => draftOf(this.groups() ?? []));
  protected readonly changes = computed(() => changesIn(this.draft(), this.groups() ?? []));
  protected readonly chosen = linkedSignal<readonly number[]>(() => {
    this.purpose();
    this.groups();
    return [];
  });
  protected readonly targets = computed(() => [
    { value: NO_GROUP, label: this.text('groups.without') },
    ...this.purposeGroups().map((one) => ({ value: String(one.id), label: one.name })),
  ]);
  protected readonly target = linkedSignal(() => this.targets()[1]?.value ?? NO_GROUP);
  /** Sur un téléphone, une colonne à la fois. */
  protected readonly shownColumn = linkedSignal<number | null>(() =>
    this.seesAll() && this.canReadStudents() ? null : (this.purposeGroups()[0]?.id ?? null),
  );

  private readonly rivalIds = computed(() => {
    const rivals = rivalsOf(this.purpose(), this.groups() ?? []).map((one) => one.id);
    return new Set(rivals.flatMap((id) => this.draft().get(id) ?? []));
  });
  /** Déjà pris par un groupe d'un autre but : on ne peut pas les placer ici. */
  protected readonly takenElsewhere = computed(
    () => this.present().filter((one) => this.rivalIds().has(one.personId)).length,
  );
  protected readonly columns = computed<readonly BoardColumn[]>(() => {
    const draft = this.draft();
    const before = draftOf(this.groups() ?? []);
    const placed = new Set(this.purposeGroups().flatMap((one) => draft.get(one.id) ?? []));
    const columnOf = (id: number | null, title: string, ids: readonly number[]): BoardColumn => ({
      id,
      title,
      countText: this.text('groups.count', { count: ids.length }),
      items: ids
        .map((personId) => ({
          id: personId,
          label: this.nameById().get(personId) ?? '',
          moved:
            id === null
              ? this.purposeGroups().some((one) => before.get(one.id)?.includes(personId))
              : !before.get(id)?.includes(personId),
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    });
    const alone = this.present()
      .map((one) => one.personId)
      .filter((id) => !placed.has(id) && !this.rivalIds().has(id));
    return [
      ...(this.seesAll() && this.canReadStudents()
        ? [columnOf(null, this.text('groups.without'), alone)]
        : []),
      ...this.purposeGroups().map((one) => columnOf(one.id, one.name, draft.get(one.id) ?? [])),
    ];
  });

  protected readonly online = inject(NetworkStatus).online;
  protected readonly panel = new PanelState<GroupPanel>();
  protected readonly sending = new PanelState<true>();
  protected readonly leaving = new LeaveQuestion();
  /** Quelqu'un a changé les groupes pendant qu'on préparait. */
  protected readonly outdated = signal(false);
  private readonly sent = signal<readonly GroupMembers[]>([]);
  protected readonly refusals = computed(() =>
    groupRefusalsOf(this.sending.failure(), this.sent()).map(({ studentId, text }) => ({
      message:
        studentId === null
          ? text
          : [this.nameById().get(studentId), text].filter(Boolean).join(' : '),
    })),
  );
  protected readonly panelTitle = computed(() => {
    const group = this.panel.current()?.group;
    return group ? this.text('common.editNamed', { name: group.name }) : this.text('groups.new');
  });
  protected readonly editLabel = (name: string) => this.text('common.editNamed', { name });

  async canLeave(): Promise<boolean> {
    if (!this.panel.canLeave()) {
      return false;
    }
    return this.changes().length === 0 || this.leaving.ask();
  }

  protected purposeName(purpose: GroupPurpose): string {
    return purpose.units.map((one) => one.number).join(', ') || this.text('groups.wholeYear');
  }

  protected choosePurpose(key: string): void {
    this.askedPurpose.set(key);
  }

  protected showColumn(value: string): void {
    this.shownColumn.set(value === NO_GROUP ? null : Number(value));
  }

  protected pick(id: number): void {
    this.chosen.update((ids) =>
      ids.includes(id) ? ids.filter((one) => one !== id) : [...ids, id],
    );
  }

  protected chooseTarget(value: string): void {
    this.target.set(value);
  }

  protected move(): void {
    const target = this.target() === NO_GROUP ? null : Number(this.target());
    const sameGoal = this.purposeGroups().map((one) => one.id);
    this.draft.update((draft) => moveStudents(draft, sameGoal, this.chosen(), target));
    this.chosen.set([]);
    this.outdated.set(false);
    this.sending.edited();
  }

  protected undo(): void {
    this.draft.set(draftOf(this.groups() ?? []));
    this.chosen.set([]);
    this.sending.close();
  }

  /** Relit d'abord : si quelqu'un a changé les groupes, rien n'est envoyé (GEN-08). */
  protected saveMembers(): void {
    const [placementId, known, changes] = [this.placementId(), this.groups(), this.changes()];
    if (placementId === undefined || !known) {
      return;
    }
    this.sent.set(changes);
    this.outdated.set(false);
    const action = this.api
      .readGroups(placementId)
      .pipe(
        switchMap((fresh) =>
          sameGroups(fresh, known) ? this.api.saveMembers(placementId, changes) : of(null),
        ),
      );
    void this.sending.run(
      action,
      (saved) => {
        if (saved) {
          this.confirmation.show('groups.done.saved');
        } else {
          this.outdated.set(true);
        }
        this.list.reload();
      },
      // Sans réponse du serveur, on ne sait pas si c'est enregistré : on relit.
      (failure) => {
        if (failure.code === null) {
          this.list.reload();
        }
      },
    );
  }

  protected openEdit(id: number): void {
    const group = this.groups()?.find((one) => one.id === id);
    if (group) {
      this.panel.open({ kind: 'edit', group });
    }
  }

  protected save(values: GroupValues): void {
    const group = this.panel.current()?.group;
    const placementId = this.placementId();
    if (placementId !== undefined) {
      this.sendGroup(
        group ? this.api.update(group.id, values) : this.api.create(placementId, values),
        group ? 'groups.done.updated' : 'groups.done.created',
      );
    }
  }

  protected delete(group: ClassGroup): void {
    this.sendGroup(this.api.delete(group.id), 'groups.done.deleted');
  }

  protected reload(): void {
    reloadAll(this.resources);
  }

  private sendGroup(action: ReturnType<GroupApi['create']>, doneKey: string): void {
    void this.panel.run(action, (group) => {
      this.confirmation.show(doneKey, { name: group.name });
      // Montre les groupes du même but que celui qu'on vient d'enregistrer.
      this.askedPurpose.set(purposesOf([group]).at(-1)?.key ?? '');
      this.list.reload();
    });
  }

  private canDo(permission: (typeof PERMISSIONS)[keyof typeof PERMISSIONS]): boolean {
    const target = this.shown()?.target;
    return target !== undefined && this.account.can(permission, target);
  }

  private text(key: string, params: Record<string, string | number> = {}): string {
    return this.transloco.translate(key, params, this.transloco.activeLang());
  }
}
