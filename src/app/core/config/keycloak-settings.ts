import { InjectionToken } from '@angular/core';

export interface KeycloakSettings {
  readonly url: string;
  readonly realm: string;
  readonly clientId: string;
}

/** Où se trouve Keycloak. Rien de secret ici : ces valeurs sont visibles dans tout navigateur. */
export const KEYCLOAK_SETTINGS = new InjectionToken<KeycloakSettings>('KEYCLOAK_SETTINGS');
