import { Either } from '@app/shared-kernel';
import { GestorFlota } from '../../../gestores/domain/entities/gestor-flota';
import { GestorNoEncontradoError } from '../../../gestores/domain/errors/gestor-flota.errors';
import { Estacion } from '../../../estaciones/domain/aggregates/estacion';
import { EstacionNoEncontradaError } from '../../../estaciones/domain/errors/estacion.errors';
import { Bicicleta } from '../../domain/aggregates/bicicleta';
import { CodigoBicicletaDuplicadoError } from '../../domain/errors/bicicleta.errors';

export type ErrorRegistroBicicleta =
  GestorNoEncontradoError | EstacionNoEncontradaError | CodigoBicicletaDuplicadoError;

export type CrearBicicleta<E> = (
  gestor: GestorFlota,
  estacion: Estacion,
  bicicletasActuales: number,
) => Either<E, Bicicleta>;

export abstract class RegistroBicicleta {
  abstract registrar<E>(
    gestorId: string,
    estacionId: string,
    codigo: string,
    crear: CrearBicicleta<E>,
  ): Promise<Either<E | ErrorRegistroBicicleta, Bicicleta>>;
}
