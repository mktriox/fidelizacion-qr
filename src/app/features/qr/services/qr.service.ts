import { Injectable, inject, signal } from '@angular/core';
import { CodigoQR, TipoQR } from '../../../core/models/codigo-qr.model';
import { ClienteService } from '../../clientes/services/cliente.service';
import {StorageService} from "../../../core/services/storage.service";

@Injectable({ providedIn: 'root' })
export class QRService {
  static readonly MAX_PARAMS = 10;
  private storage = inject(StorageService);
  private clienteSvc = inject(ClienteService);
  private readonly KEY = 'fid_qrs';

  private _qrs = signal<CodigoQR[]>(this.storage.get<CodigoQR[]>(this.KEY) ?? []);
  readonly qrs = this._qrs.asReadonly();

  construirContenido(
    tipo: TipoQR,
    contenidoBase: string,
    parametros: Record<string, string>,
    clienteId?: string
  ): string {
    const numParams = Object.keys(parametros).length;
    if (numParams > QRService.MAX_PARAMS) {
      throw new Error(`Máximo ${QRService.MAX_PARAMS} parámetros permitidos`);
    }

    switch (tipo) {
      case 'url': {
        const base = contenidoBase.trim();
        if (!base) throw new Error('La URL base es obligatoria');
        try {
          const url = new URL(base);
          Object.entries(parametros).forEach(([k, v]) => url.searchParams.set(k, v));
          return url.toString();
        } catch {
          const qs = new URLSearchParams(parametros).toString();
          return qs ? `${base}?${qs}` : base;
        }
      }
      case 'texto': {
        const base = contenidoBase.trim();
        if (!base) throw new Error('El texto es obligatorio');
        const extra = Object.entries(parametros)
          .map(([k, v]) => `${k}=${v}`)
          .join('; ');
        return extra ? `${base}\n${extra}` : base;
      }
      case 'cliente': {
        if (!clienteId) throw new Error('Se requiere seleccionar un cliente');
        const c = this.clienteSvc.obtenerPorId(clienteId);
        if (!c) throw new Error('Cliente no encontrado');
        return JSON.stringify({
          tipo: 'fidelizacion',
          clienteId: c.id,
          nombre: c.nombre,
          compras: c.comprasTotales,
          descuentos: c.descuentosDisponibles,
          ...parametros
        });
      }
      default:
        throw new Error(`Tipo QR no soportado: ${tipo}`);
    }
  }

  guardar(data: Omit<CodigoQR, 'id' | 'createdAt'>): CodigoQR {
    const qr: CodigoQR = {
      ...data,
      id: `QR-${Date.now()}`,
      createdAt: new Date()
    };
    this._qrs.update(list => [...list, qr]);
    this.storage.set(this.KEY, this._qrs());
    return qr;
  }

  eliminar(id: string): void {
    this._qrs.update(list => list.filter(q => q.id !== id));
    this.storage.set(this.KEY, this._qrs());
  }
}
