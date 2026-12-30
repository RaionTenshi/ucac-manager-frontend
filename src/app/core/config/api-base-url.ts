import { InjectionToken } from '@angular/core';

/** L'adresse de notre API, sans barre à la fin. Sa valeur est donnée dans `app.config.ts`. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');
