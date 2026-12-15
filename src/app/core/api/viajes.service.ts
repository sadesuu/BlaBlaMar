import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { MisViajes, Viaje, ViajeCreate, ViajeDetalle, ViajeUpdate } from './models';

@Injectable({ providedIn: 'root' })
export class ViajesService {
  private readonly http = inject(HttpClient);

  /** Viajes de un evento; con `caracteristicas` solo los que las tengan. */
  getPorEvento(idEvento: number, caracteristicas: number[] = []): Observable<Viaje[]> {
    let params = new HttpParams();
    for (const id of caracteristicas) params = params.append('caracteristicas', id);
    return this.http.get<Viaje[]>(`${API_URL}/api/eventos/${idEvento}/viajes`, { params });
  }

  getMios(): Observable<MisViajes> {
    return this.http.get<MisViajes>(`${API_URL}/api/viajes/mios`);
  }

  get(id: number): Observable<ViajeDetalle> {
    return this.http.get<ViajeDetalle>(`${API_URL}/api/viajes/${id}`);
  }

  /** El conductor debe estar apuntado al evento. */
  crear(idEvento: number, dto: ViajeCreate): Observable<ViajeDetalle> {
    return this.http.post<ViajeDetalle>(`${API_URL}/api/eventos/${idEvento}/viajes`, dto);
  }

  editar(id: number, dto: ViajeUpdate): Observable<ViajeDetalle> {
    return this.http.put<ViajeDetalle>(`${API_URL}/api/viajes/${id}`, dto);
  }

  cancelar(id: number): Observable<ViajeDetalle> {
    return this.http.put<ViajeDetalle>(`${API_URL}/api/viajes/${id}/cancelar`, {});
  }
}
