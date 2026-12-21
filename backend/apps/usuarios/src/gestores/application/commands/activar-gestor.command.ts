import { PlanSuscripcion } from '../../domain/enums/plan-suscripcion';

export interface ActivarGestorCommand {
  gestorId: string;
  plan: PlanSuscripcion;
}
