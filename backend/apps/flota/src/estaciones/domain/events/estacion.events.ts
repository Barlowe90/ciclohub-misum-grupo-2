import { DomainEvent } from '@app/shared-kernel';

export class EstacionRegistrada extends DomainEvent {
  readonly nombre = 'flota.estacion.registrada';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly gestorId: string,
    readonly capacidad: number,
  ) {
    super(agregadoId, ocurridoEn);
  }
}
