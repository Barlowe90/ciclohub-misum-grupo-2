import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { ConfirmarAlquilerUseCase } from '../../../application/use-cases/confirmar-alquiler.use-case';
import { RechazarAlquilerUseCase } from '../../../application/use-cases/rechazar-alquiler.use-case';
import { MotivoRechazo } from '../../../domain/enums/motivo-rechazo';

type EventoFlota =
  | { event: 'flota.bicicleta.alquilada'; data: { alquilerId: string; ocurridoEn: string } }
  | { event: 'flota.alquiler.denegado'; data: { alquilerId: string; motivo: MotivoRechazo } };

/** Recibe la respuesta de flota a cada solicitud de alquiler. */
@Controller()
export class FlotaConsumer {
  constructor(
    private readonly confirmarAlquiler: ConfirmarAlquilerUseCase,
    private readonly rechazarAlquiler: RechazarAlquilerUseCase,
  ) {}

  @EventPattern('flota-events')
  async recibir(@Payload() { event, data }: EventoFlota): Promise<void> {
    if (event === 'flota.bicicleta.alquilada') {
      const inicio = new Date(data.ocurridoEn);
      await this.confirmarAlquiler.ejecutar(data.alquilerId, inicio);
    }

    if (event === 'flota.alquiler.denegado') {
      await this.rechazarAlquiler.ejecutar(data.alquilerId, data.motivo);
    }
  }
}
