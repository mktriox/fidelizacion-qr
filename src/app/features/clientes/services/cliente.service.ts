import { Injectable, inject, signal, computed } from '@angular/core';
import { SupabaseService } from '../../../core/services/supabase.service';
import { Cliente } from '../../../core/models/cliente.model';

@Injectable({ providedIn: 'root' })
export class ClienteService {
  public supa = inject(SupabaseService);

  private _clientes = signal<Cliente[]>([]);
  readonly clientes = this._clientes.asReadonly();
  readonly total = computed(() => this._clientes().length);

  constructor() {
    // Llamada directa al iniciar el servicio
    this.cargarClientes();
  }

  async cargarClientes(): Promise<void> {
    console.log('Buscando clientes en Supabase...');

    const { data, error } = await this.supa.supabase
      .from('clientes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error cargando clientes:', error);
      return;
    }

    if (data) {
      console.log('Clientes recibidos:', data);
      const clientesMapeados: Cliente[] = data.map(c => ({
        id: c.id,
        codigo: c.codigo,
        nombre: c.nombre,
        telefono: c.telefono,
        email: c.email,
        comprasTotales: c.compras_totales,
        descuentosDisponibles: c.descuentos_disponibles,
        activo: c.activo,
        createdAt: new Date(c.created_at),
        updatedAt: new Date(c.updated_at)
      }));
      this._clientes.set(clientesMapeados);
    }
  }

  obtenerPorId(id: string): Cliente | undefined {
    return this._clientes().find(c => c.id === id);
  }

  async crear(datos: Pick<Cliente, 'nombre' | 'telefono' | 'email'>): Promise<Cliente> {
    const nombre = datos.nombre.trim();
    if (!nombre) throw new Error('El nombre es obligatorio');

    if (this._clientes().some(c => c.nombre.toLowerCase() === nombre.toLowerCase())) {
      throw new Error('Ya existe un cliente con ese nombre');
    }

    const timestamp = Date.now();
    const sufijo = timestamp.toString().slice(-6);
    const codigo = `CLI-${sufijo}`;
    const id = crypto.randomUUID();

    const nuevo: Cliente = {
      id: id,
      codigo,
      nombre,
      telefono: datos.telefono?.trim(),
      email: datos.email?.trim(),
      comprasTotales: 0,
      descuentosDisponibles: 0,
      activo: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const { error } = await this.supa.supabase.from('clientes').upsert({
      id: nuevo.id,
      codigo: nuevo.codigo,
      nombre: nuevo.nombre,
      telefono: nuevo.telefono,
      email: nuevo.email,
      compras_totales: nuevo.comprasTotales,
      descuentos_disponibles: nuevo.descuentosDisponibles,
      activo: nuevo.activo
    });

    if (error) throw new Error(error.message);

    this._clientes.update(list => [nuevo, ...list]);
    return nuevo;
  }

  async actualizar(id: string, cambios: Partial<Cliente>): Promise<void> {
    const updateData: any = {};
    if (cambios.nombre !== undefined) updateData.nombre = cambios.nombre;
    if (cambios.telefono !== undefined) updateData.telefono = cambios.telefono;
    if (cambios.email !== undefined) updateData.email = cambios.email;
    if (cambios.comprasTotales !== undefined) updateData.compras_totales = cambios.comprasTotales;
    if (cambios.descuentosDisponibles !== undefined) updateData.descuentos_disponibles = cambios.descuentosDisponibles;
    if (cambios.activo !== undefined) updateData.activo = cambios.activo;

    updateData.updated_at = new Date().toISOString();

    const { error } = await this.supa.supabase
      .from('clientes')
      .update(updateData)
      .eq('id', id);

    if (error) console.error('Error actualizando cliente:', error);

    this._clientes.update(list =>
      list.map(c => c.id === id ? { ...c, ...cambios, updatedAt: new Date() } : c)
    );
  }

  async eliminar(id: string): Promise<void> {
    const { error } = await this.supa.supabase
      .from('clientes')
      .delete()
      .eq('id', id);

    if (error) console.error('Error eliminando cliente:', error);

    this._clientes.update(list => list.filter(c => c.id !== id));
  }
}
