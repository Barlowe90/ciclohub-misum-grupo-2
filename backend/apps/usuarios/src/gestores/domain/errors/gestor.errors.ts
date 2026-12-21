import { DomainError } from '@app/shared-kernel';

export class CifInvalidoError extends DomainError {
  constructor(cif: string) {
    super(`El CIF ${cif} no tiene un formato válido`);
  }
}

export class MismoPlanError extends DomainError {
  constructor(plan: string) {
    super(`El gestor ya tiene contratado el plan ${plan}`);
  }
}

export class SuscripcionActivaExistenteError extends DomainError {
  constructor(gestorId: string) {
    super(`El gestor ${gestorId} ya tiene una suscripción activa; use cambiarPlan`);
  }
}

export class PlanInvalidoError extends DomainError {
  constructor() {
    super('El plan de suscripción debe ser BASICO o PREMIUM');
  }
}

export class GestorYaRegistradoError extends DomainError {
  constructor(cif: string) {
    super(`Ya existe un gestor con el CIF ${cif}`);
  }
}

export class GestorNoEncontradoError extends DomainError {
  constructor(id: string) {
    super(`No existe el gestor ${id}`);
  }
}
