import { Email } from '../../../shared/domain/value-objects/email';

/** Puerto de persistencia, implementación en infrastructure/out/persistence. */
export abstract class ClienteRepository {
  /** El email es único en toda la plataforma: con él se inicia sesión. */
  abstract existeEmail(email: Email): Promise<boolean>;
}
