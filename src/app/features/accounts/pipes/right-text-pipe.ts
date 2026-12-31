import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { RIGHT_KEYS } from '../models/right-texts';
import { Right } from '../models/role';

/** Le texte d'un droit. Si l'app ne le connaît pas : le texte de l'API, sinon son code. */
@Pipe({ name: 'rightText', pure: false })
export class RightTextPipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);

  transform(code: string, rights: readonly Right[] = []): string {
    const key = RIGHT_KEYS[code];
    return key
      ? this.transloco.translate<string>(key)
      : (rights.find((right) => right.code === code)?.description ?? code);
  }
}
