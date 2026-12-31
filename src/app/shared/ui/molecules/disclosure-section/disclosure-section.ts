import {
  AccordionContent,
  AccordionGroup,
  AccordionPanel,
  AccordionTrigger,
} from '@angular/aria/accordion';
import { Component, input, model } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { IconName } from '../../atoms/icon/icon-names';

/** Une partie qu'on ouvre et qu'on ferme. Fermée, elle dit déjà l'essentiel : « 3 sur 7 ». */
@Component({
  selector: 'app-disclosure-section',
  imports: [AccordionContent, AccordionGroup, AccordionPanel, AccordionTrigger, Icon],
  templateUrl: './disclosure-section.html',
  host: { class: 'block rounded-card bg-surface shadow-card' },
})
export class DisclosureSection {
  readonly icon = input.required<IconName>();
  readonly label = input.required<string>();
  /** Ce qu'il y a dedans, en quelques mots. */
  readonly summary = input('');
  readonly open = model(false);
}
