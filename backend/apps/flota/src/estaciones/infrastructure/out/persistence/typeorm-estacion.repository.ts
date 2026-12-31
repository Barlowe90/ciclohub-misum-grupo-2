import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Estacion } from '../../../domain/aggregates/estacion';
import { EstacionRepository } from '../../../domain/repositories/estacion.repository';

import { EstacionEntity } from './estacion.entity';
import { EstacionMapper } from './estacion.mapper';
import { PuntoAnclajeEntity } from './punto-anclaje.entity';

@Injectable()
export class TypeOrmEstacionRepository extends EstacionRepository {
  constructor(
    @InjectRepository(EstacionEntity)
    private readonly repositorio: Repository<EstacionEntity>,
  ) {
    super();
  }

  async buscarPorIdYGestor(id: string, gestorId: string): Promise<Estacion | null> {
    const entidad = await this.repositorio.findOne({
      where: { id, gestorId },
    });

    if (!entidad) {
      return null;
    }

    const puntos = await this.repositorio.manager.find(PuntoAnclajeEntity, {
      where: { estacionId: id },
      order: { numero: 'ASC' },
    });

    return EstacionMapper.aDominio(entidad, puntos);
  }

  async guardar(estacion: Estacion): Promise<void> {
    await this.repositorio.manager.transaction(async (manager) => {
      await manager.insert(EstacionEntity, EstacionMapper.aEntidad(estacion));

      await manager.insert(PuntoAnclajeEntity, EstacionMapper.aPuntosAnclaje(estacion));
    });
  }
}
