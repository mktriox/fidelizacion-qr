import {Pipe, PipeTransform} from "@angular/core";
import {EstadoDescuento} from "../../core/models/descuento.model";

@Pipe({
  name: 'estadoDescuento',
  standalone: true
})

export class EstadoDescuentoPipe implements PipeTransform {
  transform(estado: EstadoDescuento): string {
   switch (estado){
     case 'disponible': return '✅ Disponible';
     case 'usado':      return '✔️ Usado';
     case 'expirado':   return '⏰ Expirado';
     default:           return estado;
   }
  }
}
