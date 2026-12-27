import { DomainError } from '@app/shared-kernel';

export class TelefonoInvalidoError extends DomainError {
  constructor(valor: string) {
    super(`El teléfono ${valor} no tiene un formato válido (E.164, por ejemplo +34600111222)`);
  }
}

export class FechaNacimientoInvalidaError extends DomainError {
  constructor() {
    super('La fecha de nacimiento no es válida o es posterior a la fecha actual');
  }
}

export class TextoDemasiadoLargoError extends DomainError {
  constructor(campo: string, longitudMaxima: number) {
    super(`El campo ${campo} no puede superar los ${longitudMaxima} caracteres`);
  }
}

export class EmailYaRegistradoError extends DomainError {
  constructor(email: string) {
    super(`El email ${email} ya está registrado`);
  }
}

/** Mensaje genérico para no revelar si no existe, ya se usó, ha caducado o es de otro email. */
export class CodigoActivacionInvalidoError extends DomainError {
  constructor() {
    super('El código de activación no es válido');
  }
}

/** Mismo error si es de otro gestor, para no revelar que existe. */
export class ClienteNoEncontradoError extends DomainError {
  constructor(clienteId: string) {
    super(`El usuario ${clienteId} no existe`);
  }
}

export class GestorNoActivoError extends DomainError {
  constructor(gestorId: string) {
    super(`El gestor ${gestorId} no está activo y no puede consultar usuarios`);
  }
}
