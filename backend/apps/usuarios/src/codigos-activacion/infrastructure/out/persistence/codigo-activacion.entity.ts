import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';
@Entity('codigos_activacion')
export class CodigoActivacionEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Index()
  @Column({ name: 'gestor_id', type: 'uuid' })
  gestorId!: string;

  @Column({ type: 'varchar', length: LONGITUD_MAXIMA_EMAIL })
  email!: string;

  /** Únique garantiza que no haya dos códigos iguales. */
  @Column({ name: 'codigo_hash', type: 'varchar', length: 64, unique: true })
  codigoHash!: string;

  @Column({ name: 'valido_desde', type: 'timestamptz' })
  validoDesde!: Date;

  @Column({ name: 'valido_hasta', type: 'timestamptz' })
  validoHasta!: Date;

  @Column({ type: 'varchar', length: 20 })
  estado!: string;

  @Column({ name: 'usado_por', type: 'uuid', nullable: true })
  usadoPor!: string | null;
}
