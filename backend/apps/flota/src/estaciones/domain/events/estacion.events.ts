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

export class BicicletaAnclada extends DomainEvent {
  readonly nombre = 'flota.estacion.bicicleta-anclada';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly bicicletaId: string,
    readonly anclajeId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

export class EstacionLlena extends DomainEvent {
  readonly nombre = 'flota.estacion.llena';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly gestorId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

export class BicicletaDesanclada extends DomainEvent {
  readonly nombre = 'flota.estacion.bicicleta-desanclada';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly bicicletaId: string,
    readonly anclajeId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}
