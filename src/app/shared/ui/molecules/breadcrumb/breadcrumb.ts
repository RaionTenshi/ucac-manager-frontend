import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../atoms/icon/icon';
import { TextLink } from '../../atoms/text-link/text-link';
import { BreadcrumbItem } from './breadcrumb-item';

/** Fil d'Ariane : les pages au-dessus de celle-ci, pour remonter, puis le nom de la page ouverte. */
@Component({
  selector: 'app-breadcrumb',
  imports: [Icon, RouterLink, TextLink],
  templateUrl: './breadcrumb.html',
})
export class Breadcrumb {
  /** Nom de cette zone pour un lecteur d'écran. */
  readonly label = input.required<string>();
  readonly parents = input.required<readonly BreadcrumbItem[]>();
  readonly current = input.required<string>();
}
