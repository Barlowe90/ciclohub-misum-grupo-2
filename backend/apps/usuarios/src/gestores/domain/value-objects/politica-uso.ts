import { DomainError } from '@app/shared-kernel';

export class PoliticaUsoInvalidaError extends DomainError {}

export interface PoliticaUsoDatos {
  limiteDiarioMin: number;
  limiteSemanalMin: number;
  maxReservaMin: number;
}

/** Límites de uso que fija el gestor. Alquileres mantiene una réplica por eventos. */
export class PoliticaUso {
  private constructor(
    readonly limiteDiarioMin: number,
    readonly limiteSemanalMin: number,
    readonly maxReservaMin: number,
  ) {}

  static crear(datos: PoliticaUsoDatos): PoliticaUso {
    const valores = [datos.limiteDiarioMin, datos.limiteSemanalMin, datos.maxReservaMin];
    if (valores.some((v) => !Number.isInteger(v) || v <= 0)) {
      throw new PoliticaUsoInvalidaError('Los límites deben ser enteros mayores que 0');
    }
    if (datos.limiteSemanalMin < datos.limiteDiarioMin) {
      throw new PoliticaUsoInvalidaError('El límite semanal no puede ser menor que el diario');
    }
    return new PoliticaUso(datos.limiteDiarioMin, datos.limiteSemanalMin, datos.maxReservaMin);
  }

  equals(otra: PoliticaUso): boolean {
    return (
      this.limiteDiarioMin === otra.limiteDiarioMin &&
      this.limiteSemanalMin === otra.limiteSemanalMin &&
      this.maxReservaMin === otra.maxReservaMin
    );
  }
}
