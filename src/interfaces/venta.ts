import { z } from 'zod';
import { ClienteSchema } from './cliente';
import { ClienteExternoSchema, TipoDestinoSchema } from './cliente-externo';
import { MonedaFacturacionSchema } from './facturacion-cliente';
import { DescuentoLineaLiquidacionSchema } from './liquidacion';
import type { IUsuario } from './usuario';

/**
 * Borrador → Confirmada → Cerrada, o Borrador/Confirmada → Anulada.
 * - Borrador: editable; no congela precios ni mueve stock.
 * - Confirmada: precios y cantidades congelados.
 * - Cerrada: sin nada por entregar, liquidar ni acreditar.
 * El avance de la entrega y del cobro no es un estado: sale de las cantidades
 * de las líneas.
 */
export const EstadoVentaSchema = z.enum([
  'Borrador',
  'Confirmada',
  'Cerrada',
  'Anulada',
]);
export type EstadoVenta = z.infer<typeof EstadoVentaSchema>;

/**
 * Línea de la venta. Un artículo aparece una sola vez por venta. Concepto,
 * código, unidad, alícuota y precio se copian al confirmar.
 *
 * Las cantidades acumuladas las escribe sólo gestion-datos-go, en la
 * misma transacción que el movimiento de stock o la liquidación. Son
 * independientes a propósito: hoy se cobra sólo lo entregado, pero esa regla
 * vive en las APIs y no acá, porque puede cambiar (cobro por adelantado).
 */
export const LineaVentaSchema = z.object({
  _id: z.string().optional().meta({ 'x-bson': 'objectId' }),
  idServicioOfrecido: z.string().meta({ 'x-bson': 'objectId' }),
  idArticulo: z
    .string()
    .meta({ 'x-bson': 'objectId', 'x-ref': 'ArticuloSchema' }),
  concepto: z.string().optional(),
  codigoExterno: z.string().optional(),
  unidad: z.string().optional(),
  cantidad: z.number().positive(),
  // Se resuelve con la cantidad total: entregar en partes no cambia la escala
  precioUnitario: z.number().optional(),
  // Por la cantidad total de la línea
  descuento: DescuentoLineaLiquidacionSchema.optional(),
  alicuotaIVA: z.number().optional(),

  // Acumulados. Ausente = 0
  cantidadEntregada: z.number().optional(),
  cantidadDevuelta: z.number().optional(),
  cantidadLiquidada: z.number().optional(),
  cantidadAcreditada: z.number().optional(),
  // Lo que no se va a entregar: la venta se cerró con lo entregado
  cantidadCancelada: z.number().optional(),
});
export type ILineaVenta = z.infer<typeof LineaVentaSchema>;

/**
 * Venta de artículos de stock (`ventas`): une Stock y Facturación. La entrega
 * baja el stock (operación `Venta`) y la liquidación cobra; ninguna hace lo de
 * la otra. Sólo artículos que no son entidades del sistema.
 * - idCliente + idsAncestros: quien VENDE, dueño del stock y emisor.
 * - idClienteDestino (+ tipoDestino): quien COMPRA. Quién paga sale de su
 *   ficha de facturación.
 */
export const VentaSchema = z
  .object({
    _id: z.string().optional(),
    fechaCreacion: z.string().optional().meta({ 'x-bson': 'date' }),
    idCliente: z //Quien vende
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
    idsAncestros: z
      .array(z.string())
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
    // Quien compra: ICliente o IClienteExterno según tipoDestino
    idClienteDestino: z.string().meta({ 'x-bson': 'objectId' }),
    tipoDestino: TipoDestinoSchema.optional(), // Default 'Cliente'

    // Lo asigna gestion-datos-go al crear (colección `counters`)
    numero: z.string().optional(),
    estado: EstadoVentaSchema,
    fecha: z.string().meta({ 'x-bson': 'date' }),
    fechaConfirmacion: z.string().optional().meta({ 'x-bson': 'date' }),
    moneda: MonedaFacturacionSchema,
    lineas: z.array(LineaVentaSchema),
    nota: z.string().optional(),
    idUsuarioActor: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'UsuarioSchema' }),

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
    // Sólo uno de los dos resuelve, según tipoDestino
    clienteDestino: ClienteSchema.optional().meta({
      'x-populate': {
        ref: 'ClienteSchema',
        localField: 'idClienteDestino',
        foreignField: '_id',
        justOne: true,
      },
    }),
    clienteExternoDestino: ClienteExternoSchema.optional().meta({
      'x-populate': {
        ref: 'ClienteExternoSchema',
        localField: 'idClienteDestino',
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
  .meta({ 'x-collection': 'ventas' });
export type IVenta = z.infer<typeof VentaSchema>;

export const CreateVentaSchema = VentaSchema.omit({
  _id: true,
  fechaCreacion: true,
  cliente: true,
  ancestros: true,
  clienteDestino: true,
  clienteExternoDestino: true,
  usuarioActor: true,
});
export type ICreateVenta = z.infer<typeof CreateVentaSchema>;

export const UpdateVentaSchema = VentaSchema.omit({
  _id: true,
  fechaCreacion: true,
  idCliente: true,
  idsAncestros: true,
  numero: true,
  cliente: true,
  ancestros: true,
  clienteDestino: true,
  clienteExternoDestino: true,
  usuarioActor: true,
}).partial();
export type IUpdateVenta = z.infer<typeof UpdateVentaSchema>;
