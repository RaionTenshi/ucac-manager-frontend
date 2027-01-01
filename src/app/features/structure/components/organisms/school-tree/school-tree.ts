import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Icon } from '@shared/ui/atoms/icon/icon';
import { Skeleton } from '@shared/ui/atoms/skeleton/skeleton';
import { TextLink } from '@shared/ui/atoms/text-link/text-link';
import { Building } from '@core/school-structure/models/building';
import { Department } from '@core/school-structure/models/department';
import { Site } from '@core/school-structure/models/site';
import { ClassOccupant } from '../../../services/class-occupants';
import { ClassCard } from '../../molecules/class-card/class-card';

/**
 * L'école en arbre : les départements et leurs classes, les sites et leurs bâtiments. Une seule
 * branche de chaque sorte est ouverte à la fois : c'est la seule dont le contenu est chargé.
 */
@Component({
  selector: 'app-school-tree',
  imports: [ClassCard, Icon, RouterLink, Skeleton, TextLink, TranslocoPipe],
  templateUrl: './school-tree.html',
  host: { class: 'block' },
})
export class SchoolTree {
  /** `null` : aucune année n'existe. */
  readonly yearName = input.required<string | null>();
  readonly departments = input.required<readonly Department[]>();
  readonly sites = input.required<readonly Site[]>();
  readonly openDepartmentId = input.required<number | undefined>();
  readonly openSiteId = input.required<number | undefined>();
  /** Ce que contiennent les branches ouvertes. `null` pendant leur chargement. */
  readonly occupants = input.required<readonly ClassOccupant[] | null>();
  readonly buildings = input.required<readonly Building[] | null>();

  readonly openDepartment = output<number>();
  readonly openSite = output<number>();
}
