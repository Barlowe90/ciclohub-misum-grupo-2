import { FechaNacimientoInvalidaError } from '../errors/cliente.errors';

/** Fecha de nacimiento válida y no posterior a `ahora`. */
export class FechaNacimiento {
  private constructor(private readonly _valor: Date) {}

  static crear(fecha: Date, ahora: Date = new Date()): FechaNacimiento {
    if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
      throw new FechaNacimientoInvalidaError();
    }
    if (fecha.getTime() > ahora.getTime()) {
      throw new FechaNacimientoInvalidaError();
    }
    return new FechaNacimiento(new Date(fecha));
  }

  get valor(): Date {
    return new Date(this._valor);
  }

  equals(otra: FechaNacimiento): boolean {
    return this._valor.getTime() === otra._valor.getTime();
  }
}
