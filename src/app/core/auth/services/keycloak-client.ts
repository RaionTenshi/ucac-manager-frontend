import { inject, InjectionToken } from '@angular/core';
import Keycloak from 'keycloak-js';
import { KEYCLOAK_SETTINGS } from '@core/config/keycloak-settings';

/** La bibliothèque de Keycloak. À part, pour qu'un test puisse la remplacer. */
export const KEYCLOAK_CLIENT = new InjectionToken<Keycloak>('KEYCLOAK_CLIENT', {
  providedIn: 'root',
  factory: () => new Keycloak({ ...inject(KEYCLOAK_SETTINGS) }),
});
