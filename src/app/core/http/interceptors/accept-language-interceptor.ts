import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '@core/config/api-base-url';
import { ActiveLanguage } from '@core/i18n/services/active-language';

/** Dit à notre API dans quelle langue écrire ses messages. Les autres adresses ne reçoivent rien. */
export const acceptLanguageInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(`${inject(API_BASE_URL)}/`)) {
    return next(request);
  }
  const language = inject(ActiveLanguage).current();
  return next(request.clone({ setHeaders: { 'Accept-Language': language } }));
};
