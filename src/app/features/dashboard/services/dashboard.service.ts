import { Injectable, inject, computed } from '@angular/core';
import { FidelizacionService } from '../../fidelizacion/services/fidelizacion.service';
import { ClienteService } from '../../clientes/services/cliente.service';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private fidelizacionSvc = inject(FidelizacionService);
  private clienteSvc = inject(ClienteService);

  readonly totalVentas = computed(() => {
    return this.fidelizacionSvc.compras().reduce((sum, c) => sum + (c.montoFinal || 0), 0);
  });

  readonly totalDescuentosOtorgados = computed(() => {
    return this.fidelizacionSvc.compras().reduce((sum, c) => {
      const descuento = (c.monto || 0) - (c.montoFinal || 0);
      return sum + (descuento > 0 ? descuento : 0);
    }, 0);
  });

  // NUEVO: Total de compras registradas
  readonly totalCompras = computed(() => this.fidelizacionSvc.compras().length);

  readonly descuentosUsados = computed(() =>
    this.fidelizacionSvc.descuentos().filter(d => d.estado === 'usado').length
  );

  readonly descuentosDisponibles = computed(() =>
    this.fidelizacionSvc.descuentos().filter(d => d.estado === 'disponible').length
  );

  readonly topClientes = computed(() => {
    const clientes = this.clienteSvc.clientes();
    return [...clientes]
      .sort((a, b) => b.comprasTotales - a.comprasTotales)
      .slice(0, 5);
  });

  readonly comprasPorDia = computed(() => {
    const compras = this.fidelizacionSvc.compras();
    const hoy = new Date();
    const hace7Dias = new Date();
    hace7Dias.setDate(hoy.getDate() - 7);

    const recientes = compras.filter(c => new Date(c.fecha) >= hace7Dias);

    const agrupadas = recientes.reduce((acc, compra) => {
      const fechaStr = new Date(compra.fecha).toISOString().split('T')[0];
      acc[fechaStr] = (acc[fechaStr] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(agrupadas)
      .map(([fecha, cantidad]) => ({ fecha, cantidad }))
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
  });

  // NUEVO: Obtener el valor máximo de compras en un día para escalar el gráfico
  readonly maxComprasDia = computed(() => {
    const dias = this.comprasPorDia();
    if (dias.length === 0) return 1; // Evitar división por cero
    return Math.max(...dias.map(d => d.cantidad));
  });

  // 1. Ingresos del mes actual
  readonly ingresosMesActual = computed(() => {
    const ahora = new Date();
    const mesActual = ahora.getMonth();
    const anioActual = ahora.getFullYear();

    return this.fidelizacionSvc.compras()
      .filter(c => {
        const fecha = new Date(c.fecha);
        return fecha.getMonth() === mesActual && fecha.getFullYear() === anioActual;
      })
      .reduce((sum, c) => sum + (c.montoFinal || 0), 0);
  });

  // 2. Tasa de conversión de descuentos (Usados vs Generados)
  readonly tasaCanje = computed(() => {
    const usados = this.descuentosUsados();
    const total = usados + this.descuentosDisponibles();
    if (total === 0) return 0;
    return Math.round((usados / total) * 100);
  });

  // 3. Ingresos de los últimos 7 días (agrupados por fecha)
  readonly ingresosPorDia = computed(() => {
    const compras = this.fidelizacionSvc.compras();
    const hoy = new Date();
    const hace7Dias = new Date();
    hace7Dias.setDate(hoy.getDate() - 7);

    const recientes = compras.filter(c => new Date(c.fecha) >= hace7Dias);

    const agrupadas = recientes.reduce((acc, compra) => {
      const fechaStr = new Date(compra.fecha).toISOString().split('T')[0];
      acc[fechaStr] = (acc[fechaStr] || 0) + (compra.montoFinal || 0);
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(agrupadas)
      .map(([fecha, monto]) => ({ fecha, monto }))
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
  });

  // 4. Máximo ingreso diario (para escalar el gráfico de dinero)
  readonly maxIngresoDia = computed(() => {
    const dias = this.ingresosPorDia();
    if (dias.length === 0) return 1;
    return Math.max(...dias.map(d => d.monto));
  });

  // 5. Obtener clientes inactivos (más de 30 días sin comprar)
  readonly clientesEnRiesgo = computed(() => {
    const hoy = new Date();
    return this.clienteSvc.clientes().filter(c => {
      if (c.comprasTotales === 0) return false; // Si es nuevo, no está en riesgo

      // Buscamos su última compra
      const comprasCliente = this.fidelizacionSvc.compras().filter(comp => comp.clienteId === c.id);
      if (comprasCliente.length === 0) return false;

      const ultimaCompra = new Date(Math.max(...comprasCliente.map(comp => new Date(comp.fecha).getTime())));
      const diffDias = Math.floor((hoy.getTime() - ultimaCompra.getTime()) / (1000 * 3600 * 24));

      return diffDias > 30;
    });
  });

  // 6. Generar y descargar el CSV de Clientes
  exportarClientesCSV(): void {
    const clientes = this.clienteSvc.clientes();
    if (clientes.length === 0) return;

    // Encabezados del CSV (usamos ; para que Excel en español lo lea bien)
    let csvContent = "Código;Nombre;Teléfono;Email;Compras Totales;Descuentos Disponibles;Fecha Registro\n";

    // Filas
    clientes.forEach(c => {
      const fecha = new Date(c.createdAt).toLocaleDateString();
      csvContent += `${c.codigo};${c.nombre};${c.telefono || ''};${c.email || ''};${c.comprasTotales};${c.descuentosDisponibles};${fecha}\n`;
    });

    // Descargar archivo
    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' }); // \uFEFF es para tildes
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Clientes_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}
