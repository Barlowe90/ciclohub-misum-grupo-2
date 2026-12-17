import { DomainError } from '@app/shared-kernel';

export class EmailInvalidoError extends DomainError {
  constructor(valor: string) {
    super(`El email ${valor} no tiene un formato válido`);
  }
}
