import { z } from 'zod';
import { EntidadesSchema } from './asignacion';
import { ClienteSchema } from './cliente';
import type { IArticulo } from './articulo';
import { LugarStockSchema } from './operacion-stock';

/**
 * Saldo de stock (`saldostocks`). Interna: la escribe sólo gestion-datos-go,
 * dentro de la transacción de `POST /stock/aplicar`. Clave: idArticulo +
 * lugar + (tipoEntidad, idEntidad) o serie. Es además el documento que hace
 * chocar dos operaciones simultáneas sobre lo mismo.
 * - idCliente/idsAncestros: los lugares fijos no tienen id, así que el dueño
 *   se guarda acá.
 */
export const SaldoStockSchema = z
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
    idArticulo: z
      .string()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'ArticuloSchema' }),
    lugar: LugarStockSchema,
    tipoEntidad: EntidadesSchema.optional(),
    idEntidad: z.string().optional().meta({ 'x-bson': 'objectId' }),
    serie: z.string().optional(),
    cantidad: z.number(),
    fechaIngreso: z.string().optional().meta({ 'x-bson': 'date' }),
    idUltimaOperacion: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'OperacionStockSchema' }),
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
    articulo: z.custom<IArticulo>().optional().meta({
      'x-populate': {
        ref: 'ArticuloSchema',
        localField: 'idArticulo',
        foreignField: '_id',
        justOne: true,
      },
    }),
  })
  .meta({ 'x-collection': 'saldostocks' });
export type ISaldoStock = z.infer<typeof SaldoStockSchema>;

export const CreateSaldoStockSchema = SaldoStockSchema.omit({
  _id: true,
  cliente: true,
  ancestros: true,
  articulo: true,
});
export type ICreateSaldoStock = z.infer<typeof CreateSaldoStockSchema>;

export const UpdateSaldoStockSchema = SaldoStockSchema.omit({
  _id: true,
  idCliente: true,
  idsAncestros: true,
  cliente: true,
  ancestros: true,
  articulo: true,
}).partial();
export type IUpdateSaldoStock = z.infer<typeof UpdateSaldoStockSchema>;
