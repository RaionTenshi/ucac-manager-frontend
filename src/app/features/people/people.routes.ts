import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards/access-guards';
import { PERMISSIONS } from '@core/auth/models/permission';
import { openPanelGuard } from '@core/forms/guards/open-panel-guard';
import { numericIdsGuard } from '@core/routing/route-id';

const { viewStudents, viewStaff, createStudents, createStaff } = PERMISSIONS;

/**
 * `title` contient la clé d'un texte : `TranslatedTitle` le traduit. Un nom de personne n'y va
 * jamais, car le navigateur garde les titres dans son historique.
 */
export const peopleRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'people.directory.title',
    canActivate: [permissionGuard(viewStudents, viewStaff)],
    loadComponent: () => import('./pages/directory/directory').then((m) => m.Directory),
  },
  {
    path: 'new-student',
    title: 'people.newStudent.title',
    canActivate: [permissionGuard(createStudents)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/new-student/new-student').then((m) => m.NewStudent),
  },
  {
    path: 'new-staff',
    title: 'people.newStaff.title',
    canActivate: [permissionGuard(createStaff)],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/new-staff/new-staff').then((m) => m.NewStaff),
  },
  {
    path: 'import',
    title: 'people.import.title',
    canActivate: [permissionGuard(createStudents)],
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/student-import/student-import').then((m) => m.StudentImport),
  },
  {
    path: 'to-complete',
    title: 'people.completion.title',
    canActivate: [permissionGuard(viewStudents, viewStaff)],
    canDeactivate: [openPanelGuard],
    loadComponent: () =>
      import('./pages/records-to-complete/records-to-complete').then((m) => m.RecordsToComplete),
  },
  {
    // Sans droit demandé : chacun peut ouvrir sa propre fiche, et le serveur refuse les autres.
    path: ':personId',
    title: 'people.record.title',
    canMatch: [numericIdsGuard],
    canDeactivate: [openPanelGuard],
    loadComponent: () => import('./pages/person-record/person-record').then((m) => m.PersonRecord),
  },
];
