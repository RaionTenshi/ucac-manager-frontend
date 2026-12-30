import { Directive } from '@angular/core';

/** Une ligne d'un `app-data-table`. */
@Directive({
  selector: 'tr[appTableRow]',
  host: { class: 'border-b border-outline last:border-b-0' },
})
export class TableRow {}
