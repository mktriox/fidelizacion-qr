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
  {
    path: 'pos',
    canActivate: [authGuard, adminGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./features/pos/pages/dashboard-pos/dashboard-pos.component').then(m => m.DashboardPosComponent)
      },
      {
        path: 'productos',
        loadComponent: () => import('./features/pos/pages/lista-productos/lista-productos.component').then(m => m.ListaProductosComponent)
      },
      {
        path: 'configuracion',
        // Por ahora puedes poner un componente temporal o crear el de configuración
        loadComponent: () => import('./features/pos/pages/configuracion-pos/configuracion-pos.component').then(m => m.ConfiguracionPosComponent)
      },
      {
        path: 'venta',
        loadComponent: () => import('./features/pos/pages/punto-venta/punto-venta.component').then(m => m.PuntoVentaComponent)
      },
      {
        path: 'departamentos',
        loadComponent: () => import('./features/pos/pages/lista-departamentos/lista-departamentos.component').then(m => m.ListaDepartamentosComponent)
      },
      {
        path: 'ventas-reporte',
        loadComponent: () => import('./features/pos/pages/reporte-ventas/reporte-ventas.component').then(m => m.ReporteVentasComponent)
      },
      {
        path: 'sucursales',
        loadComponent: () => import('./features/pos/pages/sucursales/sucursales.component').then(m => m.SucursalesComponent)
      },
    ]
  },
  {
    path: 'inventario',
    loadComponent: () => import('./features/pos/pages/inventario/inventario.component').then(m => m.InventarioComponent),
    children: [
      { path: '', redirectTo: 'agregar', pathMatch: 'full' },
      { path: 'agregar', loadComponent: () => import('./features/pos/pages/inventario/agregar-stock/agregar-stock.component').then(m => m.AgregarStockComponent) },
      { path: 'ajustes', loadComponent: () => import('./features/pos/pages/inventario/ajustes/ajustes.component').then(m => m.AjustesComponent) },
      { path: 'bajos', loadComponent: () => import('./features/pos/pages/inventario/bajos-stock/bajos-stock.component').then(m => m.BajosStockComponent) },
      { path: 'movimientos', loadComponent: () => import('./features/pos/pages/inventario/movimientos/movimientos.component').then(m => m.MovimientosComponent) },
    ]
  },
  { path: '**', redirectTo: 'clientes' }
];
