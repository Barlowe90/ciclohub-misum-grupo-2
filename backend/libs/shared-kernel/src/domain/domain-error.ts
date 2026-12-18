/**
 * Error base de las reglas de negocio. Cada microservicio define sus propios
 * errores extendiendo esta clase para poder distinguirlos de los técnicos.
 */
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Se lanza cuando una operación no está permitida en el estado actual del agregado. */
export class TransicionInvalidaError extends DomainError {
  constructor(agregado: string, estadoActual: string, operacion: string) {
    super(`${agregado}: no se puede ${operacion} en estado ${estadoActual}`);
  }
}

/** Se lanza cuando un dato obligatorio llega vacío. */
export class DatoObligatorioError extends DomainError {
  constructor(campo: string) {
    super(`El campo ${campo} es obligatorio`);
  }
}

/** Devuelve el texto sin espacios sobrantes o lanza si queda vacío. */
export const textoObligatorio = (valor: string | undefined, campo: string): string => {
  const limpio = valor?.trim() ?? '';
  if (limpio.length === 0) {
    throw new DatoObligatorioError(campo);
  }
  return limpio;
};
