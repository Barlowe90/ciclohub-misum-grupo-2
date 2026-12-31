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

export class EstacionSinAnclajesLibresError extends DomainError {
  constructor(estacionId: string) {
    super(`La estación ${estacionId} no tiene anclajes operativos libres`);
  }
}

export class BicicletaYaAncladaError extends DomainError {
  constructor(bicicletaId: string) {
    super(`La bicicleta ${bicicletaId} ya ocupa un anclaje en esta estación`);
  }
}

export class AnclajeOcupadoError extends DomainError {
  constructor(anclajeId: string) {
    super(`El anclaje ${anclajeId} está ocupado por una bicicleta`);
  }
}

export class EstacionNoEncontradaError extends DomainError {
  constructor() {
    super('No existe una estación accesible con ese identificador');
  }
}

export class BicicletaNoAncladaError extends DomainError {
  constructor(bicicletaId: string) {
    super(`La bicicleta ${bicicletaId} no está anclada en esta estación`);
  }
}
