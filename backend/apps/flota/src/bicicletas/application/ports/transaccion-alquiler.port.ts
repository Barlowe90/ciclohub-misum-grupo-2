import { Either } from '@app/shared-kernel';
import { Estacion } from '../../../estaciones/domain/aggregates/estacion';
import { Bicicleta } from '../../domain/aggregates/bicicleta';
import {
  BicicletaNoDisponibleError,
  BicicletaNoEncontradaError,
} from '../../domain/errors/bicicleta.errors';

/** Intenta alquilar la bicicleta */
export type Alquilar = (
  bicicleta: Bicicleta,
  estacion?: Estacion,
) => Either<BicicletaNoDisponibleError, void>;

export abstract class TransaccionAlquiler {
  abstract ejecutar(
    bicicletaId: string,
    gestorId: string,
    alquilar: Alquilar,
  ): Promise<Either<BicicletaNoEncontradaError | BicicletaNoDisponibleError, Bicicleta>>;
}
