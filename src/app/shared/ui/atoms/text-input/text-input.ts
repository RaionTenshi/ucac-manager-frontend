import { Directive } from '@angular/core';
import { FIELD_BOX_CLASSES } from '../field-control/field-box-classes';
import { FieldControl } from '../field-control/field-control';

/** Champ d'une ligne : texte ou nombre. */
@Directive({
  selector: 'input[appTextInput]',
  hostDirectives: [FieldControl],
  host: { class: FIELD_BOX_CLASSES },
})
export class TextInput {}
