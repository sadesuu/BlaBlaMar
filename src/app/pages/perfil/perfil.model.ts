import { Viaje, ViajePasajero } from '../../core/api/models';
import { initialsOf, parseApiDate, priceLabel, relativeDay, timeOf } from '../../core/format';

/** Viaje del perfil, ya preparado para pintarse (como conductor o como pasajero). */
export interface TripItem {
  id: number;
  role: 'driver' | 'passenger';
  /** Solo como pasajero: la solicitud que hay que cancelar. */
  requestId: number | null;
  /** PENDIENTE | ACEPTADA | … (solo como pasajero). */
  requestState: string | null;
  /** PROGRAMADO | FINALIZADO | CANCELADO. */
  status: string;
  from: string;
  to: string;
  pickup: string | null;
  /** «Hoy», «Mañana», «Vie 12 dic». */
  day: string;
  time: string;
  arrival: string | null;
  price: string;
  free: boolean;
  seatsTotal: number;
  seatsTaken: number;
  seatsFree: number;
  /** Un asiento por plaza: ocupado o libre. */
  seats: boolean[];
  driver: string;
  driverShort: string;
  driverInitials: string;
  driverImage: string | null;
  event: string;
  note: string | null;
  timestamp: number;
}

/** «Carlos Mendoza» → «Carlos M.» */
function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length < 2 ? (parts[0] ?? '') : `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

function toTrip(v: Viaje, role: TripItem['role'], request?: ViajePasajero): TripItem {
  const date = parseApiDate(v.fechaHoraSalida);
  const taken = Math.max(0, v.plazasTotales - v.plazasDisponibles);
  return {
    id: v.idViaje,
    role,
    requestId: request?.idSolicitud ?? null,
    requestState: request?.estadoSolicitud ?? null,
    status: v.estadoReal,
    from: v.puntoSalida,
    to: v.puntoLlegada,
    pickup: v.puntoRecogida,
    day: relativeDay(date),
    time: timeOf(date),
    arrival: v.fechaHoraLlegadaEstimada ? timeOf(parseApiDate(v.fechaHoraLlegadaEstimada)) : null,
    price: priceLabel(v.precio),
    free: !v.precio,
    seatsTotal: v.plazasTotales,
    seatsTaken: taken,
    seatsFree: v.plazasDisponibles,
    seats: Array.from({ length: v.plazasTotales }, (_, i) => i < taken),
    driver: v.nombreConductor,
    driverShort: shortName(v.nombreConductor),
    driverInitials: initialsOf(v.nombreConductor),
    driverImage: v.imagenConductor,
    event: v.nombreEvento,
    note: v.descripcion,
    timestamp: date.getTime(),
  };
}

export const driverTrip = (v: Viaje): TripItem => toTrip(v, 'driver');
export const passengerTrip = (p: ViajePasajero): TripItem => toTrip(p.viaje, 'passenger', p);

/** Próximo: programado y, como pasajero, con solicitud pendiente o aceptada. */
export function isUpcoming(t: TripItem): boolean {
  if (t.status !== 'PROGRAMADO') return false;
  return t.role === 'driver' || t.requestState === 'PENDIENTE' || t.requestState === 'ACEPTADA';
}

/** Historial: viajes terminados o cancelados en los que sí participé. */
export function isHistory(t: TripItem): boolean {
  if (t.status === 'PROGRAMADO') return false;
  return t.role === 'driver' || t.requestState === 'ACEPTADA';
}
