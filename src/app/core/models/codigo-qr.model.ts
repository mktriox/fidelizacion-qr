export type TipoQR = 'url' | 'texto' | 'cliente';

export interface CodigoQR {
  id: string;
  tipo: TipoQR;
  contenidoBase: string;
  parametros: Record<string, string>;
  clienteId?: string;
  imagenDataUrl?: string;
  createdAt: Date;
}
