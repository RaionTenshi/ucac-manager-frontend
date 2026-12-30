import { Directive } from '@angular/core';
import { FIELD_BOX_CLASSES } from '../field-control/field-box-classes';
import { FieldControl } from '../field-control/field-control';

/** Liste de choix. C'est celle du téléphone ou du navigateur : elle s'ouvre comme partout ailleurs. */
@Directive({
  selector: 'select[appSelectInput]',
  hostDirectives: [FieldControl],
  host: { class: FIELD_BOX_CLASSES },
})
export class SelectInput {}
