import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../services/auth.service';
import { lerToken } from '../utils/token.storage';

/** Envia o JWT em toda chamada à API e derruba a sessão se o servidor responder 401. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const injector = inject(Injector);
  const daApi = req.url.startsWith(environment.apiUrl);
  const token = lerToken();

  const requisicao =
    token && daApi ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(requisicao).pipe(
    catchError((erro: unknown) => {
      if (
        erro instanceof HttpErrorResponse &&
        erro.status === 401 &&
        daApi &&
        !req.url.includes('/auth/login')
      ) {
        injector.get(AuthService).logout();
      }
      return throwError(() => erro);
    })
  );
};
