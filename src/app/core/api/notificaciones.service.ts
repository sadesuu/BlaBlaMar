import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { Notificacion } from './models';

@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/api/notificaciones`;

  getAll(soloNoLeidas = false): Observable<Notificacion[]> {
    const params = soloNoLeidas ? new HttpParams().set('soloNoLeidas', true) : new HttpParams();
    return this.http.get<Notificacion[]>(this.base, { params });
  }

  getNoLeidas(): Observable<{ noLeidas: number }> {
    return this.http.get<{ noLeidas: number }>(`${this.base}/no-leidas`);
  }

  marcarLeida(id: number): Observable<void> {
    return this.http.put<void>(`${this.base}/${id}/leida`, {});
  }

  marcarTodasLeidas(): Observable<{ marcadas: number }> {
    return this.http.put<{ marcadas: number }>(`${this.base}/leidas`, {});
  }
}
