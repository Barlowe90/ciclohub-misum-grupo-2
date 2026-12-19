import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CodigoActivacion } from '../../../domain/aggregates/codigo-activacion';
import { CodigoActivacionRepository } from '../../../domain/repositories/codigo-activacion.repository';
import { CodigoActivacionEntity } from './codigo-activacion.entity';
import { CodigoActivacionMapper } from './codigo-activacion.mapper';

@Injectable()
export class TypeOrmCodigoActivacionRepository extends CodigoActivacionRepository {
  constructor(
    @InjectRepository(CodigoActivacionEntity)
    private readonly repositorio: Repository<CodigoActivacionEntity>,
  ) {
    super();
  }

  async buscarPorId(id: string): Promise<CodigoActivacion | null> {
    const fila = await this.repositorio.findOneBy({ id });
    return fila ? CodigoActivacionMapper.aDominio(fila) : null;
  }

  async buscarPorHash(codigoHash: string): Promise<CodigoActivacion | null> {
    const fila = await this.repositorio.findOneBy({ codigoHash });
    return fila ? CodigoActivacionMapper.aDominio(fila) : null;
  }

  async guardar(codigo: CodigoActivacion): Promise<void> {
    await this.repositorio.save(CodigoActivacionMapper.aEntidad(codigo));
  }
}
