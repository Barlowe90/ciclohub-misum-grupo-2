import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LimitesUsoRepository } from '../../../domain/repositories/limites-uso.repository';
import { LimitesUso } from '../../../domain/value-objects/limites-uso';
import { LimitesUsoEntity } from './limites-uso.entity';

@Injectable()
export class TypeOrmLimitesUsoRepository extends LimitesUsoRepository {
  constructor(
    @InjectRepository(LimitesUsoEntity)
    private readonly repositorio: Repository<LimitesUsoEntity>,
  ) {
    super();
  }

  buscarPorGestor(gestorId: string): Promise<LimitesUso | null> {
    return this.repositorio.findOneBy({ gestorId });
  }

  async guardar(gestorId: string, limites: LimitesUso): Promise<void> {
    await this.repositorio.save({ gestorId, ...limites });
  }
}
