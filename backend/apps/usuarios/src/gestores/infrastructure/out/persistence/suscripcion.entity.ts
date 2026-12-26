import { Column, Entity, PrimaryColumn } from 'typeorm';
import { EstadoSuscripcion } from '../../../domain/enums/estado-suscripcion';
import { PlanSuscripcion } from '../../../domain/enums/plan-suscripcion';

@Entity('suscripciones')
export class SuscripcionEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({
    type: 'enum',
    enum: PlanSuscripcion,
  })
  plan!: PlanSuscripcion;

  @Column({ type: 'timestamptz' })
  inicio!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  fin!: Date | null;

  @Column({
    type: 'enum',
    enum: EstadoSuscripcion,
  })
  estado!: EstadoSuscripcion;
}
