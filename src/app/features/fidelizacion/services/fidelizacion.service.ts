import { Injectable, inject, signal, computed } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';
import { ClienteService } from '../../clientes/services/cliente.service';
import { Configuracion } from '../../../core/models/configuracion.model';
import { Compra } from '../../../core/models/compra.model';
import { Descuento } from '../../../core/models/descuento.model';

@Injectable({ providedIn: 'root' })
export class FidelizacionService {
  private supa = inject(SupabaseService);
  private clienteSvc = inject(ClienteService);

  private _config = signal<Configuracion>({ metaCompras: 10, porcentajeDescuento: 15, maxParametrosQR: 10 });
  readonly config = this._config.asReadonly();

  private _compras = signal<Compra[]>([]);
  readonly compras = this._compras.asReadonly();

  private _descuentos = signal<Descuento[]>([]);
  readonly descuentos = this._descuentos.asReadonly();

  constructor() {
    setTimeout(() => {
      this.cargarDatos();
    }, 150)
  }

  async cargarDatos() {
    if (!this.supa.supabase) {
      setTimeout(() => this.cargarDatos(), 200);
      return;
    }
    // Cargar compras
    const { data: comprasData } = await this.supa.supabase.from('compras').select('*');
    if (comprasData) {
      this._compras.set(comprasData.map(c => ({
        id: c.id, clienteId: c.cliente_id, monto: c.monto, montoFinal: c.monto_final,
        descuentoAplicado: c.descuento_aplicado, nota: c.nota, fecha: new Date(c.fecha),
        generoDescuento: c.genero_descuento
      })));
    }

    // Cargar descuentos
    const { data: descData } = await this.supa.supabase.from('descuentos').select('*');
    if (descData) {
      this._descuentos.set(descData.map(d => ({
        id: d.id, clienteId: d.cliente_id, porcentaje: d.porcentaje, codigo: d.codigo,
        estado: d.estado, fechaOtorgado: new Date(d.fecha_otorgado),
        fechaUso: d.fecha_uso ? new Date(d.fecha_uso) : undefined,
        fechaExpiracion: d.fecha_expiracion ? new Date(d.fecha_expiracion) : undefined,
        compraOrigenId: d.compra_origen_id, compraUsoId: d.compra_uso_id
      })));
    }
  }

  // --- Obtener datos ---
  obtenerComprasPorCliente(clienteId: string): Compra[] {
    return this._compras().filter(c => c.clienteId === clienteId);
  }

  obtenerDescuentosDisponibles(clienteId: string): Descuento[] {
    return this._descuentos().filter(d => d.clienteId === clienteId && d.estado === 'disponible');
  }

  obtenerNivel(clienteId: string): 'bronce' | 'plata' | 'oro' {
    const cliente = this.clienteSvc.obtenerPorId(clienteId);
    if (!cliente) return 'bronce';
    if (cliente.comprasTotales >= 50) return 'oro';
    if (cliente.comprasTotales >= 20) return 'plata';
    return 'bronce';
  }

  // --- Registrar compra normal (+1) ---
  async registrarCompra(clienteId: string, monto = 0, nota?: string): Promise<void> {
    const cfg = this._config();
    const cliente = this.clienteSvc.obtenerPorId(clienteId);
    if (!cliente || !cliente.activo) throw new Error('Cliente no válido');

    const nuevaCompraNumero = cliente.comprasTotales + 1;
    const completaCiclo = nuevaCompraNumero % cfg.metaCompras === 0;

    const compraId = `CMP-${Date.now()}`;
    const nuevaCompra: Compra = {
      id: compraId, clienteId, monto, montoFinal: monto, descuentoAplicado: 0,
      nota, fecha: new Date(), generoDescuento: completaCiclo
    };

    // 1. Guardar Compra en Supabase
    const { error: errCompra } = await this.supa.supabase.from('compras').insert({
      id: compraId, cliente_id: clienteId, monto, monto_final: monto,
      descuento_aplicado: 0, nota, genero_descuento: completaCiclo
    });
    if (errCompra) throw new Error(errCompra.message);
    this._compras.update(list => [...list, nuevaCompra]);

    // 2. Actualizar contador del cliente
    await this.clienteSvc.actualizar(clienteId, { comprasTotales: nuevaCompraNumero });

    // 3. Si completa ciclo, generar Descuento
    if (completaCiclo) {
      const fechaExp = new Date();
      fechaExp.setDate(fechaExp.getDate() + 30);
      const descId = `DSC-${Date.now()}`;
      const nuevoDesc: Descuento = {
        id: descId, clienteId, porcentaje: cfg.porcentajeDescuento,
        codigo: `DESC-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        estado: 'disponible', fechaOtorgado: new Date(), fechaExpiracion: fechaExp,
        compraOrigenId: compraId
      };

      await this.supa.supabase.from('descuentos').insert({
        id: descId, cliente_id: clienteId, porcentaje: nuevoDesc.porcentaje,
        codigo: nuevoDesc.codigo, estado: 'disponible',
        fecha_expiracion: fechaExp.toISOString(), compra_origen_id: compraId
      });
      this._descuentos.update(list => [...list, nuevoDesc]);

      const clienteActual = this.clienteSvc.obtenerPorId(clienteId)!;
      await this.clienteSvc.actualizar(clienteId, {
        descuentosDisponibles: clienteActual.descuentosDisponibles + 1
      });
    }
  }

  // --- Usar Descuento (registra compra con monto final y quema cupón) ---
  async registrarCompraConDescuento(clienteId: string, monto: number, descuentoId: string): Promise<void> {
    const descuento = this._descuentos().find(d => d.id === descuentoId && d.estado === 'disponible');
    if (!descuento) throw new Error('Descuento no válido o ya usado');

    const montoFinal = +(monto * (1 - descuento.porcentaje / 100)).toFixed(2);
    const compraId = `CMP-${Date.now()}`;

    // 1. Registrar compra (pero sin sumar al contador de fidelización, por eso genero_descuento: false)
    const { error: errCompra } = await this.supa.supabase.from('compras').insert({
      id: compraId, cliente_id: clienteId, monto, monto_final: montoFinal,
      descuento_aplicado: descuento.porcentaje, nota: 'Compra con descuento', genero_descuento: false
    });
    if (errCompra) throw new Error(errCompra.message);

    this._compras.update(list => [...list, {
      id: compraId, clienteId, monto, montoFinal, descuentoAplicado: descuento.porcentaje,
      nota: 'Compra con descuento', fecha: new Date(), generoDescuento: false
    }]);

    // 2. Quemar cupón
    const { error: errDesc } = await this.supa.supabase.from('descuentos')
      .update({ estado: 'usado', fecha_uso: new Date().toISOString(), compra_uso_id: compraId })
      .eq('id', descuentoId);
    if (errDesc) throw new Error(errDesc.message);

    this._descuentos.update(list => list.map(d =>
      d.id === descuentoId ? { ...d, estado: 'usado', fechaUso: new Date(), compraUsoId: compraId } : d
    ));

    // 3. Restar descuento al cliente
    const cliente = this.clienteSvc.obtenerPorId(clienteId)!;
    await this.clienteSvc.actualizar(clienteId, {
      descuentosDisponibles: Math.max(0, cliente.descuentosDisponibles - 1)
    });
  }

  // Obtener el progreso del cliente para la barra visual
  obtenerProgreso(clienteId: string): { actual: number; meta: number; porcentaje: number } {
    const cliente = this.clienteSvc.obtenerPorId(clienteId);
    const meta = this._config().metaCompras;
    if (!cliente) return { actual: 0, meta, porcentaje: 0 };
    const actual = cliente.comprasTotales % meta;
    return { actual, meta, porcentaje: (actual / meta) * 100 };
  }

  // Obtener la última compra (usado para la etiqueta de Inactivo)
  obtenerUltimaCompra(clienteId: string): Date | null {
    const compras = this._compras().filter(c => c.clienteId === clienteId);
    if (compras.length === 0) return null;
    return new Date(Math.max(...compras.map(c => new Date(c.fecha).getTime())));
  }

  // Actualizar la configuración global (Meta y Porcentaje)
  actualizarConfig(cambios: Partial<Configuracion>): void {
    const nueva: Configuracion = { ...this._config(), ...cambios };
    if (nueva.metaCompras < 1) throw new Error('La meta debe ser ≥ 1');
    if (nueva.porcentajeDescuento < 1 || nueva.porcentajeDescuento > 100) {
      throw new Error('El % debe estar entre 1 y 100');
    }
    this._config.set(nueva);
    // Nota: Deberías guardar esto en Supabase en una tabla 'configuracion' si quieres que sea persistente.
    localStorage.setItem('fid_config', JSON.stringify(nueva));
  }

  // Resetear todo (Borrar base de datos Supabase)
  async resetearTodo(): Promise<void> {
    // Borrar registros de Supabase
    await this.supa.supabase.from('compras').delete().neq('id', '0');
    await this.supa.supabase.from('descuentos').delete().neq('id', '0');
    await this.supa.supabase.from('clientes').delete().neq('id', '0');

    // Limpiar estado local
    this._compras.set([]);
    this._descuentos.set([]);
    this.clienteSvc.clientes().forEach(c => this.clienteSvc.eliminar(c.id));

    this._config.set({ metaCompras: 10, porcentajeDescuento: 15, maxParametrosQR: 10 });
  }
}
