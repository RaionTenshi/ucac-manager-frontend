import { TestBed } from '@angular/core/testing';
import { SwUpdate, UnrecoverableStateEvent, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdate } from './app-update';

describe('AppUpdate', () => {
  const versionUpdates = new Subject<VersionEvent>();
  const unrecoverable = new Subject<UnrecoverableStateEvent>();

  it('should wait for a new version to be complete, and put a broken app first', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: SwUpdate, useValue: { versionUpdates, unrecoverable } }],
    });
    const update = TestBed.inject(AppUpdate);
    versionUpdates.next({ type: 'VERSION_DETECTED', version: { hash: 'b' } });
    expect(update.state()).toBe('none');
    versionUpdates.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'a' },
      latestVersion: { hash: 'b' },
    });
    expect(update.state()).toBe('ready');
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'fichier perdu' });
    expect(update.state()).toBe('broken');
  });
});
