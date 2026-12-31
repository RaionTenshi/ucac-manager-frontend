import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { PersonName } from '../models/person-name';
import { fullNameOf } from './full-name-of';

/** Le nom d'une personne, ou « Nom à compléter » s'il manque dans les anciennes données. */
@Pipe({ name: 'fullName', pure: false })
export class FullNamePipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);

  transform(name: PersonName): string {
    return fullNameOf(name) || this.transloco.translate<string>('common.nameMissing');
  }
}
