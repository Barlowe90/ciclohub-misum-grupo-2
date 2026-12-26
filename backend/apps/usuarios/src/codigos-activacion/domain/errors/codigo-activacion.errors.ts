import { DomainError } from '@app/shared-kernel';

export class CodigoFueraDeValidezError extends DomainError {
  constructor(codigoId: string) {
    super(`El código de activación ${codigoId} no está dentro de su periodo de validez`);
  }
}

export class CodigoAunValidoError extends DomainError {
  constructor(codigoId: string) {
    super(`El código de activación ${codigoId} todavía es válido`);
  }
}

export class GestorNoEncontradoError extends DomainError {
  constructor(gestorId: string) {
    super(`El gestor ${gestorId} no existe`);
  }
}

export class GestorNoActivoError extends DomainError {
  constructor(gestorId: string) {
    super(`El gestor ${gestorId} no está activo y no puede gestionar códigos de activación`);
  }
}

export class CodigoNoUnicoError extends DomainError {
  constructor() {
    super('No se ha podido generar un código de activación único');
  }
}

export class EnvioCodigoFallidoError extends DomainError {
  constructor() {
    super('No se ha podido enviar el código de activación por correo');
  }
}
