import { DomainError } from '@app/shared-kernel';

export class CodigoBicicletaDuplicadoError extends DomainError {
  constructor() {
    super('El código de bicicleta ya está registrado');
  }
}

export class HistorialEstanciasInvalidoError extends DomainError {
  constructor(bicicletaId: string) {
    super(
      `El historial de la bicicleta ${bicicletaId} solo puede tener abierta la última estancia`,
    );
  }
}
