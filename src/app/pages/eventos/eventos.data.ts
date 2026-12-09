/** Datos de ejemplo del diseño. Todavía no hay backend. */

export interface MobileCard {
  /** Nombre corto mostrado en «Organiza …». Si falta, la fila muestra `leftIcon` + `leftText`. */
  organizerShort?: string;
  leftIcon?: string;
  leftText?: string;
  /** Texto de la derecha (cuando no estás apuntado). */
  info: string;
  infoTone: 'primary' | 'muted' | 'secondary';
  /** Color de fondo / texto de la insignia de fecha. */
  dateTone: 'high' | 'amber' | 'base';
  searchIcon: string;
}

export interface EventItem {
  id: string;
  title: string;
  category: string;
  day: string;
  month: string;
  time: string;
  location: string;
  organizer: string;
  organizerInitials: string;
  icon: string;
  /** Degradado de la cabecera de la tarjeta (escritorio). */
  banner: string;
  attendees: number;
  attendingInitially: boolean;
  description: string;
  /** Presente solo en los eventos que muestra el diseño móvil. */
  mobile?: MobileCard;
}

const fixed = (token: string, pct?: number) =>
  pct === undefined ? `var(--${token})` : `color-mix(in srgb, var(--${token}) ${pct}%, transparent)`;

const gradient = (from: string, via: string, to: string) =>
  `linear-gradient(to bottom right, ${from}, ${via}, ${to})`;

export const FEATURED: EventItem = {
  id: 'featured-hackathon',
  title: 'Hackathon IA & Cloud Tajamar 2025',
  category: 'Hackathons',
  day: '14',
  month: 'NOV',
  time: 'Viernes, 16:00 - 21:30',
  location: 'Salón de Actos, Campus Tajamar',
  organizer: 'Club Tech Tajamar',
  organizerInitials: 'CT',
  icon: 'terminal',
  banner: gradient(fixed('primary-fixed'), fixed('primary-fixed'), fixed('surface-container-high')),
  attendees: 64,
  attendingInitially: false,
  description:
    '48 horas de innovación desarrollando soluciones reales con Azure AI y arquitecturas serverless. Premios tecnológicos, mentoría de profesores del Máster y pizza para todos los equipos.',
};

export const EVENTS: EventItem[] = [
  {
    id: 'ev-1',
    title: 'Torneo Pádel Inter-Máster',
    category: 'Deportes',
    day: '24',
    month: 'OCT',
    time: '18:30h',
    location: 'Pistas Vallecas Sport',
    organizer: 'Carlos Mendoza',
    organizerInitials: 'CM',
    icon: 'sports_tennis',
    banner: gradient(fixed('primary-fixed', 80), fixed('surface-container-low'), fixed('surface-container-high')),
    attendees: 16,
    attendingInitially: false,
    description:
      'Torneo amistoso por parejas entre alumnos de los distintos másteres de Tajamar. Incluye alquiler de pistas, pelotas nuevas y tercer tiempo al finalizar.',
    mobile: {
      organizerShort: 'Carlos M.',
      info: '16/16 parejas',
      infoTone: 'primary',
      dateTone: 'high',
      searchIcon: 'commute',
    },
  },
  {
    id: 'ev-2',
    title: 'Afterwork Máster: Bienvenida Otoño',
    category: 'Fiestas',
    day: '25',
    month: 'OCT',
    time: '20:00h',
    location: 'Terraza Ponzano 42',
    organizer: 'Lucía Fernández',
    organizerInitials: 'LF',
    icon: 'celebration',
    banner: gradient(fixed('secondary-fixed', 70), fixed('surface-container-low'), fixed('primary-fixed', 50)),
    attendees: 42,
    attendingInitially: true,
    description:
      'Punto de encuentro para conocer a compañeros de otros másteres fuera de clase. Descuentos especiales en consumiciones enseñando el carné de estudiante.',
    mobile: {
      organizerShort: 'Lucía F.',
      info: '42 asistentes',
      infoTone: 'muted',
      dateTone: 'amber',
      searchIcon: 'directions_car',
    },
  },
  {
    id: 'ev-3',
    title: 'Charla Ciberseguridad & Zero Trust',
    category: 'Charlas',
    day: '29',
    month: 'OCT',
    time: '17:30h',
    location: 'Aula Magna, Edificio B',
    organizer: 'Javier Ruiz',
    organizerInitials: 'JR',
    icon: 'shield_lock',
    banner: gradient(fixed('surface-container-high'), fixed('primary-fixed', 60), fixed('surface-container')),
    attendees: 31,
    attendingInitially: false,
    description:
      'Sesión práctica con alumni de Tajamar trabajando en SOCs de primer nivel. Veremos casos reales de defensa perimetral y Zero Trust en entornos cloud.',
    mobile: {
      organizerShort: 'Javier R.',
      info: '38 plazas libres',
      infoTone: 'muted',
      dateTone: 'base',
      searchIcon: 'directions_car',
    },
  },
  {
    id: 'ev-4',
    title: 'Voluntariado Banco de Alimentos',
    category: 'Voluntariado',
    day: '02',
    month: 'NOV',
    time: '09:30h',
    location: 'Sede Mercamadrid',
    organizer: 'Elena Gómez',
    organizerInitials: 'EG',
    icon: 'volunteer_activism',
    banner: gradient(fixed('tertiary-fixed', 50), fixed('surface-container-low'), fixed('primary-fixed', 40)),
    attendees: 19,
    attendingInitially: false,
    description:
      'Jornada solidaria de clasificación y empaquetado de alimentos para familias de la Comunidad de Madrid. Puedes compartir coche desde Tajamar en la sección de Viajes.',
  },
  {
    id: 'ev-5',
    title: 'Taller de Pitch & Startups',
    category: 'Charlas',
    day: '06',
    month: 'NOV',
    time: '18:00h',
    location: 'Sala Coworking Tajamar',
    organizer: 'Marta Sánchez',
    organizerInitials: 'MS',
    icon: 'rocket_launch',
    banner: gradient(fixed('primary-fixed', 70), fixed('surface-container'), fixed('secondary-fixed', 50)),
    attendees: 22,
    attendingInitially: false,
    description:
      'Aprende a estructurar un pitch de 3 minutos para inversores y concursos universitarios. Trae tu idea y recibe feedback directo.',
  },
  {
    id: 'ev-6',
    title: 'Torneo FIFA & Mario Kart Campus',
    category: 'Otros',
    day: '08',
    month: 'NOV',
    time: '16:30h',
    location: 'Zona Común Estudiantes',
    organizer: 'Pablo Navarro',
    organizerInitials: 'PN',
    icon: 'sports_esports',
    banner: gradient(fixed('surface-container-highest'), fixed('primary-fixed', 50), fixed('surface-container-low')),
    attendees: 28,
    attendingInitially: false,
    description:
      'Tarde de videojuegos, snacks y risas para desconectar después de los exámenes parciales. Inscripción gratuita.',
    mobile: {
      leftIcon: 'sports_esports',
      leftText: 'Consolas PS5 y Switch disponibles',
      info: 'Gratuito',
      infoTone: 'secondary',
      dateTone: 'high',
      searchIcon: 'directions_car',
    },
  },
];

/** Asistentes de ejemplo del detalle del evento. */
export const SAMPLE_ATTENDEES = [
  { name: 'Ana M.', initials: 'AM' },
  { name: 'Carlos R.', initials: 'CR' },
  { name: 'Lucía F.', initials: 'LF' },
  { name: 'Javier G.', initials: 'JG' },
  { name: 'Sofía P.', initials: 'SP' },
];
