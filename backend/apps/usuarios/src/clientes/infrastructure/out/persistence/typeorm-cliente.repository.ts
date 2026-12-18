import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Email } from '../../../../shared/domain/value-objects/email';
import { ClienteRepository } from '../../../domain/repositories/cliente.repository';
import { ClienteEntity } from './cliente.entity';

@Injectable()
export class TypeOrmClienteRepository extends ClienteRepository {
  constructor(
    @InjectRepository(ClienteEntity)
    private readonly repositorio: Repository<ClienteEntity>,
  ) {
    super();
  }

  existeEmailEnGestor(gestorId: string, email: Email): Promise<boolean> {
    return this.repositorio.existsBy({ gestorId, email: email.valor });
  }
}
