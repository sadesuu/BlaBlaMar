import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { Evento, EventoCreate, MisEventos } from './models';

@Injectable({ providedIn: 'root' })
export class EventosService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_URL}/api/eventos`;

  /** Público: no necesita token. */
  getAll(): Observable<Evento[]> {
    return this.http.get<Evento[]>(this.base);
  }

  getMios(): Observable<MisEventos> {
    return this.http.get<MisEventos>(`${this.base}/mios`);
  }

  get(id: number): Observable<Evento> {
    return this.http.get<Evento>(`${this.base}/${id}`);
  }

  crear(dto: EventoCreate): Observable<Evento> {
    return this.http.post<Evento>(this.base, dto);
  }

  editar(id: number, dto: EventoCreate): Observable<Evento> {
    return this.http.put<Evento>(`${this.base}/${id}`, dto);
  }

  cancelar(id: number): Observable<Evento> {
    return this.http.put<Evento>(`${this.base}/${id}/cancelar`, {});
  }

  asistir(id: number): Observable<Evento> {
    return this.http.post<Evento>(`${this.base}/${id}/asistir`, {});
  }

  desapuntarse(id: number): Observable<Evento> {
    return this.http.delete<Evento>(`${this.base}/${id}/asistir`);
  }
}
