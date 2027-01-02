import { booleanAttribute, Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { PRESENCE_STATUS_LOOKS } from '@core/presence/models/presence-status';
import { DisclosureSection } from '@shared/ui/molecules/disclosure-section/disclosure-section';
import { SheetStudent } from '../../../models/presence-sheet';
import { ChosenStatus } from '../../../models/status-change';
import { reviewGroupsOf, StatusDrafts } from '../../../services/status-review';
import { StatusRow } from '../../molecules/status-row/status-row';

/** Les statuts d'une séance, les exceptions d'abord. Les présents sont repliés (PRS-06). */
@Component({
  selector: 'app-status-review',
  imports: [DisclosureSection, StatusRow, TranslocoPipe],
  templateUrl: './status-review.html',
  host: { class: 'flex flex-col gap-4' },
})
export class StatusReview {
  readonly students = input.required<readonly SheetStudent[]>();
  readonly drafts = input.required<StatusDrafts>();
  readonly opened = input.required<number>();
  readonly editable = input(false, { transform: booleanAttribute });
  readonly justifiable = input(false, { transform: booleanAttribute });
  /** Une absence justifiée ne se change qu'avec le droit de corriger ou de justifier. */
  readonly justifiedEditable = input(false, { transform: booleanAttribute });

  readonly choose = output<{ readonly student: SheetStudent; readonly status: ChosenStatus }>();
  readonly justify = output<SheetStudent>();

  protected readonly groups = computed(() =>
    reviewGroupsOf(this.students()).map((group) => ({
      ...group,
      look: PRESENCE_STATUS_LOOKS[group.status],
      editable: this.editable() && (group.status !== 'JUSTIFIED' || this.justifiedEditable()),
    })),
  );
}
