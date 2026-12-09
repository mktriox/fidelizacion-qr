import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductosService } from '../../../services/productos.service';

@Component({
  selector: 'app-bajos-stock',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="card">
      <h2 style="color: var(--danger); margin-bottom: 20px;">⚠️ Productos Bajos en Inventario</h2>
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Producto</th>
              <th>Stock Actual</th>
              <th>Stock Mínimo</th>
            </tr>
          </thead>
          <tbody>
            @for (p of productosSvc.productos(); track p.id) {
              @if (p.stock_actual <= p.stock_minimo) {
                <tr>
                  <td>{{ p.codigo_barras }}</td>
                  <td><strong>{{ p.nombre }}</strong></td>
                  <td><span class="badge badge-danger">{{ p.stock_actual }} {{ p.unidad_medida }}</span></td>
                  <td>{{ p.stock_minimo }} {{ p.unidad_medida }}</td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class BajosStockComponent {
  public productosSvc = inject(ProductosService);
}
