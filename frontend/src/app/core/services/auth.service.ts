import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthResponse, Usuario } from '../models/user.model';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiUrl}/auth`;

  readonly currentUser = signal<Usuario | null>(this.getStoredUser());
  readonly isAuthenticated = computed(() => !!this.currentUser() && !this.isTokenExpired());

  private getStoredUser(): Usuario | null {
    const raw = localStorage.getItem('smb_usuario');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  getToken(): string | null {
    return localStorage.getItem('smb_token');
  }

  isTokenExpired(token?: string | null): boolean {
    const t = token ?? this.getToken();
    if (!t) return true;
    try {
      const parts = t.split('.');
      if (parts.length !== 3) return true;
      const payload = JSON.parse(atob(parts[1]));
      if (!payload.exp) return false;
      return payload.exp * 1000 <= Date.now();
    } catch {
      return true;
    }
  }

  registro(datos: {
    nombre: string;
    correo: string;
    password: string;
    fechaNacimiento?: string | null;
    peso?: number | null;
    objetivoPersonal?: string;
    objetivo?: string;
  }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/registro`, datos);
  }

  actualizarPerfil(datos: {
    nombre?: string;
    correo?: string;
    email?: string;
    fechaNacimiento?: string | null;
    peso?: number | null;
    objetivo?: string;
    objetivoPersonal?: string;
  }): Observable<{ mensaje: string; usuario: Usuario }> {
    return this.http.put<{ mensaje: string; usuario: Usuario }>(`${this.apiUrl}/perfil`, datos).pipe(
      tap((res) => {
        if (res.usuario) {
          localStorage.setItem('smb_usuario', JSON.stringify(res.usuario));
          this.currentUser.set(res.usuario);
        }
      })
    );
  }

  actualizarPassword(datos: { passwordActual: string; passwordNueva: string }): Observable<{ mensaje: string }> {
    return this.http.put<{ mensaje: string }>(`${this.apiUrl}/password`, datos);
  }

  login(credenciales: { correo: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credenciales).pipe(
      tap((res) => {
        if (res.token && res.usuario) {
          localStorage.setItem('smb_token', res.token);
          localStorage.setItem('smb_usuario', JSON.stringify(res.usuario));
          this.currentUser.set(res.usuario);
        }
      })
    );
  }

  verificarSesion(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/me`).pipe(
      tap((usuario) => {
        if (usuario) {
          localStorage.setItem('smb_usuario', JSON.stringify(usuario));
          this.currentUser.set(usuario);
        }
      })
    );
  }

  logout(): void {
    localStorage.removeItem('smb_token');
    localStorage.removeItem('smb_usuario');
    this.currentUser.set(null);
    this.router.navigate(['/auth']);
  }
}
