import { Either, left, right, TransicionInvalidaError } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { MotivoRechazo } from '../../domain/enums/motivo-rechazo';
import { AlquilerNoEncontradoError } from '../../domain/errors/alquiler.errors';
import { AlquilerRepository } from '../../domain/repositories/alquiler.repository';

/** Rechaza el alquiler cuando flota no puede entregar la bicicleta. */
@Injectable()
export class RechazarAlquilerUseCase {
  constructor(private readonly alquileres: AlquilerRepository) {}

  async ejecutar(
    alquilerId: string,
    motivo: MotivoRechazo,
  ): Promise<Either<AlquilerNoEncontradoError | TransicionInvalidaError, void>> {
    const alquiler = await this.alquileres.buscarPorId(alquilerId);
    if (!alquiler) {
      return left(new AlquilerNoEncontradoError());
    }

    const rechazado = alquiler.rechazar(motivo);
    if (rechazado.isLeft()) {
      return left(rechazado.value);
    }

    await this.alquileres.actualizar(alquiler);
    return right(undefined);
  }
}
