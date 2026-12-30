import { EventBus } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { MotivoDenegacion } from '../../domain/enums/motivo-denegacion';
import { BicicletaNoEncontradaError } from '../../domain/errors/bicicleta.errors';
import { AlquilerDenegado } from '../../domain/events/bicicleta.events';
import { AlquilarBicicletaCommand } from '../commands/alquilar-bicicleta.command';
import { TransaccionAlquiler } from '../ports/transaccion-alquiler.port';

/** Alquila la bicicleta solicitada y responde a operaciones con un evento. */
@Injectable()
export class AlquilarBicicletaUseCase {
  constructor(
    private readonly transaccion: TransaccionAlquiler,
    private readonly bus: EventBus,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(command: AlquilarBicicletaCommand): Promise<void> {
    const { alquilerId, gestorId, bicicletaId } = command;
    const ahora = this.reloj.ahora();

    const resultado = await this.transaccion.ejecutar(
      bicicletaId,
      gestorId,
      (bicicleta, estacion) => {
        const alquilada = bicicleta.alquilar(alquilerId, ahora);
        if (alquilada.isRight()) {
          estacion?.desanclar(bicicletaId);
        }
        return alquilada;
      },
    );

    if (resultado.isLeft()) {
      const motivo =
        resultado.value instanceof BicicletaNoEncontradaError
          ? MotivoDenegacion.BICICLETA_NO_ENCONTRADA
          : MotivoDenegacion.BICICLETA_NO_DISPONIBLE;
      await this.bus.publicar([new AlquilerDenegado(alquilerId, ahora, motivo)]);
      return;
    }

    await this.bus.publicar(resultado.value.extraerEventos());
  }
}
