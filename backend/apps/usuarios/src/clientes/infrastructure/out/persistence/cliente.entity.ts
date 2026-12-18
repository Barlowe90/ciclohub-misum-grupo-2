import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';
import {
  LONGITUD_MAXIMA_APELLIDOS,
  LONGITUD_MAXIMA_NOMBRE,
} from '../../../domain/aggregates/cliente';

/** Nombre del índice único para reconocer el error de email duplicado. */
export const UQ_CLIENTES_GESTOR_EMAIL = 'uq_clientes_gestor_email';

/** El email es único dentro de cada gestor. */
@Entity('clientes')
@Index(UQ_CLIENTES_GESTOR_EMAIL, ['gestorId', 'email'], { unique: true })
export class ClienteEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'gestor_id', type: 'uuid' })
  gestorId!: string;

  @Column({ type: 'varchar', length: LONGITUD_MAXIMA_EMAIL })
  email!: string;

  @Column({ type: 'varchar', length: LONGITUD_MAXIMA_NOMBRE })
  nombre!: string;

  @Column({ type: 'varchar', length: LONGITUD_MAXIMA_APELLIDOS })
  apellidos!: string;

  /** E.164: máximo 16 caracteres con el `+`. */
  @Column({ type: 'varchar', length: 16 })
  telefono!: string;

  /** PostgreSQL devuelve las columnas `date` como texto `YYYY-MM-DD`. */
  @Column({ name: 'fecha_nacimiento', type: 'date' })
  fechaNacimiento!: string;

  @Column({ type: 'varchar', length: 2 })
  idioma!: string;

  @Column({ type: 'varchar', length: 20 })
  estado!: string;

  @Column({ name: 'fecha_alta', type: 'timestamptz' })
  fechaAlta!: Date;

  @Column({ name: 'fecha_baja', type: 'timestamptz', nullable: true })
  fechaBaja!: Date | null;
}
