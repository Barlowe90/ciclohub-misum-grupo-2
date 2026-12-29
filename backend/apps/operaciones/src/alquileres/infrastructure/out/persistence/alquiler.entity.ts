import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { EstadoAlquiler } from '../../../domain/enums/estado-alquiler';
import { MotivoRechazo } from '../../../domain/enums/motivo-rechazo';

@Entity('alquileres')
@Index('UQ_alquileres_usuario_en_curso', ['usuarioId'], {
  unique: true,
  where: `"estado" IN ('SOLICITADO', 'ACTIVO')`,
})
export class AlquilerEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'usuario_id', type: 'uuid' })
  usuarioId!: string;

  @Column({ name: 'gestor_id', type: 'uuid' })
  gestorId!: string;

  @Column({ name: 'bicicleta_id', type: 'uuid' })
  bicicletaId!: string;

  @Column({ type: 'enum', enum: EstadoAlquiler })
  estado!: EstadoAlquiler;

  @Column({ name: 'fecha_inicio', type: 'timestamptz', nullable: true })
  fechaInicio!: Date | null;

  @Column({ name: 'fecha_fin', type: 'timestamptz', nullable: true })
  fechaFin!: Date | null;

  @Column({ name: 'motivo_rechazo', type: 'enum', enum: MotivoRechazo, nullable: true })
  motivoRechazo!: MotivoRechazo | null;
}
