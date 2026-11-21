export type EstadoLectura = 'pendiente' | 'leyendo' | 'terminado';

export interface Libro {
  _id?: string;
  userId?: string;
  titulo: string;
  autor?: string;
  categoria?: string;
  descripcion?: string;
  estado: EstadoLectura;
  createdAt?: string;
  updatedAt?: string;
}
