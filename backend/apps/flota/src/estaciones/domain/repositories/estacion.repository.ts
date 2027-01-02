import { Estacion } from '../aggregates/estacion';

/** Puerto de persistencia; la implementación vive en infrastructure/out/persistence. */
export abstract class EstacionRepository {
  abstract buscarPorIdYGestor(id: string, gestorId: string): Promise<Estacion | null>;

  abstract guardar(estacion: Estacion): Promise<void>;
}
