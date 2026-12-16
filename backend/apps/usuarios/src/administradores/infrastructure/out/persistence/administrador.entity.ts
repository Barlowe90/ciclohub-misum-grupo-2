import { Column, Entity, PrimaryColumn } from 'typeorm';
import { EstadoAdministrador } from '../../../domain/enums/estado-administrador';

@Entity('administradores')
export class AdministradorEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 254, unique: true })
  email!: string;

  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  @Column({ name: 'password_hash', type: 'varchar', length: 200 })
  passwordHash!: string;

  @Column({ type: 'varchar', length: 20 })
  estado!: EstadoAdministrador;

  @Column({ name: 'fecha_alta', type: 'timestamptz' })
  fechaAlta!: Date;

  @Column({ name: 'fecha_baja', type: 'timestamptz', nullable: true })
  fechaBaja!: Date | null;
}
