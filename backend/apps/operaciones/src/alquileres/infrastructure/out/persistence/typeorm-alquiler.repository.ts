import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThan, Repository } from 'typeorm';
import { Alquiler } from '../../../domain/aggregates/alquiler';
import { AlquilerRepository } from '../../../domain/repositories/alquiler.repository';
import { AlquilerEntity } from './alquiler.entity';
import { AlquilerMapper } from './alquiler.mapper';

@Injectable()
export class TypeOrmAlquilerRepository extends AlquilerRepository {
  constructor(
    @InjectRepository(AlquilerEntity)
    private readonly repositorio: Repository<AlquilerEntity>,
  ) {
    super();
  }

  async crear(alquiler: Alquiler): Promise<void> {
    await this.repositorio.insert(AlquilerMapper.aEntidad(alquiler));
  }

  async buscarPorId(id: string): Promise<Alquiler | null> {
    const fila = await this.repositorio.findOneBy({ id });
    return fila ? AlquilerMapper.aDominio(fila) : null;
  }

  async buscarRecientes(usuarioId: string, desde: Date): Promise<Alquiler[]> {
    const filas = await this.repositorio.findBy([
      { usuarioId, fechaFin: IsNull() },
      { usuarioId, fechaFin: MoreThan(desde) },
    ]);
    return filas.map((fila) => AlquilerMapper.aDominio(fila));
  }

  async actualizar(alquiler: Alquiler): Promise<void> {
    await this.repositorio.save(AlquilerMapper.aEntidad(alquiler));
  }
}
