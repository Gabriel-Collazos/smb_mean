import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { EstadoLectura, Libro } from '../models/libro.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class LibroService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/libros`;

  getLibros(): Observable<Libro[]> {
    return this.http.get<Libro[]>(this.apiUrl);
  }

  crearLibro(libro: Partial<Libro>): Observable<Libro> {
    return this.http.post<Libro>(this.apiUrl, libro);
  }

  actualizarEstado(id: string, estado: EstadoLectura): Observable<Libro> {
    return this.http.put<Libro>(`${this.apiUrl}/${id}`, { estado });
  }

  eliminarLibro(id: string): Observable<{ mensaje: string; id: string }> {
    return this.http.delete<{ mensaje: string; id: string }>(`${this.apiUrl}/${id}`);
  }
}
