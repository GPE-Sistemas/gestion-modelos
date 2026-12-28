import { z } from 'zod';
import { EntidadesSchema } from './asignacion';
import type { ICustodio } from './custodio';
import { ClienteSchema } from './cliente';
import type { IUsuario } from './usuario';

/**
 * Enums y constantes del módulo de Stock, juntos en un solo archivo: cambiar
 * una propuesta del diseño (unidades, tipos de operación, lugares fijos) es
 * tocar acá. Diseño: doc «Diseño: módulo de Stock en IRIX» (Multica Docs).
 */

/** P11: unidades de medida del artículo. */
export const UnidadMedidaStockSchema = z.enum([
  'unidad',
  'metro',
  'kilogramo',
  'litro',
  'caja',
]);
export type UnidadMedidaStock = z.infer<typeof UnidadMedidaStockSchema>;

/** `cantidad`: se cuenta por saldo (cables, fusibles). `unidad`: cada pieza se
 *  identifica (cosa del sistema o con serie). */
export const TrackingArticuloSchema = z.enum(['cantidad', 'unidad']);
export type TrackingArticulo = z.infer<typeof TrackingArticuloSchema>;

/** `exclusivo`: sólo se entrega a técnicos y sólo se consume dentro de un
 *  servicio técnico. */
export const UsoServicioTecnicoSchema = z.enum([
  'no',
  'permitido',
  'exclusivo',
]);
export type UsoServicioTecnico = z.infer<typeof UsoServicioTecnicoSchema>;

/** `proveedor`: de quien llega el stock (origen de una Recepción). No tiene
 *  saldo propio ni recibe Entregas; se carga en Stock ▸ Personas. No tiene
 *  relación con los proveedores de Vehículos (`IProveedor`). */
export const TipoCustodioSchema = z.enum([
  'tecnico',
  'empleado',
  'contratista',
  'otro',
  'proveedor',
]);
export type TipoCustodio = z.infer<typeof TipoCustodioSchema>;

export const TipoOperacionStockSchema = z.enum([
  'Recepción',
  'Entrega',
  'Devolución',
  'Consumo',
  'Retiro',
  'Transferencia',
  'Traspaso',
  'Recuento',
  'Baja',
  'Reversión',
  'Venta', // depósito o persona → cliente
  'Devolución de venta', // cliente → depósito
]);
export type TipoOperacionStock = z.infer<typeof TipoOperacionStockSchema>;

/** La operación es inmutable salvo este estado: al revertirla pasa a
 *  `Revertida` (y no se puede revertir dos veces). */
export const EstadoOperacionStockSchema = z.enum(['Registrada', 'Revertida']);
export type EstadoOperacionStock = z.infer<typeof EstadoOperacionStockSchema>;

/** Lugares fijos: no son documentos, no llevan `id`. Excepción: `proveedores`
 *  puede llevar el id del Custodio de tipo `proveedor` que entregó (opcional;
 *  sin id, «proveedor sin identificar»). */
export const LUGARES_FIJOS = [
  'proveedores',
  'instalado',
  'bajas',
  'ajuste',
] as const;
export type LugarFijoStock = (typeof LUGARES_FIJOS)[number];

/** `deposito` (id = IUbicacion categoría Depósito), `persona` (id = Custodio)
 *  y `cliente` (id = quien compró: ICliente o IClienteExterno, según el
 *  `tipoDestino` de la Venta) llevan `id`; los fijos no, salvo `proveedores`
 *  (id opcional). `cliente` lleva saldo: así no se devuelve más de lo vendido. */
export const TipoLugarStockSchema = z.enum([
  'deposito',
  'persona',
  'cliente',
  ...LUGARES_FIJOS,
]);
export type TipoLugarStock = z.infer<typeof TipoLugarStockSchema>;

/** Lugares que llevan `id`. */
export const LUGARES_CON_ID: readonly TipoLugarStock[] = [
  'deposito',
  'persona',
  'cliente',
];

export const TipoReferenciaStockSchema = z.enum([
  'EventoGenerico',
  'Luminaria',
  'Puesta',
  'MaterialServicioTecnico',
  'Venta',
]);
export type TipoReferenciaStock = z.infer<typeof TipoReferenciaStockSchema>;

/** Lugar embebido en líneas y saldos. */
export const LugarStockSchema = z.object({
  tipo: TipoLugarStockSchema,
  id: z.string().optional().meta({ 'x-bson': 'objectId' }),
});
export type ILugarStock = z.infer<typeof LugarStockSchema>;

export const ReferenciaStockSchema = z.object({
  tipo: TipoReferenciaStockSchema,
  id: z.string().meta({ 'x-bson': 'objectId' }),
});
export type IReferenciaStock = z.infer<typeof ReferenciaStockSchema>;

/** Línea embebida de la operación: un movimiento de `cantidad` de un artículo
 *  de `origen` a `destino` (distintos). */
export const LineaOperacionStockSchema = z.object({
  idArticulo: z
    .string()
    .meta({ 'x-bson': 'objectId', 'x-ref': 'ArticuloSchema' }),
  cantidad: z.number().positive(),
  origen: LugarStockSchema,
  destino: LugarStockSchema,
  // Cosa del sistema (tracking = unidad)
  tipoEntidad: EntidadesSchema.optional(),
  idEntidad: z.string().optional().meta({ 'x-bson': 'objectId' }),
  // Unidad no del sistema
  serie: z.string().optional(),
});
export type ILineaOperacionStock = z.infer<typeof LineaOperacionStockSchema>;

export const FirmaOperacionStockSchema = z.object({
  imagen: z.string().optional(),
  nombre: z.string().optional(),
});
export type IFirmaOperacionStock = z.infer<typeof FirmaOperacionStockSchema>;

/**
 * Operación de stock (`operacionstocks`), con sus líneas embebidas. Inmutable
 * salvo `estado`. La escribe sólo gestion-datos-go (`POST /stock/aplicar`,
 * transaccional) junto con `saldostocks`.
 * - idCliente: el dueño del stock; idsAncestros como en todo IRIX.
 * - idOperacionCliente: idempotencia (único por idCliente), p. ej. desde la app.
 * - idOperacionRevertida: en una Reversión, la operación que revierte.
 */
export const OperacionStockSchema = z
  .object({
    _id: z.string().optional(),
    idCliente: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
    idsAncestros: z
      .array(z.string())
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
    tipo: TipoOperacionStockSchema,
    estado: EstadoOperacionStockSchema,
    fecha: z.string().meta({ 'x-bson': 'date' }),
    idCustodio: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'CustodioSchema' }),
    fechaDevolucionEsperada: z
      .string()
      .optional()
      .meta({ 'x-bson': 'date' }),
    referencia: ReferenciaStockSchema.optional(),
    lineas: z.array(LineaOperacionStockSchema).min(1),
    nota: z.string().optional(),
    imagenes: z.array(z.string()).optional(),
    firma: FirmaOperacionStockSchema.optional(),
    idOperacionRevertida: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'OperacionStockSchema' }),
    idOperacionCliente: z.string().optional(),
    idUsuarioActor: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'UsuarioSchema' }),
    fechaCreacion: z.string().optional().meta({ 'x-bson': 'date' }),
    // Populate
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
    custodio: z.custom<ICustodio>().optional().meta({
      'x-populate': {
        ref: 'CustodioSchema',
        localField: 'idCustodio',
        foreignField: '_id',
        justOne: true,
      },
    }),
    usuarioActor: z.custom<IUsuario>().optional().meta({
      'x-populate': {
        ref: 'UsuarioSchema',
        localField: 'idUsuarioActor',
        foreignField: '_id',
        justOne: true,
      },
    }),
  })
  .meta({ 'x-collection': 'operacionstocks' });
export type IOperacionStock = z.infer<typeof OperacionStockSchema>;

export const CreateOperacionStockSchema = OperacionStockSchema.omit({
  _id: true,
  fechaCreacion: true,
  cliente: true,
  ancestros: true,
  custodio: true,
  usuarioActor: true,
});
export type ICreateOperacionStock = z.infer<typeof CreateOperacionStockSchema>;

// La operación es inmutable: después de registrada sólo cambian `estado` y `nota`.
export const UpdateOperacionStockSchema = OperacionStockSchema.pick({
  estado: true,
  nota: true,
}).partial();
export type IUpdateOperacionStock = z.infer<typeof UpdateOperacionStockSchema>;
