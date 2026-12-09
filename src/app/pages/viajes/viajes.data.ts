export type Direction = 'Ida' | 'Vuelta';
export type TripBadge = 'Últimas plazas' | 'Nuevo' | 'Completo';
export type TripFilter = 'all' | 'hoy' | 'manana' | 'semana';

export interface Trip {
  id: number;
  driver: string;
  course: string;
  direction: Direction;
  badge?: TripBadge;
  /** 0 = gratis */
  price: number;
  from: string;
  fromTime: string;
  to: string;
  toTime: string;
  dateLabel: string;
  seatsFree: number;
  seatsTotal: number;
  tags: TripFilter[];
  meeting: string;
  rules: { icon: string; label: string }[];
  passengers: string[];
}

export const CAMPUS = 'Campus Tajamar';

/** Datos de ejemplo del diseño. Todavía no hay backend. */
export const TRIPS: Trip[] = [
  {
    id: 1,
    driver: 'Laura G.',
    course: 'Máster Ciberseguridad',
    direction: 'Ida',
    badge: 'Últimas plazas',
    price: 2,
    from: 'Moncloa',
    fromTime: '08:15',
    to: CAMPUS,
    toTime: '08:45',
    dateLabel: 'Hoy, 12 May',
    seatsFree: 2,
    seatsTotal: 4,
    tags: ['hoy'],
    meeting: 'Intercambiador de Moncloa (Salida Princesa)',
    rules: [
      { icon: 'music_note', label: 'Música ambiente' },
      { icon: 'smoke_free', label: 'No fumar' },
      { icon: 'schedule', label: 'Puntualidad (5 min cortesía)' },
    ],
    passengers: ['Diego M.', 'Sofía V.'],
  },
  {
    id: 2,
    driver: 'Carlos M.',
    course: 'Máster Full Stack',
    direction: 'Ida',
    badge: 'Nuevo',
    price: 0,
    from: 'Vallecas',
    fromTime: '08:30',
    to: CAMPUS,
    toTime: '08:50',
    dateLabel: 'Hoy, 12 May',
    seatsFree: 3,
    seatsTotal: 4,
    tags: ['hoy'],
    meeting: 'Estación de Renfe de Vallecas (Salida Sierra Vieja)',
    rules: [
      { icon: 'music_note', label: 'Música ambiente' },
      { icon: 'smoke_free', label: 'No fumar' },
    ],
    passengers: ['Marta P.'],
  },
  {
    id: 3,
    driver: 'Elena R.',
    course: 'Máster Data Science',
    direction: 'Ida',
    badge: 'Completo',
    price: 2.5,
    from: 'Chamartín',
    fromTime: '15:00',
    to: CAMPUS,
    toTime: '15:35',
    dateLabel: 'Mañana, 13 May',
    seatsFree: 0,
    seatsTotal: 4,
    tags: ['manana', 'semana'],
    meeting: 'Estación de Chamartín (Salida Mateo Inurria)',
    rules: [
      { icon: 'smoke_free', label: 'No fumar' },
      { icon: 'schedule', label: 'Puntualidad (5 min cortesía)' },
    ],
    passengers: ['Pablo R.', 'Lucía F.', 'Iván T.', 'Nora C.'],
  },
  {
    id: 4,
    driver: 'Javier S.',
    course: 'Máster Cloud & DevOps',
    direction: 'Vuelta',
    price: 1.5,
    from: CAMPUS,
    fromTime: '18:15',
    to: 'Atocha',
    toTime: '18:40',
    dateLabel: 'Jue, 15 May',
    seatsFree: 1,
    seatsTotal: 3,
    tags: ['semana'],
    meeting: 'Puerta principal del Campus Tajamar',
    rules: [
      { icon: 'music_note', label: 'Música ambiente' },
      { icon: 'schedule', label: 'Puntualidad (5 min cortesía)' },
    ],
    passengers: ['Álex B.', 'Clara D.'],
  },
];

export interface MyTrip {
  badge: string;
  badgeTone: 'success' | 'primary';
  when: string;
  route: string;
  detail: string;
}

export const MY_TRIPS: Record<'pasajero' | 'conductor', MyTrip> = {
  pasajero: {
    badge: 'Confirmado',
    badgeTone: 'success',
    when: 'Mañana, 08:15',
    route: 'Moncloa → Campus Tajamar',
    detail: 'Conductora: Laura G. · 2 €',
  },
  conductor: {
    badge: '2/3 ocupadas',
    badgeTone: 'primary',
    when: 'Vie, 14:30',
    route: 'Campus Tajamar → Nuevos Ministerios',
    detail: 'Pasajeros: Marcos L., Ana P.',
  },
};
