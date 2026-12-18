import { z } from 'zod';
import { ClienteSchema } from './cliente';
import { TipoCustodioSchema } from './operacion-stock';
import type { IUsuario } from './usuario';

/**
 * Persona que tiene stock a su cargo (`custodios`). Mínimo: no es un usuario
 * (no hay clave ni permisos); `idUsuario` es opcional y único cuando existe.
 * Desactivar exige saldo cero.
 */
export const CustodioSchema = z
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
    nombre: z.string(),
    apellido: z.string().optional(),
    documento: z.string().optional(),
    telefono: z.string().optional(),
    email: z.string().optional(),
    tipo: TipoCustodioSchema,
    idUsuario: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'UsuarioSchema' }),
    activo: z.boolean().optional(),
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
    usuario: z.custom<IUsuario>().optional().meta({
      'x-populate': {
        ref: 'UsuarioSchema',
        localField: 'idUsuario',
        foreignField: '_id',
        justOne: true,
      },
    }),
  })
  .meta({ 'x-collection': 'custodios' });
export type ICustodio = z.infer<typeof CustodioSchema>;

export const CreateCustodioSchema = CustodioSchema.omit({
  _id: true,
  fechaCreacion: true,
  cliente: true,
  ancestros: true,
  usuario: true,
});
export type ICreateCustodio = z.infer<typeof CreateCustodioSchema>;

export const UpdateCustodioSchema = CustodioSchema.omit({
  _id: true,
  fechaCreacion: true,
  idCliente: true,
  idsAncestros: true,
  cliente: true,
  ancestros: true,
  usuario: true,
}).partial();
export type IUpdateCustodio = z.infer<typeof UpdateCustodioSchema>;
