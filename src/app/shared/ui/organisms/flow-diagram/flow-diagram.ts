import { Component, computed, input, output } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { FlowBranch } from './flow-branch';
import { FLOW_WIDTH, layoutFlow } from './flow-layout';

const BRANCH_COLORS = [
  { band: 'fill-chart-1', dot: 'bg-chart-1' },
  { band: 'fill-chart-2', dot: 'bg-chart-2' },
  { band: 'fill-chart-3', dot: 'bg-chart-3' },
  { band: 'fill-chart-4', dot: 'bg-chart-4' },
  { band: 'fill-chart-5', dot: 'bg-chart-5' },
  { band: 'fill-chart-6', dot: 'bg-chart-6' },
] as const;

/**
 * Un groupe qui se sépare en branches. Les nombres sont écrits dans la liste : le dessin les répète
 * seulement. Appuyer sur une branche la choisit ; appuyer encore enlève le choix.
 */
@Component({
  selector: 'app-flow-diagram',
  imports: [Icon],
  templateUrl: './flow-diagram.html',
  host: { class: 'flex items-stretch gap-2 sm:gap-4' },
})
export class FlowDiagram<T extends string> {
  readonly label = input.required<string>();
  /** Le groupe de départ : son nom et son nombre, déjà traduits. */
  readonly sourceLabel = input.required<string>();
  readonly sourceText = input.required<string>();
  /** Six au plus, toujours dans le même ordre : chacune garde ainsi sa couleur. */
  readonly branches = input.required<readonly FlowBranch<T>[]>();
  readonly selected = input.required<T | null>();

  readonly choose = output<T | null>();

  protected readonly layout = computed(() => layoutFlow(this.branches().map((one) => one.count)));
  protected readonly viewBox = computed(() => `0 0 ${FLOW_WIDTH} ${this.layout().height}`);

  protected colorOf(index: number): (typeof BRANCH_COLORS)[number] {
    return BRANCH_COLORS[index % BRANCH_COLORS.length] ?? BRANCH_COLORS[0];
  }
}
