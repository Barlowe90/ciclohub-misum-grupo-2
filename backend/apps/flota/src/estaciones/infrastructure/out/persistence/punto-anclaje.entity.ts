import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, Unique } from 'typeorm';
import { EstadoAnclaje } from '../../../domain/enums/estado-anclaje';
import { EstacionEntity } from './estacion.entity';

@Entity('puntos_anclaje')
@Unique('UQ_puntos_anclaje_estacion_numero', ['estacionId', 'numero'])
export class PuntoAnclajeEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ name: 'estacion_id', type: 'uuid' })
  estacionId!: string;

  @ManyToOne(() => EstacionEntity, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'estacion_id' })
  estacion?: EstacionEntity;

  @Column({ type: 'integer' })
  numero!: number;

  @Column({ type: 'enum', enum: EstadoAnclaje })
  estado!: EstadoAnclaje;

  @Column({ name: 'bicicleta_id', type: 'uuid', nullable: true })
  bicicletaId!: string | null;
}
