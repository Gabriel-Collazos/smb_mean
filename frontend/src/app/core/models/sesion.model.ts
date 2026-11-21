export interface Sesion {
  _id?: string;
  userId?: string;
  fecha: string | Date;
  rutina: string;
  peso?: number | null;
  notas?: string;
  createdAt?: string;
  updatedAt?: string;
}
