export type NivelCliente = 'bronce' | 'plata' | 'oro';

export interface Cliente {
  id: string;
  codigo: string;
  nombre: string;
  telefono?: string;
  email?: string;
  comprasTotales: number;
  descuentosDisponibles: number;
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
}
