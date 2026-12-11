import { z } from 'zod';
import { UsuarioSchema } from './usuario';
import {
  EstadoEventoSchema,
  EstadoEventoTecnicoSchema,
} from './evento-generico';
import type { IEventoGenerico } from './evento-generico';
import { GeoJSONPointSchema } from '../auxiliares/geojson';

/**
 * Posición del técnico cuando registra un paso del servicio técnico (hoy, al
 * pasar a 'En Atención'). La toma el teléfono; `fecha` es la de la medición,
 * que puede ser anterior al tratamiento si se registró sin conexión.
 */
export const UbicacionTecnicoSchema = z.object({
  coordenadas: GeoJSONPointSchema,
  precision: z.number().optional(), // Radio de error informado por el GPS, en metros
  fecha: z.string().optional(), // ISO — momento de la medición
  simulada: z.boolean().optional(), // El sistema operativo marcó la posición como simulada
  distancia: z.number().optional(), // Metros hasta el equipo. La calcula el backend al validar
  distanciaMaxima: z.number().optional(), // Máximo vigente al validar, en metros
});
export type IUbicacionTecnico = z.infer<typeof UbicacionTecnicoSchema>;

// Metadata de persistencia por `.meta()` — convención documentada arriba de
// `ProveedorSchema` en proveedor.ts.
export const TratamientoEventoSchema = z.object({
  _id: z.string().optional(),
  //
  nota: z.string().optional(),
  notaInterna: z.string().optional(),
  imagenes: z.array(z.string()).optional(),
  fechaCreacion: z.string().optional().meta({ 'x-bson': 'date' }),
  // @Prop({type: Object}) en el legacy: Mixed (a diferencia de
  // estadoTecnico, que es un @Prop() sin `type` — sin cast, pero no Mixed).
  estado: EstadoEventoSchema.optional().meta({ 'x-bson': 'mixed' }),
  // Separados para no hinche las bolas el overlap.
  estadoTecnico: EstadoEventoTecnicoSchema.optional(),
  esperaHasta: z.string().optional().meta({ 'x-bson': 'date' }),
  ubicacionTecnico: UbicacionTecnicoSchema.optional().meta({ 'x-bson': 'mixed' }),
  // Operaciones del técnico registradas sin conexión y enviadas después.
  // `idOperacionCliente` lo genera el teléfono (UUID) y hace idempotente el
  // reenvío: si llega dos veces, el backend devuelve el tratamiento ya creado.
  idOperacionCliente: z.string().optional(),
  sinConexion: z.boolean().optional(), // Se registró en el teléfono sin conexión
  fechaRegistroLocal: z.string().optional().meta({ 'x-bson': 'date' }), // Cuándo lo registró el técnico en el teléfono
  //
  idsEventos: z
    .array(z.string())
    .optional()
    .meta({ 'x-bson': 'objectId', 'x-ref': 'EventoGenericoSchema' }),
  idUsuario: z
    .string()
    .optional()
    .meta({ 'x-bson': 'objectId', 'x-ref': 'UsuarioSchema' }),
  // Populate
  eventos: z.array(z.custom<IEventoGenerico>()).optional().meta({
    'x-populate': {
      ref: 'EventoGenericoSchema',
      localField: 'idsEventos',
      foreignField: '_id',
      justOne: false,
    },
  }),
  usuario: UsuarioSchema.optional().meta({
    'x-populate': {
      ref: 'UsuarioSchema',
      localField: 'idUsuario',
      foreignField: '_id',
      justOne: true,
    },
  }),
}).meta({ 'x-collection': 'tratamientoeventos' });
export type ITratamientoEvento = z.infer<typeof TratamientoEventoSchema>;

export const CreateTratamientoEventoSchema = TratamientoEventoSchema.omit({
  _id: true,
  eventos: true,
  usuario: true,
});
export type ICreateTratamientoEvento = z.infer<
  typeof CreateTratamientoEventoSchema
>;

export const UpdateTratamientoEventoSchema = TratamientoEventoSchema.omit({
  _id: true,
  eventos: true,
  usuario: true,
});
export type IUpdateTratamientoEvento = z.infer<
  typeof UpdateTratamientoEventoSchema
>;
