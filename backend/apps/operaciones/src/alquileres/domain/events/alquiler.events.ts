import { DomainEvent } from '@app/shared-kernel';

export class AlquilerIniciado extends DomainEvent {
  readonly nombre = 'operaciones.alquiler.iniciado';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly usuarioId: string,
    readonly bicicletaId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}
