import { HttpResourceRef } from '@angular/common/http';
import { ApiFailure } from '../models/api-failure';
import { toApiFailure } from './to-api-failure';

/** La valeur d'une lecture, ou `null`. Lire `value()` après un échec ferait planter la page. */
export function valueOf<T>(resource: HttpResourceRef<T | undefined> | null): T | null {
  return resource?.hasValue() ? resource.value() : null;
}

/** Le premier échec d'un groupe de lectures, ou `null`. */
export function firstFailureOf(resources: readonly HttpResourceRef<unknown>[]): ApiFailure | null {
  const error = resources.map((one) => one.error()).find((one) => one !== undefined);
  return error ? toApiFailure(error) : null;
}

export function reloadAll(resources: readonly HttpResourceRef<unknown>[]): void {
  resources.forEach((one) => one.reload());
}
