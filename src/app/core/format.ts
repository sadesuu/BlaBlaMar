/**
 * Utilidades para pintar los datos de la API.
 * La API envía fechas sin zona horaria («2026-12-20T18:30:00»): se muestran tal cual,
 * sin convertirlas, para ver la hora que se introdujo al crearlas.
 */

const MONTHS = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/** Fecha de la API como `Date` local, ignorando cualquier zona. */
export function parseApiDate(value: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value);
  if (!m) return new Date(value);
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
}

export const dayOf = (d: Date): string => String(d.getDate()).padStart(2, '0');
export const monthOf = (d: Date): string => MONTHS[d.getMonth()];
export const weekdayOf = (d: Date): string => WEEKDAYS[d.getDay()];
export const timeOf = (d: Date): string =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** «Pablo Navarro» → «PN». */
export function initialsOf(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** «Hoy», «Mañana» o «Vie 12 dic». */
export function relativeDay(d: Date, now = new Date()): string {
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(d) - startOf(now)) / 86_400_000);
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Mañana';
  return `${weekdayOf(d).slice(0, 3)} ${d.getDate()} ${monthOf(d).toLowerCase()}`;
}

/** «2,00 €» o «Gratis» (la API usa null para gratis). */
export function priceLabel(price: number | null): string {
  if (!price) return 'Gratis';
  return `${price.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}
