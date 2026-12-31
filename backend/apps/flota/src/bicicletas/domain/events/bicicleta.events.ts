import { DomainEvent } from '@app/shared-kernel';
import { EstadoBicicleta } from '../enums/estado-bicicleta';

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

/** Evento genérico de cambio de estado, útil para réplicas locales (p. ej. en alquileres). */
export class EstadoBicicletaCambiado extends DomainEvent {
  readonly nombre = 'flota.bicicleta.estado-cambiado';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly anterior: EstadoBicicleta,
    readonly actual: EstadoBicicleta,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

export class BicicletaDadaDeBaja extends DomainEvent {
  readonly nombre = 'flota.bicicleta.dada-de-baja';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly motivo: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}
