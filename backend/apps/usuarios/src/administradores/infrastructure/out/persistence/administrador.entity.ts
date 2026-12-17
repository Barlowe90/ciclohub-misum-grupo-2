import { Column, Entity, PrimaryColumn } from 'typeorm';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';

@Entity('administradores')
export class AdministradorEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: LONGITUD_MAXIMA_EMAIL, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 200 })
  passwordHash!: string;

  @Column({ name: 'fecha_alta', type: 'timestamptz' })
  fechaAlta!: Date;
}
