import { Gestor } from '../aggregates/gestor';

/** Puerto de persistencia, implementación en infrastructure/out/persistence. */
export abstract class GestorRepository {
  abstract buscarPorId(id: string): Promise<Gestor | null>;
  abstract guardar(gestor: Gestor): Promise<void>;
}
