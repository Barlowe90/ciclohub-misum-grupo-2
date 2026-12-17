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
