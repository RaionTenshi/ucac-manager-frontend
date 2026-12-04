import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { Auth } from '../../core/auth/auth';
import { Permission } from '../../core/auth/permission';

@Directive({ selector: '[appHasPermission]' })
export class HasPermission {
  private templateRef = inject<TemplateRef<unknown>>(TemplateRef);
  private viewContainer = inject(ViewContainerRef);
  private auth = inject(Auth);

  permission = input.required<Permission>({ alias: 'appHasPermission' });

  constructor() {
    effect(() => {
      this.viewContainer.clear();

      if (this.auth.can(this.permission().module, this.permission().action)) {
        this.viewContainer.createEmbeddedView(this.templateRef);
      }
    });
  }
}
