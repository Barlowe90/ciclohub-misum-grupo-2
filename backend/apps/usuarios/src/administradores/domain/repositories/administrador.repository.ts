import { Email } from '../../../shared/domain/value-objects/email';
import { Administrador } from '../aggregates/administrador';

/** Puerto de persistencia; la implementación vive en infrastructure/out/persistence. */
export abstract class AdministradorRepository {
  abstract buscarPorEmail(email: Email): Promise<Administrador | null>;
}
