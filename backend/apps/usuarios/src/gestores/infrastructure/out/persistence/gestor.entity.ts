import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn, Unique } from 'typeorm';
import { EstadoGestor } from '../../../domain/enums/estado-gestor';
import { TipoGestor } from '../../../domain/enums/tipo-gestor';
import { SuscripcionEntity } from './suscripcion.entity';

@Entity('gestores')
@Unique('UQ_gestores_cif', ['cif'])
export class GestorEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  nombre!: string;

  @Column({ type: 'varchar', length: 9 })
  cif!: string;

  @Column({
    type: 'enum',
    enum: TipoGestor,
  })
  tipo!: TipoGestor;

  @Column({
    type: 'enum',
    enum: EstadoGestor,
  })
  estado!: EstadoGestor;

  @Column({ name: 'limite_diario_min', type: 'integer' })
  limiteDiarioMin!: number;

  @Column({ name: 'limite_semanal_min', type: 'integer' })
  limiteSemanalMin!: number;

  @Column({ name: 'max_reserva_min', type: 'integer' })
  maxReservaMin!: number;

  @Column({ name: 'fecha_baja', type: 'timestamptz', nullable: true })
  fechaBaja!: Date | null;

  @OneToOne(() => SuscripcionEntity, {
    cascade: ['insert', 'update'],
    nullable: true,
  })
  @JoinColumn({ name: 'suscripcion_id' })
  suscripcion!: SuscripcionEntity | null;
}
