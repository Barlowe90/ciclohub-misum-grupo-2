import { DomainError } from '@app/shared-kernel';

export class CodigoBicicletaDuplicadoError extends DomainError {
  constructor() {
    super('El código de bicicleta ya está registrado');
  }
}
