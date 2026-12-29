import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CuentaUsuarioRepository } from '../../../domain/repositories/cuenta-usuario.repository';
import { CuentaUsuarioEntity } from './cuenta-usuario.entity';

@Injectable()
export class TypeOrmCuentaUsuarioRepository extends CuentaUsuarioRepository {
  constructor(
    @InjectRepository(CuentaUsuarioEntity)
    private readonly repositorio: Repository<CuentaUsuarioEntity>,
  ) {
    super();
  }

  async estaBloqueado(usuarioId: string): Promise<boolean> {
    const cuenta = await this.repositorio.findOneBy({ usuarioId });
    return cuenta?.bloqueado ?? false;
  }
}
