import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { VentasService } from '../../services/ventas.service';
import { NotificationService } from '../../../../core/services/notification.service';

@Component({
  selector: 'app-reporte-ventas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <h2>📊 Ventas por Periodo</h2>

      <!-- Filtros de Fecha -->
      <div class="grid-2" style="margin-bottom: 20px;">
        <div class="form-group">
          <label>Desde:</label>
          <input type="date" [(ngModel)]="fechaInicio">
        </div>
        <div class="form-group">
          <label>Hasta:</label>
          <input type="date" [(ngModel)]="fechaFin">
        </div>
      </div>

      <button class="btn-primary" (click)="buscar()">🔍 Buscar Ventas</button>

      <!-- Resumen -->
      @if (ventas().length > 0) {
        <div style="display: flex; gap: 20px; margin-top: 24px; margin-bottom: 24px;">
          <div class="card" style="flex: 1; padding: 16px; margin-bottom: 0; background: var(--success-light); border-color: var(--success);">
            <p style="font-size: 0.8rem; font-weight: bold; color: #065f46;">TOTAL RECAUDADO</p>
            <h3 style="font-size: 2rem; color: #065f46; margin: 0;">$ {{ totalPeriodo() | number:'1.0-0' }}</h3>
          </div>
          <div class="card" style="flex: 1; padding: 16px; margin-bottom: 0; background: var(--primary-light); border-color: var(--primary);">
            <p style="font-size: 0.8rem; font-weight: bold; color: #3730a3;">TRANSACCIONES</p>
            <h3 style="font-size: 2rem; color: #3730a3; margin: 0;">{{ ventas().length }}</h3>
          </div>
        </div>
      }

      <!-- Tabla de Ventas -->
      <div class="table-container" style="margin-top: 20px;">
        <table>
          <thead>
            <tr>
              <th>Folio</th>
              <th>Fecha y Hora</th>
              <th>Método de Pago</th>
              <th>Subtotal</th>
              <th>IVA</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            @if (ventas().length === 0) {
              <tr><td colspan="6" style="text-align: center; padding: 40px;">No hay ventas en este periodo.</td></tr>
            }
            @for (v of ventas(); track v.id) {
              <tr>
                <td><strong>{{ v.folio }}</strong></td>
                <td>{{ v.fecha | date:'dd/MM/yyyy HH:mm' }}</td>
                <td>{{ v.metodo_pago || 'Efectivo' }}</td>
                <td>$ {{ v.subtotal | number:'1.0-0' }}</td>
                <td>$ {{ v.iva | number:'1.0-0' }}</td>
                <td><strong style="color: var(--success);">$ {{ v.total | number:'1.0-0' }}</strong></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class ReporteVentasComponent {
  private ventasSvc = inject(VentasService);
  private notify = inject(NotificationService);

  fechaInicio = new Date().toISOString().split('T')[0];
  fechaFin = new Date().toISOString().split('T')[0];

  ventas = signal<any[]>([]);

  totalPeriodo() {
    return this.ventas().reduce((acc, v) => acc + Number(v.total), 0);
  }

  async buscar() {
    if (!this.fechaInicio || !this.fechaFin) {
      return this.notify.error('Selecciona ambas fechas');
    }
    try {
      const data = await this.ventasSvc.obtenerVentasPorPeriodo(this.fechaInicio, this.fechaFin);
      this.ventas.set(data);
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }
}
