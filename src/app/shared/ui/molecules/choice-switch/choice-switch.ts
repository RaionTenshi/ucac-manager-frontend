import { Component, input, output } from '@angular/core';
import { ChoiceOption } from './choice-option';

/** Quelques choix côte à côte, dont un seul est actif. C'est le parent qui change la valeur. */
@Component({
  selector: 'app-choice-switch',
  templateUrl: './choice-switch.html',
})
export class ChoiceSwitch<T extends string> {
  readonly label = input.required<string>();
  readonly options = input.required<readonly ChoiceOption<T>[]>();
  readonly value = input.required<T>();

  readonly choose = output<T>();

  protected chooseOption(option: T): void {
    if (option !== this.value()) {
      this.choose.emit(option);
    }
  }
}
