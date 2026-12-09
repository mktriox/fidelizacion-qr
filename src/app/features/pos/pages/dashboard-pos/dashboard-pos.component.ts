import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ConfiguracionPosService } from '../../services/configuracion-pos.service';

@Component({
  selector: 'app-dashboard-pos',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h1 style="margin-bottom: 4px;">🛒 Punto de Venta</h1>
          <p style="color: var(--text-muted); font-size: 0.9rem;">
            Bienvenido a {{ configSvc.config()?.nombre_negocio || 'tu negocio' }}
          </p>
        </div>
        <a routerLink="/pos/venta" class="btn-primary" style="text-decoration: none; padding: 12px 24px; font-size: 1.1rem;">
          🛍️ Abrir Caja
        </a>
      </div>

      <div class="grid-2">

        <!-- Inventario Resumen -->
        <div class="card" style="margin-bottom: 0; padding: 24px; display: flex; flex-direction: column;">
          <h3 style="color: var(--primary); margin-bottom: 8px;">📦 Inventario</h3>
          <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 20px;">Gestiona tus productos y existencias.</p>

          <div style="display: flex; gap: 12px; margin-top: auto;">
            <a routerLink="/pos/productos" class="btn-primary" style="text-decoration: none; flex: 1; text-align: center; display: flex; align-items: center; justify-content: center;">
              Ver Productos
            </a>
            <a routerLink="/pos/inventario" class="btn-success" style="text-decoration: none; flex: 1; text-align: center; display: flex; align-items: center; justify-content: center;">
              + Ingresar Stock
            </a>
          </div>
        </div>

        <!-- Administración -->
        <div class="card" style="margin-bottom: 0; padding: 24px; display: flex; flex-direction: column;">
          <h3 style="color: var(--primary); margin-bottom: 8px;">⚙️ Administración</h3>
          <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 20px;">Configura departamentos y revisa tus reportes.</p>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: auto;">
            <a routerLink="/pos/configuracion" class="btn-primary" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px;">
              ⚙️ Configuración
            </a>

            <a routerLink="/pos/departamentos" class="btn-primary" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; background: transparent; border: 1px solid var(--primary);">
              🗂️ Departamentos
            </a>

            <a routerLink="/pos/ventas-reporte" class="btn-primary" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; grid-column: span 2; background: var(--success);">
              📊 Reporte de Ventas
            </a>
            <a routerLink="/pos/sucursales" class="btn-primary" style="text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px; background: transparent; border: 1px solid var(--primary); grid-column: span 2;">
              🏪 Gestión de Sucursales
            </a>
          </div>
        </div>

      </div>
    </div>
  `
})
export class DashboardPosComponent {
  public configSvc = inject(ConfiguracionPosService);
}
