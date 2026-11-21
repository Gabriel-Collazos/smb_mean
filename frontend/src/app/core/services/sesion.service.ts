import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Sesion } from '../models/sesion.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SesionService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/sesiones`;

  getSesiones(): Observable<Sesion[]> {
    return this.http.get<Sesion[]>(this.apiUrl);
  }

  crearSesion(sesion: Partial<Sesion>): Observable<Sesion> {
    return this.http.post<Sesion>(this.apiUrl, sesion);
  }

  eliminarSesion(id: string): Observable<{ mensaje: string; id: string }> {
    return this.http.delete<{ mensaje: string; id: string }>(`${this.apiUrl}/${id}`);
  }
}
