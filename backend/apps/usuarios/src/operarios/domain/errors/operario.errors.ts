import { DomainError } from '@app/shared-kernel';

export class NombreDemasiadoLargoError extends DomainError {
  constructor(longitudMaxima: number) {
    super(`El nombre no puede superar los ${longitudMaxima} caracteres`);
  }
}

export class OperarioYaRegistradoError extends DomainError {
  constructor(email: string) {
    super(`Ya existe un operario con el email ${email}`);
  }
}

export class GestorNoActivoError extends DomainError {
  constructor(gestorId: string) {
    super(`El gestor ${gestorId} no está activo y no puede dar de alta operarios`);
  }
}
