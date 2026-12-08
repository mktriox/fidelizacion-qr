import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardService } from '../../services/dashboard.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Botón de exportar -->
    <div style="display: flex; justify-content: flex-end; margin-bottom: 16px;">
      <button class="btn-success" (click)="dashboardSvc.exportarClientesCSV()" style="display: flex; align-items: center; gap: 8px;">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
          <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z"/>
          <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z"/>
        </svg>
        Exportar Clientes (Excel)
      </button>
    </div>

    <div class="dashboard-grid">

      <!-- TARJETAS DE MÉTRICAS -->
      <div class="card metric-card">
        <div class="metric-icon" style="background: #dcfce7; color: #166534;">💵</div>
        <div style="flex: 1; min-width: 0;">
          <p class="metric-label">Ingresos del Mes</p>
          <h3 class="metric-value" style="font-size: 1.4rem;">
            @if (dashboardSvc.ingresosMesActual() >= 1000000) {
              $ {{ dashboardSvc.ingresosMesActual() / 1000000 | number:'1.1-1' }}M
            } @else {
              $ {{ dashboardSvc.ingresosMesActual() | number:'1.0-0' }}
            }
          </h3>
          <span style="font-size: 0.7rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; margin-top: 4px;">
            Total hist: $ {{ dashboardSvc.totalVentas() / 1000000 | number:'1.1-1' }}M
          </span>
        </div>
      </div>

      <div class="card metric-card">
        <div class="metric-icon" style="background: #fee2e2; color: #991b1b;">🎁</div>
        <div style="flex: 1; min-width: 0;">
          <p class="metric-label">Descuentos Otorgados</p>
          <h3 class="metric-value" style="font-size: 1.4rem;">
            @if (dashboardSvc.totalDescuentosOtorgados() >= 1000000) {
              $ {{ dashboardSvc.totalDescuentosOtorgados() / 1000000 | number:'1.1-1' }}M
            } @else {
              $ {{ dashboardSvc.totalDescuentosOtorgados() | number:'1.0-0' }}
            }
          </h3>
          <span style="font-size: 0.7rem; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; margin-top: 4px;">
            Valor regalado a clientes
          </span>
        </div>
      </div>

      <div class="card metric-card">
        <div class="metric-icon" style="background: #dbeafe; color: #1e40af;">🛒</div>
        <div style="flex: 1; min-width: 0;">
          <p class="metric-label">Compras Registradas</p>
          <h3 class="metric-value" style="font-size: 1.4rem;">{{ dashboardSvc.totalCompras() }}</h3>
          <span style="font-size: 0.7rem; color: var(--text-muted); display: block; margin-top: 4px;">Tickets en total</span>
        </div>
      </div>

      <div class="card metric-card">
        <div class="metric-icon" style="background: #fef3c7; color: #92400e;">🎟️</div>
        <div style="flex: 1; min-width: 0;">
          <p class="metric-label">Tasa de Canje</p>
          <h3 class="metric-value" style="font-size: 1.4rem;">{{ dashboardSvc.tasaCanje() }}%</h3>
          <span style="font-size: 0.7rem; color: var(--text-muted); display: block; margin-top: 4px;">
            {{ dashboardSvc.descuentosUsados() }} usados de {{ dashboardSvc.descuentosUsados() + dashboardSvc.descuentosDisponibles() }}
          </span>
        </div>
      </div>

    </div>

    <div class="grid-2" style="margin-top: 24px;">

      <!-- TOP CLIENTES -->
      <div class="card">
        <h2>🏆 Top 5 Clientes Más Fieles</h2>
        @if (dashboardSvc.topClientes().length === 0) {
          <div class="empty">Aún no hay clientes registrados.</div>
        } @else {
          <div class="table-container">
            <table>
              <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Compras</th>
              </tr>
              </thead>
              <tbody>
                @for (c of dashboardSvc.topClientes(); track c.id) {
                  <tr>
                    <!-- Forzamos el color del texto para modo oscuro -->
                    <td><span class="badge" style="background: var(--primary-light); color: var(--primary); border: 1px solid var(--primary);">{{ c.codigo }}</span></td>
                    <td><strong>{{ c.nombre }}</strong></td>
                    <td><strong>{{ c.comprasTotales }}</strong></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- GRÁFICO DE INGRESOS POR DÍA -->
      <div class="card">
        <h2>📈 Ingresos Últimos 7 Días</h2>
        @if (dashboardSvc.ingresosPorDia().length === 0) {
          <div class="empty">No hay ingresos en los últimos 7 días.</div>
        } @else {
          <div class="bar-chart">
            @for (dia of dashboardSvc.ingresosPorDia(); track dia.fecha) {
              <div class="bar-column" [title]="'$ ' + (dia.monto | number:'1.2-2')">
                <div class="bar-value">$ {{ dia.monto | number:'1.0-0' }}</div>
                <!-- Forzamos que la barra siempre tenga al menos un 5% de altura -->
                <div class="bar" [style.height.%]="(dia.monto / dashboardSvc.maxIngresoDia()) * 100 < 5 ? 5 : (dia.monto / dashboardSvc.maxIngresoDia()) * 100"></div>
                <div class="bar-label">{{ dia.fecha | date:'dd/MM' }}</div>
              </div>
            }
          </div>
        }
      </div>

    </div>

    <!-- CLIENTES EN RIESGO -->
    <div class="card" style="margin-top: 20px;">
      <h2>⚠️ Clientes en Riesgo</h2>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">No compran hace más de 30 días.</p>

      @if (dashboardSvc.clientesEnRiesgo().length === 0) {
        <div class="empty">¡Todos tus clientes están activos!</div>
      } @else {
        <div class="table-container">
          <table>
            <thead>
            <tr>
              <th>Cliente</th>
              <th>Contacto</th>
            </tr>
            </thead>
            <tbody>
              @for (c of dashboardSvc.clientesEnRiesgo(); track c.id) {
                <tr>
                  <td><strong>{{ c.nombre }}</strong></td>
                  <td style="color: var(--text-muted);">{{ c.telefono || '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: [`
    .dashboard-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 20px;
    }
    .metric-card {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-bottom: 0;
      padding: 20px;
    }
    .metric-icon {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
    }
    .metric-label {
      font-size: 0.85rem;
      color: var(--text-muted);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 4px;
    }
    .metric-value {
      font-size: 1.6rem;
      font-weight: 700;
      color: var(--text-main);
      margin: 0;
      display: flex;
      align-items: baseline;
      gap: 6px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bar-chart {
      display: flex;
      align-items: flex-end;
      justify-content: space-around;
      height: 220px;
      padding-top: 20px;
      gap: 10px;
    }
    .bar-column {
      display: flex;
      flex-direction: column;
      align-items: center;
      flex: 1;
      height: 100%;
      justify-content: flex-end;
    }
    .bar {
      width: 100%;
      max-width: 40px;
      background: linear-gradient(180deg, var(--success) 0%, #059669 100%);
      border-radius: 6px 6px 0 0;
      min-height: 4px;
      transition: height 0.4s ease;
      box-shadow: 0 2px 4px rgba(16, 185, 129, 0.2);
    }
    .bar-value {
      font-size: 0.8rem;
      font-weight: 700;
      margin-bottom: 6px;
      color: var(--success);
    }
    .bar-label {
      font-size: 0.75rem;
      color: var(--text-muted);
      margin-top: 8px;
      text-align: center;
    }
  `]
})
export class DashboardComponent {
  dashboardSvc = inject(DashboardService);
}
