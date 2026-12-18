import { z } from 'zod';
import { EntidadesSchema } from './asignacion';
import { ClienteSchema } from './cliente';
import type { IModeloDispositivo } from './modelo-dispositivo';
import {
  TrackingArticuloSchema,
  UnidadMedidaStockSchema,
  UsoServicioTecnicoSchema,
} from './operacion-stock';

/**
 * Artículo del catálogo de stock (`articulos`): la «ficha», no una unidad
 * física. `codigo` único por cliente. Si `tipoEntidad` está (cosa del
 * sistema), `tracking` es `unidad`.
 */
export const ArticuloSchema = z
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
    codigo: z.string(),
    nombre: z.string(),
    descripcion: z.string().optional(),
    categoria: z.string().optional(),
    unidad: UnidadMedidaStockSchema,
    tracking: TrackingArticuloSchema,
    tipoEntidad: EntidadesSchema.optional(),
    idModeloDispositivo: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'ModeloDispositivoSchema' }),
    usoServicioTecnico: UsoServicioTecnicoSchema,
    consumible: z.boolean(),
    stockMinimo: z.number().optional(),
    activo: z.boolean().optional(),
    imagenes: z.array(z.string()).optional(),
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
    modeloDispositivo: z.custom<IModeloDispositivo>().optional().meta({
      'x-populate': {
        ref: 'ModeloDispositivoSchema',
        localField: 'idModeloDispositivo',
        foreignField: '_id',
        justOne: true,
      },
    }),
  })
  .meta({ 'x-collection': 'articulos' });
export type IArticulo = z.infer<typeof ArticuloSchema>;

export const CreateArticuloSchema = ArticuloSchema.omit({
  _id: true,
  fechaCreacion: true,
  cliente: true,
  ancestros: true,
  modeloDispositivo: true,
});
export type ICreateArticulo = z.infer<typeof CreateArticuloSchema>;

export const UpdateArticuloSchema = ArticuloSchema.omit({
  _id: true,
  fechaCreacion: true,
  idCliente: true,
  idsAncestros: true,
  cliente: true,
  ancestros: true,
  modeloDispositivo: true,
}).partial();
export type IUpdateArticulo = z.infer<typeof UpdateArticuloSchema>;
