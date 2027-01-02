import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';
import { EstadoBicicleta } from '../../../domain/enums/estado-bicicleta';

@Entity('bicicletas')
@Unique('UQ_bicicletas_codigo', ['codigo'])
export class BicicletaEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'gestor_id', type: 'uuid' })
  gestorId!: string;

  @Column({ type: 'varchar', length: 255 })
  codigo!: string;

  @Column({ type: 'varchar', length: 255 })
  modelo!: string;

  @Column({ type: 'enum', enum: EstadoBicicleta })
  estado!: EstadoBicicleta;

  @Column({ name: 'fecha_alta', type: 'timestamptz' })
  fechaAlta!: Date;

  @Column({ name: 'alquiler_id', type: 'uuid', nullable: true })
  alquilerId!: string | null;
}
