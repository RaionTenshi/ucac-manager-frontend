import { DestroyRef, DOCUMENT, inject, Service, signal } from '@angular/core';

/** L'appareil a-t-il un réseau ? « Oui » ne promet pas que notre serveur répond. */
@Service()
export class NetworkStatus {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly connected = signal(this.window?.navigator.onLine ?? true);

  readonly online = this.connected.asReadonly();

  constructor() {
    const update = () => this.connected.set(this.window?.navigator.onLine ?? true);
    this.window?.addEventListener('online', update);
    this.window?.addEventListener('offline', update);
    inject(DestroyRef).onDestroy(() => {
      this.window?.removeEventListener('online', update);
      this.window?.removeEventListener('offline', update);
    });
  }
}
