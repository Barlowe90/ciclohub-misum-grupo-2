import { DomainEvent } from '@app/shared-kernel';
import { MotivoDenegacion } from '../enums/motivo-denegacion';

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

export class BicicletaAlquilada extends DomainEvent {
  readonly nombre = 'flota.bicicleta.alquilada';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly alquilerId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

export class AlquilerDenegado extends DomainEvent {
  readonly nombre = 'flota.alquiler.denegado';

  constructor(
    readonly alquilerId: string,
    ocurridoEn: Date,
    readonly motivo: MotivoDenegacion,
  ) {
    super(alquilerId, ocurridoEn);
  }
}
