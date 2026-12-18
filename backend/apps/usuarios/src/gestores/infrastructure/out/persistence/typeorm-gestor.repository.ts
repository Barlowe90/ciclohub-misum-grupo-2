import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Gestor } from '../../../domain/aggregates/gestor';
import { GestorRepository } from '../../../domain/repositories/gestor.repository';
import { GestorEntity } from './gestor.entity';
import { GestorMapper } from './gestor.mapper';

@Injectable()
export class TypeOrmGestorRepository extends GestorRepository {
  constructor(
    @InjectRepository(GestorEntity)
    private readonly repositorio: Repository<GestorEntity>,
  ) {
    super();
  }

  async buscarPorId(id: string): Promise<Gestor | null> {
    const fila = await this.repositorio.findOneBy({ id });
    return fila ? GestorMapper.aDominio(fila) : null;
  }

  async guardar(gestor: Gestor): Promise<void> {
    await this.repositorio.save(GestorMapper.aEntidad(gestor));
  }
}
