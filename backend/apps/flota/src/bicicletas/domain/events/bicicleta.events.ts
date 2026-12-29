import { DomainEvent } from '@app/shared-kernel';

export class BicicletaDadaDeAlta extends DomainEvent {
  readonly nombre = 'flota.bicicleta.dada-de-alta';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly gestorId: string,
    readonly estacionId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}
