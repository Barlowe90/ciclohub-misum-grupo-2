import { DomainEvent } from '@app/shared-kernel';
import { PlanSuscripcion } from '../enums/plan-suscripcion';
import { PoliticaUso } from '../value-objects/politica-uso';

export class GestorRegistrado extends DomainEvent {
  readonly nombre = 'usuarios.gestor.registrado';

  constructor(agregadoId: string, ocurridoEn: Date) {
    super(agregadoId, ocurridoEn);
  }
}

export class GestorActivado extends DomainEvent {
  readonly nombre = 'usuarios.gestor.activado';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly plan: PlanSuscripcion,
    readonly politicaUso: PoliticaUso,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

/** Flota lo consume para aplicar los límites de estaciones y bicicletas. */
export class PlanContratado extends DomainEvent {
  readonly nombre = 'usuarios.gestor.plan-contratado';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly plan: PlanSuscripcion,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

/** Alquileres lo consume para actualizar su réplica de la política. */
export class PoliticaUsoActualizada extends DomainEvent {
  readonly nombre = 'usuarios.gestor.politica-uso-actualizada';

  constructor(
    agregadoId: string,
    ocurridoEn: Date,
    readonly politicaUso: PoliticaUso,
  ) {
    super(agregadoId, ocurridoEn);
  }
}

export class GestorSuspendido extends DomainEvent {
  readonly nombre = 'usuarios.gestor.suspendido';

  constructor(agregadoId: string, ocurridoEn: Date) {
    super(agregadoId, ocurridoEn);
  }
}

export class GestorReactivado extends DomainEvent {
  readonly nombre = 'usuarios.gestor.reactivado';

  constructor(agregadoId: string, ocurridoEn: Date) {
    super(agregadoId, ocurridoEn);
  }
}

export class GestorDadoDeBaja extends DomainEvent {
  readonly nombre = 'usuarios.gestor.dado-de-baja';

  constructor(agregadoId: string, ocurridoEn: Date) {
    super(agregadoId, ocurridoEn);
  }
}
