import { DestroyRef, inject, Signal, signal } from '@angular/core';

const SECOND_MS = 1000;

/** L'heure, seconde par seconde, tant que la page est ouverte. Pour un temps restant seulement. */
export function secondsClock(): Signal<Date> {
  const now = signal(new Date());
  const timer = setInterval(() => now.set(new Date()), SECOND_MS);
  inject(DestroyRef).onDestroy(() => clearInterval(timer));
  return now.asReadonly();
}
