import { Routes } from '@angular/router';
import { numericIdsGuard } from '@core/routing/route-id';

const timetable = () => import('./pages/timetable/timetable').then((m) => m.Timetable);

/** Sans droit demandé : chacun a le sien. Le serveur refuse l'emploi du temps des autres. */
export const timetableRoutes: Routes = [
  { path: '', pathMatch: 'full', title: 'timetable.title', loadComponent: timetable },
  {
    path: 'students/:personId',
    title: 'timetable.title',
    canMatch: [numericIdsGuard],
    loadComponent: timetable,
  },
];
