import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Rutina } from '../models/rutina.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RutinaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/rutinas`;

  getRutinas(): Observable<Rutina[]> {
    return this.http.get<Rutina[]>(this.apiUrl);
  }

  getRutina(id: string): Observable<Rutina> {
    return this.http.get<Rutina>(`${this.apiUrl}/${id}`);
  }

  crearRutina(rutina: Partial<Rutina>): Observable<Rutina> {
    return this.http.post<Rutina>(this.apiUrl, rutina);
  }

  actualizarRutina(id: string, rutina: Partial<Rutina>): Observable<Rutina> {
    return this.http.put<Rutina>(`${this.apiUrl}/${id}`, rutina);
  }

  eliminarRutina(id: string): Observable<{ mensaje: string; id: string }> {
    return this.http.delete<{ mensaje: string; id: string }>(`${this.apiUrl}/${id}`);
  }
}
