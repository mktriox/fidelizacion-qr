import { ChangeDetectorRef, OnInit } from '@angular/core';
import QRCode from 'qrcode';
import {Component, computed, inject, signal} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClienteService } from '../../services/cliente.service';
import { FidelizacionService } from '../../../fidelizacion/services/fidelizacion.service';
import {NotificationService} from "../../../../core/services/notification.service";
import { HistorialDescuentosComponent} from "../../components/historial-descuentos/historial-descuentos.component";
import { LectorQrComponent } from '../../components/lector-qr/lector-qr.component';
import {AuthService} from "../../../../core/services/auth.service";
import { Cliente } from '../../../../core/models/cliente.model';
import {QRCodeModule} from "angularx-qrcode";


@Component({
  selector: 'app-lista-clientes',
  standalone: true,
  imports: [CommonModule, FormsModule, HistorialDescuentosComponent, LectorQrComponent, QRCodeModule],
  templateUrl: './lista-clientes.component.html'
})
export class ListaClientesComponent implements OnInit{
  public clienteSvc = inject(ClienteService);
  public fidelizacionSvc = inject(FidelizacionService);
  public notify = inject(NotificationService);

  constructor(
    private cdr: ChangeDetectorRef
  ) {
  }

  ngOnInit(): void {
    this.clienteSvc.cargarClientes();
    throw new Error('Method not implemented.');
    }

  readonly clientes = this.clienteSvc.clientes;
  readonly config = this.fidelizacionSvc.config;

  terminoBusqueda = signal('');
  public auth = inject(AuthService);
  clienteParaImprimir = signal<Cliente | null>(null);
  qrImagenBase64 = signal<string>('');

  readonly clientesFiltrados = computed(() => {
    const term = this.terminoBusqueda().toLowerCase().trim();
    if (!term) return this.clientes();
    return this.clientes().filter(c =>
      c.nombre.toLowerCase().includes(term) ||
      c.codigo.toLowerCase().includes(term) ||
      (c.telefono && c.telefono.includes(term))
    );
  });

  nuevoNombre = '';
  nuevoContacto = '';
  paginaActual = signal(1);
  itemsPorPagina = 10;

  readonly clientesPaginados = computed(()=>{
    const filtrados = this.clientesFiltrados();
    const inicio = (this.paginaActual() - 1) * this.itemsPorPagina;
    const fin = inicio + this.itemsPorPagina;
    return filtrados.slice(inicio, fin);
  });

  // Total de páginas (Math.ceil redondea hacia arriba)
  readonly totalPaginas = computed(() => {
    return Math.ceil(this.clientesFiltrados().length / this.itemsPorPagina) || 1;
  });

  // Cambiar de página
  cambiarPagina(pagina: number) {
    if (pagina >= 1 && pagina <= this.totalPaginas()) {
      this.paginaActual.set(pagina);
    }
  }

  // Si el buscador cambia, volvemos a la página 1
  buscar(event: any) {
    this.terminoBusqueda.set(event);
    this.paginaActual.set(1);
  }

  async registrar(): Promise<void> {
    try {
      await this.clienteSvc.crear({
        nombre: this.nuevoNombre,
        telefono: this.nuevoContacto,
        email: ''
      });
      this.nuevoNombre = '';
      this.nuevoContacto = '';
      this.notify.success('Cliente registrado ✅');
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  // 2. Sumar compra
  async sumarCompra(clienteId: string): Promise<void> {
    try {
      await this.fidelizacionSvc.registrarCompra(clienteId, 0);

      // Verificamos si con esta compra llegó a la meta
      const cliente = this.clienteSvc.obtenerPorId(clienteId);
      if (cliente && cliente.comprasTotales % this.fidelizacionSvc.config().metaCompras === 0) {
        this.notify.success(`🎉 Descuento del ${this.fidelizacionSvc.config().porcentajeDescuento}% otorgado`);
      } else {
        this.notify.info('Compra registrada');
      }
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  // 3. Usar Descuento
  async usarDescuento(clienteId: string): Promise<void> {
    const disponible = this.fidelizacionSvc.obtenerDescuentosDisponibles(clienteId)[0];
    if (!disponible) {
      this.notify.error('No hay descuentos disponibles');
      return;
    }

    const montoStr = prompt(`Descuento del ${disponible.porcentaje}% disponible.\nIngresa el monto de la compra actual:`, '0');
    if (montoStr === null) return;

    const monto = Number(montoStr);
    if (isNaN(monto) || monto < 0) {
      this.notify.error('Monto inválido');
      return;
    }

    try {
      await this.fidelizacionSvc.registrarCompraConDescuento(clienteId, monto, disponible.id);
      const montoFinal = monto * (1 - disponible.porcentaje / 100);
      this.notify.success(`Descuento del ${disponible.porcentaje}% aplicado. Monto: $${monto} → $${montoFinal.toFixed(2)}`);
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

// 4. Eliminar
  async borrar(clienteId: string): Promise<void> {
    if (!confirm('¿Eliminar este cliente y su historial?')) return;
    try {
      await this.clienteSvc.eliminar(clienteId);
      this.notify.info('Cliente eliminado');
    } catch (e: any) {
      this.notify.error('No se pudo eliminar el cliente');
    }
  }

  progreso(clienteId: string): { actual: number; meta: number; porcentaje: number } {
    return this.fidelizacionSvc.obtenerProgreso(clienteId);
  }
  filaExpandida: string | null=null;

  toggleHistorial(id: string): void {
    this.filaExpandida = this.filaExpandida === id ? null : id;
  }

  modalScannerAbierto = signal(false);

  abrirScanner() {
    this.modalScannerAbierto.set(true);
  }

  procesarQrEscaneado(texto: string) {
    this.modalScannerAbierto.set(false);

    try {
      // El QR generado por nuestro sistema tiene un formato JSON
      const data = JSON.parse(texto);

      if (data.tipo === 'fidelizacion' && data.clienteId) {
        const cliente = this.clienteSvc.obtenerPorId(data.clienteId);

        if (cliente) {
          this.notify.success(`Cliente detectado: ${cliente.nombre}`);

          // Opcional: Preguntar el monto de la compra antes de sumarla
          const montoStr = prompt(`Cliente: ${cliente.nombre}\nIngresa el monto de la compra:`, '0');
          if (montoStr !== null) {
            const monto = Number(montoStr);
            this.fidelizacionSvc.registrarCompra(cliente.id, monto);
            // Refrescamos la lista (aunque Angular lo hace solo por los signals)
          }
        } else {
          this.notify.error('El cliente no existe en la base de datos.');
        }
      } else {
        this.notify.error('El QR escaneado no pertenece al sistema de fidelización.');
      }
    } catch (e) {
      this.notify.error('El código QR no es válido o no fue generado por este sistema.');
    }
  }

  async imprimirTarjeta(cliente: Cliente) {
    try {
      // 1. Generar el QR como imagen Base64
      const qrData = JSON.stringify({
        tipo: 'fidelizacion',
        clienteId: cliente.id,
        codigo: cliente.codigo
      });

      const qrBase64 = await QRCode.toDataURL(qrData, { width: 250, margin: 2 });

      // 2. Crear el HTML de la tarjeta (con estilos en línea para que no falle)
      const htmlTarjeta = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <title>Tarjeta - ${cliente.nombre}</title>
          <style>
            body {
              font-family: 'Segoe UI', Arial, sans-serif;
              display: flex;
              justify-content: center;
              align-items: center;
              height: 100vh;
              margin: 0;
              background: white;
            }
            .tarjeta {
              border: 2px solid #000;
              border-radius: 12px;
              padding: 30px;
              max-width: 350px;
              text-align: center;
              box-shadow: 0 4px 10px rgba(0,0,0,0.1);
            }
            h2 { margin: 0 0 10px 0; font-size: 20px; }
            .nombre { font-size: 18px; font-weight: bold; margin-bottom: 20px; }
            .qr { width: 250px; height: 250px; margin: 0 auto; display: block; }
            .codigo { font-size: 24px; font-weight: bold; margin: 20px 0 0 0; }
            .footer { font-size: 12px; color: #666; margin-top: 10px; }
          </style>
        </head>
        <body>
          <div class="tarjeta">
            <h2>Tarjeta de Fidelización</h2>
            <div class="nombre">${cliente.nombre}</div>
            <img src="${qrBase64}" class="qr" alt="QR" />
            <div class="codigo">${cliente.codigo}</div>
            <div class="footer">Presenta este código en cada compra para acumular puntos.</div>
          </div>
        </body>
        </html>
      `;

      // 3. Crear un iframe invisible en el DOM
      const iframe = document.createElement('iframe');
      iframe.style.position = 'absolute';
      iframe.style.width = '0px';
      iframe.style.height = '0px';
      iframe.style.border = 'none';
      document.body.appendChild(iframe);

      // 4. Inyectar el HTML en el iframe y lanzar la impresión
      const doc = iframe.contentWindow?.document;
      if (doc) {
        doc.open();
        doc.write(htmlTarjeta);
        doc.close();

        // Esperar a que la imagen cargue en el iframe antes de imprimir
        iframe.onload = () => {
          setTimeout(() => {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();

            // Eliminar el iframe después de imprimir para no dejar basura en el DOM
            setTimeout(() => {
              document.body.removeChild(iframe);
            }, 1000);
          }, 500); // medio segundo para que el navegador pinte el QR
        };
      }
    } catch (err) {
      console.error('Error generando QR:', err);
      this.notify.error('No se pudo generar el QR para imprimir');
    }
  }

  estaInactivo(clienteId: string): boolean {
    const ultimaCompra = this.fidelizacionSvc.obtenerUltimaCompra(clienteId);
    if (!ultimaCompra) return false; // Si nunca ha comprado, no lo marcamos como inactivo (es nuevo)

    const hoy = new Date();
    const diffDias = Math.floor((hoy.getTime() - ultimaCompra.getTime()) / (1000 * 3600 * 24));
    return diffDias > 30;
  }

  get qrDataImpresion(): string {
    const cliente = this.clienteParaImprimir();
    if (!cliente) return '';

    // Construimos el JSON de forma segura en TS
    return JSON.stringify({
      tipo: 'fidelizacion',
      clienteId: cliente.id,
      codigo: cliente.codigo
    });
  }

  avisarSinTelefono(){
    this.notify.warning('Este cliente no tiene número de teléfono Registrado.');
  }
  esInactivo(clienteId: string): boolean{
    const ultimaCompra = this.fidelizacionSvc.obtenerUltimaCompra(clienteId);
    if(!ultimaCompra) return false;
    const hoy = new Date();
    const diffDias = Math.floor((hoy.getTime()-ultimaCompra.getTime())/(1000 *3600 * 24));
    return diffDias > 30;
  }
}
