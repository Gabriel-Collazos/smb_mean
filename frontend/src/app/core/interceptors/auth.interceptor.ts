import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const token = localStorage.getItem('smb_token');

  const isApiUrl = req.url.startsWith(environment.apiUrl) || req.url.includes('/api');

  let modifiedReq = req;
  if (token && isApiUrl) {
    modifiedReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(modifiedReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (
        (error.status === 401 || error.status === 403) &&
        !req.url.includes('/auth/login') &&
        !req.url.includes('/auth/registro')
      ) {
        localStorage.removeItem('smb_token');
        localStorage.removeItem('smb_usuario');
        router.navigate(['/auth']);
      }
      return throwError(() => error);
    })
  );
};
