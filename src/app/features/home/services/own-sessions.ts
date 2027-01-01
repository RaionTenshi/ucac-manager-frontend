import { computed, inject } from '@angular/core';
import { addDays } from '@core/calendar/services/calendar-day';
import { SchoolClock } from '@core/calendar/services/school-clock';
import { minuteOf } from '@core/sessions/services/session-blocks';
import { schoolClockOf } from '@core/calendar/services/school-time';
import { firstFailureOf, reloadAll, valueOf } from '@core/http/services/resource-reading';
import { nextSessionOf } from '@core/sessions/services/session-timing';
import { HomeApi } from './home-api';

/** La semaine qui vient suffit presque toujours : on ne lit la suite que si elle est vide. */
const SOON_DAYS = 6;
/** Le serveur donne 92 jours au plus. */
const LATER_DAYS = 91;

/** Mes séances, pour l'accueil : la prochaine, et celles d'aujourd'hui. À créer avec la page. */
export class OwnSessions {
  private readonly clock = inject(SchoolClock);
  private readonly api = inject(HomeApi);

  private readonly nowAtSchool = computed(() => schoolClockOf(this.clock.now()));
  private readonly day = computed(() => this.nowAtSchool().day);
  readonly nowTime = computed(() => this.nowAtSchool().time);
  readonly nowMinute = computed(() => minuteOf(this.nowTime()));
  readonly now = this.clock.now;

  private readonly soonList = this.api.ownSessionsResource(() =>
    this.needed() ? { from: this.day(), to: addDays(this.day(), SOON_DAYS) } : undefined,
  );
  private readonly nextSoon = computed(() =>
    nextSessionOf(valueOf(this.soonList) ?? [], this.clock.now()),
  );
  private readonly laterList = this.api.ownSessionsResource(() =>
    valueOf(this.soonList) !== null && this.nextSoon() === null
      ? { from: addDays(this.day(), SOON_DAYS + 1), to: addDays(this.day(), LATER_DAYS) }
      : undefined,
  );

  readonly next = computed(
    () => this.nextSoon() ?? nextSessionOf(valueOf(this.laterList) ?? [], this.clock.now()),
  );
  readonly today = computed(() =>
    (valueOf(this.soonList) ?? []).filter((one) => one.day === this.day()),
  );
  readonly failure = computed(() => firstFailureOf([this.soonList, this.laterList]));
  /** Vrai tant qu'on ne sait pas s'il y a une prochaine séance. */
  readonly loading = computed(() => this.soonList.isLoading() || this.laterList.isLoading());

  constructor(private readonly needed: () => boolean) {}

  reload(): void {
    reloadAll([this.soonList, this.laterList]);
  }
}
