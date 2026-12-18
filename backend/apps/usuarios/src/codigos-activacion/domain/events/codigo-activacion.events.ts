import { DomainEvent } from '@app/shared-kernel';

export class CodigoActivacionEmitido extends DomainEvent {
  readonly nombre = 'usuarios.codigo-activacion.emitido';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly gestorId: string,
    readonly validoHasta: Date,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

export class CodigoActivacionCanjeado extends DomainEvent {
  readonly nombre = 'usuarios.codigo-activacion.canjeado';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly clienteId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

export class CodigoActivacionRevocado extends DomainEvent {
  readonly nombre = 'usuarios.codigo-activacion.revocado';

  constructor(agregadoId: string, ocurridoEn: Date) {
    super(agregadoId, ocurridoEn);
  }
}
