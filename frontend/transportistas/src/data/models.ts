/** Entidades propias de la aplicación, persistidas en json-server (db.json). */

export interface Transportista {
  id: string;
  nombre: string;
  email: string;
  password: string; // hash bcrypt, nunca en claro
  createdAt: string;
}

export interface Inscripcion {
  id: string;
  transportistaId: string;
  stationId: string;
  createdAt: string;
}

export type Collection = 'transportistas' | 'inscripciones';
