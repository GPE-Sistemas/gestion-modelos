import { z } from 'zod';
import { ClienteSchema, ICliente } from './cliente';
import { PuntoCoord } from '../auxiliares/geojson';
import { TipoDestinoSchema } from './cliente-externo';
import { MonedaFacturacionSchema } from './facturacion-cliente';
import {
  AlicuotaLiquidacionSchema,
  LineaLiquidacionSchema,
  OrigenLiquidacionSchema,
  TipoCambioLiquidacionSchema,
  ValidacionLiquidacionSchema,
} from './liquidacion';

export const AgrupacionTiempoSchema = z.enum([
  'Diario',
  'Semanal',
  'Mensual',
  'Anual',
  'Horario',
  'Rango', // franja de duración arbitraria; ver `rangoMinutos`
]);
export type AgrupacionTiempo = z.infer<typeof AgrupacionTiempoSchema>;

export const AgrupacionResumenSchema = z.enum([
  'Cliente',
  'Grupo',
  'Individual',
]);
export type AgrupacionResumen = z.infer<typeof AgrupacionResumenSchema>;

export const TipoResumenDatosSchema = z.enum([
  'Consumo Mensual Luminarias',
  'Encendido Diario Luminarias',
  'Informe Diario Luminarias',
  'Consumo Mensual Combustible Vehículos',
  'Temperatura Horaria Vehículos',
  'Combustible Horario Vehículos',
  'Informe Cargas Combustible',
  'Informe Eventos Sospechosos Combustible',
  'Informe Mensual Flota Combustible',
  'Rendimiento Combustible Vehículos',
  'Gastos del Cliente',
  'Liquidación del Cliente', // Borrador de ILiquidacion, recalculable
  //Downlinks: métricas de sistema (bolsa de samples) + detalle por luminaria ──
  'Downlinks Métricas Sistema',
  'Downlinks Luminaria',
  //Gateways: degradación de envío de stats (recibidos vs esperados) ──
  'Gateway Stats',
]);
export type TipoResumenDatos = z.infer<typeof TipoResumenDatosSchema>;

export const TipoEntidadResumenSchema = z.enum([
  'Luminaria',
  'Puesta',
  'Vehículo',
  'Alarma',
  'Gateway',
]);
export type TipoEntidadResumen = z.infer<typeof TipoEntidadResumenSchema>;

export const MonedaResumenSchema = z.enum(['ARS', 'USD']);
export type MonedaResumen = z.infer<typeof MonedaResumenSchema>;

/* ────────────────────────────────────────────────
 *  RESÚMENES
 * ────────────────────────────────────────────────*/

export const ConsumoMensualLuminariasSchema = z.object({
  consumoTotal: z.number().optional(),
  totalDispositivos: z.number().optional(),
});
export type IConsumoMensualLuminarias = z.infer<
  typeof ConsumoMensualLuminariasSchema
>;

export const EncendidoDiarioLuminariasSchema = z.object({
  tiempoEncendidoTotal: z.number().optional(),
  totalDispositivos: z.number().optional(),
  tiempoEncendidoPromedio: z.number().optional(),
});
export type IEncendidoDiarioLuminarias = z.infer<
  typeof EncendidoDiarioLuminariasSchema
>;

// Foto del parque de un cliente en el momento en que se arma el informe (el
// cron lo hace a las 7:00 de Argentina). Sale del estado calculado que el
// backend guarda en cada luminaria (`luminaria.estado`), igual que los tableros.
// Cada documento cuenta sólo las luminarias propias del cliente: para un cliente
// con hijos se suman los documentos de toda su jerarquía.
export const InformeDiarioLuminariasSchema = z.object({
  // Generales
  totalLuminarias: z.number().optional(),

  // Luminarias por estado calculado (`luminaria.estado.codigo`). La que todavía
  // no tiene estado calculado va en `sinCalcular`, y no entra en ningún otro.
  luminariasPorEstado: z
    .object({
      sinNodo: z.number().optional(), // 0
      errorComunicacion: z.number().optional(), // 1
      errorEncendido: z.number().optional(), // 2
      alarma: z.number().optional(), // 3
      encendida: z.number().optional(), // 4
      apagada: z.number().optional(), // 5
      sinCalcular: z.number().optional(),
    })
    .optional(),

  // Encendido / Apagado (`luminaria.estado.encendida`: true, false o sin dato)
  luminariasEncendidas: z.number().optional(),
  luminariasApagadas: z.number().optional(),
  sinDatoEncendido: z.number().optional(),

  // Conectividad. Desconectadas: las que están en «Error de comunicación»
  // (pasaron su tiempo límite de comunicación). Conectadas: las demás que
  // tienen nodo.
  luminariasConectadas: z.number().optional(),
  luminariasDesconectadas: z.number().optional(),

  // Condición administrativa (`luminaria.estadoOperativo`)
  luminariasOperativas: z.number().optional(),
  luminariasEnMantenimiento: z.number().optional(),
  sinEstado: z.number().optional(), // Sin `estadoOperativo` asignado

  // Sin uso: el consumo se informa desde los resúmenes de consumo
  consumoTotal: z.number().optional(),

  // Alarmas. `luminariasConAlarmas`: las que están en estado «Alarma».
  // `tiposAlarmas`: luminarias con cada alarma activa, estén en el estado que
  // estén (una con error de comunicación también puede tener alarmas).
  luminariasConAlarmas: z.number().optional(),
  tiposAlarmas: z.record(z.string(), z.number()).optional(), // { 'Sobretensión': 2, 'Potencia baja': 1 }

  // Sin energía de red: el último reporte periódico trae energiaExterna === false.
  // Sólo lo informan los nodos que miden la energía de red.
  luminariasConCortesEnergia: z.number().optional(),
});
export type IInformeDiarioLuminarias = z.infer<
  typeof InformeDiarioLuminariasSchema
>;

export const TemperaturaHorariaVehiculoSchema = z.object({
  temperaturaPromedio: z.number().optional(), // °C promedio de la hora
  temperaturaMin: z.number().optional(), // °C mínima de la hora
  temperaturaMax: z.number().optional(), // °C máxima de la hora
  cantidadReportes: z.number().optional(), // cantidad de reportes procesados
});
export type ITemperaturaHorariaVehiculo = z.infer<
  typeof TemperaturaHorariaVehiculoSchema
>;

export const CombustibleHorarioVehiculoSchema = z.object({
  // Total (suma de sensores conectados)
  nivelPromedio: z.number().optional(), // nivel promedio de la hora
  nivelMin: z.number().optional(), // nivel mínimo de la hora
  nivelMax: z.number().optional(), // nivel máximo de la hora
  // Por sensor (1-4). Se omiten si el sensor no reportó en la hora.
  nivelPromedio1: z.number().optional(),
  nivelMin1: z.number().optional(),
  nivelMax1: z.number().optional(),
  nivelPromedio2: z.number().optional(),
  nivelMin2: z.number().optional(),
  nivelMax2: z.number().optional(),
  nivelPromedio3: z.number().optional(),
  nivelMin3: z.number().optional(),
  nivelMax3: z.number().optional(),
  nivelPromedio4: z.number().optional(),
  nivelMin4: z.number().optional(),
  nivelMax4: z.number().optional(),
  cantidadReportes: z.number().optional(), // cantidad de reportes procesados (del Total)
  minutosIgnicion: z.number().optional(), // minutos con motor encendido en la hora (ignición del Tracker 4G)
});
export type ICombustibleHorarioVehiculo = z.infer<
  typeof CombustibleHorarioVehiculoSchema
>;

/* ────────────────────────────────────────────────
 *  COMBUSTIBLE — CARGAS
 * ────────────────────────────────────────────────*/

const PuntoGeojsonSchema = z.object({
  type: z.literal('Point'),
  coordinates: PuntoCoord,
});

export const EventoCargaCombustibleSchema = z.object({
  idActivo: z.string().optional(),
  nombreActivo: z.string().optional(),
  fecha: z.string().optional(), // ISO timestamp del evento
  litrosCargados: z.number().optional(), // variacionCombustible (positivo)
  nivelPostCarga: z.number().optional(), // nivelPostVariacion
  odometro: z.number().optional(),
  geojson: PuntoGeojsonSchema.optional(),
  direccion: z.string().optional(),
  idSensor: z.number().optional(),
});
export type IEventoCargaCombustible = z.infer<
  typeof EventoCargaCombustibleSchema
>;

export const InformeCargasCombustibleSchema = z.object({
  totalCargas: z.number().optional(),
  totalLitrosCargados: z.number().optional(),
  vehiculosConCarga: z.number().optional(),
  cargas: z.array(EventoCargaCombustibleSchema).optional(),
});
export type IInformeCargasCombustible = z.infer<
  typeof InformeCargasCombustibleSchema
>;

/* ────────────────────────────────────────────────
 *  COMBUSTIBLE — EVENTOS SOSPECHOSOS (DESCARGAS)
 * ────────────────────────────────────────────────*/

export const EventoDescargaCombustibleSchema = z.object({
  idActivo: z.string().optional(),
  nombreActivo: z.string().optional(),
  fecha: z.string().optional(),
  litrosDescargados: z.number().optional(), // |variacionCombustible|
  nivelAntes: z.number().optional(),
  nivelDespues: z.number().optional(), // nivelPostVariacion
  odometro: z.number().optional(),
  geojson: PuntoGeojsonSchema.optional(),
  direccion: z.string().optional(),
  idSensor: z.number().optional(),
  // Validación contra el nivel medido (ver ValidacionDescargaCombustibleSchema
  // en reporte-generico.ts). Una falsa alarma no suma a los totales.
  falsaAlarma: z.boolean().optional(),
  caidaMedida: z.number().optional(), // litros que bajó de verdad el nivel
});
export type IEventoDescargaCombustible = z.infer<
  typeof EventoDescargaCombustibleSchema
>;

export const InformeEventosSospechososSchema = z.object({
  totalEventos: z.number().optional(), // solo descargas reales
  totalLitrosDescargados: z.number().optional(), // solo descargas reales
  vehiculosAfectados: z.number().optional(),
  totalFalsasAlarmas: z.number().optional(), // descartadas por la validación de nivel
  // Todas las descargas del período, reales y falsas alarmas (con `falsaAlarma`)
  eventos: z.array(EventoDescargaCombustibleSchema).optional(),
});
export type IInformeEventosSospechosos = z.infer<
  typeof InformeEventosSospechososSchema
>;

/* ────────────────────────────────────────────────
 *  COMBUSTIBLE — MENSUAL DE FLOTA
 * ────────────────────────────────────────────────*/

export const EstadisticaVehiculoCombustibleSchema = z.object({
  idActivo: z.string().optional(),
  nombreActivo: z.string().optional(),
  kmRecorridos: z.number().optional(),
  litrosCargados: z.number().optional(),
  litrosConsumidos: z.number().optional(), // balance del nivel (ver RendimientoCombustibleVehiculoSchema)
  rendimientoL100km: z.number().optional(), // litrosConsumidos / km (sin valor si no hay datos suficientes)
  cantidadCargas: z.number().optional(),
  cantidadEventosSospechosos: z.number().optional(),
});
export type IEstadisticaVehiculoCombustible = z.infer<
  typeof EstadisticaVehiculoCombustibleSchema
>;

export const InformeMensualFlotaCombustibleSchema = z.object({
  totalVehiculos: z.number().optional(),
  kmTotales: z.number().optional(),
  litrosTotales: z.number().optional(), // cargados
  litrosConsumidosTotales: z.number().optional(),
  rendimientoPromedio: z.number().optional(), // L/100km ponderado: consumidos / km de los vehículos con rendimiento
  cantidadCargas: z.number().optional(),
  cantidadEventosSospechosos: z.number().optional(),
  vehiculos: z.array(EstadisticaVehiculoCombustibleSchema).optional(),
});
export type IInformeMensualFlotaCombustible = z.infer<
  typeof InformeMensualFlotaCombustibleSchema
>;

export const ConsumoCombustibleVehiculosSchema = z.object({
  kmRecorridos: z.number().optional(), //km (obtenidos del odómetro de los reportes)
  consumoRuta: z.number().optional(), // litros cada 100 km (ruta) — snapshot del vehículo individual
  consumoCiudad: z.number().optional(), // litros cada 100 km (ciudad) — snapshot del vehículo individual
  consumoEstimado: z.number().optional(), // litros (según km y promedio de consumoRuta/consumoCiudad)
  consumoDeclarado: z.number().optional(), // litros (según lo cargado en los servicios del vehículo)
  consumoReal: z.number().optional(), // litros (según caídas de nivel del sensor, de 'Combustible Horario Vehículos')
  vehiculosConsiderados: z.number().optional(), // Vehículos totales analizados (mínimamente tenían odómetro)
  vehiculosConConsumo: z.number().optional(), // Vehículos que tenían consumo promedio y valores de odómetro
});
export type IConsumoCombustibleVehiculos = z.infer<
  typeof ConsumoCombustibleVehiculosSchema
>;

/* ────────────────────────────────────────────────
 *  COMBUSTIBLE — RENDIMIENTO (VENTANA MÓVIL)
 * ────────────────────────────────────────────────*/

// Un documento por vehículo (agrupacion 'Individual', agrupacionTiempo
// 'Rango', rangoMinutos = largo de la ventana) que el cron reescribe cada
// hora con los últimos N días. Método balance sobre 'Combustible Horario
// Vehículos': consumo = nivel inicial − nivel final + cargas − descargas
// reales. Los rendimientos quedan sin valor si no hay datos suficientes.
export const RendimientoCombustibleVehiculoSchema = z.object({
  diasVentana: z.number().optional(),
  litrosConsumidos: z.number().optional(),
  kmRecorridos: z.number().optional(), // diferencia de odómetro
  horasMotor: z.number().optional(), // suma de minutosIgnicion / 60
  rendimientoL100km: z.number().optional(),
  rendimientoKmL: z.number().optional(),
  rendimientoLh: z.number().optional(),
  nivelInicial: z.number().optional(),
  nivelFinal: z.number().optional(),
  cantidadCargas: z.number().optional(),
  litrosCargados: z.number().optional(),
  cantidadDescargas: z.number().optional(), // reales
  litrosDescargados: z.number().optional(), // reales
  cantidadFalsasAlarmas: z.number().optional(),
  coberturaHoras: z.number().optional(), // 0..1: horas con resumen / horas de la ventana
  datosSuficientes: z.boolean().optional(),
  // Motivo cuando datosSuficientes es false (poca cobertura, pocos km, odómetro anómalo…)
  motivoSinDatos: z.string().optional(),
});
export type IRendimientoCombustibleVehiculo = z.infer<
  typeof RendimientoCombustibleVehiculoSchema
>;

/* ────────────────────────────────────────────────
 *  GASTOS DEL CLIENTE
 * ────────────────────────────────────────────────*/

/** Cantidad de dispositivos de una categoría (sin costo). */
export const DetalleGastoCategoriaSchema = z.object({
  cantidadTotal: z.number().optional(), // dispositivos totales del cliente (ej. 100)
  cantidadFacturada: z.number().optional(), // los considerados/activos en el período (ej. 10)
  // Sólo cámaras: cada cámara cuenta 1 y una más por cada 4 canales superados
  // (1-4 canales = 1, 5-8 = 2, 9-12 = 3). `cantidadFacturada` sigue siendo la
  // cantidad de cámaras, que es lo que lee la vista Gastos.
  unidades: z.number().optional(),
});
export type IDetalleGastoCategoria = z.infer<
  typeof DetalleGastoCategoriaSchema
>;

/** Cantidad de dispositivos facturados de una categoría para un hijo. */
export const GastoHijoCategoriaSchema = z.object({
  cantidad: z.number().optional(), // dispositivos facturados del hijo
  unidades: z.number().optional(), // sólo cámaras, mismo criterio que en DetalleGastoCategoria
});
export type IGastoHijoCategoria = z.infer<typeof GastoHijoCategoriaSchema>;

/** Dispositivos que aportó un hijo directo en el período del resumen. */
export const GastoHijoResumenSchema = z.object({
  idCliente: z.string().optional(),
  nombre: z.string().optional(),
  total: z.number().optional(), // suma de cantidades facturadas de las 3 categorías
  // Desglose por categoría (cantidad facturada)
  trackers: GastoHijoCategoriaSchema.optional(),
  alarmas: GastoHijoCategoriaSchema.optional(),
  camaras: GastoHijoCategoriaSchema.optional(),
  // Luminarias que reportaron en el mes. No entra en `total`.
  luminarias: GastoHijoCategoriaSchema.optional(),
});
export type IGastoHijoResumen = z.infer<typeof GastoHijoResumenSchema>;

export const ResumenGastosClienteSchema = z.object({
  trackers: DetalleGastoCategoriaSchema.optional(),
  alarmas: DetalleGastoCategoriaSchema.optional(),
  camaras: DetalleGastoCategoriaSchema.optional(),
  // Luminarias que reportaron en el mes. No entra en `total`, que la vista
  // Gastos muestra tal cual.
  luminarias: DetalleGastoCategoriaSchema.optional(),
  total: z.number().optional(), // suma de cantidadFacturada de trackers, alarmas y cámaras (dispositivos)
  /** Desglose por hijo directo (no bonificado, no raíz independiente). */
  hijos: z.array(GastoHijoResumenSchema).optional(),
});
export type IResumenGastosCliente = z.infer<typeof ResumenGastosClienteSchema>;

/* ────────────────────────────────────────────────
 *  LIQUIDACIÓN DEL CLIENTE — el borrador
 *  Una por (emisor, pagador, día de cierre). idCliente del resumen = EMISOR.
 *  Se recalcula y se pisa; al emitir se copia a ILiquidacion. Las líneas de
 *  ajuste (esAjuste) las carga una persona y sobreviven al recálculo.
 * ────────────────────────────────────────────────*/

export const ResumenLiquidacionClienteSchema = z.object({
  // El PAGADOR del grupo
  idClienteDestino: z.string().optional(),
  tipoDestino: TipoDestinoSchema.optional(),
  // Los destinos que agrupa (el pagador más los que lo declaran en pagadoPor)
  idsClientesDestino: z.array(z.string()).optional(),
  origen: OrigenLiquidacionSchema.optional(), // Default 'Abono'
  // Con origen 'Venta' el borrador es uno por venta, no por (pagador, día)
  idVenta: z.string().optional(),
  fechaCierre: z.string().optional(), // El día que disparó el borrador (ISO)
  moneda: MonedaFacturacionSchema.optional(),
  lineas: z.array(LineaLiquidacionSchema).optional(),
  subtotal: z.number().optional(),
  descuentos: z.number().optional(),
  neto: z.number().optional(),
  porAlicuota: z.array(AlicuotaLiquidacionSchema).optional(),
  // Neto por categoría, para comparar contra el período anterior (#2 y #3)
  porCategoria: z.record(z.string(), z.number()).optional(),
  validaciones: z.array(ValidacionLiquidacionSchema).optional(), // Frenan la emisión
  advertencias: z.array(z.string()).optional(), // Informativas, no frenan
  idLiquidacionEmitida: z.string().optional(), // Seteado al emitir
  // El tipo de cambio que se usó al convertir (oficial o el manual)
  tipoCambio: TipoCambioLiquidacionSchema.optional(),
  // Cargado por una persona: pisa al oficial y sobrevive al recálculo
  tipoCambioManual: TipoCambioLiquidacionSchema.optional(),
});
export type IResumenLiquidacionCliente = z.infer<
  typeof ResumenLiquidacionClienteSchema
>;

/* ────────────────────────────────────────────────
 *  DOWNLINKS — métricas por franja de tiempo
 *  'Downlinks Métricas Sistema': bolsa de samples que ESPEJA las métricas que
 *  emite el servicio en vivo (mismos nombres/labels que MetricasEstado). Cada
 *  resumen es una franja horaria (agrupacion='Cliente'); sumando los samples de
 *  varias franjas se reconstruye el mismo `estado` que muestra el vivo → la UI
 *  usa las MISMAS secciones para cualquier período. El vivo es la instancia
 *  actual/no-cerrada de esta misma métrica.
 *  'Downlinks Luminaria': detalle por dispositivo (agrupacion='Individual').
 * ────────────────────────────────────────────────*/

// Un sample = valor de una métrica con sus labels (espejo de un sample de
// MetricasEstado.metricas[nombre].samples). Los labels replican los del vivo
// (p.ej. downlinks_sent_total{origen,tipo,objetivo}, downlinks_rate_limited_total
// {scope:'gw:<eui>'}) → el histórico conserva el mismo detalle fino.
export const MetricaSampleResumenSchema = z.object({
  metrica: z.string(), // nombre de la métrica (downlinks_sent_total, seq_*, ...)
  labels: z.record(z.string(), z.string()).optional(),
  valor: z.number(),
});
export type IMetricaSampleResumen = z.infer<typeof MetricaSampleResumenSchema>;

export const ResumenDownlinksSistemaSchema = z.object({
  // Deltas de la franja, con labels (mismos nombres que el vivo).
  samples: z.array(MetricaSampleResumenSchema).optional(),
  // Cola BullMQ (gauge): snapshot agregado de la franja (no es contador).
  colaProfundidadMax: z.number().optional(),
  colaProfundidadProm: z.number().optional(),
});
export type IResumenDownlinksSistema = z.infer<
  typeof ResumenDownlinksSistemaSchema
>;

// Por luminaria (info-detalle): forense por aspecto/puerto y convergencia.
export const ResumenDownlinksLuminariaSchema = z.object({
  porPuerto: z
    .array(
      z.object({
        puerto: z.number(),
        enviados: z.number().optional(),
        ackFalse: z.number().optional(),
        ecoTimeout: z.number().optional(),
      }),
    )
    .optional(),
  ackTrue: z.number().optional(),
  ackFalse: z.number().optional(),
  confirmadoPorUplink: z.number().optional(),
  forzados: z.number().optional(),
  reconciliaciones: z.number().optional(), // ciclos que actuaron sobre esta luminaria
  convergenciaSeg: z.number().optional(), // tiempo divergencia→Coincide en la franja
  cambiosDeseada: z.number().optional(), // ediciones de la config deseada (blanco móvil)
  // ── Costo de la tanda para ESTA luminaria (por franja) ──
  // `enviados` (arriba) cuenta downlinks; `pasos` cuenta pasos del plan. El
  // cociente es "envíos por paso": 1,0 es el piso teórico y 2,3 significa que
  // cada aspecto se mandó más de dos veces (P1 del 01/09).
  pasos: z.number().optional(), // pasos del plan resueltos en la franja
  pasosAgotados: z.number().optional(), // pasos que consumieron TODOS sus envíos sin señal
  convergenciaPlanSeg: z.number().optional(), // primer envío → último downlink del nodo (plan cerrado)
  puertosSet: z.number().optional(), // puertos SET distintos que el nodo recorrió
  puertosSetOk: z.number().optional(), // de esos, los que cerraron con veredicto favorable
  huerfanos: z.number().optional(), // downlinks emitidos después del veredicto de su paso
  esperaFilaSegMax: z.number().optional(), // peor espera en NUESTRA fila de envío (gauge de la franja)
});
export type IResumenDownlinksLuminaria = z.infer<
  typeof ResumenDownlinksLuminariaSchema
>;

/* ────────────────────────────────────────────────
 *  GATEWAY STATS — degradación de envío de stats por franja
 *  Cada gateway ChirpStack emite un `stats` cada `statsInterval` (default 30s),
 *  aunque no haya tráfico → heartbeat. En una franja de 10 min se espera
 *  `esperados = 600 / statsInterval`. `ratio = recibidos / esperados`.
 * ────────────────────────────────────────────────*/

export const EstadoSaludStatsSchema = z.enum([
  'ok', // ratio >= 0.9
  'degradado', // 0.5 <= ratio < 0.9
  'critico', // 0 < ratio < 0.5
  'sin_stats', // recibidos == 0 (gateway sin reportar en la franja)
]);
export type EstadoSaludStats = z.infer<typeof EstadoSaludStatsSchema>;

export const ResumenGatewayStatsSchema = z.object({
  statsRecibidos: z.number(), // stats recibidos en la franja
  statsEsperados: z.number(), // (rangoMinutos*60) / statsIntervalSeg — ej. 600/30 = 20
  ratioStats: z.number(), // recibidos / esperados, 0..1
  estadoSaludStats: EstadoSaludStatsSchema,
  statsIntervalSeg: z.number(), // intervalo usado para el cálculo
  intervalInferido: z.boolean().optional(), // true si no vino de ChirpStack
});
export type IResumenGatewayStats = z.infer<typeof ResumenGatewayStatsSchema>;

/* ────────────────────────────────────────────────
 *  MAPA DE TIPO DE RESUMEN
 * ────────────────────────────────────────────────*/

export type MapaResumenDatos = {
  'Consumo Mensual Luminarias': IConsumoMensualLuminarias;
  'Encendido Diario Luminarias': IEncendidoDiarioLuminarias;
  'Informe Diario Luminarias': IInformeDiarioLuminarias;
  'Consumo Mensual Combustible Vehículos': IConsumoCombustibleVehiculos;
  'Temperatura Horaria Vehículos': ITemperaturaHorariaVehiculo;
  'Combustible Horario Vehículos': ICombustibleHorarioVehiculo;
  'Informe Cargas Combustible': IInformeCargasCombustible;
  'Informe Eventos Sospechosos Combustible': IInformeEventosSospechosos;
  'Informe Mensual Flota Combustible': IInformeMensualFlotaCombustible;
  'Rendimiento Combustible Vehículos': IRendimientoCombustibleVehiculo;
  'Gastos del Cliente': IResumenGastosCliente;
  'Liquidación del Cliente': IResumenLiquidacionCliente;
  'Downlinks Métricas Sistema': IResumenDownlinksSistema;
  'Downlinks Luminaria': IResumenDownlinksLuminaria;
  'Gateway Stats': IResumenGatewayStats;
};

/* ────────────────────────────────────────────────
 *  BASE DEL RESUMEN (GENÉRICO)
 * ────────────────────────────────────────────────*/

export interface IResumenDatosBase<T extends keyof MapaResumenDatos> {
  _id?: string;
  idCliente?: string;
  idsAncestros?: string[];
  fechaCreacion?: string;

  tipo?: T;
  tipoEntidad?: TipoEntidadResumen;
  resumen?: MapaResumenDatos[T];
  agrupacion?: AgrupacionResumen;
  agrupacionTiempo?: AgrupacionTiempo;
  rangoMinutos?: number; //Duración del rango en minutos cuando agrupacionTiempo='Rango' (ej. 10).
  idsAsignados?: string[];
  periodoInicio?: string;
  periodoFin?: string;
  cerrado?: boolean; //indica que el resumen ya no se va a actualizar más

  //Populate
  cliente?: ICliente;
  ancestros?: ICliente[];
}

// Metadata de persistencia por `.meta()` — convención documentada arriba de
// `ProveedorSchema` en proveedor.ts. `x-collection` va en el z.union() de
// ResumenDatosSchema más abajo (una sola colección para las 15 variantes).
// Campos comunes a todas las variantes (sin tipo/resumen, que discriminan)
const ResumenDatosCamposSchema = z.object({
  _id: z.string().optional(),
  idCliente: z
    .string()
    .optional()
    .meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
  idsAncestros: z
    .array(z.string())
    .optional()
    .meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
  fechaCreacion: z.string().optional().meta({ 'x-bson': 'date' }),

  tipoEntidad: TipoEntidadResumenSchema.optional(),
  agrupacion: AgrupacionResumenSchema.optional(),
  agrupacionTiempo: AgrupacionTiempoSchema.optional(),

  rangoMinutos: z.number().optional(),
  // Cast a ObjectId pero sin virtual propio: el meta.go no tiene un populate
  // para este path (a diferencia de idCliente/idsAncestros).
  idsAsignados: z
    .array(z.string())
    .optional()
    .meta({ 'x-bson': 'objectId' }),
  periodoInicio: z.string().optional().meta({ 'x-bson': 'date' }),
  periodoFin: z.string().optional().meta({ 'x-bson': 'date' }),
  cerrado: z.boolean().optional(), //indica que el resumen ya no se va a actualizar más

  //Populate
  cliente: ClienteSchema.optional().meta({
    'x-populate': {
      ref: 'ClienteSchema',
      localField: 'idCliente',
      foreignField: '_id',
      justOne: true,
    },
  }),
  ancestros: z.array(ClienteSchema).optional().meta({
    'x-populate': {
      ref: 'ClienteSchema',
      localField: 'idsAncestros',
      foreignField: '_id',
      justOne: false,
    },
  }),
});

// `resumen` es @Prop({type: Object}) en el schema Mongoose legacy: adentro de
// un Mixed, Mongoose no declara NADA — no castea ni inicializa esos paths. Va
// anotado en las 15 variantes: el chequeo de drift hace la unión de las
// properties de la unión y avisa si dos variantes discrepan en la anotación.
const VarianteConsumoMensualLuminarias = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Consumo Mensual Luminarias').optional(),
  resumen: ConsumoMensualLuminariasSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteEncendidoDiarioLuminarias = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Encendido Diario Luminarias').optional(),
  resumen: EncendidoDiarioLuminariasSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteInformeDiarioLuminarias = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Informe Diario Luminarias').optional(),
  resumen: InformeDiarioLuminariasSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteConsumoMensualCombustibleVehiculos =
  ResumenDatosCamposSchema.extend({
    tipo: z.literal('Consumo Mensual Combustible Vehículos').optional(),
    resumen: ConsumoCombustibleVehiculosSchema.optional().meta({ 'x-bson': 'mixed' }),
  });
const VarianteTemperaturaHorariaVehiculos = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Temperatura Horaria Vehículos').optional(),
  resumen: TemperaturaHorariaVehiculoSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteCombustibleHorarioVehiculos = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Combustible Horario Vehículos').optional(),
  resumen: CombustibleHorarioVehiculoSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteInformeCargasCombustible = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Informe Cargas Combustible').optional(),
  resumen: InformeCargasCombustibleSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteInformeEventosSospechososCombustible =
  ResumenDatosCamposSchema.extend({
    tipo: z.literal('Informe Eventos Sospechosos Combustible').optional(),
    resumen: InformeEventosSospechososSchema.optional().meta({ 'x-bson': 'mixed' }),
  });
const VarianteInformeMensualFlotaCombustible = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Informe Mensual Flota Combustible').optional(),
  resumen: InformeMensualFlotaCombustibleSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteRendimientoCombustibleVehiculos =
  ResumenDatosCamposSchema.extend({
    tipo: z.literal('Rendimiento Combustible Vehículos').optional(),
    resumen: RendimientoCombustibleVehiculoSchema.optional().meta({ 'x-bson': 'mixed' }),
  });
const VarianteGastosDelCliente = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Gastos del Cliente').optional(),
  resumen: ResumenGastosClienteSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteLiquidacionDelCliente = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Liquidación del Cliente').optional(),
  resumen: ResumenLiquidacionClienteSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteDownlinksSistema = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Downlinks Métricas Sistema').optional(),
  resumen: ResumenDownlinksSistemaSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteDownlinksLuminaria = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Downlinks Luminaria').optional(),
  resumen: ResumenDownlinksLuminariaSchema.optional().meta({ 'x-bson': 'mixed' }),
});
const VarianteGatewayStats = ResumenDatosCamposSchema.extend({
  tipo: z.literal('Gateway Stats').optional(),
  resumen: ResumenGatewayStatsSchema.optional().meta({ 'x-bson': 'mixed' }),
});

/* ────────────────────────────────────────────────
 *  TIPO DISCRIMINADO
 * ────────────────────────────────────────────────*/

export const ResumenDatosSchema = z
  .union([
    VarianteConsumoMensualLuminarias,
    VarianteEncendidoDiarioLuminarias,
    VarianteInformeDiarioLuminarias,
    VarianteConsumoMensualCombustibleVehiculos,
    VarianteTemperaturaHorariaVehiculos,
    VarianteCombustibleHorarioVehiculos,
    VarianteInformeCargasCombustible,
    VarianteInformeEventosSospechososCombustible,
    VarianteInformeMensualFlotaCombustible,
    VarianteRendimientoCombustibleVehiculos,
    VarianteGastosDelCliente,
    VarianteLiquidacionDelCliente,
    VarianteDownlinksSistema,
    VarianteDownlinksLuminaria,
    VarianteGatewayStats,
  ])
  .meta({ 'x-collection': 'resumendatos' });
export type IResumenDatos = z.infer<typeof ResumenDatosSchema>;

/* ────────────────────────────────────────────────
 *  CREATE / UPDATE
 * ────────────────────────────────────────────────*/

const camposOmitidos: { _id: true; cliente: true; ancestros: true } = {
  _id: true,
  cliente: true,
  ancestros: true,
};

export const CreateResumenDatosSchema = z.union([
  VarianteConsumoMensualLuminarias.omit(camposOmitidos),
  VarianteEncendidoDiarioLuminarias.omit(camposOmitidos),
  VarianteInformeDiarioLuminarias.omit(camposOmitidos),
  VarianteConsumoMensualCombustibleVehiculos.omit(camposOmitidos),
  VarianteTemperaturaHorariaVehiculos.omit(camposOmitidos),
  VarianteCombustibleHorarioVehiculos.omit(camposOmitidos),
  VarianteInformeCargasCombustible.omit(camposOmitidos),
  VarianteInformeEventosSospechososCombustible.omit(camposOmitidos),
  VarianteInformeMensualFlotaCombustible.omit(camposOmitidos),
  VarianteGastosDelCliente.omit(camposOmitidos),
  VarianteLiquidacionDelCliente.omit(camposOmitidos),
  VarianteDownlinksSistema.omit(camposOmitidos),
  VarianteDownlinksLuminaria.omit(camposOmitidos),
  VarianteGatewayStats.omit(camposOmitidos),
]);
export type ICreateResumenDatos = z.infer<typeof CreateResumenDatosSchema>;

export const UpdateResumenDatosSchema = z.union([
  VarianteConsumoMensualLuminarias.omit(camposOmitidos),
  VarianteEncendidoDiarioLuminarias.omit(camposOmitidos),
  VarianteInformeDiarioLuminarias.omit(camposOmitidos),
  VarianteConsumoMensualCombustibleVehiculos.omit(camposOmitidos),
  VarianteTemperaturaHorariaVehiculos.omit(camposOmitidos),
  VarianteCombustibleHorarioVehiculos.omit(camposOmitidos),
  VarianteInformeCargasCombustible.omit(camposOmitidos),
  VarianteInformeEventosSospechososCombustible.omit(camposOmitidos),
  VarianteInformeMensualFlotaCombustible.omit(camposOmitidos),
  VarianteGastosDelCliente.omit(camposOmitidos),
  VarianteLiquidacionDelCliente.omit(camposOmitidos),
  VarianteDownlinksSistema.omit(camposOmitidos),
  VarianteDownlinksLuminaria.omit(camposOmitidos),
  VarianteGatewayStats.omit(camposOmitidos),
]);
export type IUpdateResumenDatos = z.infer<typeof UpdateResumenDatosSchema>;
