import { HttpErrorResponse } from '@angular/common/http';
import { apiErrorMessage } from './api-error';

describe('apiErrorMessage', () => {
  const fallback = 'Error inesperado';
  const httpError = (error: unknown, status = 400) => new HttpErrorResponse({ error, status });

  it('prioriza detail sobre title en ProblemDetails', () => {
    expect(apiErrorMessage(httpError({ detail: 'Detalle', title: 'Título' }), fallback)).toBe('Detalle');
  });

  it('recorta los espacios de detail y mantiene su prioridad', () => {
    const err = httpError({ detail: '  Viaje completo  ', title: 'Conflicto' });
    expect(apiErrorMessage(err, fallback)).toBe('Viaje completo');
  });

  it('usa title recortado cuando detail solo contiene espacios', () => {
    const err = httpError({ detail: '   ', title: '  Sin plazas  ' });
    expect(apiErrorMessage(err, fallback)).toBe('Sin plazas');
  });

  it('usa el fallback cuando detail y title solo contienen espacios', () => {
    const err = httpError({ detail: '   ', title: '   ' });
    expect(apiErrorMessage(err, fallback)).toBe(fallback);
  });

  it('usa title cuando detail no existe o no es válido', () => {
    for (const detail of [undefined, '', null, 123]) {
      expect(apiErrorMessage(httpError({ detail, title: 'Título' }), fallback)).toBe('Título');
    }
  });

  it('usa el fallback cuando ProblemDetails no contiene mensajes válidos', () => {
    expect(apiErrorMessage(httpError({ detail: '', title: 123 }), fallback)).toBe(fallback);
  });

  it('devuelve el mensaje de conexión para el estado 0', () => {
    expect(apiErrorMessage(httpError({ detail: 'Detalle' }, 0), fallback)).toBe('No se pudo conectar con el servidor.');
  });

  it('devuelve el texto de respuesta recortado', () => {
    expect(apiErrorMessage(httpError('  Mensaje de error  '), fallback)).toBe('Mensaje de error');
  });

  it('usa el fallback para texto vacío o demasiado largo', () => {
    for (const body of ['', '   ', 'x'.repeat(200)]) {
      expect(apiErrorMessage(httpError(body), fallback)).toBe(fallback);
    }
  });

  it('usa el fallback para errores HTTP sin cuerpo utilizable', () => {
    expect(apiErrorMessage(httpError(null), fallback)).toBe(fallback);
  });

  it('usa el fallback para errores que no son HttpErrorResponse', () => {
    expect(apiErrorMessage(new Error('Error'), fallback)).toBe(fallback);
  });
});
