import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Operario } from '../../../domain/aggregates/operario';
import { OperarioYaRegistradoError } from '../../../domain/errors/operario.errors';
import { OperarioRepository } from '../../../domain/repositories/operario.repository';
import { OperarioEntity, UQ_OPERARIOS_EMAIL } from './operario.entity';
import { OperarioMapper } from './operario.mapper';

/** Código de PostgreSQL para la violación de una restricción única. */
const VIOLACION_UNICIDAD = '23505';

@Injectable()
export class TypeOrmOperarioRepository extends OperarioRepository {
  constructor(
    @InjectRepository(OperarioEntity)
    private readonly repositorio: Repository<OperarioEntity>,
  ) {
    super();
  }

  /** La restricción única evita duplicados aunque lleguen dos altas a la vez. */
  async guardarNuevo(operario: Operario): Promise<Either<OperarioYaRegistradoError, void>> {
    try {
      await this.repositorio.insert(OperarioMapper.aEntidad(operario));
      return right(undefined);
    } catch (error) {
      if (esEmailDuplicado(error)) {
        return left(new OperarioYaRegistradoError(operario.email.valor));
      }
      throw error;
    }
  }
}

const esEmailDuplicado = (error: unknown): boolean => {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }
  const { code, constraint } = error.driverError as { code?: string; constraint?: string };
  return code === VIOLACION_UNICIDAD && constraint === UQ_OPERARIOS_EMAIL;
};
