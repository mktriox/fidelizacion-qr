export type EstadoDescuento = 'disponible' | 'usado' | 'expirado';

export interface Descuento {
  id: string;
  clienteId: string;
  porcentaje: number;
  codigo: string;
  estado: EstadoDescuento;
  fechaOtorgado: Date;
  fechaUso?: Date;
  fechaExpiracion?: Date;
  compraOrigenId?: string;
  compraUsoId?: string;
}
