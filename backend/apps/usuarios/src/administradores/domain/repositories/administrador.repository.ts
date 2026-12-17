import { Email } from '../../../shared/domain/value-objects/email';
import { Administrador } from '../aggregates/administrador';

/** Contrato del repositorio de administradores */
export abstract class AdministradorRepository {
  abstract buscarPorEmail(email: Email): Promise<Administrador | null>;
}
