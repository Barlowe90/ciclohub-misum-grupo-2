import { DomainError } from '@app/shared-kernel';

/** Mensaje único para no revelar si el email existe o si la cuenta está de baja. */
export class CredencialesInvalidasError extends DomainError {
  constructor() {
    super('Credenciales inválidas');
  }
}
