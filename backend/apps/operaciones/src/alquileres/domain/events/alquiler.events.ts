import { DomainEvent } from '@app/shared-kernel';

/** Pide a flota la bicicleta. */
export class AlquilerSolicitado extends DomainEvent {
  readonly nombre = 'operaciones.alquiler.solicitado';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly gestorId: string,
    readonly bicicletaId: string,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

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
