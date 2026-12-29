import { Either, EventBus, left, right, TransicionInvalidaError } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { AlquilerNoEncontradoError } from '../../domain/errors/alquiler.errors';
import { AlquilerRepository } from '../../domain/repositories/alquiler.repository';

/** Inicia el alquiler cuando flota ha respondido. */
@Injectable()
export class ConfirmarAlquilerUseCase {
  constructor(
    private readonly alquileres: AlquilerRepository,
    private readonly bus: EventBus,
  ) {}

  async ejecutar(
    alquilerId: string,
    fechaInicio: Date,
  ): Promise<Either<AlquilerNoEncontradoError | TransicionInvalidaError, void>> {
    const alquiler = await this.alquileres.buscarPorId(alquilerId);
    if (!alquiler) {
      return left(new AlquilerNoEncontradoError());
    }

    const iniciado = alquiler.iniciar(fechaInicio);
    if (iniciado.isLeft()) {
      return left(iniciado.value);
    }

    await this.alquileres.actualizar(alquiler);
    await this.bus.publicar(alquiler.extraerEventos());
    return right(undefined);
  }
}
