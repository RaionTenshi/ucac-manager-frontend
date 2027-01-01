import { ParamMap } from '@angular/router';
import { calendarDayFrom } from '@core/calendar/services/calendar-week';
import { toRouteId } from '@core/routing/route-id';

export const TIMETABLE_LAYOUTS = ['calendar', 'list', 'lanes'] as const;
export type TimetableLayout = (typeof TIMETABLE_LAYOUTS)[number];

/** L'emploi du temps de qui. `all` : tout ce que l'utilisateur a le droit de voir. */
export type TimetableOwner =
  | { readonly kind: 'me' | 'all' }
  | { readonly kind: 'student' | 'class' | 'department' | 'site'; readonly id: number };

export interface TimetableAddress {
  /** `null` : la page choisit selon l'utilisateur. */
  readonly owner: TimetableOwner | null;
  readonly day: string | null;
  readonly layout: TimetableLayout;
}

const GROUP_KINDS = ['class', 'department', 'site'] as const;

/** Lit `?of=class-15&day=2027-01-12&layout=list`. Une valeur fausse est ignorée. */
export function readTimetableAddress(params: ParamMap | undefined): TimetableAddress {
  const layout = params?.get('layout');
  return {
    owner: ownerFrom(params?.get('of') ?? ''),
    day: calendarDayFrom(params?.get('day')),
    layout: TIMETABLE_LAYOUTS.find((one) => one === layout) ?? 'calendar',
  };
}

export function ownerText(owner: TimetableOwner): string {
  return 'id' in owner ? `${owner.kind}-${owner.id}` : owner.kind;
}

function ownerFrom(text: string): TimetableOwner | null {
  if (text === 'me' || text === 'all') {
    return { kind: text };
  }
  const [name, number, ...rest] = text.split('-');
  const kind = GROUP_KINDS.find((one) => one === name);
  const id = toRouteId(number);
  return kind && id !== undefined && rest.length === 0 ? { kind, id } : null;
}
