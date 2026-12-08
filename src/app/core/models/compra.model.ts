export interface Compra {
  id: string;
  clienteId: string;
  monto: number;
  montoFinal: number;
  descuentoAplicado: number;
  nota?: string;
  fecha: Date;
  generoDescuento: boolean;
}
