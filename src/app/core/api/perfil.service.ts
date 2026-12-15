import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config';
import { Caracteristica, UsuarioActual } from './models';

@Injectable({ providedIn: 'root' })
export class PerfilService {
  private readonly http = inject(HttpClient);

  /** Datos del usuario del token. */
  yo(): Observable<UsuarioActual> {
    return this.http.get<UsuarioActual>(`${API_URL}/api/perfil/yo`);
  }

  /** Catálogo de características de viaje (público). */
  getCaracteristicas(): Observable<Caracteristica[]> {
    return this.http.get<Caracteristica[]>(`${API_URL}/api/caracteristicas`);
  }
}
