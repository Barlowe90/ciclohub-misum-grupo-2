import { Column, Entity, PrimaryColumn, Unique } from 'typeorm';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';
import { LONGITUD_MAXIMA_NOMBRE } from '../../../domain/aggregates/operario';

/** Nombre de la restricción única para reconocer el error de email duplicado. */
export const UQ_OPERARIOS_EMAIL = 'UQ_operarios_email';

@Entity('operarios')
@Unique(UQ_OPERARIOS_EMAIL, ['email'])
export class OperarioEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'gestor_id', type: 'uuid' })
  gestorId!: string;

  @Column({ type: 'varchar', length: LONGITUD_MAXIMA_EMAIL })
  email!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 200 })
  passwordHash!: string;

  @Column({ type: 'varchar', length: LONGITUD_MAXIMA_NOMBRE })
  nombre!: string;

  @Column({ type: 'varchar', length: 20 })
  estado!: string;

  @Column({ name: 'fecha_alta', type: 'timestamptz' })
  fechaAlta!: Date;

  @Column({ name: 'fecha_baja', type: 'timestamptz', nullable: true })
  fechaBaja!: Date | null;
}
