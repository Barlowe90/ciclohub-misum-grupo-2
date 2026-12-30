import { DomainError } from '@app/shared-kernel';

export class CodigoBicicletaDuplicadoError extends DomainError {
  constructor() {
    super('El código de bicicleta ya está registrado');
  }
}

export class BicicletaNoEncontradaError extends DomainError {
  constructor() {
    super('No se encuentra una bicicleta con ese identificador');
  }
}

export class BicicletaNoDisponibleError extends DomainError {
  constructor() {
    super('La bicicleta no está disponible');
  }
}
