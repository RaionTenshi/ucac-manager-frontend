import { Directive } from '@angular/core';

/** Une case d'un `app-data-table`. La case qui nomme la ligne est un `th` avec `scope="row"`. */
@Directive({
  selector: 'td[appTableCell], th[appTableCell]',
  host: { class: 'px-4 py-2 font-regular font-normal' },
})
export class TableCell {}
