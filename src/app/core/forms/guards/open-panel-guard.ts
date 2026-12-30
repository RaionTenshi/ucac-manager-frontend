import { CanDeactivateFn } from '@angular/router';

/** Une page qui peut avoir un panneau ouvert. */
export interface PageWithPanel {
  canLeave(): boolean;
}

/** On ne quitte pas une page tant qu'un panneau est ouvert : la saisie serait perdue. */
export const openPanelGuard: CanDeactivateFn<PageWithPanel> = (page) => page.canLeave();
