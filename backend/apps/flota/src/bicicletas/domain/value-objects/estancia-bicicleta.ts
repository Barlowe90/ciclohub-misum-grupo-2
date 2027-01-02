import {
  DatoObligatorioError,
  Either,
  left,
  Periodo,
  PeriodoInvalidoError,
  right,
} from '@app/shared-kernel';

export type ErrorIniciarEstancia = DatoObligatorioError | PeriodoInvalidoError;

export class EstanciaBicicleta {
  private constructor(
    readonly estacionId: string,
    readonly periodo: Periodo,
  ) {}

  static iniciar(
    estacionId: string,
    inicio: Date,
  ): Either<ErrorIniciarEstancia, EstanciaBicicleta> {
    if (typeof estacionId !== 'string' || estacionId.trim() === '') {
      return left(new DatoObligatorioError('estacionId'));
    }

    if (!(inicio instanceof Date) || Number.isNaN(inicio.getTime())) {
      return left(new PeriodoInvalidoError('La fecha de inicio no es válida'));
    }

    return right(new EstanciaBicicleta(estacionId.trim(), Periodo.abierto(inicio)));
  }

  static reconstruir(estacionId: string, periodo: Periodo): EstanciaBicicleta {
    return new EstanciaBicicleta(estacionId, periodo);
  }

  terminar(fin: Date): EstanciaBicicleta {
    return new EstanciaBicicleta(this.estacionId, this.periodo.cerrar(fin));
  }

  estaAbierta(): boolean {
    return this.periodo.estaAbierto();
  }

  equals(otra: EstanciaBicicleta): boolean {
    return this.estacionId === otra.estacionId && this.periodo.equals(otra.periodo);
  }
}
