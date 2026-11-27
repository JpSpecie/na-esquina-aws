import { Routes } from '@angular/router';
import { logadoGuard, vendedorGuard, visitanteGuard } from './guards';

// Cada página é carregada sob demanda (lazy loading).
// Só /entrar e /cadastro são abertas; o resto exige login (logadoGuard).
export const routes: Routes = [
  {
    path: 'entrar',
    title: 'Entrar | NaEsquina',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./pages/login/login').then((m) => m.Login),
  },
  {
    path: 'cadastro',
    title: 'Criar conta | NaEsquina',
    canActivate: [visitanteGuard],
    loadComponent: () => import('./pages/cadastro/cadastro').then((m) => m.Cadastro),
  },
  {
    path: '',
    title: 'NaEsquina | Comida de rua perto de você',
    canActivate: [logadoGuard],
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'vendedor/:id',
    title: 'Vendedor | NaEsquina',
    canActivate: [logadoGuard],
    loadComponent: () => import('./pages/vendor-detail/vendor-detail').then((m) => m.VendorDetail),
  },
  {
    path: 'vendedor/:id/avaliacoes',
    title: 'Avaliações | NaEsquina',
    canActivate: [logadoGuard],
    loadComponent: () => import('./pages/reviews/reviews').then((m) => m.Reviews),
  },
  {
    path: 'carrinho',
    title: 'Carrinho | NaEsquina',
    canActivate: [logadoGuard],
    loadComponent: () => import('./pages/carrinho/carrinho').then((m) => m.Carrinho),
  },
  {
    path: 'pedidos',
    title: 'Meus pedidos | NaEsquina',
    canActivate: [logadoGuard],
    loadComponent: () => import('./pages/pedidos/pedidos').then((m) => m.Pedidos),
  },
  {
    path: 'painel',
    title: 'Painel do vendedor | NaEsquina',
    canActivate: [logadoGuard, vendedorGuard],
    loadComponent: () => import('./pages/painel/painel').then((m) => m.Painel),
  },
  {
    path: 'admin',
    title: 'Administração | NaEsquina',
    canActivate: [logadoGuard],
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
  },
  { path: '**', redirectTo: '' },
];
