export interface Ejercicio {
  nombre: string;
  series: number | string;
  repeticiones: number | string;
  notas?: string;
}

export interface Rutina {
  _id?: string;
  userId?: string;
  nombre: string;
  descripcion?: string;
  ejercicios: Ejercicio[];
  createdAt?: string;
  updatedAt?: string;
}
