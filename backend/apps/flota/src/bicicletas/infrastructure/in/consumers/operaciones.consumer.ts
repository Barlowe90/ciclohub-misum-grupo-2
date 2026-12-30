import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { AlquilarBicicletaUseCase } from '../../../application/use-cases/alquilar-bicicleta.use-case';

interface EventoOperaciones {
  event: string;
  data: { agregadoId: string; gestorId: string; bicicletaId: string };
}

/** Recibe las solicitudes de alquiler de operaciones. */
@Controller()
export class OperacionesConsumer {
  constructor(private readonly alquilarBicicleta: AlquilarBicicletaUseCase) {}

  @EventPattern('operaciones-events')
  async recibir(@Payload() { event, data }: EventoOperaciones): Promise<void> {
    if (event === 'operaciones.alquiler.solicitado') {
      await this.alquilarBicicleta.ejecutar({
        alquilerId: data.agregadoId,
        gestorId: data.gestorId,
        bicicletaId: data.bicicletaId,
      });
    }
  }
}
