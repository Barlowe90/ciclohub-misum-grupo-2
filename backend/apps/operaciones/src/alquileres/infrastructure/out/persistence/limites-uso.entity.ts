import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('limites_uso')
export class LimitesUsoEntity {
  @PrimaryColumn({ name: 'gestor_id', type: 'uuid' })
  gestorId!: string;

  @Column({ name: 'limite_diario_min', type: 'int' })
  limiteDiarioMin!: number;

  @Column({ name: 'limite_semanal_min', type: 'int' })
  limiteSemanalMin!: number;
}
