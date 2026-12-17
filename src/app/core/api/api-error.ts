import { HttpErrorResponse } from '@angular/common/http';

/**
 * Mensaje legible de un error de la API. La API suele responder con un texto
 * («No puedes apuntarte a un evento cancelado»); si no, con un ProblemDetails.
 */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof HttpErrorResponse)) return fallback;
  if (err.status === 0) return 'No se pudo conectar con el servidor.';
  const body: unknown = err.error;
  if (typeof body === 'string' && body.trim() && body.length < 200) return body.trim();
  if (body && typeof body === 'object') {
    const b = body as { detail?: unknown; title?: unknown };
    const detail = typeof b.detail === 'string' ? b.detail.trim() : '';
    const title = typeof b.title === 'string' ? b.title.trim() : '';
    return detail || title || fallback;
  }
  return fallback;
}
