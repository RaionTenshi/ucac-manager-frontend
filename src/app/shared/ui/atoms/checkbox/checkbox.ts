import { Directive } from '@angular/core';
import { FieldControl } from '../field-control/field-control';

/** Case à cocher. À poser dans un `app-form-field` avec `layout="inline"`. */
@Directive({
  selector: 'input[type=checkbox][appCheckbox]',
  hostDirectives: [FieldControl],
  host: {
    class:
      'size-6 shrink-0 cursor-pointer accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60',
  },
})
export class Checkbox {}
