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
