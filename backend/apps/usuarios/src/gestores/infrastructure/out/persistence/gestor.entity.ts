import { Column, Entity, PrimaryColumn } from 'typeorm';

/** Tabla mínima de gestores. Adri completalo para la HU: SCRUM-28!!!!!!. */
@Entity('gestores')
export class GestorEntity {
  @PrimaryColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 100 })
  nombre!: string;

  @Column({ type: 'varchar', length: 20 })
  estado!: string;
}
