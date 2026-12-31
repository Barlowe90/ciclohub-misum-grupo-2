import { Email } from '../../../shared/domain/value-objects/email';
import { Cliente } from '../aggregates/cliente';

/** Puerto de persistencia, implementación en infrastructure/out/persistence. */
export abstract class ClienteRepository {
  /** El email es único en toda la plataforma: con él se inicia sesión. */
  abstract existeEmail(email: Email): Promise<boolean>;
  abstract buscarPorEmail(email: Email): Promise<Cliente | null>;
  abstract buscarPorEmailYGestor(email: Email, gestorId: string): Promise<Cliente | null>;
  abstract actualizarBaja(cliente: Cliente): Promise<void>;
}
