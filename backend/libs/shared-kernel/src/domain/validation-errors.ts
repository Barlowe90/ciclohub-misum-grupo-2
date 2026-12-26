import { DomainError } from './domain-error';

export class DatoObligatorioError extends DomainError {
  constructor(campo: string) {
    super(`El campo ${campo} es obligatorio`);
  }
}

export class TransicionInvalidaError extends DomainError {
  constructor(entidad: string, estado: string, operacion: string) {
    super(`${entidad}: no se puede ${operacion} en estado ${estado}`);
  }
}
