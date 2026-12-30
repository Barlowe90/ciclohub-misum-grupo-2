import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Email } from '../../../../shared/domain/value-objects/email';
import { Cliente } from '../../../domain/aggregates/cliente';
import { ClienteRepository } from '../../../domain/repositories/cliente.repository';
import { ClienteEntity } from './cliente.entity';
import { ClienteMapper } from './cliente.mapper';

@Injectable()
export class TypeOrmClienteRepository extends ClienteRepository {
  constructor(
    @InjectRepository(ClienteEntity)
    private readonly repositorio: Repository<ClienteEntity>,
  ) {
    super();
  }

  existeEmail(email: Email): Promise<boolean> {
    return this.repositorio.existsBy({ email: email.valor });
  }

  async buscarPorEmail(email: Email): Promise<Cliente | null> {
    const fila = await this.repositorio.findOneBy({ email: email.valor });
    return fila ? ClienteMapper.aDominio(fila) : null;
  }

  async buscarPorEmailYGestor(email: Email, gestorId: string): Promise<Cliente | null> {
    const cliente = await this.repositorio.findOne({
      where: { email: email.valor, gestorId },
    });
    return cliente ? ClienteMapper.aDominio(cliente) : null;
  }

  async actualizarBaja(cliente: Cliente): Promise<void> {
    await this.repositorio.update(cliente.id, {
      estado: cliente.estado,
      fechaBaja: cliente.fechaBaja,
    });
  }
}
