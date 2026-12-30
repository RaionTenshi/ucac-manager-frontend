import { Directive } from '@angular/core';

/** Un lien dans la page, assez haut pour le doigt. */
@Directive({
  selector: 'a[appTextLink]',
  host: {
    class:
      'inline-flex min-h-11 min-w-11 items-center gap-2 font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
  },
})
export class TextLink {}
