import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { QRCodeModule} from 'angularx-qrcode';
import { QRService } from '../../services/qr.service';
import { ClienteService } from '../../../clientes/services/cliente.service';
import { TipoQR } from '../../../../core/models/codigo-qr.model';
import { NotificationService } from '../../../../core/services/notification.service';
import { SafeUrl } from '@angular/platform-browser';

interface Parametro {
  clave: string;
  valor: string;
}

@Component({
  selector: 'app-generador-qr',
  standalone: true,
  imports: [CommonModule, FormsModule, QRCodeModule ],
  templateUrl: './generador-qr.component.html',
  styles: [`
    .qr-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 20px;
      background: #f8fafc;
      border-radius: var(--radius);
      border: 2px dashed var(--border);
      margin-top: 16px;
      gap: 12px;
    }
    .param-row {
      display: grid;
      grid-template-columns: 1fr 1fr auto;
      gap: 8px;
      margin-bottom: 8px;
    }
    .qr-box canvas, .qr-box img { max-width: 100%; }
  `]
})
export class GeneradorQrComponent {
  private qrSvc = inject(QRService);
  private clienteSvc = inject(ClienteService);
  private notify = inject(NotificationService);

  readonly maxParams = QRService.MAX_PARAMS;
  readonly clientes = this.clienteSvc.clientes;

  tipo: TipoQR = 'url';
  contenidoBase = '';
  clienteId = '';
  parametros: Parametro[] = [{ clave: '', valor: '' }];

  qrData = signal<string>('');
  qrDownloadUrl = signal<SafeUrl>('');

  agregarParametro(): void {
    if (this.parametros.length >= this.maxParams) {
      this.notify.error(`Máximo ${this.maxParams} parámetros`);
      return;
    }
    this.parametros.push({ clave: '', valor: '' });
  }

  eliminarParametro(i: number): void {
    this.parametros.splice(i, 1);
  }

  generar(): void {
    const params: Record<string, string> = {};
    this.parametros.forEach(p => {
      const k = p.clave.trim();
      if (k) params[k] = p.valor.trim();
    });

    try {
      const contenido = this.qrSvc.construirContenido(
        this.tipo,
        this.contenidoBase,
        params,
        this.clienteId || undefined
      );
      this.qrData.set(contenido);

      this.qrSvc.guardar({
        tipo: this.tipo,
        contenidoBase: this.contenidoBase,
        parametros: params,
        clienteId: this.clienteId || undefined
      });

      this.notify.success('QR generado ✅');
    } catch (e: any) {
      this.notify.error(e.message);
    }
  }

  onQrUrl(url: SafeUrl): void {
    this.qrDownloadUrl.set(url);
  }

  get contadorParams(): string {
    return `${this.parametros.length}/${this.maxParams}`;
  }
}
