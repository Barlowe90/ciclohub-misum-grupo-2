import { Either } from '@app/shared-kernel';
import { GestorFlota } from '../../../gestores/domain/entities/gestor-flota';
import { GestorNoEncontradoError } from '../../../gestores/domain/errors/gestor-flota.errors';
import { Estacion } from '../../domain/aggregates/estacion';

/** Decide, con los datos actuales del gestor, si se crea la estación. */
export type CrearEstacion<E> = (
  gestor: GestorFlota,
  estacionesActuales: number,
) => Either<E, Estacion>;

/**
 * Cuenta las estaciones del gestor y guarda la nueva en una sola transacción.
 *
 * La implementación debe impedir que dos altas simultáneas del mismo gestor
 * cuenten a la vez, porque podrían superar juntas el límite del plan. Las
 * estaciones en BAJA no cuentan. Si `crear` devuelve un error, no guarda nada.
 */
export abstract class RegistroEstacion {
  abstract registrar<E>(
    gestorId: string,
    crear: CrearEstacion<E>,
  ): Promise<Either<E | GestorNoEncontradoError, Estacion>>;
}
