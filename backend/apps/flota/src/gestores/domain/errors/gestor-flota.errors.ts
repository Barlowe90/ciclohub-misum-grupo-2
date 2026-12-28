import { DomainError } from '@app/shared-kernel';

export class GestorNoEncontradoError extends DomainError {
  constructor(id: string) {
    super(`No existe el gestor ${id}`);
  }
}

export class GestorNoActivoError extends DomainError {
  constructor(id: string) {
    super(`El gestor ${id} no está activo`);
  }
}

export class LimiteEstacionesSuperadoError extends DomainError {
  constructor(maximo: number) {
    super(`El plan contratado no permite más de ${maximo} estaciones`);
  }
}

export class CapacidadNoPermitidaError extends DomainError {
  constructor(anclajes: number) {
    super(`El plan contratado exige estaciones de ${anclajes} puntos de anclaje`);
  }
}

export class LimiteBicicletasSuperadoError extends DomainError {
  constructor(maximo: number) {
    super(`El plan contratado no permite más de ${maximo} bicicletas`);
  }
}
