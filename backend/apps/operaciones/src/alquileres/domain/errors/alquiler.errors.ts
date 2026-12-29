import { DomainError } from '@app/shared-kernel';

export class UsuarioBloqueadoError extends DomainError {
  constructor() {
    super('El usuario tiene un bloqueo y no puede alquilar');
  }
}

export class AlquilerActivoError extends DomainError {
  constructor() {
    super('El usuario ya tiene un alquiler activo');
  }
}

export class LimiteUsoSuperadoError extends DomainError {
  constructor(tipo: 'diario' | 'semanal') {
    super(`El usuario ha superado su límite de uso ${tipo}`);
  }
}

export type ErrorAlquilerNoPermitido =
  UsuarioBloqueadoError | AlquilerActivoError | LimiteUsoSuperadoError;

export class LimitesUsoNoConfiguradosError extends DomainError {
  constructor() {
    super('El gestor no tiene límites de uso configurados');
  }
}

export class AlquilerNoEncontradoError extends DomainError {
  constructor() {
    super('Alquiler no encontrado');
  }
}
