import { InjectionToken, Signal } from '@angular/core';

/** Ce qu'un champ de formulaire (nom, aide, erreur) apprend à la zone de saisie posée dedans. */
export interface FieldContext {
  readonly controlId: string;
  readonly describedBy: Signal<string | null>;
  readonly invalid: Signal<boolean>;
}

export const FIELD_CONTEXT = new InjectionToken<FieldContext>('FIELD_CONTEXT');
