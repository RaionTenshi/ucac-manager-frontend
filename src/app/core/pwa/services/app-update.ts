import { computed, DOCUMENT, inject, Service } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { filter, map } from 'rxjs';

/** `ready` : une nouvelle version attend. `broken` : l'app installée est abîmée, il faut recharger. */
export type UpdateState = 'none' | 'ready' | 'broken';

/** Les nouvelles versions de l'app. On ne recharge jamais sans demander : une saisie serait perdue. */
@Service()
export class AppUpdate {
  private readonly updates = inject(SwUpdate);
  private readonly location = inject(DOCUMENT).location;

  private readonly ready = toSignal(
    this.updates.versionUpdates.pipe(
      filter((event) => event.type === 'VERSION_READY'),
      map(() => true),
    ),
    { initialValue: false },
  );
  private readonly broken = toSignal(this.updates.unrecoverable.pipe(map(() => true)), {
    initialValue: false,
  });

  readonly state = computed<UpdateState>(() => {
    if (this.broken()) {
      return 'broken';
    }
    return this.ready() ? 'ready' : 'none';
  });

  /** La page rechargée prend la nouvelle version. */
  reload(): void {
    this.location.reload();
  }
}
