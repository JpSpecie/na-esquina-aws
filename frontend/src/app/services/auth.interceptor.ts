import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../config';
import { AuthService } from './auth.service';

// Anexa o token a toda chamada da API e, se a sessão expirar (401), volta para o login.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API_URL)) return next(req);

  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.token;
  const requisicao = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(requisicao).pipe(
    catchError((erro: unknown) => {
      const ehAuth = req.url.startsWith(`${API_URL}/auth/login`) || req.url.startsWith(`${API_URL}/auth/registro`);
      // A chave de admin errada também responde 401: não é sessão expirada.
      const ehAdmin = req.url.startsWith(`${API_URL}/admin`) && !!req.headers.get('x-admin-key');
      if (erro instanceof HttpErrorResponse && erro.status === 401 && !ehAuth && !ehAdmin && auth.logado()) {
        auth.sair(router.url);
      }
      return throwError(() => erro);
    })
  );
};
