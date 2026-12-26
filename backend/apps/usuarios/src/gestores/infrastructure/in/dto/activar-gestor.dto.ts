import { IsEnum, IsUUID } from 'class-validator';
import { PlanSuscripcion } from '../../../domain/enums/plan-suscripcion';

export class ActivarGestorDto {
  @IsUUID()
  gestorId!: string;

  @IsEnum(PlanSuscripcion)
  plan!: PlanSuscripcion;
}
