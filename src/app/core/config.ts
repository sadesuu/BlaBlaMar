/**
 * Direcciones de las APIs.
 *
 * - `API_URL`: nuestra API (ApiBlablamar). Vacío = misma dirección que la web: en desarrollo,
 *   `ng serve` reenvía las rutas `/api/...` a la API local (ver proxy.conf.json), así no hace
 *   falta CORS. En producción habrá que poner aquí la URL real de la API (y activar CORS en ella,
 *   o servir ambas bajo el mismo dominio).
 * - `TAJAMAR_API_URL`: API de Tajamar, donde se hace el login y se obtiene el token.
 */
export const API_URL = '';
export const TAJAMAR_API_URL = 'https://apicharlasalumnostajamartesting2026.azurewebsites.net';
