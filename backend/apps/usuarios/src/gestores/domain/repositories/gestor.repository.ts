import { Either, TransicionInvalidaError } from '@app/shared-kernel';
import { Gestor } from '../aggregates/gestor';

/** Puerto de persistencia; la implementación vive en infrastructure/out/persistence. */
export abstract class GestorRepository {
  abstract buscarPorId(id: string): Promise<Gestor | null>;
  abstract buscarPorCif(cif: string): Promise<Gestor | null>;
  abstract listar(): Promise<Gestor[]>;
  abstract guardarActivacion(gestor: Gestor): Promise<Either<TransicionInvalidaError, void>>;
  abstract guardar(gestor: Gestor): Promise<void>;
}
