import { Viaje, ViajePasajero } from '../../core/api/models';
import {
  daysFromToday,
  featureIcon,
  initialsOf,
  monthOf,
  parseApiDate,
  relativeDay,
  timeOf,
} from '../../core/format';

export type TripFilter = 'all' | 'hoy' | 'manana' | 'semana';
export type TripBadge = 'Últimas plazas' | 'Completo';
/** Relación de la persona con el viaje: suyo, con plaza o en lista de espera. */
export type TripRelation = 'own' | 'accepted' | 'pending' | null;

/** Viaje listo para pintarse en la lista. */
export interface TripCard {
  id: number;
  eventId: number;
  event: string;
  /** «Laura G.» */
  driver: string;
  driverFull: string;
  driverId: number;
  initials: string;
  image: string | null;
  from: string;
  to: string;
  /** Punto donde se recoge (o la salida si no hay uno distinto). */
  meeting: string;
  fromTime: string;
  toTime: string | null;
  /** «Hoy, 12 may». */
  dateLabel: string;
  /** Días desde hoy: 0 = hoy, 1 = mañana… */
  days: number;
  seatsFree: number;
  seatsTotal: number;
  /** Un asiento por plaza: true = ocupado. */
  seats: boolean[];
  /** null = gratis. */
  price: number | null;
  badge: TripBadge | null;
  features: { icon: string; label: string }[];
  note: string | null;
  relation: TripRelation;
  requestId: number | null;
  timestamp: number;
}

/** «Carlos Mendoza» → «Carlos M.» */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length < 2 ? (parts[0] ?? '') : `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

/** «Hoy, 12 may», «Mañana, 13 may» o «Vie 15 may». */
function dateLabel(d: Date): string {
  const rel = relativeDay(d);
  return rel === 'Hoy' || rel === 'Mañana' ? `${rel}, ${d.getDate()} ${monthOf(d).toLowerCase()}` : rel;
}

export function toTripCard(v: Viaje, myId: number | null, mine: Map<number, ViajePasajero>): TripCard {
  const date = parseApiDate(v.fechaHoraSalida);
  const taken = Math.max(0, v.plazasTotales - v.plazasDisponibles);
  const request = mine.get(v.idViaje);
  let relation: TripRelation = null;
  if (myId !== null && v.idConductor === myId) relation = 'own';
  else if (request?.estadoSolicitud === 'ACEPTADA') relation = 'accepted';
  else if (request?.estadoSolicitud === 'PENDIENTE') relation = 'pending';

  return {
    id: v.idViaje,
    eventId: v.idEvento,
    event: v.nombreEvento,
    driver: shortName(v.nombreConductor),
    driverFull: v.nombreConductor,
    driverId: v.idConductor,
    initials: initialsOf(v.nombreConductor),
    image: v.imagenConductor,
    from: v.puntoSalida,
    to: v.puntoLlegada,
    meeting: v.puntoRecogida || v.puntoSalida,
    fromTime: timeOf(date),
    toTime: v.fechaHoraLlegadaEstimada ? timeOf(parseApiDate(v.fechaHoraLlegadaEstimada)) : null,
    dateLabel: dateLabel(date),
    days: daysFromToday(date),
    seatsFree: v.plazasDisponibles,
    seatsTotal: v.plazasTotales,
    seats: Array.from({ length: v.plazasTotales }, (_, i) => i < taken),
    price: v.precio,
    badge: v.plazasDisponibles === 0 ? 'Completo' : v.plazasDisponibles === 1 ? 'Últimas plazas' : null,
    features: v.caracteristicas.map((c) => ({ icon: featureIcon(c), label: c.nombre })),
    note: v.descripcion,
    relation,
    requestId: relation === 'accepted' || relation === 'pending' ? (request?.idSolicitud ?? null) : null,
    timestamp: date.getTime(),
  };
}

/** Entrada de «Mis viajes» (panel lateral y resumen móvil). */
export interface MyTrip {
  id: number;
  badge: string;
  tone: 'success' | 'primary';
  when: string;
  route: string;
  detail: string;
  timestamp: number;
}

function when(v: Viaje): string {
  const d = parseApiDate(v.fechaHoraSalida);
  return `${relativeDay(d)}, ${timeOf(d)}`;
}

export function passengerEntry(p: ViajePasajero, priceText: string): MyTrip {
  const v = p.viaje;
  return {
    id: v.idViaje,
    badge: p.estadoSolicitud === 'ACEPTADA' ? 'Confirmado' : 'En espera',
    tone: p.estadoSolicitud === 'ACEPTADA' ? 'success' : 'primary',
    when: when(v),
    route: `${v.puntoSalida} → ${v.puntoLlegada}`,
    detail: `Conductor: ${shortName(v.nombreConductor)} · ${priceText}`,
    timestamp: parseApiDate(v.fechaHoraSalida).getTime(),
  };
}

export function driverEntry(v: Viaje): MyTrip {
  const taken = Math.max(0, v.plazasTotales - v.plazasDisponibles);
  return {
    id: v.idViaje,
    badge: `${taken}/${v.plazasTotales} ocupadas`,
    tone: 'primary',
    when: when(v),
    route: `${v.puntoSalida} → ${v.puntoLlegada}`,
    detail: v.nombreEvento,
    timestamp: parseApiDate(v.fechaHoraSalida).getTime(),
  };
}
