import { DomainError } from '@app/shared-kernel';

/** Mensaje genérico para no revelar si el email existe. */
export class CredencialesInvalidasError extends DomainError {
  constructor() {
    super('Credenciales inválidas');
  }
}
