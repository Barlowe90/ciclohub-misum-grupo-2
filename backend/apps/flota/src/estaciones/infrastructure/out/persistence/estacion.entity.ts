import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { EstadoEstacion } from '../../../domain/enums/estado-estacion';

/** La capacidad no se guarda: es el número de puntos de anclaje de la estación. */
@Entity('estaciones')
export class EstacionEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'gestor_id', type: 'uuid' })
  gestorId!: string;

  @Column({ type: 'varchar', length: 255 })
  direccion!: string;

  @Column({ type: 'double precision' })
  lat!: number;

  @Column({ type: 'double precision' })
  lon!: number;

  @Column({ type: 'enum', enum: EstadoEstacion })
  estado!: EstadoEstacion;
}
