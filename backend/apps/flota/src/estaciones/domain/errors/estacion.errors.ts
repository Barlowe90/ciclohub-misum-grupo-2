import { DomainError } from '@app/shared-kernel';

export class CoordenadasInvalidasError extends DomainError {
  constructor() {
    super('La latitud debe estar entre -90 y 90 y la longitud entre -180 y 180');
  }
}

export class CapacidadInvalidaError extends DomainError {
  constructor() {
    super('La capacidad debe ser un número entero mayor que cero');
  }
}
