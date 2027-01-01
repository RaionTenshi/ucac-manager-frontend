import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { CourseModule } from '../models/course-module';
import { moduleTitle } from '../services/programme-reading';

/** Le titre d'un module dans la langue affichée. `pure: false` : il change avec elle. */
@Pipe({ name: 'moduleTitle', pure: false })
export class ModuleTitlePipe implements PipeTransform {
  private readonly transloco = inject(TranslocoService);

  transform(module: Pick<CourseModule, 'title' | 'titleEn'>): string {
    return moduleTitle(module, this.transloco.activeLang());
  }
}
