import { DOCUMENT, inject, Service } from '@angular/core';
import { Coordinates } from '@shared/models/coordinates';

const POSITION_TIMEOUT_MS = 15_000;

/** Pourquoi la position manque : l'aide à donner n'est pas la même. */
export type PositionProblem = 'denied' | 'unavailable';

export class PositionError extends Error {
  override readonly name = 'PositionError';

  constructor(readonly problem: PositionProblem) {
    super(`Position : ${problem}`);
  }
}

/**
 * La position de l'appareil. Le navigateur demande l'accord de l'utilisateur : à n'appeler que
 * lorsqu'il appuie sur un bouton. Rien n'est gardé ici.
 */
@Service()
export class CurrentPosition {
  private readonly navigator = inject(DOCUMENT).defaultView?.navigator;

  read(): Promise<Coordinates> {
    return new Promise((resolve, reject) => {
      const geolocation = this.navigator?.geolocation;
      if (!geolocation) {
        reject(new PositionError('unavailable'));
        return;
      }
      geolocation.getCurrentPosition(
        ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
        (error) =>
          reject(
            new PositionError(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
          ),
        { enableHighAccuracy: true, timeout: POSITION_TIMEOUT_MS, maximumAge: 0 },
      );
    });
  }
}
