/**
 * Modelos que devuelve ApiBlablamar (DTOs del backend).
 * Las fechas llegan como texto ISO sin zona horaria («2026-12-20T08:15:00»).
 */

export type EstadoSolicitud = 'PENDIENTE' | 'ACEPTADA' | 'RECHAZADA' | 'CANCELADA';

export interface Caracteristica {
  idCaracteristica: number;
  nombre: string;
  icono: string | null;
}

export interface Evento {
  idEvento: number;
  idCreador: number;
  nombre: string;
  descripcion: string;
  fechaHora: string;
  lugar: string;
  direccion: string;
  imagen: string | null;
  /** null = sin límite */
  aforo: number | null;
  estado: string;
  estadoReal: string;
  nombreCreador: string;
  imagenCreador: string | null;
  numAsistentes: number;
}

export interface MisEventos {
  creados: Evento[];
  asisto: Evento[];
}

export interface Viaje {
  idViaje: number;
  idEvento: number;
  nombreEvento: string;
  idConductor: number;
  nombreConductor: string;
  imagenConductor: string | null;
  fechaHoraSalida: string;
  fechaHoraLlegadaEstimada: string | null;
  plazasTotales: number;
  plazasDisponibles: number;
  puntoSalida: string;
  /** null = se recoge en el punto de salida */
  puntoRecogida: string | null;
  puntoLlegada: string;
  descripcion: string | null;
  /** null = gratis */
  precio: number | null;
  estado: string;
  estadoReal: string;
  caracteristicas: Caracteristica[];
}

export interface Pasajero {
  idPasajero: number;
  nombre: string;
  imagen: string | null;
}

export interface ViajeDetalle {
  viaje: Viaje;
  pasajeros: Pasajero[];
}

export interface ViajePasajero {
  viaje: Viaje;
  idSolicitud: number;
  estadoSolicitud: EstadoSolicitud;
  fechaSolicitud: string;
}

export interface MisViajes {
  comoConductor: Viaje[];
  comoPasajero: ViajePasajero[];
}

export interface Solicitud {
  idSolicitud: number;
  idViaje: number;
  idPasajero: number;
  nombrePasajero: string;
  imagenPasajero: string | null;
  ubicacion: string | null;
  mensaje: string | null;
  estado: EstadoSolicitud;
  fechaSolicitud: string;
  fechaRespuesta: string | null;
}

export interface SolicitudesViaje {
  plazasDisponibles: number;
  aceptadas: Solicitud[];
  /** Lista de espera, la más antigua primero. */
  pendientes: Solicitud[];
}

export interface Notificacion {
  idNotificacion: number;
  tipo: string;
  /** Texto listo para mostrar. */
  mensaje: string;
  leida: boolean;
  fecha: string;
  idEvento: number | null;
  nombreEvento: string | null;
  idViaje: number | null;
  idSolicitud: number | null;
  nombrePasajero: string | null;
}

export interface UsuarioActual {
  idCursosUsuarios: number;
  idUsuario: number;
  nombre: string | null;
  apellidos: string | null;
  email: string | null;
  imagen: string | null;
}

/* ---- Lo que enviamos a la API ---- */

export interface EventoCreate {
  nombre: string;
  descripcion: string;
  /** Fecha futura, «2026-12-20T18:30:00». */
  fechaHora: string;
  lugar: string;
  direccion: string;
  /** Data URL de la foto (JPEG reducido, unas decenas de KB). El backend debe admitir este tamaño. */
  imagen?: string | null;
  /** Omitir o null = sin límite. */
  aforo?: number | null;
}

export interface ViajeCreate {
  fechaHoraSalida: string;
  fechaHoraLlegadaEstimada?: string | null;
  /** De 1 a 8. */
  plazasTotales: number;
  puntoSalida: string;
  puntoRecogida?: string | null;
  puntoLlegada: string;
  descripcion?: string | null;
  /** Omitir o null = gratis. */
  precio?: number | null;
  caracteristicas: number[];
}

/** Solo se puede editar esto; las plazas solo al alza. */
export interface ViajeUpdate {
  descripcion?: string | null;
  plazasTotales: number;
  caracteristicas: number[];
}

export interface SolicitudCreate {
  ubicacion?: string | null;
  mensaje?: string | null;
}
