import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { GuardarLimitesUsoUseCase } from '../../../application/use-cases/guardar-limites-uso.use-case';
import { LimitesUso } from '../../../domain/value-objects/limites-uso';

interface EventoUsuarios {
  event: string;
  data: { agregadoId: string; politicaUso: LimitesUso };
}

/** Recibe los límites de uso de los gestores activados en usuarios. */
@Controller()
export class UsuariosConsumer {
  constructor(private readonly guardarLimitesUso: GuardarLimitesUsoUseCase) {}

  @EventPattern('usuarios-events')
  async recibir(@Payload() { event, data }: EventoUsuarios): Promise<void> {
    if (event === 'usuarios.gestor.activado') {
      const { limiteDiarioMin, limiteSemanalMin } = data.politicaUso;
      await this.guardarLimitesUso.ejecutar(data.agregadoId, { limiteDiarioMin, limiteSemanalMin });
    }
  }
}
