import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { EstacionEntity } from '../../../../estaciones/infrastructure/out/persistence/estacion.entity';
import { BicicletaEntity } from './bicicleta.entity';

@Entity('estancias_bicicleta')
export class EstanciaBicicletaEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'bicicleta_id', type: 'uuid' })
  bicicletaId!: string;

  @ManyToOne(() => BicicletaEntity, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'bicicleta_id' })
  bicicleta?: BicicletaEntity;

  @Column({ name: 'estacion_id', type: 'uuid' })
  estacionId!: string;

  @ManyToOne(() => EstacionEntity, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'estacion_id' })
  estacion?: EstacionEntity;

  @Column({ name: 'fecha_inicio', type: 'timestamptz' })
  fechaInicio!: Date;

  @Column({
    name: 'fecha_fin',
    type: 'timestamptz',
    nullable: true,
  })
  fechaFin!: Date | null;
}
