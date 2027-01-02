import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { Alquiler } from '../../domain/aggregates/alquiler';
import { AlquilerNoEncontradoError } from '../../domain/errors/alquiler.errors';
import { AlquilerRepository } from '../../domain/repositories/alquiler.repository';

@Injectable()
export class ObtenerAlquilerUseCase {
  constructor(private readonly alquileres: AlquilerRepository) {}

  /** Un usuario solo puede ver sus propios alquileres. */
  async ejecutar(
    alquilerId: string,
    usuarioId: string,
  ): Promise<Either<AlquilerNoEncontradoError, Alquiler>> {
    const alquiler = await this.alquileres.buscarPorId(alquilerId);
    if (!alquiler || alquiler.usuarioId !== usuarioId) {
      return left(new AlquilerNoEncontradoError());
    }
    return right(alquiler);
  }
}
