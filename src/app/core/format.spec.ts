
import {
  dayOf,
  dayLabel,
  daysFromToday,
  featureIcon,
  initialsOf,
  monthOf,
  parseApiDate,
  plain,
  priceLabel,
  relativeDay,
  timeOf,
  weekdayOf
} from './format';

describe('Utilidades de formato de BlaBlaMar', () => {

  describe('parseApiDate()', () => {
    it('debe interpretar correctamente una fecha sin zona horaria', () => {
        const result = parseApiDate('2026-12-20T18:30:00');

      expect(result.getFullYear()).toBe(2026);
      expect(result.getMonth()).toBe(11);
      expect(result.getDate()).toBe(20);
      expect(result.getHours()).toBe(18);
      expect(result.getMinutes()).toBe(30);
    });

    it('debe devolver una fecha inválida si recibe un texto incorrecto', () => {
      const result = parseApiDate('fecha-incorrecta');

      expect(Number.isNaN(result.getTime())).toBe(true);
    });
  });

  describe('Formato de fechas', () => {
    const date = new Date(2026, 11, 20, 9, 5);

    it('debe devolver el día con dos cifras', () => {
      expect(dayOf(date)).toBe('20');
    });

    it('debe devolver el mes en español', () => {
      expect(monthOf(date)).toBe('DIC');
    });

    it('debe devolver el día de la semana', () => {
      expect(weekdayOf(date)).toBe('Domingo');
    });

    it('debe devolver la hora en formato HH:mm', () => {
      expect(timeOf(date)).toBe('09:05');
    });

    it('debe generar una etiqueta de fecha', () => {
      expect(dayLabel(date)).toBe('Hoy, 20 dic');
    });
  });

  describe('initialsOf()', () => {
    it('debe obtener las iniciales del nombre y apellido', () => {
      expect(initialsOf('Pablo Navarro')).toBe('PN');
    });

    it('debe ignorar espacios adicionales', () => {
      expect(initialsOf('  ana   maria   lopez ')).toBe('AL');
    });

    it('debe devolver una inicial si solo hay un nombre', () => {
      expect(initialsOf('Mateo')).toBe('M');
    });

    it('debe devolver ? si el nombre está vacío', () => {
      expect(initialsOf('')).toBe('?');
      expect(initialsOf(null)).toBe('?');
    });
  });

  describe('relativeDay()', () => {
    const now = new Date(2026, 11, 17, 12, 0);

    it('debe identificar el día de hoy', () => {
      expect(relativeDay(new Date(2026, 11, 17, 8), now))
        .toBe('Hoy');
    });

    it('debe identificar el día de mañana', () => {
      expect(relativeDay(new Date(2026, 11, 18), now))
        .toBe('Mañana');
    });

    it('debe mostrar la fecha cuando no es hoy ni mañana', () => {
      expect(relativeDay(new Date(2026, 11, 20), now))
        .toBe('Dom 20 dic');
    });
  });

  describe('daysFromToday()', () => {
    const now = new Date(2026, 11, 17, 12, 0);

    it('debe devolver 0 para hoy', () => {
      expect(daysFromToday(new Date(2026, 11, 17), now))
        .toBe(0);
    });

    it('debe devolver 1 para mañana', () => {
      expect(daysFromToday(new Date(2026, 11, 18), now))
        .toBe(1);
    });

    it('debe devolver -1 para ayer', () => {
      expect(daysFromToday(new Date(2026, 11, 16), now))
        .toBe(-1);
    });
  });

  describe('priceLabel()', () => {
    it('debe mostrar Gratis cuando el precio es null', () => {
      expect(priceLabel(null)).toBe('Gratis');
    });

    it('debe mostrar Gratis cuando el precio es cero', () => {
      expect(priceLabel(0)).toBe('Gratis');
    });

    it('debe mostrar el precio con dos decimales', () => {
      expect(priceLabel(2.5)).toBe('2,50 €');
    });
  });

  describe('featureIcon()', () => {
    it('debe reconocer el icono del aire acondicionado', () => {
      expect(featureIcon({
        icono: 'ac.svg',
        nombre: 'Aire acondicionado'
      })).toBe('ac_unit');
    });

    it('debe ignorar mayúsculas y minúsculas', () => {
      expect(featureIcon({
        icono: 'AC.SVG',
        nombre: 'Aire acondicionado'
      })).toBe('ac_unit');
    });

    it('debe utilizar un icono genérico si no reconoce la característica', () => {
      expect(featureIcon({
        icono: null,
        nombre: 'Otra característica'
      })).toBe('check_circle');
    });
  });

  describe('plain()', () => {
    it('debe eliminar las tildes', () => {
      expect(plain('Pádel')).toBe('padel');
    });

    it('debe ignorar mayúsculas y espacios', () => {
      expect(plain('  ÁRBOL  ')).toBe('arbol');
    });
  });

});
