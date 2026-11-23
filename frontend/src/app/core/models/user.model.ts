export type ObjetivoBienestar = 'fuerza' | 'resistencia' | 'lectura' | 'integral' | 'otro' | (string & {});

export interface Usuario {
  _id: string;
  nombre: string;
  correo: string;
  fechaNacimiento?: string | null;
  peso?: number | null;
  objetivo?: ObjetivoBienestar;
  objetivoPersonal?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  mensaje: string;
  token?: string;
  usuario?: Usuario;
}
