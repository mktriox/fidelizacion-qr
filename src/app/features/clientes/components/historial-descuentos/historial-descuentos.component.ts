import { Component, Input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FidelizacionService } from '../../../fidelizacion/services/fidelizacion.service';
import { Descuento } from '../../../../core/models/descuento.model';
import { Compra } from '../../../../core/models/compra.model';
import { EstadoDescuentoPipe } from '../../../../shared/pipes/estado-descuento.pipe';

@Component({
  selector: 'app-historial-descuentos',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="padding: 16px; background: #f8fafc; border-radius: 8px; border: 1px solid var(--border);">

      <!-- ================= SECCIÓN 1: COMPRAS ================= -->
      <h3 style="margin-bottom: 12px; font-size: 0.9rem; color: var(--primary); display: flex; align-items: center; gap: 6px;">
        🛒 Historial de Compras
      </h3>

      @if (compras.length === 0) {
        <div style="color: var(--text-muted); font-size: 0.85rem; margin-bottom: 24px;">Sin compras registradas.</div>
      } @else {
        <div class="table-container" style="margin-bottom: 24px; background: white;">
          <table>
            <thead>
            <tr>
              <th>Fecha</th>
              <th>Nota</th>
              <th>Monto Orig.</th>
              <th>Descuento</th>
              <th>Monto Final</th>
            </tr>
            </thead>
            <tbody>
              @for (c of compras; track c.id) {
                <tr>
                  <!-- 1. Fecha -->
                  <td>{{ c.fecha | date:'short' }}</td>
                  <!-- 2. Nota -->
                  <td style="color: var(--text-muted);">{{ c.nota || '—' }}</td>
                  <!-- 3. Monto Original -->
                  <td>$ {{ c.monto | number:'1.2-2' }}</td>
                  <!-- 4. Descuento Aplicado -->
                  <td>
                    @if (c.descuentoAplicado > 0) {
                      <span class="badge badge-ok">-{{ c.descuentoAplicado }}%</span>
                    } @else {
                      <span style="color: var(--text-muted);">—</span>
                    }
                  </td>
                  <!-- 5. Monto Final -->
                  <td><strong>$ {{ c.montoFinal | number:'1.2-2' }}</strong></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- ================= SECCIÓN 2: DESCUENTOS ================= -->
      <h3 style="margin-bottom: 12px; font-size: 0.9rem; color: var(--primary); display: flex; align-items: center; gap: 6px;">
        🎟️ Historial de Descuentos
      </h3>

      @if (descuentos.length === 0) {
        <div style="color: var(--text-muted); font-size: 0.85rem;">Sin descuentos registrados.</div>
      } @else {
        <div class="table-container" style="background: white;">
          <table>
            <thead>
            <tr>
              <th>Código</th>
              <th>%</th>
              <th>Estado</th>
              <th>Generado</th>
              <th>Expira</th>
              <th>Usado</th>
            </tr>
            </thead>
            <tbody>
              @for (d of descuentos; track d.id) {
                <tr>
                  <td><strong>{{ d.codigo }}</strong></td>
                  <td>{{ d.porcentaje }}%</td>
                  <td>
        <span class="badge"
              [class.badge-ok]="d.estado === 'disponible'"
              [class.badge-warn]="d.estado === 'usado'"
              [class.badge-danger]="d.estado === 'expirado'"
              style="text-transform: capitalize;">
          {{ d.estado }}
        </span>
                  </td>
                  <td>{{ d.fechaOtorgado | date:'short' }}</td>
                  <td>
                    @if (d.fechaExpiracion) {
                      {{ d.fechaExpiracion | date:'shortDate' }}
                    } @else {
                      —
                    }
                  </td>
                  <td>
                    @if (d.fechaUso) {
                      {{ d.fechaUso | date:'short' }}
                    } @else {
                      <span style="color: var(--text-muted);">—</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `
})
export class HistorialDescuentosComponent {
  @Input() clienteId!: string;
  private fidelizacionSvc = inject(FidelizacionService);

  // Obtenemos las compras ordenadas de más reciente a más antigua
  get compras(): Compra[] {
    return this.fidelizacionSvc.obtenerComprasPorCliente(this.clienteId)
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  }

  // Volvemos a mostrar TODOS los descuentos (disponibles y usados)
  get descuentos(): Descuento[] {
    return this.fidelizacionSvc.descuentos()
      .filter(d => d.clienteId === this.clienteId)
      .sort((a, b) => new Date(b.fechaOtorgado).getTime() - new Date(a.fechaOtorgado).getTime());
  }

}
