import { Routes } from '@angular/router';

// Cada página é carregada sob demanda (lazy loading).
export const routes: Routes = [
  {
    path: '',
    title: 'NaEsquina | Comida de rua perto de você',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },
  {
    path: 'vendedor/:id',
    title: 'Vendedor | NaEsquina',
    loadComponent: () => import('./pages/vendor-detail/vendor-detail').then((m) => m.VendorDetail),
  },
  {
    path: 'vendedor/:id/avaliacoes',
    title: 'Avaliações | NaEsquina',
    loadComponent: () => import('./pages/reviews/reviews').then((m) => m.Reviews),
  },
  {
    path: 'admin',
    title: 'Administração | NaEsquina',
    loadComponent: () => import('./pages/admin/admin').then((m) => m.Admin),
  },
  { path: '**', redirectTo: '' },
];
