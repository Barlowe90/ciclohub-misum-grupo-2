import { Alquiler } from '../aggregates/alquiler';

export abstract class AlquilerRepository {
  abstract crear(alquiler: Alquiler): Promise<void>;

  abstract buscarPorId(id: string): Promise<Alquiler | null>;

  /** Alquileres del usuario sin fecha de fin o terminados después de la fecha dada. */
  abstract buscarRecientes(usuarioId: string, desde: Date): Promise<Alquiler[]>;

  abstract actualizar(alquiler: Alquiler): Promise<void>;
}
