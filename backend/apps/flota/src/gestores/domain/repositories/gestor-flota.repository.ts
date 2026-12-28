import { GestorFlota } from '../entities/gestor-flota';

/** Puerto de persistencia de la copia local de gestores. */
export abstract class GestorFlotaRepository {
  /** Crea la copia o la actualiza si ya existe. */
  abstract guardar(gestor: GestorFlota): Promise<void>;
}
