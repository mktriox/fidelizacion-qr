import { Routes } from '@angular/router';

export const QR_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/generador-qr/generador-qr.component')
        .then(m => m.GeneradorQrComponent)
  }
];
