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

  static reconstruir(
    estacionId: string,
    periodo: Periodo,
  ): Either<DatoObligatorioError, EstanciaBicicleta> {
    if (typeof estacionId !== 'string' || estacionId.trim() === '') {
      return left(new DatoObligatorioError('estacionId'));
    }

    return right(new EstanciaBicicleta(estacionId.trim(), periodo));
  }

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

  estaAbierta(): boolean {
    return this.periodo.estaAbierto();
  }

  cerrar(fin: Date): Either<PeriodoInvalidoError, EstanciaBicicleta> {
    try {
      const periodoCerrado = this.periodo.cerrar(fin);
      return right(new EstanciaBicicleta(this.estacionId, periodoCerrado));
    } catch (error) {
      if (error instanceof PeriodoInvalidoError) {
        return left(error);
      }
      throw error;
    }
  }

  equals(otra: EstanciaBicicleta): boolean {
    return this.estacionId === otra.estacionId && this.periodo.equals(otra.periodo);
  }
}
