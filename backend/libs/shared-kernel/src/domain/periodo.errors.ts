import { DomainError } from './domain-error';

/** Mensaje genérico para indicar un periodo mal establecido. */
export class PeriodoInvalidoError extends DomainError {
  constructor(mensaje = 'Periodo mal establecido.') {
    super(mensaje);
  }
}
