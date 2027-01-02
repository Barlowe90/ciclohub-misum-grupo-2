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

/** Solo el identificador: los datos de la bicicleta se consultan a CicloHub. */
export interface BiciEnTransito {
  id: string;
  transportistaId: string;
  bicycleId: string;
}

export type Collection = 'transportistas' | 'inscripciones';
