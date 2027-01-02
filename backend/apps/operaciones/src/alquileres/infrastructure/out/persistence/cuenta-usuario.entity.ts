import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('cuentas_usuario')
export class CuentaUsuarioEntity {
  @PrimaryColumn({ name: 'usuario_id', type: 'uuid' })
  usuarioId!: string;

  @Column({ type: 'boolean', default: false })
  bloqueado!: boolean;
}
