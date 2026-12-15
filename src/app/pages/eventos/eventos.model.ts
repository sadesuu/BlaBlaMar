import { Evento } from '../../core/api/models';
import { dayOf, initialsOf, monthOf, parseApiDate, relativeDay, timeOf, weekdayOf } from '../../core/format';

/** Evento tal y como lo pinta la pantalla (derivado del DTO de la API). */
export interface EventItem {
  id: number;
  title: string;
  description: string;
  day: string;
  month: string;
  /** «Viernes · 16:00». */
  when: string;
  /** «16:00h». */
  time: string;
  /** «Sáb 29 mar · 11:00h». */
  dateLabel: string;
  location: string;
  address: string;
  organizer: string;
  /** «Carlos M.» */
  organizerShort: string;
  organizerInitials: string;
  organizerImage: string | null;
  /** URL de la portada, si el evento tiene. */
  cover: string | null;
  attendees: number;
  /** null = sin límite. */
  capacity: number | null;
  full: boolean;
  /** El evento es de la próxima semana: la fecha se destaca en el móvil. */
  soon: boolean;
  /** idCreador del evento (para saber si lo organizo yo). */
  creatorId: number;
  /** PUBLICADO, CANCELADO o FINALIZADO. */
  status: string;
  /** Decoración de las tarjetas (la API no tiene categoría). */
  icon: string;
  banner: string;
  /** Texto de aforo para el móvil. */
  info: string;
}

const ICONS = [
  'celebration',
  'sports_tennis',
  'shield_lock',
  'volunteer_activism',
  'rocket_launch',
  'sports_esports',
  'terminal',
  'groups',
];

const fixed = (token: string, pct?: number) =>
  pct === undefined ? `var(--${token})` : `color-mix(in srgb, var(--${token}) ${pct}%, transparent)`;
const gradient = (a: string, b: string, c: string) => `linear-gradient(to bottom right, ${a}, ${b}, ${c})`;

const BANNERS = [
  gradient(fixed('primary-fixed', 80), fixed('surface-container-low'), fixed('surface-container-high')),
  gradient(fixed('secondary-fixed', 70), fixed('surface-container-low'), fixed('primary-fixed', 50)),
  gradient(fixed('surface-container-high'), fixed('primary-fixed', 60), fixed('surface-container')),
  gradient(fixed('tertiary-fixed', 50), fixed('surface-container-low'), fixed('primary-fixed', 40)),
  gradient(fixed('primary-fixed', 70), fixed('surface-container'), fixed('secondary-fixed', 50)),
  gradient(fixed('surface-container-highest'), fixed('primary-fixed', 50), fixed('surface-container-low')),
];

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** «Carlos Mendoza Ruiz» → «Carlos M.» */
function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return parts[0] ?? '';
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export function toEventItem(e: Evento): EventItem {
  const date = parseApiDate(e.fechaHora);
  const capacity = e.aforo;
  const full = capacity !== null && e.numAsistentes >= capacity;
  return {
    id: e.idEvento,
    title: e.nombre,
    description: e.descripcion,
    day: dayOf(date),
    month: monthOf(date),
    when: `${weekdayOf(date)} · ${timeOf(date)}`,
    time: `${timeOf(date)}h`,
    dateLabel: `${relativeDay(date)} · ${timeOf(date)}h`,
    location: e.lugar,
    address: e.direccion,
    creatorId: e.idCreador,
    status: e.estadoReal,
    organizer: e.nombreCreador,
    organizerShort: shortName(e.nombreCreador),
    organizerInitials: initialsOf(e.nombreCreador),
    organizerImage: e.imagenCreador,
    cover: e.imagen,
    attendees: e.numAsistentes,
    capacity,
    full,
    soon: date.getTime() - Date.now() < WEEK_MS,
    icon: ICONS[e.idEvento % ICONS.length],
    banner: BANNERS[e.idEvento % BANNERS.length],
    info:
      capacity !== null
        ? `${e.numAsistentes}/${capacity} plazas`
        : `${e.numAsistentes} ${e.numAsistentes === 1 ? 'asistente' : 'asistentes'}`,
  };
}
