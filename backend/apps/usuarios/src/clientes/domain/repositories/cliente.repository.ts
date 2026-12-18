import { Email } from '../../../shared/domain/value-objects/email';

/** Puerto de persistencia, implementación en infrastructure/out/persistence. */
export abstract class ClienteRepository {
  /** El email es único dentro de cada gestor, no en toda la plataforma. */
  abstract existeEmailEnGestor(gestorId: string, email: Email): Promise<boolean>;
}
