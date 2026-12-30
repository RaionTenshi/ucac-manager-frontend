import { Component, input } from '@angular/core';
import { Icon } from '../../atoms/icon/icon';
import { StoryEvent } from './story-event';

/** Une histoire racontée de haut en bas : un événement par étape, avec son dessin et sa date. */
@Component({
  selector: 'app-story-timeline',
  imports: [Icon],
  templateUrl: './story-timeline.html',
  host: { class: 'block' },
})
export class StoryTimeline {
  readonly label = input.required<string>();
  readonly events = input.required<readonly StoryEvent[]>();
}
