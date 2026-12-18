import { PlanSuscripcion } from '../../domain/enums/plan-suscripcion';
import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { PoliticaUsoDatos } from '../../domain/value-objects/politica-uso';

export interface ActivarGestorCommand {
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  plan: PlanSuscripcion;
  politicaUso: PoliticaUsoDatos;
}
