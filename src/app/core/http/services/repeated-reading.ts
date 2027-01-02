import { DOCUMENT, effect, inject } from '@angular/core';

/**
 * Relit de temps en temps, car le serveur ne prévient pas l'app. Rien ne part quand l'écran est
 * caché : au retour, on relit tout de suite. À appeler en créant la page.
 *
 * @param delay le temps entre deux lectures, en millisecondes, ou `null` pour arrêter
 */
export function readAgainEvery(delay: () => number | null, read: () => void): void {
  const document = inject(DOCUMENT);
  effect((onCleanup) => {
    const every = delay();
    if (every === null) {
      return;
    }
    const readIfVisible = () => {
      if (!document.hidden) {
        read();
      }
    };
    const timer = setInterval(readIfVisible, every);
    document.addEventListener('visibilitychange', readIfVisible);
    onCleanup(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', readIfVisible);
    });
  });
}
