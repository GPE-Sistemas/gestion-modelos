// evento-generico.ts
import { IEntidades } from './asignacion';
import { z } from 'zod';
import { ClienteSchema, ConfigHorarioSchema, ICliente, IConfigHorario } from './cliente';
import type { ITracker } from './tracker';
import type { IDashcam } from './dashcam';
import { ModoArmadoUnicomSchema } from './dispositivo-alarma';
import type { IDispositivoAlarma } from './dispositivo-alarma';
import type { IActivo } from './activo';
import type { IConfigEventoUsuario } from './config-evento-usuario';
import { SonidoEventoSchema } from './categoria-evento';
import type { IUsuario } from './usuario';
import type { ILuminaria } from './luminaria';
import type { IPuesta } from './puesta';
import { BotonBluetoothSchema, IBotonBluetooth } from './boton-bluetooth';
import type { IReporteGenerico } from './reporte-generico';
import type { IDestinatarioAsistencia } from './destinatario-asistencia';
import type { IEmergencia } from './emergencias';
import { PersonalSaludSchema } from './personal-salud';
import { GeoJSONPointSchema } from '../auxiliares';
import { SirenaSchema, ISirena } from './sirena';
import type { IUbicacion } from './ubicacion';
import { GatewaySchema, IGateway } from './gateway';

/* ────────────────────────────────────────────────
 *  TIPOS DE EVENTO (DISCRIMINANTE)
 * ────────────────────────────────────────────────*/

export const TipoEventoGenericoSchema = z.enum([
  'Evento Colectivo',
  'Evento Activo',
  'Evento Tracker',
  'Evento Vehiculo',
  'Evento Alarma',
  'Evento Luminaria',
  'Evento Gateway',
  'Evento BotonBLE',
  'Evento Sirena',
  'Evento Dashcam',
  'Evento Técnico Alarma',
  'Evento Técnico Tracker',
  'Evento Técnico Vehículo',
  'Evento Técnico Luminaria',
  'Evento Técnico Sirena',
  'Evento Técnico Gateway',
  'Evento Emergencia Médica',
  'Evento Emergencia Bomberos',
]);
export type TipoEventoGenerico = z.infer<typeof TipoEventoGenericoSchema>;

/* ────────────────────────────────────────────────
 *  CATEGORIAS
 * ────────────────────────────────────────────────*/
export const CategoriaSchema = z.enum([
  'Evento', // Eventos operacionales que pueden ser atendidos. (colectivos, activos, trackers, vehículos, alarmas, luminarias, botón BLE, gateways)
  'Servicio Técnico', // Eventos técnicos (alarma, tracker, luminaria)
  'Seguimiento Emergencia', // Eventos de emergencia (médica, bomberos)
  'Verificación', // Eventos de verificación (subir fotos y notas de entidades particulares)
]);
export type Categoria = z.infer<typeof CategoriaSchema>;

/* ────────────────────────────────────────────────
 *  Auxiliares
 * ────────────────────────────────────────────────*/
export const RangoHorarioSchema = z.object({
  dias: z.array(z.string()).optional(), // ['Lunes', 'Martes', ...]
  horarioDesde: z.string().optional(), // '08:00'
  horarioHasta: z.string().optional(), // '18:00'
});
export type RangoHorario = z.infer<typeof RangoHorarioSchema>;

export const CategoriaTecnicaSchema = z.enum([
  'Alarma',
  'Tracker',
  'Vehículo',
  'Luminaria',
  'Sirena',
  'Gateway',
]);
export type CategoriaTecnica = z.infer<typeof CategoriaTecnicaSchema>;

export const EstadoEventoTecnicoSchema = z.enum([
  'Pendiente',
  'Asignado',
  'En Atención',
  'Pendiente de Aprobación',
  'Firma Cliente',
  'Finalizado',
]);
export type estadoEventoTecnico = z.infer<typeof EstadoEventoTecnicoSchema>;

export const EstadoEventoSchema = z.enum([
  'Sin Tratamiento',
  'Pendiente',
  'En Atención',
  'En Espera',
  'Liberada',
  'Finalizada',
]);
export type estadoEvento = z.infer<typeof EstadoEventoSchema>;

export const EstadoEmergenciaMedicaSchema = z.enum([
  'Pendiente', // Auxilio recién creado
  'Asignada', // Se asignó vehículo/médico/enfermero
  'Reasignada', //Se reasignó vehículo/médico/enfermero
  'En tránsito', // El vehículo salió del centro
  'Llegó a destino', // El vehículo llegó al lugar de la emergencia
  'Rumbo a hospital', // El vehículo sale hacia el hospital
  'Llegada a hospital', //El vehículo Llegó al hospital
  'Finalizada', // La emergencia fue tratada. Ya sea porque se llegó al hospital o no
  'Cancelada', // La emergencia se canceló
]);
export type EstadoEmergenciaMedica = z.infer<typeof EstadoEmergenciaMedicaSchema>;

export const EstadoEmergenciaBomberosSchema = z.enum([
  'Pendiente', // Auxilio recién creado
  'Asignada', // Se asignó vehículo
  'Reasignada', //Se reasignó vehículo
  'En tránsito', // El vehículo salió del centro
  'Llegó a destino', // El vehículo llegó al lugar de la emergencia
  'Finalizada', // La emergencia fue tratada
  'Cancelada', // La emergencia se canceló
]);
export type EstadoEmergenciaBomberos = z.infer<typeof EstadoEmergenciaBomberosSchema>;

/* ────────────────────────────────────────────────
 *  ALIAS DE TIPOS EXISTENTES
 * ────────────────────────────────────────────────*/

export type EstadoEvento = estadoEvento;
export type EstadoEventoTecnico = estadoEventoTecnico;
export type EstadoEventoEmergencia =
  | EstadoEmergenciaMedica
  | EstadoEmergenciaBomberos;

export const EstadoEventoEmergenciaSchema = z.union([
  EstadoEmergenciaMedicaSchema,
  EstadoEmergenciaBomberosSchema,
]);

export const ContactIDSchema = z.object({
  numeroCuenta: z.string().optional(),
  tipoMensaje: z.string().optional(),
  calificadorDeEvento: z.string().optional(),
  codigoDeEvento: z.string().optional(),
  numeroDeParticion: z.string().optional(),
  numeroDeZona: z.string().optional(),
  checksum: z.string().optional(),
});
export type IContactID = z.infer<typeof ContactIDSchema>;

/* ────────────────────────────────────────────────
 *  VALORES ESPECÍFICOS POR TIPO DE EVENTO
 * ────────────────────────────────────────────────*/

// IValoresEventoOperacional
// Separar en Alarmas - Trackers (Colectivos/Activos/Vehículos) - Luminarias
export const ValoresEventoBaseSchema = z.object({
  titulo: z.string().optional(),
  mensaje: z.string().optional(),
  color: z.string().optional(),
  sonido: SonidoEventoSchema.optional(),
});
export type IValoresEventoBase = z.infer<typeof ValoresEventoBaseSchema>;

export const ValoresEventoTrackerSchema = ValoresEventoBaseSchema.extend({
  geojson: GeoJSONPointSchema.optional(),
  codigoTracker: z.string().optional(),
  direccion: z.string().optional(), // Coordenadas traducidas a dirección legible
  // Descarga de combustible (22D) descartada por gestion-cron al contrastarla
  // con el nivel medido: el evento se cierra como 'Finalizada'.
  falsaAlarma: z.boolean().optional(),
  motivoFalsaAlarma: z.string().optional(),
  /** Hora real del hecho según el equipo; `fechaCreacion` es la de alta del evento. */
  timestamp: z.string().optional(),
});
export type IValoresEventoTracker = z.infer<typeof ValoresEventoTrackerSchema>;

// Módulo de seguridad activa que originó la alarma de una dashcam (norma
// T/JSATL 12 "Su-Biao": ID de información adicional 0x64–0x67 del 0x0200).
//   - ADAS (0x64): asistencia al conductor, mira la ruta con la cámara
//     frontal. Colisión frontal, salida de carril, distancia corta con el de
//     adelante, choque con peatón, cambio de carril brusco, señal de tránsito.
//   - DSM (0x65): monitoreo del conductor, lo mira con la cámara de cabina.
//     Fatiga, uso del celular, fumar, distracción, conductor ausente o
//     cámara tapada.
//   - TPMS (0x66): presión de neumáticos. Presión alta o baja, temperatura
//     alta, pérdida rápida, sensor sin señal o con batería baja.
//   - BSD (0x67): punto ciego, detecta vehículos al costado o detrás. Aproximación
//     por la izquierda, la derecha o atrás.
// La G40 trae ADAS y DSM; TPMS y BSD necesitan sensores externos.
export const ModuloSeguridadActivaSchema = z.enum(['ADAS', 'DSM', 'TPMS', 'BSD']);
export type ModuloSeguridadActiva = z.infer<typeof ModuloSeguridadActivaSchema>;

// "Indicador de estado" de la alarma (byte de la norma Su-Biao):
//   - Inicio (0x01): empieza una alarma que dura, como fatiga, distancia
//     corta o uso del celular.
//   - Fin (0x02): esa alarma terminó; se completa `fechaFin` en el mismo
//     evento en vez de crear otro.
//   - No aplica (0x00): alarma instantánea, sin inicio ni fin, como colisión
//     frontal o salida de carril.
export const BanderaAlarmaDashcamSchema = z.enum(['Inicio', 'Fin', 'No aplica']);
export type BanderaAlarmaDashcam = z.infer<typeof BanderaAlarmaDashcamSchema>;

export const AlarmaSeguridadActivaSchema = z.object({
  modulo: ModuloSeguridadActivaSchema.optional(),
  /** Tipo de alarma/evento tal cual lo manda el equipo (ADAS 0x01 = colisión frontal, …). */
  tipo: z.number().optional(),
  /** 1 o 2. Nivel 2 = alarma con evidencia. */
  nivel: z.number().optional(),
  bandera: BanderaAlarmaDashcamSchema.optional(),
  idAlarmaEquipo: z.number().optional(),
  /** Número de identificación de alarma (16 bytes) en hex: clave de deduplicación y de la evidencia. */
  identificacion: z.string().optional(),
  /** Número de alarma de 32 bytes enviado al pedir la evidencia (0x9208). */
  numeroAlarma: z.string().optional(),
  velocidad: z.number().optional(), // km/h
  separacionSegundos: z.number().optional(), // ADAS colisión / carril / peatón
  lado: z.enum(['Izquierda', 'Derecha']).optional(), // ADAS salida de carril
  gradoFatiga: z.number().optional(), // DSM fatiga (1–10)
  adjuntosAnunciados: z.number().optional(),
  fechaFin: z.string().optional(), // al llegar la bandera "Fin"
});
export type IAlarmaSeguridadActiva = z.infer<typeof AlarmaSeguridadActivaSchema>;

export const TipoEvidenciaDashcamSchema = z.enum(['Imagen', 'Audio', 'Video', 'Texto', 'Otro']);
export type TipoEvidenciaDashcam = z.infer<typeof TipoEvidenciaDashcamSchema>;

export const EstadoEvidenciaDashcamSchema = z.enum(['Pendiente', 'Recibiendo', 'Completa', 'Error']);
export type EstadoEvidenciaDashcam = z.infer<typeof EstadoEvidenciaDashcamSchema>;

export const EvidenciaDashcamSchema = z.object({
  tipo: TipoEvidenciaDashcamSchema.optional(),
  canal: z.number().optional(), // 64 = módulo ADAS, 65 = módulo DSM, 1–5 canales de video
  nombreArchivo: z.string().optional(), // nombre original que manda el equipo
  /** Ruta dentro del bucket (no URL: la URL firmada la arma la API). */
  ruta: z.string().optional(),
  contentType: z.string().optional(),
  tamanio: z.number().optional(),
  estado: EstadoEvidenciaDashcamSchema.optional(),
  fechaRecepcion: z.string().optional(),
  /** Hora en que la cámara sacó la foto pedida desde el evento (no la del evento). */
  fechaCaptura: z.string().optional(),
});
export type IEvidenciaDashcam = z.infer<typeof EvidenciaDashcamSchema>;

// Superconjunto de ValoresEventoTracker (todo opcional): lo usan los eventos de
// activo/vehículo/colectivo, que pueden venir de un tracker o de una dashcam, y
// los de una dashcam sin asignar ('Evento Dashcam'). Sin esto, el modo strip de
// zod descartaría `alarma`/`evidencias` al parsear un evento de vehículo.
export const ValoresEventoDashcamSchema = ValoresEventoTrackerSchema.extend({
  /** La dashcam que originó el evento (el evento puede ser del activo). */
  idDashcam: z.string().optional(),
  alarma: AlarmaSeguridadActivaSchema.optional(),
  evidencias: z.array(EvidenciaDashcamSchema).optional(),
});
export type IValoresEventoDashcam = z.infer<typeof ValoresEventoDashcamSchema>;

export const ValoresEventoAlarmaSchema = ValoresEventoBaseSchema.extend({
  contactId: ContactIDSchema.optional(),
  codigoAlarma: z.string().optional(),
  codigoComunicador: z.string().optional(),
  tiposEvento: z
    .array(z.enum(['Armado', 'Desarmado', 'Detonación', 'Test']))
    .optional(),
  // Usuario que generó el armado/desarmado. Ausentes si no se pudo resolver
  // (armado rápido/llave/automático, zona sin contacto configurado, eventos históricos).
  idUsuario: z.string().optional(), // Solo si se resolvió a un IUsuario de la plataforma
  usuario: z.string().optional(), // Nombre ya resuelto (denormalizado): IUsuario, contacto del panel o "Usuario N"
  // UNICOM (additive): datos crudos del evento MQTT para trazabilidad/diagnóstico.
  cidUnicom: z.string().optional(), // "<estado> <opcode>" original, ej. "3 407"
  opcodeUnicom: z.string().optional(), // opcode del cid, ej. "407"
  // ModoArmadoUnicomSchema es un z.enum chico y dispositivo-alarma (V2) ya no
  // importa valores intra-SCC → import de valor sin ciclo runtime.
  modoArmado: ModoArmadoUnicomSchema.optional(), // si el evento es de armado/desarmado
  idSensor: z.number().optional(), // índice del sensor en reportes 1 606 / disparos 1 134
  crf: z.string().optional(), // 8 hex del reporte de sensor (código RF + attr)
});
export type IValoresEventoAlarma = z.infer<typeof ValoresEventoAlarmaSchema>;

export const ValoresEventoLuminariaSchema = ValoresEventoBaseSchema.extend({
  geojson: GeoJSONPointSchema.optional(),
});
export type IValoresEventoLuminaria = z.infer<typeof ValoresEventoLuminariaSchema>;

export const ValoresEventoBotonBLESchema = ValoresEventoBaseSchema.extend({
  geojson: GeoJSONPointSchema.optional(),
});
export type IValoresEventoBotonBLE = z.infer<typeof ValoresEventoBotonBLESchema>;

export const ValoresEventoGatewaySchema = ValoresEventoBaseSchema.extend({
  geojson: GeoJSONPointSchema.optional(),
});
export type IValoresEventoGateway = z.infer<typeof ValoresEventoGatewaySchema>;

export const ValoresEventoSirenaSchema = ValoresEventoBaseSchema.extend({
  idSirena: z.string().optional(),
  chipId: z.string().optional(),
  origen: z.enum(['APP', 'Botón', 'Monitoreo']).optional(), /// Pánico (APP) - Manual (Botón físico) - Monitoreo (¿Programado o algo así?)
  efecto: z.enum(['Reflector', 'Sirena', 'Pánico']).optional(), /// Reflector (Luz) - Sirena (Sonido) - Pánico (Luz y Sonido)
  direccion: z.string().optional(), // Dirección parseada de la sirena
  idVecino: z.string().optional(),
  nombreVecino: z.string().optional(),
  telefono: z.string().optional(), // Solo del vecino
  idUsuario: z.string().optional(), // Si viene de monitoreo
  usuario: z.string().optional(), // Si viene de monitoreo
  geojson: GeoJSONPointSchema.optional(), /// Ubicación del vecino cuando es APP Sirena en lkos otros casos.
});
export type IValoresEventoSirena = z.infer<typeof ValoresEventoSirenaSchema>;

// Valores para eventos técnicos
export const ValoresEventoTecnicoSchema = ValoresEventoBaseSchema.extend({
  categoria: CategoriaTecnicaSchema.optional(),
  solicitante: z
    .object({
      nombre: z.string().optional(),
      telefono: z.string().optional(),
      email: z.string().optional(),
    })
    .optional(),
  disponibilidad: z.array(RangoHorarioSchema).optional(),
  prioridad: z.enum(['Normal', 'Alta', 'Urgente']).optional(),
  numeroIncidente: z.string().optional(), // Random cuando se crea.
});
export type IValoresEventoTecnico = z.infer<typeof ValoresEventoTecnicoSchema>;

// Valores para eventos de emergencia
export const ValoresEventoEmergenciaSchema = ValoresEventoBaseSchema.extend({
  ubicacionActual: GeoJSONPointSchema.optional(), //Es la ubicación donde se generó el evento. Cuando se crea la emergencia, el primer evento no tiene ubicación porque no tiene ninguna ambulancia asignada
  direccionActual: z.string().optional(),
  motivoCancelacion: z.string().optional(),
  motivoReasignacion: z.string().optional(),
  observaciones: z.string().optional(),
  diagnostico: z.string().optional(),
});
export type IValoresEventoEmergencia = z.infer<typeof ValoresEventoEmergenciaSchema>;

/* ────────────────────────────────────────────────
 *  DETALLES (sub-objetos con populates)
 * ────────────────────────────────────────────────*/

/** Operaciones del técnico sobre los equipos de una luminaria (la del ST).
 *  Lo que sale (luminaria o nodo) vuelve a la caja del técnico; en «Retiro de
 *  luminaria» el nodo queda libre, sin luminaria y sin caja. */
export const OperacionEquipoLuminariaSchema = z.enum([
  'Cambio de nodo',
  'Cambio de luminaria', // entra otra luminaria; el nodo pasa a la nueva
  'Cambio de luminaria y nodo',
  'Retiro de nodo', // la luminaria queda en la puesta sin nodo
  'Retiro de luminaria',
  'Retiro de luminaria y nodo',
  'Instalación de luminaria', // en un brazo libre de la puesta, sin nodo
  'Instalación de nodo', // en una luminaria que no tiene nodo
  'Instalación de luminaria y nodo', // en un brazo libre de la puesta
]);
export type OperacionEquipoLuminaria = z.infer<
  typeof OperacionEquipoLuminariaSchema
>;

/** Cambio de entidad propuesto por el técnico durante la atención de un servicio
 *  técnico. Ej: cambio de nodo de una luminaria. Se aplica recién cuando
 *  administración aprueba (finaliza) el evento. */
export const CambioEntidadPropuestoSchema = z.object({
  tipoEntidad: z.custom<IEntidades>().optional(),
  idEntidadAnterior: z.string().optional(),
  idEntidadNueva: z.string().optional(), // 'Cambio de nodo': el nodo nuevo (igual que idNodoNuevo)
  // Sin operacion = 'Cambio de nodo' (propuestas anteriores a las operaciones).
  operacion: OperacionEquipoLuminariaSchema.optional(),
  idLuminariaNueva: z.string().optional(), // de la caja del técnico
  idNodoNuevo: z.string().optional(), // de la caja del técnico
  idNodoAnterior: z.string().optional(), // nodo que tenía la luminaria al proponer
  // Luminaria sobre la que se opera. Sin este campo, la del ST (idEntidad).
  // En 'Instalación de luminaria' y 'Instalación de luminaria y nodo' no va:
  // la que entra es idLuminariaNueva.
  idLuminaria: z.string().optional(),
  // La luminaria que sale físicamente no está (pudo ser robada): sale de la
  // puesta pero no vuelve a la caja del técnico. Vale para el retiro y para
  // el cambio de luminaria (entra la nueva en su lugar).
  faltante: z.boolean().optional(),
  // El nodo que sale físicamente no está: sale de la luminaria (idLuminaria)
  // y no vuelve a la caja del técnico.
  nodoFaltante: z.boolean().optional(),
  // Código leído (identificación / DevEUI) de lo que se saca cuando no figura
  // en el sistema: acompaña a luminariaRetiradaDesconocida /
  // nodoRetiradoDesconocido para que administración lo regularice.
  codigoLuminariaRetirada: z.string().optional(),
  codigoNodoRetirado: z.string().optional(),
  // Lo que se saca no tenía QR: se toma lo registrado en la puesta.
  luminariaRetiradaSinQr: z.boolean().optional(),
  nodoRetiradoSinQr: z.boolean().optional(),
  // Sin QR y sin registro en la puesta: código desconocido, lo regulariza
  // administración.
  luminariaRetiradaDesconocida: z.boolean().optional(),
  nodoRetiradoDesconocido: z.boolean().optional(),
  // Lo que se escaneó al sacar cuando no coincide con lo registrado (puede
  // figurar en otra puesta): se registra el retiro de los dos.
  idLuminariaRetiradaEscaneada: z.string().optional(),
  idNodoRetiradoEscaneado: z.string().optional(),
  // El técnico siguió aunque el equipo figuraba en otra puesta: esa puesta
  // queda con un ST «Relevar luminaria/nodo» y se avisa al encargado.
  confirmaOtraPuesta: z.boolean().optional(),
  // De las listas 'Falla-Luminaria' y 'Causa-Falla-Luminaria'.
  tipoFalla: z.string().optional(),
  causaFalla: z.string().optional(),
  aplicado: z.boolean().optional(), // false hasta que administración aprueba
  fechaAplicado: z.string().optional(),
  // Decisión de administración al finalizar, operación por operación. Sin
  // cargar = se acepta (como antes). false = rechazada: no se aplica y se crea
  // un ST «Relevar luminaria» (idRelevamiento) para verificar en el lugar.
  aprobada: z.boolean().optional(),
  motivoRechazo: z.string().optional(), // obligatorio si aprobada es false
  idRelevamiento: z.string().optional(),
});
export type CambioEntidadPropuesto = z.infer<
  typeof CambioEntidadPropuestoSchema
>;

// Populates intra-SCC como z.custom (import type-only): un schema real acá
// arrastra el shape completo del ciclo y revienta la serialización de
// declarations (TS7056) acá y en los consumidores NestJS.
export const DetallesTecnicosSchema = z.object({
  idTecnicoAsignado: z.string().optional(),
  fechaDisponibleParaTratar: z.string().optional(),
  cambioEntidadPropuesto: CambioEntidadPropuestoSchema.optional(),
  // Varias operaciones en la misma atención. Si está, manda sobre
  // cambioEntidadPropuesto (que queda para la app anterior).
  cambiosPropuestos: z.array(CambioEntidadPropuestoSchema).optional(),
  // ST de luminaria de un cliente con puestas: la puesta que se atiende.
  idPuesta: z.string().optional(),
  // Lo realizado no coincide con las operaciones esperadas de la categoría.
  motivoDiferencia: z.string().optional(),
  // Luminarias en la puesta que no figuran en el sistema: las da de alta
  // administración.
  luminariasNoRegistradas: z
    .array(
      z.object({
        identificacion: z.string().optional(), // del QR, si tiene
        comentario: z.string().optional(),
      }),
    )
    .optional(),

  // Populate opcional. El `localField` va RELATIVO al sub-documento, igual que
  // en VehiculoSchema (activo.ts): el path absoluto que resuelve el motor es
  // `detallesTecnicos.idTecnicoAsignado`. `detallesTecnicos` es Mixed, pero un
  // Mixed apaga el casteo, no los virtuals — el schema legacy los declara con
  // schema.virtual() aparte del @Prop.
  puesta: z.custom<IPuesta>().optional().meta({
    'x-populate': {
      ref: 'PuestaSchema',
      localField: 'idPuesta',
      foreignField: '_id',
      justOne: true,
    },
  }),
  tecnico: z.custom<IUsuario>().optional().meta({
    'x-populate': {
      ref: 'UsuarioSchema',
      localField: 'idTecnicoAsignado',
      foreignField: '_id',
      justOne: true,
    },
  }),
});
export type DetallesTecnicos = z.infer<typeof DetallesTecnicosSchema>;

export const DetallesEmergenciasSchema = z.object({
  // Ubicaciones
  idEmergencia: z.string().optional(),
  idCentroDeAtencion: z.string().optional(),
  idHospital: z.string().optional(),

  // Cosas que deberían ser usuarios, pero algunas no lo son.
  idDestinatarioAsistencia: z.string().optional(),
  idChofer: z.string().optional(),
  idMovilUsuario: z.string().optional(),
  idsMedicos: z.array(z.string()).optional(),
  idsEnfermeros: z.array(z.string()).optional(),
  idUsuarioResponsable: z.string().optional(),
  idMovilAsignado: z.string().optional(),

  // Populate opcional. Los 10 son schema.virtual() del schema legacy
  // (entidades/eventoGenerico/schema.ts), declarados aparte de los @Prop:
  // `detallesEmergencias` es Mixed, y un Mixed apaga el CASTEO de lo que tiene
  // adentro, no los virtuals. El `localField` va RELATIVO al sub-documento,
  // igual que en VehiculoSchema (activo.ts).
  destinatarioAsistencia: z.custom<IDestinatarioAsistencia>().optional().meta({
    'x-populate': {
      ref: 'DestinatarioAsistenciaSchema',
      localField: 'idDestinatarioAsistencia',
      foreignField: '_id',
      justOne: true,
    },
  }),
  emergencia: z.custom<IEmergencia>().optional().meta({
    'x-populate': {
      ref: 'EmergenciaSchema',
      localField: 'idEmergencia',
      foreignField: '_id',
      justOne: true,
    },
  }),
  chofer: z.custom<IUsuario>().optional().meta({
    'x-populate': {
      ref: 'UsuarioSchema',
      localField: 'idChofer',
      foreignField: '_id',
      justOne: true,
    },
  }),
  centroDeAtencion: z.custom<IUbicacion>().optional().meta({
    'x-populate': {
      ref: 'UbicacionSchema',
      localField: 'idCentroDeAtencion',
      foreignField: '_id',
      justOne: true,
    },
  }),
  movilUsuario: z.custom<IUsuario>().optional().meta({
    'x-populate': {
      ref: 'UsuarioSchema',
      localField: 'idMovilUsuario',
      foreignField: '_id',
      justOne: true,
    },
  }),
  medicos: z.array(PersonalSaludSchema).optional().meta({
    'x-populate': {
      ref: 'PersonalSaludSchema',
      localField: 'idsMedicos',
      foreignField: '_id',
      justOne: false,
    },
  }),
  enfermeros: z.array(PersonalSaludSchema).optional().meta({
    'x-populate': {
      ref: 'PersonalSaludSchema',
      localField: 'idsEnfermeros',
      foreignField: '_id',
      justOne: false,
    },
  }),
  hospital: z.custom<IUbicacion>().optional().meta({
    'x-populate': {
      ref: 'UbicacionSchema',
      localField: 'idHospital',
      foreignField: '_id',
      justOne: true,
    },
  }),
  usuarioResponsable: z.custom<IUsuario>().optional().meta({
    'x-populate': {
      ref: 'UsuarioSchema',
      localField: 'idUsuarioResponsable',
      foreignField: '_id',
      justOne: true,
    },
  }),
  movilAsignado: z.custom<IActivo>().optional().meta({
    'x-populate': {
      ref: 'ActivoSchema',
      localField: 'idMovilAsignado',
      foreignField: '_id',
      justOne: true,
    },
  }),
});
export type DetallesEmergencias = z.infer<typeof DetallesEmergenciasSchema>;

/* ────────────────────────────────────────────────
 *  MAPA DE TIPOS DE EVENTO → VALORES Y ESTADO
 * ────────────────────────────────────────────────*/

export type MapaEventoGenerico = {
  'Evento Colectivo': {
    valores: IValoresEventoDashcam;
    estado: EstadoEvento;
  };
  'Evento Activo': {
    valores: IValoresEventoDashcam;
    estado: EstadoEvento;
  };
  'Evento Tracker': {
    valores: IValoresEventoTracker;
    estado: EstadoEvento;
  };
  'Evento Vehiculo': {
    valores: IValoresEventoDashcam;
    estado: EstadoEvento;
  };
  'Evento Alarma': {
    valores: IValoresEventoAlarma;
    estado: EstadoEvento;
  };
  'Evento Luminaria': {
    valores: IValoresEventoLuminaria;
    estado: EstadoEvento;
  };
  'Evento Gateway': {
    valores: IValoresEventoGateway;
    estado: EstadoEvento;
  };
  'Evento BotonBLE': {
    valores: IValoresEventoBotonBLE;
    estado: EstadoEvento;
  };
  'Evento Sirena': {
    valores: IValoresEventoSirena;
    estado: EstadoEvento;
  };
  'Evento Dashcam': {
    valores: IValoresEventoDashcam;
    estado: EstadoEvento;
  };
  'Evento Técnico Alarma': {
    valores: IValoresEventoTecnico;
    estado: EstadoEventoTecnico;
  };
  'Evento Técnico Tracker': {
    valores: IValoresEventoTecnico;
    estado: EstadoEventoTecnico;
  };

  'Evento Técnico Vehículo': {
    valores: IValoresEventoTecnico;
    estado: EstadoEventoTecnico;
  };
  'Evento Técnico Luminaria': {
    valores: IValoresEventoTecnico;
    estado: EstadoEventoTecnico;
  };
  'Evento Técnico Sirena': {
    valores: IValoresEventoTecnico;
    estado: EstadoEventoTecnico;
  };
  'Evento Técnico Gateway': {
    valores: IValoresEventoTecnico;
    estado: EstadoEventoTecnico;
  };
  'Evento Emergencia Médica': {
    valores: IValoresEventoEmergencia;
    estado: EstadoEventoEmergencia;
  };
  'Evento Emergencia Bomberos': {
    valores: IValoresEventoEmergencia;
    estado: EstadoEventoEmergencia;
  };
};

/* ────────────────────────────────────────────────
 *  BASE DEL EVENTO (GENÉRICO)
 *
 *  Tipo legacy hand-written: el discriminante `tipoEvento` es OPCIONAL acá,
 *  pero REQUERIDO en los schemas Zod de abajo. Por eso NO se deriva con z.infer.
 * ────────────────────────────────────────────────*/

export interface IEventoBaseGenerico<T extends keyof MapaEventoGenerico> {
  _id?: string;
  fechaCreacion?: string;
  expireAt?: string;

  // Tenant / relaciones
  idCliente?: string;
  idsAncestros?: string[];

  filtrador?: Categoria; // Para las vistas de atender

  // Tipo y datos discriminados
  tipoEvento?: T;
  estado?: MapaEventoGenerico[T]['estado'];
  valores?: MapaEventoGenerico[T]['valores'];

  // Campos comunes a eventos operacionales
  notificar?: boolean;
  atender?: boolean;
  /** Derivado en backend (hooks): atender===true && estado en estados activos.
   *  Indexado parcialmente para acelerar la consulta de eventos "a atender". */
  requiereAtencion?: boolean;
  noDerivar?: boolean;
  posponerHasta?: string;
  categoria?: string; // Nombre de la categoria del tipo de evento
  prioridad?: number;
  repetido?: number;
  fechaUltimoRepetido?: string;
  tiempoRespuesta?: number;

  idEntidad?: string; // Lo que generó el evento (activo, tracker, alarma, reporte,etc.)
  idReporte?: string; // En caso de ser un evento generado por un reporte automático
  idConfigEventoUsuario?: string; // Configuración de usuario aplicada al evento

  detallesTecnicos?: DetallesTecnicos;
  detallesEmergencias?: DetallesEmergencias;
  // Permisos y atención
  idsClientesQuePuedenAtender?: string[];
  /** Derivado en backend (hooks): qué clientes ven el evento en la vista de
   *  atención. Si `idsClientesQuePuedenAtender` tiene algo, son esos; si no,
   *  `idCliente` + `idsAncestros`. Existe para que el scope del listado vivo
   *  sea una igualdad indexable en vez de un $or de 3 ramas. */
  idsClientesQueVen?: string[];
  configHorariosAtencion?: IConfigHorario[];
  idsClientesAtendiendo?: string[];
  idsUsuariosAtendiendo?: string[];

  // Populate opcional
  cliente?: ICliente;
  ancestros?: ICliente[];
  usuariosAtendiendo?: IUsuario[];
  // idEntidad
  tracker?: ITracker;
  alarma?: IDispositivoAlarma;
  luminaria?: ILuminaria;
  usuario?: IUsuario;
  activo?: IActivo;
  botonBluetooth?: IBotonBluetooth;
  sirena?: ISirena;
  gateway?: IGateway;
  dashcam?: IDashcam;
  //
  reporte?: IReporteGenerico;
  configEventoUsuario?: IConfigEventoUsuario;
}

/* ────────────────────────────────────────────────
 *  TIPO DISCRIMINADO (TYPE-SAFE) - READ
 * ────────────────────────────────────────────────*/

export type IEventoGenerico =
  | IEventoBaseGenerico<'Evento Colectivo'>
  | IEventoBaseGenerico<'Evento Activo'>
  | IEventoBaseGenerico<'Evento Tracker'>
  | IEventoBaseGenerico<'Evento Vehiculo'>
  | IEventoBaseGenerico<'Evento Alarma'>
  | IEventoBaseGenerico<'Evento Luminaria'>
  | IEventoBaseGenerico<'Evento Gateway'>
  | IEventoBaseGenerico<'Evento BotonBLE'>
  | IEventoBaseGenerico<'Evento Sirena'>
  | IEventoBaseGenerico<'Evento Dashcam'>
  | IEventoBaseGenerico<'Evento Técnico Alarma'>
  | IEventoBaseGenerico<'Evento Técnico Tracker'>
  | IEventoBaseGenerico<'Evento Técnico Vehículo'>
  | IEventoBaseGenerico<'Evento Técnico Luminaria'>
  | IEventoBaseGenerico<'Evento Técnico Gateway'>
  | IEventoBaseGenerico<'Evento Técnico Sirena'>
  | IEventoBaseGenerico<'Evento Emergencia Médica'>
  | IEventoBaseGenerico<'Evento Emergencia Bomberos'>;

/* ────────────────────────────────────────────────
 *  CREATE / UPDATE - UNIONES DISCRIMINADAS
 * ────────────────────────────────────────────────*/

type OmitirCreate =
  | '_id'
  | 'idsAncestros'
  | 'requiereAtencion'
  | 'idsClientesQueVen'
  | 'cliente'
  | 'ancestros'
  | 'usuariosAtendiendo'
  | 'tracker'
  | 'alarma'
  | 'luminaria'
  | 'usuario'
  | 'activo'
  | 'gateway'
  | 'botonBluetooth'
  | 'dashcam'
  | 'configEventoUsuario'
  | 'reporte';

/** Create: no incluimos los virtuales/ids que se manejan en el backend.
 *  Mantiene `tipoEvento` como discriminante.
 */
export type ICreateEventoGenerico =
  | Omit<IEventoBaseGenerico<'Evento Colectivo'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Activo'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Tracker'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Vehiculo'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Alarma'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Luminaria'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Gateway'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento BotonBLE'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Sirena'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Dashcam'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Técnico Alarma'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Técnico Tracker'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Técnico Vehículo'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Técnico Luminaria'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Técnico Gateway'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Técnico Sirena'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Emergencia Médica'>, OmitirCreate>
  | Omit<IEventoBaseGenerico<'Evento Emergencia Bomberos'>, OmitirCreate>;

/** Update: permitimos campos parciales (opcional) pero mantenemos `tipoEvento` para que TS pueda discriminar.
 *  Ejemplo: cuando se actualiza, se puede enviar solo `valores` con algunos campos o metadatos.
 */
export type IUpdateEventoGenerico =
  | ({ tipoEvento: 'Evento Colectivo' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Colectivo'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Activo' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Activo'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Tracker' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Tracker'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Vehiculo' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Vehiculo'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Alarma' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Alarma'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Luminaria' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Luminaria'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Gateway' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Gateway'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento BotonBLE' } & Partial<
      Omit<IEventoBaseGenerico<'Evento BotonBLE'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Sirena' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Sirena'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Dashcam' } & Partial<
      Omit<IEventoBaseGenerico<'Evento Dashcam'>, OmitirCreate | 'tipoEvento'>
    >)
  | ({ tipoEvento: 'Evento Técnico Alarma' } & Partial<
      Omit<
        IEventoBaseGenerico<'Evento Técnico Alarma'>,
        OmitirCreate | 'tipoEvento'
      >
    >)
  | ({ tipoEvento: 'Evento Técnico Tracker' } & Partial<
      Omit<
        IEventoBaseGenerico<'Evento Técnico Tracker'>,
        OmitirCreate | 'tipoEvento'
      >
    >)
  | ({ tipoEvento: 'Evento Técnico Vehículo' } & Partial<
      Omit<
        IEventoBaseGenerico<'Evento Técnico Vehículo'>,
        OmitirCreate | 'tipoEvento'
      >
    >)
  | ({ tipoEvento: 'Evento Técnico Luminaria' } & Partial<
      Omit<
        IEventoBaseGenerico<'Evento Técnico Luminaria'>,
        OmitirCreate | 'tipoEvento'
      >
    >)
  | ({ tipoEvento: 'Evento Técnico Gateway' } & Partial<
      Omit<
        IEventoBaseGenerico<'Evento Técnico Gateway'>,
        OmitirCreate | 'tipoEvento'
      >
    >)
  | ({ tipoEvento: 'Evento Técnico Sirena' } & Partial<
      Omit<
        IEventoBaseGenerico<'Evento Técnico Sirena'>,
        OmitirCreate | 'tipoEvento'
      >
    >)
  | ({ tipoEvento: 'Evento Emergencia Médica' } & Partial<
      Omit<
        IEventoBaseGenerico<'Evento Emergencia Médica'>,
        OmitirCreate | 'tipoEvento'
      >
    >)
  | ({ tipoEvento: 'Evento Emergencia Bomberos' } & Partial<
      Omit<
        IEventoBaseGenerico<'Evento Emergencia Bomberos'>,
        OmitirCreate | 'tipoEvento'
      >
    >);

/* ────────────────────────────────────────────────
 *  ATENCIÓN (arrays idsUsuariosAtendiendo / idsClientesAtendiendo)
 * ────────────────────────────────────────────────*/

export const AccionAtencionEventoSchema = z.enum([
  'atender',
  'desatender',
  'limpiar',
]);
export type AccionAtencionEvento = z.infer<typeof AccionAtencionEventoSchema>;

/** Body de PUT /eventos-genericos/:id/atencion (api-datos).
 *  Actualiza estado + arrays de atención en una sola operación atómica
 *  ($addToSet/$pull), sin ventana de carrera entre operadores. */
export const ActualizarAtencionEventoGenericoSchema = z.object({
  accion: AccionAtencionEventoSchema,
  idUsuario: z.string(),
  idCliente: z.string(),
  estado: EstadoEventoSchema,
  /** Solo para 'limpiar' (En Espera) */
  posponerHasta: z.string().optional(),
  /** Solo para 'atender': si es true, falla con 409 si otro usuario ya está
   *  atendiendo (lock de atención única). */
  exclusivo: z.boolean().optional(),
});
export type IActualizarAtencionEventoGenerico = z.infer<
  typeof ActualizarAtencionEventoGenericoSchema
>;

/* ────────────────────────────────────────────────
 *  TIPO CACHE (SIN POPULATE)
 * ────────────────────────────────────────────────*/

export type IEventoGenericoCache = Omit<
  IEventoGenerico,
  | 'cliente'
  | 'ancestros'
  | 'usuariosAtendiendo'
  | 'tracker'
  | 'vehiculo'
  | 'alarma'
  | 'luminaria'
  | 'usuario'
  | 'activo'
  | 'botonBluetooth'
  | 'configEventoUsuario'
  | 'reporte'
  | 'sirena'
  | 'gateway'
> & {
  // Sobrescribir detallesTecnicos sin populates
  detallesTecnicos?: Omit<DetallesTecnicos, 'tecnico' | 'puesta'>;
  // Sobrescribir detallesMedicos sin populates
  detallesEmergencias?: Omit<
    DetallesEmergencias,
    | 'destinatarioAsistencia'
    | 'emergencia'
    | 'chofer'
    | 'centroDeAtencion'
    | 'movilUsuario'
    | 'medicos'
    | 'enfermeros'
    | 'hospital'
    | 'usuarioResponsable'
  >;
};

/* ────────────────────────────────────────────────
 *  SCHEMAS ZOD (nuevos, discriminante REQUERIDO)
 *
 *  Para validación runtime y JSON Schema de datos nuevos. A diferencia de los
 *  tipos legacy de arriba, acá `tipoEvento` es obligatorio (z.discriminatedUnion
 *  lo exige). Los populates hacia el SCC van como getters (ciclo de imports);
 *  `reporte` usa z.custom para conservar el tipo legacy IReporteGenerico.
 * ────────────────────────────────────────────────*/

// Populates intra-SCC como z.custom (import type-only) — ver comentario en
// DetallesTecnicosSchema. Sin getters, el objeto es spreadeable.
//
// SPIKE etapa 1 + tarea 3 (2026-08-06): metadata de persistencia por
// `.meta()`. Convención documentada arriba de ProveedorSchema
// (src/interfaces/proveedor.ts) — copiada acá, no reinventada. Al ser un
// objeto plano spreadeado en cada variante (varianteEvento), la MISMA
// instancia de cada campo (con su `.meta()`) termina en las 17 variantes.
const camposComunesEvento = {
  _id: z.string().optional(),
  fechaCreacion: z.string().optional().meta({ 'x-bson': 'date' }),
  expireAt: z.string().optional().meta({ 'x-bson': 'date' }),
  idCliente: z.string().optional().meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
  idsAncestros: z.array(z.string()).optional().meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
  filtrador: CategoriaSchema.optional(), // Para las vistas de atender
  notificar: z.boolean().optional(),
  atender: z.boolean().optional(),
  /** Derivado en backend (hooks): atender===true && estado en estados activos. */
  requiereAtencion: z.boolean().optional(),
  noDerivar: z.boolean().optional(),
  posponerHasta: z.string().optional().meta({ 'x-bson': 'date' }),
  categoria: z.string().optional(), // Nombre de la categoria del tipo de evento
  prioridad: z.number().optional(),
  repetido: z.number().optional(),
  fechaUltimoRepetido: z.string().optional().meta({ 'x-bson': 'date' }),
  tiempoRespuesta: z.number().optional(),
  // @Prop({type: ObjectId}) SIN ref: el populate corre por los virtuals con
  // nombre propio (tracker/alarma/luminaria/...), no en este path.
  idEntidad: z.string().optional().meta({ 'x-bson': 'objectId' }), // Lo que generó el evento
  idReporte: z.string().optional().meta({ 'x-bson': 'objectId', 'x-ref': 'ReporteGenericoSchema' }), // En caso de ser un evento generado por un reporte automático
  idConfigEventoUsuario: z.string().optional().meta({ 'x-bson': 'objectId', 'x-ref': 'ConfigEventoUsuarioSchema' }),
  // @Prop({type: Object}) en el legacy: Mixed.
  detallesTecnicos: DetallesTecnicosSchema.optional().meta({ 'x-bson': 'mixed' }),
  detallesEmergencias: DetallesEmergenciasSchema.optional().meta({ 'x-bson': 'mixed' }),
  idsClientesQuePuedenAtender: z.array(z.string()).optional().meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
  /** Derivado en backend (hooks): idsClientesQuePuedenAtender si tiene algo,
   *  si no idCliente + idsAncestros. Sin `x-ref`: nadie lo popula, existe solo
   *  para que el scope del listado vivo entre por un índice. */
  idsClientesQueVen: z.array(z.string()).optional().meta({ 'x-bson': 'objectId' }),
  // @Prop({type: [Object]}) en el legacy: array real de Mixed.
  configHorariosAtencion: z.array(ConfigHorarioSchema).optional().meta({ 'x-bson': 'mixed' }),
  idsClientesAtendiendo: z.array(z.string()).optional().meta({ 'x-bson': 'objectId', 'x-ref': 'ClienteSchema' }),
  idsUsuariosAtendiendo: z.array(z.string()).optional().meta({ 'x-bson': 'objectId', 'x-ref': 'UsuarioSchema' }),
  // Populates fuera del SCC (directas)
  cliente: ClienteSchema.optional().meta({
    'x-populate': { ref: 'ClienteSchema', localField: 'idCliente', foreignField: '_id', justOne: true },
  }),
  ancestros: z.array(ClienteSchema).optional().meta({
    'x-populate': { ref: 'ClienteSchema', localField: 'idsAncestros', foreignField: '_id', justOne: false },
  }),
  botonBluetooth: BotonBluetoothSchema.optional().meta({
    'x-populate': { ref: 'BotonBluetoothSchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  sirena: SirenaSchema.optional().meta({
    'x-populate': { ref: 'SirenaSchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  gateway: GatewaySchema.optional().meta({
    'x-populate': { ref: 'GatewaySchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  // Populates intra-SCC → z.custom
  usuariosAtendiendo: z.array(z.custom<IUsuario>()).optional().meta({
    'x-populate': { ref: 'UsuarioSchema', localField: 'idsUsuariosAtendiendo', foreignField: '_id', justOne: false },
  }),
  tracker: z.custom<ITracker>().optional().meta({
    'x-populate': { ref: 'TrackerSchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  alarma: z.custom<IDispositivoAlarma>().optional().meta({
    'x-populate': { ref: 'DispositivoAlarmaSchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  luminaria: z.custom<ILuminaria>().optional().meta({
    'x-populate': { ref: 'LuminariaSchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  usuario: z.custom<IUsuario>().optional().meta({
    'x-populate': { ref: 'UsuarioSchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  activo: z.custom<IActivo>().optional().meta({
    'x-populate': { ref: 'ActivoSchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  dashcam: z.custom<IDashcam>().optional().meta({
    'x-populate': { ref: 'DashcamSchema', localField: 'idEntidad', foreignField: '_id', justOne: true },
  }),
  configEventoUsuario: z.custom<IConfigEventoUsuario>().optional().meta({
    'x-populate': { ref: 'ConfigEventoUsuarioSchema', localField: 'idConfigEventoUsuario', foreignField: '_id', justOne: true },
  }),
  // Tipo legacy con discriminante opcional → z.custom conserva compatibilidad
  reporte: z.custom<IReporteGenerico>().optional().meta({
    'x-populate': { ref: 'ReporteGenericoSchema', localField: 'idReporte', foreignField: '_id', justOne: true },
  }),
};

const varianteEvento = <
  T extends TipoEventoGenerico,
  V extends z.ZodTypeAny,
  E extends z.ZodTypeAny,
>(
  tipo: T,
  valores: V,
  estado: E,
) =>
  z.object({
    ...camposComunesEvento,
    tipoEvento: z.literal(tipo),
    estado: estado.optional(),
    // @Prop({type: Object}) en el schema Mongoose legacy: adentro de un Mixed,
    // Mongoose no declara NADA — no castea ni inicializa esos paths. Anotarlo
    // acá, en la fábrica, cubre las 20 variantes de una sola vez.
    valores: valores.optional().meta({ 'x-bson': 'mixed' }),
  });

const vEvtColectivo = varianteEvento('Evento Colectivo', ValoresEventoDashcamSchema, EstadoEventoSchema);
const vEvtActivo = varianteEvento('Evento Activo', ValoresEventoDashcamSchema, EstadoEventoSchema);
const vEvtTracker = varianteEvento('Evento Tracker', ValoresEventoTrackerSchema, EstadoEventoSchema);
const vEvtVehiculo = varianteEvento('Evento Vehiculo', ValoresEventoDashcamSchema, EstadoEventoSchema);
const vEvtAlarma = varianteEvento('Evento Alarma', ValoresEventoAlarmaSchema, EstadoEventoSchema);
const vEvtLuminaria = varianteEvento('Evento Luminaria', ValoresEventoLuminariaSchema, EstadoEventoSchema);
const vEvtGateway = varianteEvento('Evento Gateway', ValoresEventoGatewaySchema, EstadoEventoSchema);
const vEvtBotonBLE = varianteEvento('Evento BotonBLE', ValoresEventoBotonBLESchema, EstadoEventoSchema);
const vEvtSirena = varianteEvento('Evento Sirena', ValoresEventoSirenaSchema, EstadoEventoSchema);
const vEvtDashcam = varianteEvento('Evento Dashcam', ValoresEventoDashcamSchema, EstadoEventoSchema);
const vEvtTecAlarma = varianteEvento('Evento Técnico Alarma', ValoresEventoTecnicoSchema, EstadoEventoTecnicoSchema);
const vEvtTecTracker = varianteEvento('Evento Técnico Tracker', ValoresEventoTecnicoSchema, EstadoEventoTecnicoSchema);
const vEvtTecVehiculo = varianteEvento('Evento Técnico Vehículo', ValoresEventoTecnicoSchema, EstadoEventoTecnicoSchema);
const vEvtTecLuminaria = varianteEvento('Evento Técnico Luminaria', ValoresEventoTecnicoSchema, EstadoEventoTecnicoSchema);
const vEvtTecSirena = varianteEvento('Evento Técnico Sirena', ValoresEventoTecnicoSchema, EstadoEventoTecnicoSchema);
const vEvtTecGateway = varianteEvento('Evento Técnico Gateway', ValoresEventoTecnicoSchema, EstadoEventoTecnicoSchema);
const vEvtEmergenciaMedica = varianteEvento('Evento Emergencia Médica', ValoresEventoEmergenciaSchema, EstadoEmergenciaMedicaSchema);
const vEvtEmergenciaBomberos = varianteEvento('Evento Emergencia Bomberos', ValoresEventoEmergenciaSchema, EstadoEmergenciaBomberosSchema);

// Anotación explícita: el tipo inferido de una discriminated union de 18
// variantes (cada una embebiendo ClienteSchema) excede el límite de
// serialización de declarations (TS7056). z.ZodType<tipo legacy> es honesto
// (el parse devuelve esa forma) y se emite por referencia.
export const EventoGenericoSchema: z.ZodType<IEventoGenerico> =
  z.discriminatedUnion('tipoEvento', [
  vEvtColectivo,
  vEvtActivo,
  vEvtTracker,
  vEvtVehiculo,
  vEvtAlarma,
  vEvtLuminaria,
  vEvtGateway,
  vEvtBotonBLE,
  vEvtSirena,
  vEvtDashcam,
  vEvtTecAlarma,
  vEvtTecTracker,
  vEvtTecVehiculo,
  vEvtTecLuminaria,
  vEvtTecSirena,
  vEvtTecGateway,
  vEvtEmergenciaMedica,
  vEvtEmergenciaBomberos,
]).meta({ 'x-collection': 'eventogenericos' });

// Mismo set que el type OmitirCreate de arriba (sirena NO se omite, igual que el original)
const omitirCreateUpdateEvento = {
  _id: true,
  idsAncestros: true,
  requiereAtencion: true,
  idsClientesQueVen: true,
  cliente: true,
  ancestros: true,
  usuariosAtendiendo: true,
  tracker: true,
  alarma: true,
  luminaria: true,
  usuario: true,
  activo: true,
  gateway: true,
  botonBluetooth: true,
  dashcam: true,
  configEventoUsuario: true,
  reporte: true,
} as const;

export const CreateEventoGenericoSchema: z.ZodType<ICreateEventoGenerico> =
  z.discriminatedUnion('tipoEvento', [
  vEvtColectivo.omit(omitirCreateUpdateEvento),
  vEvtActivo.omit(omitirCreateUpdateEvento),
  vEvtTracker.omit(omitirCreateUpdateEvento),
  vEvtVehiculo.omit(omitirCreateUpdateEvento),
  vEvtAlarma.omit(omitirCreateUpdateEvento),
  vEvtLuminaria.omit(omitirCreateUpdateEvento),
  vEvtGateway.omit(omitirCreateUpdateEvento),
  vEvtBotonBLE.omit(omitirCreateUpdateEvento),
  vEvtSirena.omit(omitirCreateUpdateEvento),
  vEvtDashcam.omit(omitirCreateUpdateEvento),
  vEvtTecAlarma.omit(omitirCreateUpdateEvento),
  vEvtTecTracker.omit(omitirCreateUpdateEvento),
  vEvtTecVehiculo.omit(omitirCreateUpdateEvento),
  vEvtTecLuminaria.omit(omitirCreateUpdateEvento),
  vEvtTecSirena.omit(omitirCreateUpdateEvento),
  vEvtTecGateway.omit(omitirCreateUpdateEvento),
  vEvtEmergenciaMedica.omit(omitirCreateUpdateEvento),
  vEvtEmergenciaBomberos.omit(omitirCreateUpdateEvento),
]);

// Update: parcial pero con el discriminante requerido de nuevo (patrón UpdatePermisoSchema de acceso-modelos)
export const UpdateEventoGenericoSchema: z.ZodType<IUpdateEventoGenerico> =
  z.discriminatedUnion('tipoEvento', [
  vEvtColectivo.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Colectivo') }),
  vEvtActivo.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Activo') }),
  vEvtTracker.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Tracker') }),
  vEvtVehiculo.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Vehiculo') }),
  vEvtAlarma.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Alarma') }),
  vEvtLuminaria.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Luminaria') }),
  vEvtGateway.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Gateway') }),
  vEvtBotonBLE.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento BotonBLE') }),
  vEvtSirena.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Sirena') }),
  vEvtDashcam.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Dashcam') }),
  vEvtTecAlarma.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Técnico Alarma') }),
  vEvtTecTracker.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Técnico Tracker') }),
  vEvtTecVehiculo.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Técnico Vehículo') }),
  vEvtTecLuminaria.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Técnico Luminaria') }),
  vEvtTecSirena.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Técnico Sirena') }),
  vEvtTecGateway.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Técnico Gateway') }),
  vEvtEmergenciaMedica.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Emergencia Médica') }),
  vEvtEmergenciaBomberos.omit(omitirCreateUpdateEvento).partial().extend({ tipoEvento: z.literal('Evento Emergencia Bomberos') }),
]);
