import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './services/auth.service';

// Só entra quem está logado; senão vai para /entrar e volta depois para a página pedida.
export const logadoGuard: CanActivateFn = (_rota, estado) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.logado() ? true : router.createUrlTree(['/entrar'], { queryParams: { voltar: estado.url } });
};

// Painel do vendedor.
export const vendedorGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.ehVendedor() ? true : router.createUrlTree(['/']);
};

// Telas de login e cadastro: quem já está logado é mandado para o início.
export const visitanteGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.logado() ? router.createUrlTree(['/']) : true;
};
