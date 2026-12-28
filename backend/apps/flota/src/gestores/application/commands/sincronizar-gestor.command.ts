import { PlanSuscripcion } from '../../domain/enums/plan-suscripcion';

export interface SincronizarGestorCommand {
  gestorId: string;
  plan: PlanSuscripcion;
  activo: boolean;
}
