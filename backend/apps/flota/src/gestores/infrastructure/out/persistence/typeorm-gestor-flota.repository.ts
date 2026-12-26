import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GestorFlota } from '../../../domain/entities/gestor-flota';
import { GestorFlotaRepository } from '../../../domain/repositories/gestor-flota.repository';
import { GestorFlotaEntity } from './gestor-flota.entity';
import { GestorFlotaMapper } from './gestor-flota.mapper';

@Injectable()
export class TypeOrmGestorFlotaRepository extends GestorFlotaRepository {
  constructor(
    @InjectRepository(GestorFlotaEntity)
    private readonly repositorio: Repository<GestorFlotaEntity>,
  ) {
    super();
  }

  async guardar(gestor: GestorFlota): Promise<void> {
    await this.repositorio.upsert(GestorFlotaMapper.aEntidad(gestor), ['id']);
  }
}
