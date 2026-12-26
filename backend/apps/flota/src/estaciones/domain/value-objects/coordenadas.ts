import { Either, left, right } from '@app/shared-kernel';
import { CoordenadasInvalidasError } from '../errors/estacion.errors';

const LAT_MAXIMA = 90;
const LON_MAXIMA = 180;

/** Posición geográfica en grados decimales. */
export class Coordenadas {
  private constructor(
    readonly lat: number,
    readonly lon: number,
  ) {}

  static crear(lat: number, lon: number): Either<CoordenadasInvalidasError, Coordenadas> {
    if (!enRango(lat, LAT_MAXIMA) || !enRango(lon, LON_MAXIMA)) {
      return left(new CoordenadasInvalidasError());
    }
    return right(new Coordenadas(lat, lon));
  }

  /** Para recuperar coordenadas ya validadas de la base de datos. */
  static reconstruir(lat: number, lon: number): Coordenadas {
    return new Coordenadas(lat, lon);
  }

  equals(otras: Coordenadas): boolean {
    return this.lat === otras.lat && this.lon === otras.lon;
  }
}

const enRango = (valor: number, maximo: number): boolean =>
  Number.isFinite(valor) && Math.abs(valor) <= maximo;
