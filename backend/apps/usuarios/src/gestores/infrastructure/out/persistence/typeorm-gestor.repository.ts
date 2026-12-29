import { Either, left, right, TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoGestor } from '../../../domain/enums/estado-gestor';
import { SuscripcionEntity } from './suscripcion.entity';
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

  async listar(): Promise<Gestor[]> {
    const filas = await this.repositorio.find({
      relations: { suscripcion: true },
      order: { nombre: 'ASC' },
    });

    return filas.map(GestorMapper.aDominio);
  }

  async guardarActivacion(gestor: Gestor): Promise<Either<TransicionInvalidaError, void>> {
    const { id, estado, suscripcion } = GestorMapper.aEntidad(gestor);
    if (estado !== EstadoGestor.ACTIVO || !suscripcion) {
      return left(new TransicionInvalidaError('Gestor', estado, 'guardar activación'));
    }

    try {
      await this.repositorio.manager.transaction(async (manager) => {
        await manager.insert(SuscripcionEntity, suscripcion);
        // Solo una petición puede completar la transición.
        const resultado = await manager.update(
          GestorEntity,
          { id, estado: EstadoGestor.PENDIENTE },
          { estado, suscripcion: { id: suscripcion.id } },
        );
        if (resultado.affected !== 1) {
          // TypeORM necesita una excepción para revertir también la inserción.
          throw new TransicionInvalidaError('Gestor', 'no pendiente', 'activar');
        }
      });
      return right(undefined);
    } catch (error) {
      if (error instanceof TransicionInvalidaError) {
        return left(error);
      }
      throw error;
    }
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
