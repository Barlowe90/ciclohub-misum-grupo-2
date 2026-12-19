/**
 * Calcula el hash con el que se guarda el código.
 */
export abstract class HashCodigo {
  abstract calcular(codigo: string): string;
}
