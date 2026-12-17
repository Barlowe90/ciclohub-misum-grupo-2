import { PeriodoInvalidoError } from './periodo.errors';

const MS_POR_MINUTO = 60000;

/**
 * Intervalo de tiempo inmutable. Sin `fin` el periodo está abierto.
 * Invariantes: `inicio` obligatorio y `fin >= inicio`.
 */
export class Periodo {
  private constructor(
    private readonly _inicio: Date,
    private readonly _fin?: Date,
  ) {}

  /** Periodo que especifica solo el inicio. */
  static abierto(inicio: Date): Periodo {
    Periodo.validarFecha(inicio, 'inicio');
    return new Periodo(new Date(inicio));
  }

  /** Periodo que especifica el inicio y el fin. */
  static cerrado(inicio: Date, fin: Date): Periodo {
    Periodo.validarFecha(inicio, 'inicio');
    Periodo.validarFecha(fin, 'fin');
    if (fin.getTime() < inicio.getTime()) {
      throw new PeriodoInvalidoError('La fecha de fin no puede ser anterior a la de inicio');
    }
    return new Periodo(new Date(inicio), new Date(fin));
  }

  get inicio(): Date {
    return new Date(this._inicio);
  }

  get fin(): Date | undefined {
    return this._fin ? new Date(this._fin) : undefined;
  }

  estaAbierto(): boolean {
    return this._fin === undefined;
  }

  contiene(t: Date): boolean {
    const instante = t.getTime();
    if (instante < this._inicio.getTime()) {
      return false;
    }
    return this._fin === undefined || instante <= this._fin.getTime();
  }

  /** Duración en milisegundos. Si el periodo está abierto, se mide hasta `ahora`. */
  duracion(ahora: Date = new Date()): number {
    const fin = this._fin ?? ahora;
    return Math.max(0, fin.getTime() - this._inicio.getTime());
  }

  /** Duración en minutos, redondeada hacia arriba. */
  duracionEnMinutos(ahora: Date = new Date()): number {
    return Math.ceil(this.duracion(ahora) / MS_POR_MINUTO);
  }

  /** Añade el fin a un periodo que antes no lo tenía. */
  cerrar(fin: Date): Periodo {
    if (!this.estaAbierto()) {
      throw new PeriodoInvalidoError('El periodo ya está cerrado');
    }
    return Periodo.cerrado(this._inicio, fin);
  }

  /** Dos periodos se solapan si comparten algún instante (los extremos contiguos no cuentan). */
  solapa(otro: Periodo): boolean {
    const finEste = this._fin?.getTime() ?? Number.POSITIVE_INFINITY;
    const finOtro = otro._fin?.getTime() ?? Number.POSITIVE_INFINITY;
    return this._inicio.getTime() < finOtro && otro._inicio.getTime() < finEste;
  }

  equals(otro: Periodo): boolean {
    return (
      this._inicio.getTime() === otro._inicio.getTime() &&
      this._fin?.getTime() === otro._fin?.getTime()
    );
  }

  /** Comprobación de tipo de inicio y fin. */
  private static validarFecha(fecha: Date, campo: string): void {
    if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime())) {
      throw new PeriodoInvalidoError(`La fecha de ${campo} no es válida`);
    }
  }
}

/** Conversión de minutos a milisegundos */
export const minutosAMs = (minutos: number): number => minutos * MS_POR_MINUTO;
