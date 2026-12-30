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

/** Mensaje genérico para no revelar si el código no existe, ya se usó o ha caducado. */
export class CodigoActivacionInvalidoError extends DomainError {
  constructor() {
    super('El código de activación no es válido');
  }
}

export class ClienteNoEncontrado extends DomainError {
  constructor(email: string) {
    super(`No se encuentra el cliente con email: ${email}`);
  }
}
