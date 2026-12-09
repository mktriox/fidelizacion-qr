import { AfterViewInit, Component, ElementRef, HostListener, inject, signal, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ProductosService, Producto } from '../../services/productos.service';
import { DepartamentosService } from '../../services/departamentos.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {VentasService} from "../../services/ventas.service";
import {AuthService} from "../../../../core/services/auth.service";

interface ItemVenta {
  producto: Producto;
  cantidad: number;
  subtotal: number;
}

@Component({
  selector: 'app-punto-venta',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px; height: calc(100vh - 200px);">

      <!-- PANEL IZQUIERDO: Búsqueda y Tabla de Venta -->
      <!-- PANEL IZQUIERDO: Ticket de Venta (Estilo Abarrotes) -->
      <div class="card" style="display: flex; flex-direction: column; margin-bottom: 0; padding: 20px; overflow: hidden;">

        <!-- Buscador superior (igual al código del producto) -->
        <div style="display: flex; gap: 12px; margin-bottom: 20px; background: var(--bg-body); padding: 12px; border-radius: 8px; border: 1px solid var(--border);">
          <label style="font-weight: bold; color: var(--primary); margin: 0; display: flex; align-items: center;">Código:</label>
          <input
            #inputBusqueda
            type="text"
            placeholder="Escanea o ingresa el código..."
            style="flex: 1; font-size: 1.1rem; padding: 8px 12px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text-main);"
            (keyup.enter)="procesarEntrada(inputBusqueda.value); inputBusqueda.value = ''">
          <button class="btn-success" style="padding: 8px 16px;" (click)="procesarEntrada(inputBusqueda.value); inputBusqueda.value = ''">✓ Agregar</button>
        </div>

        <!-- Tabla de productos en venta -->
        <div class="table-container" style="flex: 1; overflow-y: auto;">
          <table>
            <thead style="position: sticky; top: 0; z-index: 10;">
            <tr>
              <th>Código</th>
              <th>Descripción del Producto</th>
              <th style="width: 100px;">Precio</th>
              <th style="width: 80px; text-align: center;">Cant.</th>
              <th style="width: 120px; text-align: right;">Importe</th>
            </tr>
            </thead>
            <tbody>
              @if (itemsVenta().length === 0) {
                <tr>
                  <td colspan="5" style="text-align: center; padding: 60px; color: var(--text-muted); font-size: 1.1rem;">
                    <span style="font-size: 3rem; display: block; margin-bottom: 12px; opacity: 0.3;">🛒</span>
                    Esperando primer escaneo...
                  </td>
                </tr>
              }
              @for (item of itemsVenta(); track item.producto.id) {
                <tr
                  [style.background]="ultimoProductoId() === item.producto.id ? 'var(--primary-light)' : 'transparent'"
                  (click)="ultimoProductoId.set(item.producto.id!)"
                  style="cursor: pointer;">

                  <td>{{ item.producto.codigo_barras }}</td>
                  <td>
                    <strong>{{ item.producto.nombre }}</strong>
                  </td>
                  <td>$ {{ item.producto.precio_venta | number:'1.0-0' }}</td>
                  <td style="text-align: center;">
                    <input
                      type="number"
                      [(ngModel)]="item.cantidad"
                      (change)="actualizarCantidad(item)"
                      min="1"
                      style="width: 60px; text-align: center; padding: 4px;">
                  </td>
                  <td style="text-align: right; font-weight: bold; color: var(--success);">
                    $ {{ item.subtotal | number:'1.0-0' }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Botonera inferior (Opcional para agilizar) -->
        <div style="display: flex; gap: 12px; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border);">
          @for (d of departamentos.departamentos(); track d.id) {
            <button class="btn-sm" style="background: var(--bg-hover); color: var(--text-main); border: 1px solid var(--border);" (click)="filtroDepartamento.set(d.id!); mostrarCatalogo.set(true)">
              {{ d.nombre }}
            </button>
          }
          <button class="btn-sm" style="background: var(--bg-hover); color: var(--text-main); border: 1px solid var(--border);" (click)="filtroDepartamento.set(''); mostrarCatalogo.set(true)">
            Ver Catálogo Completo
          </button>
        </div>
      </div>

      <!-- PANEL DERECHO: Ticket y Cobro -->
      <div class="card"
           [style.background]="ventaExitosa() ? '#16a34a' : 'var(--bg-card)'"
           [style.transition]="'background 0.3s ease'"
           style="display: flex; flex-direction: column; margin-bottom: 0; padding: 20px; border-left: 4px solid var(--primary);">
        <h2 style="text-align: center; margin-bottom: 16px; font-size: 1.2rem;">🛒 Ticket Actual</h2>

        <!-- Lista del Ticket -->
        <div style="flex: 1; overflow-y: auto; margin-bottom: 16px;">
          @if (itemsVenta().length === 0) {
            <div style="text-align: center; color: var(--text-muted); padding: 40px 0; font-size: 0.9rem;">
              Escanea un producto o<br>haz clic en el catálogo
            </div>
          }
          @for (item of itemsVenta(); track item.producto.id) {
            <div
              [style.background]="ultimoProductoId() === item.producto.id ? 'var(--bg-hover)' : 'transparent'"
              [style.border-left]="ultimoProductoId() === item.producto.id ? '3px solid var(--primary)' : '3px solid transparent'"
              style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px dashed var(--border); transition: all 0.2s; cursor: pointer;"
              (click)="ultimoProductoId.set(item.producto.id!)">

              <div style="flex: 1;">
                <div style="font-weight: 600; font-size: 0.9rem;">{{ item.producto.nombre }}</div>
                <div style="font-size: 0.8rem; color: var(--text-muted);">$ {{ item.producto.precio_venta | number:'1.0-0' }} x {{ item.cantidad }}</div>
              </div>
              <div style="display: flex; align-items: center; gap: 8px;">
                <strong style="min-width: 60px; text-align: right;">$ {{ item.subtotal | number:'1.0-0' }}</strong>
                <button class="btn-sm" style="padding: 2px 6px; background: #fee2e2; color: #ef4444;" (click)="quitarItem(item.producto.id!); $event.stopPropagation()">×</button>
              </div>
            </div>
          }
        </div>

        <!-- Totales -->
        <div style="background: var(--bg-body); padding: 16px; border-radius: 8px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9rem;">
            <span>Subtotal:</span>
            <span>$ {{ subtotal() | number:'1.0-0' }}</span>
          </div>
          <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 0.9rem;">
            <span>IVA (19%):</span>
            <span>$ {{ iva() | number:'1.0-0' }}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 1.4rem; font-weight: bold; color: var(--success); margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--border);">
            <span>Total:</span>
            <span>$ {{ total() | number:'1.0-0' }}</span>
          </div>
        </div>

        <!-- Acciones -->
        <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 16px;">
          <button class="btn-success" style="padding: 16px; font-size: 1.2rem; font-weight: bold;" (click)="cobrar()" [disabled]="itemsVenta().length === 0">
            💵 COBRAR
          </button>
          <button class="btn-danger" style="padding: 10px; background: transparent; border: 1px solid var(--danger); color: var(--danger);" (click)="cancelarVenta()" [disabled]="itemsVenta().length === 0">
            Cancelar Venta
          </button>
        </div>
      </div>

    </div>
  `
})
export class PuntoVentaComponent implements AfterViewInit {
  private productosSvc = inject(ProductosService);
  public departamentos = inject(DepartamentosService);
  public notify = inject(NotificationService);
  private ventasSvc = inject(VentasService);
  private authSvc = inject(AuthService);


  @ViewChild('inputBusqueda') inputBusqueda!: ElementRef<HTMLInputElement>;

  itemsVenta = signal<ItemVenta[]>([]);
  filtroDepartamento = signal<string>('');
  ultimoProductoId = signal<string | null>(null);
  ventaExitosa = signal(false);
  mostrarCatalogo = signal<boolean>(false);
  subtotal = signal(0);
  iva = signal(0);
  total = signal(0);

  ngAfterViewInit() {
    setTimeout(() => this.inputBusqueda.nativeElement.focus(), 100);
  }

  obtenerProductosFiltrados(): Producto[] {
    const filtro = this.filtroDepartamento();
    const productos = this.productosSvc.productos().filter(p => p.activo);
    if (!filtro) return productos;
    return productos.filter(p => p.departamento_id === filtro);
  }

  procesarEntrada(valor: string) {
    const valorLimpio = valor.trim();
    if (!valorLimpio) return;

    this.mostrarCatalogo.set(true); // <-- NUEVO (por si estaba oculto)

    let producto = this.productosSvc.productos().find(p => p.codigo_barras === valorLimpio);
    if (!producto) {
      producto = this.productosSvc.productos().find(p => p.nombre.toLowerCase().includes(valorLimpio.toLowerCase()));
    }

    if (producto) {
      this.agregarAlCarrito(producto);
    } else {
      this.notify.error(`Producto no encontrado: ${valorLimpio}`);
    }

    setTimeout(() => this.inputBusqueda.nativeElement.focus(), 50);
  }

  agregarAlCarrito(producto: Producto) {
    // 1. Validar si hay stock en absoluto
    if (producto.stock_actual <= 0) {
      this.notify.error(`No hay stock disponible de ${producto.nombre}`);
      return;
    }

    const items = this.itemsVenta();
    const existente = items.find(i => i.producto.id === producto.id);

    // 2. Si ya está en el carrito, validar que no supere el stock actual
    if (existente) {
      if (existente.cantidad >= producto.stock_actual) {
        this.notify.warning(`Solo quedan ${producto.stock_actual} unidades de ${producto.nombre}`);
        return;
      }
      existente.cantidad++;
      existente.subtotal = existente.cantidad * existente.producto.precio_venta;
      this.itemsVenta.set([...items]);
    } else {
      // 3. Si es nuevo, agregarlo con cantidad 1
      this.itemsVenta.set([...items, {
        producto,
        cantidad: 1,
        subtotal: producto.precio_venta
      }]);
    }

    this.ultimoProductoId.set(producto.id!);
    this.calcularTotales();
    this.inputBusqueda.nativeElement.focus();
  }

  quitarItem(productoId: string) {
    this.itemsVenta.update(items => items.filter(i => i.producto.id !== productoId));
    // Si eliminamos el producto seleccionado, quitamos el foco
    if (this.ultimoProductoId() === productoId) {
      this.ultimoProductoId.set(null);
    }
    this.calcularTotales();
  }

  calcularTotales() {
    const sub = this.itemsVenta().reduce((acc, item) => acc + item.subtotal, 0);
    this.subtotal.set(sub);
    this.iva.set(Math.round(sub - (sub / 1.19)));
    this.total.set(sub);
    // ¡OJO! Aquí tenías una llamada infinita a calcularTotales() que rompía la app.
  }

  async cobrar() {
    if (this.itemsVenta().length === 0) return;

    try {
      // 1. Preparamos la cabecera de la venta
      const venta = {
        folio: '', // El servicio lo genera
        subtotal: this.subtotal(),
        iva: this.iva(),
        total: this.total(),
        usuario_id: this.authSvc.usuarioActual()?.id,
        metodo_pago: 'Efectivo'
      };

      // 2. Preparamos los detalles (productos)
      const detalles = this.itemsVenta().map(item => ({
        producto_id: item.producto.id,
        cantidad: item.cantidad,
        precio_unitario: item.producto.precio_venta,
        subtotal: item.subtotal
      }));

      // 3. Guardamos en Supabase
      await this.ventasSvc.registrarVenta(venta, detalles);

      this.notify.success(`Venta cobrada y registrada por $${this.total()}`);

      // Limpiamos la pantalla
      this.itemsVenta.set([]);
      this.ultimoProductoId.set(null);
      this.calcularTotales();
      this.mostrarCatalogo.set(false);
      this.inputBusqueda.nativeElement.value = '';

      setTimeout(() => this.inputBusqueda.nativeElement.focus(), 100);

    } catch (error: any) {
      this.notify.error('Error al guardar la venta: ' + error.message);
    }
  }

  cancelarVenta() {
    if (confirm('¿Cancelar la venta actual?')) {
      this.itemsVenta.set([]);
      this.ultimoProductoId.set(null);
      this.calcularTotales();

      this.filtroDepartamento.set('');
      this.mostrarCatalogo.set(false); // <-- NUEVO
      this.inputBusqueda.nativeElement.value = '';
    }
  }

  @HostListener('window:keydown', ['$event'])
  manejarTeclado(event: KeyboardEvent) {
    const idUltimo = this.ultimoProductoId();
    if (!idUltimo) return;

    const item = this.itemsVenta().find(i => i.producto.id === idUltimo);
    if (!item) return;

    // 1. Tecla SUMAR (+)
    if (event.key === '+' || event.key === 'Add') {
      event.preventDefault();

      // Validar stock antes de sumar
      if (item.cantidad >= item.producto.stock_actual) {
        this.notify.warning(`Stock máximo alcanzado para ${item.producto.nombre}`);
        return;
      }

      item.cantidad++;
      item.subtotal = item.cantidad * item.producto.precio_venta;
      this.itemsVenta.set([...this.itemsVenta()]);
      this.calcularTotales();
    }

    if (event.key === '-' || event.key === 'Subtract') {
      event.preventDefault();
      if (item.cantidad > 1) {
        item.cantidad--;
        item.subtotal = item.cantidad * item.producto.precio_venta;
        this.itemsVenta.set([...this.itemsVenta()]);
        this.calcularTotales();
      } else {
        this.quitarItem(idUltimo);
      }
    }

    if (event.key === 'Delete' || event.key === 'Del') {
      event.preventDefault();
      this.quitarItem(idUltimo);
    }
  }
  avisarSinStock(nombreProducto: string) {
    this.notify.error(`El producto "${nombreProducto}" no tiene stock disponible.`);
  }

  actualizarCantidad(item: ItemVenta) {
    if (item.cantidad < 1) item.cantidad = 1;
    // Validar que no supere el stock
    if (item.cantidad > item.producto.stock_actual) {
      item.cantidad = item.producto.stock_actual;
      this.notify.warning('No hay suficiente stock');
    }
    item.subtotal = item.cantidad * item.producto.precio_venta;
    this.itemsVenta.set([...this.itemsVenta()]);
    this.calcularTotales();
  }
}
