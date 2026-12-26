import { Column, Entity, PrimaryColumn } from 'typeorm';
import { PlanSuscripcion } from '../../../domain/enums/plan-suscripcion';

/** Copia local de los gestores de usuarios. */
@Entity('gestores_flota')
export class GestorFlotaEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ type: 'enum', enum: PlanSuscripcion })
  plan!: PlanSuscripcion;

  @Column({ type: 'boolean' })
  activo!: boolean;
}
