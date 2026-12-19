import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Gestor } from '../../../domain/aggregates/gestor';
import { GestorYaRegistradoError } from '../../../domain/errors/gestor.errors';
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
    const fila = await this.repositorio.findOne({
      where: { id },
      relations: { suscripcion: true },
    });

    return fila ? GestorMapper.aDominio(fila) : null;
  }

  async buscarPorCif(cif: string): Promise<Gestor | null> {
    const fila = await this.repositorio.findOne({
      where: { cif },
      relations: { suscripcion: true },
    });

    return fila ? GestorMapper.aDominio(fila) : null;
  }

  async guardar(gestor: Gestor): Promise<void> {
    try {
      await this.repositorio.save(GestorMapper.aEntidad(gestor));
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const detalle = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (detalle.code === '23505' && detalle.constraint === 'UQ_gestores_cif') {
          throw new GestorYaRegistradoError(gestor.cif);
        }
      }

      throw error;
    }
  }
}
