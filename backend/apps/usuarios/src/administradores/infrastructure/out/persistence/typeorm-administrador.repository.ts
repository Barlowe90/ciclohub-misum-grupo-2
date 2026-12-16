import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Email } from '../../../../shared/domain/value-objects/email';
import { Administrador } from '../../../domain/aggregates/administrador';
import { AdministradorRepository } from '../../../domain/repositories/administrador.repository';
import { AdministradorEntity } from './administrador.entity';

@Injectable()
export class TypeOrmAdministradorRepository extends AdministradorRepository {
  constructor(
    @InjectRepository(AdministradorEntity)
    private readonly repositorio: Repository<AdministradorEntity>,
  ) {
    super();
  }

  async buscarPorEmail(email: Email): Promise<Administrador | null> {
    const fila = await this.repositorio.findOneBy({ email: email.valor });
    return fila ? aDominio(fila) : null;
  }
}

const aDominio = (fila: AdministradorEntity): Administrador =>
  Administrador.reconstruir({
    id: fila.id,
    email: Email.crear(fila.email),
    nombre: fila.nombre,
    passwordHash: fila.passwordHash,
    estado: fila.estado,
    fechaAlta: fila.fechaAlta,
    fechaBaja: fila.fechaBaja ?? undefined,
  });
