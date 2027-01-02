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

export class BicicletaNoEncontradaError extends DomainError {
  constructor() {
    super('No existe una bicicleta accesible con ese identificador');
  }
}

export class MotivoBajaDemasiadoLargoError extends DomainError {
  constructor() {
    super('El motivo de baja no puede superar los 255 caracteres');
  }
}
