import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: '',
    redirectTo: 'clientes', // Por defecto a clientes
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    canActivate: [authGuard, adminGuard], // Solo Admin
    loadChildren: () =>
      import('./features/dashboard/dashboard.routes').then(m => m.DASHBOARD_ROUTES)
  },
  {
    path: 'clientes',
    canActivate: [authGuard], // Admin y Vendedor
    loadChildren: () =>
      import('./features/clientes/clientes.routes').then(m => m.CLIENTES_ROUTES)
  },
  {
    path: 'qr',
    canActivate: [authGuard, adminGuard], // Solo Admin
    loadChildren: () =>
      import('./features/qr/qr.routes').then(m => m.QR_ROUTES)
  },
  {
    path: 'config',
    canActivate: [authGuard, adminGuard], // Solo Admin
    loadChildren: () =>
      import('./features/configuracion/configuracion.routes').then(m => m.CONFIG_ROUTES)
  },
  {
    path: 'config',
    canActivate: [authGuard, adminGuard],
    loadChildren: () =>
      import('./features/configuracion/configuracion.routes')
        .then(m => m.CONFIG_ROUTES)
  },
  {
    path: 'promociones',
    canActivate: [authGuard, adminGuard], // Protegido para que solo entren admins
    loadComponent: () =>
      import('./features/promociones/pages/promociones/promociones.component')
        .then(m => m.PromocionesComponent)
  },
  { path: '**', redirectTo: 'clientes' }
];
