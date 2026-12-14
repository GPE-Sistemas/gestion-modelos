import { z } from 'zod';
import { ClienteSchema } from './cliente';
import { OperacionEquipoLuminariaSchema } from './evento-generico';

export const TipoListadoCategoriaSchema = z.enum([
  //PARA TIPOS DE EVENTOS
  'Evento-Alarma',
  'Evento-Tracker',
  'Evento-Luminaria',
  'Evento-Sirena',
  'Evento-Gateway',
  'Evento-Activo',
  //PARA EMERGENCIAS MÉDICAS
  'Sintomas',
  'Diagnosticos',
  //PARA SERVICIOS TÉCNICOS
  'Evento-Tecnico-Tracker',
  'Evento-Tecnico-Alarma',
  'Evento-Tecnico-Vehiculo',
  'Evento-Tecnico-Luminaria',
  'Evento-Tecnico-Sirena',
  'Evento-Tecnico-Gateway',
  'Evento-Tecnico-Activo',
  //PARA EL RETIRO DE EQUIPOS DE LUMINARIAS (menús del técnico)
  'Falla-Luminaria',
  'Causa-Falla-Luminaria',
]);
export type ITipoListadoCategoria = z.infer<typeof TipoListadoCategoriaSchema>;

export const ListadoCategoriaSchema = z
  .object({
    _id: z.string().optional(),
    //
    nombre: z.string().optional(),
    categoria: TipoListadoCategoriaSchema.optional(),
    idCliente: z
      .string()
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
    idsAncestros: z
      .array(z.string())
      .optional()
      .meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
    default: z.boolean().optional(),
    global: z.boolean().optional(),
    // Sólo 'Evento-Tecnico-Luminaria': operaciones que se esperan para esta
    // categoría. Sugieren, no restringen: el técnico ve la esperada primero.
    operacionesEsperadas: z.array(OperacionEquipoLuminariaSchema).optional(),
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
  })
  .meta({ 'x-collection': 'listadocategorias' });
export type IListadoCategoria = z.infer<typeof ListadoCategoriaSchema>;

export const CreateListadoCategoriaSchema = ListadoCategoriaSchema.omit({
  _id: true,
  cliente: true,
});
export type ICreateListadoCategoria = z.infer<
  typeof CreateListadoCategoriaSchema
>;

export const UpdateListadoCategoriaSchema = ListadoCategoriaSchema.omit({
  _id: true,
  cliente: true,
});
export type IUpdateListadoCategoria = z.infer<
  typeof UpdateListadoCategoriaSchema
>;

export const ListadoCategoriaCacheSchema = ListadoCategoriaSchema.omit({
  cliente: true,
  ancestros: true,
});
export type IListadoCategoriaCache = z.infer<
  typeof ListadoCategoriaCacheSchema
>;
