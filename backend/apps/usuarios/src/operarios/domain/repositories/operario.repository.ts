import { Either } from '@app/shared-kernel';
import { Operario } from '../aggregates/operario';
import { OperarioYaRegistradoError } from '../errors/operario.errors';

/** Puerto de persistencia, implementación en infrastructure/out/persistence. */
export abstract class OperarioRepository {
  /** El email es único entre todos los operarios: con él se inicia sesión. */
  abstract guardarNuevo(operario: Operario): Promise<Either<OperarioYaRegistradoError, void>>;
}
