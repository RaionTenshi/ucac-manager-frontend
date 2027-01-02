import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { BilingualTitle, titleIn } from './title-in';

/** Un titre dans la langue affichée. `pure: false` : il change avec elle. */
@Pipe({ name: 'localTitle', pure: false })
export class LocalTitlePipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);

  transform(title: BilingualTitle): string {
    return titleIn(title, this.transloco.activeLang());
  }
}
