import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { Solicitud, SolicitudCreate, SolicitudesViaje } from './models';

@Injectable({ providedIn: 'root' })
export class SolicitudesService {
  private readonly http = inject(HttpClient);

  /** Solo el conductor del viaje. */
  getDeViaje(idViaje: number): Observable<SolicitudesViaje> {
    return this.http.get<SolicitudesViaje>(`${API_URL}/api/viajes/${idViaje}/solicitudes`);
  }

  /** Si el coche está lleno, la solicitud queda PENDIENTE. */
  pedirPlaza(idViaje: number, dto: SolicitudCreate = {}): Observable<Solicitud> {
    return this.http.post<Solicitud>(`${API_URL}/api/viajes/${idViaje}/solicitudes`, dto);
  }

  aceptar(id: number): Observable<Solicitud> {
    return this.http.put<Solicitud>(`${API_URL}/api/solicitudes/${id}/aceptar`, {});
  }

  rechazar(id: number): Observable<Solicitud> {
    return this.http.put<Solicitud>(`${API_URL}/api/solicitudes/${id}/rechazar`, {});
  }

  /** Solo el pasajero, si está PENDIENTE o ACEPTADA. */
  cancelar(id: number): Observable<Solicitud> {
    return this.http.put<Solicitud>(`${API_URL}/api/solicitudes/${id}/cancelar`, {});
  }
}
