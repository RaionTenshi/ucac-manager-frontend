import { Routes } from '@angular/router';
import { openPanelGuard } from '@core/forms/guards/open-panel-guard';
import { numericIdsGuard } from '@core/routing/route-id';

/** `title` contient la clé d'un texte : `TranslatedTitle` le traduit. */
export const structureRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'structure.title',
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/overview/overview').then((m) => m.Overview),
  },
  {
    path: 'specialties',
    title: 'structure.specialties',
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/specialty-list/specialty-list').then((m) => m.SpecialtyList),
  },
  {
    path: 'departments/:departmentId',
    title: 'structure.department',
    canMatch: [numericIdsGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/department-detail/department-detail').then((m) => m.DepartmentDetail),
  },
  {
    path: 'departments/:departmentId/promotions/:promotionId',
    title: 'structure.promotion',
    canMatch: [numericIdsGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/promotion-detail/promotion-detail').then((m) => m.PromotionDetail),
  },
  {
    path: 'sites/:siteId',
    title: 'structure.site',
    canMatch: [numericIdsGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/site-detail/site-detail').then((m) => m.SiteDetail),
  },
];
