import { CanDeactivateFn } from '@angular/router';

/** Une page qui peut avoir une saisie à perdre. */
export interface PageWithPanel {
  canLeave(): boolean | Promise<boolean>;
}

/** On ne quitte pas une page tant qu'une saisie serait perdue : la page répond, ou pose la question. */
export const openPanelGuard: CanDeactivateFn<PageWithPanel> = (page) => page.canLeave();
