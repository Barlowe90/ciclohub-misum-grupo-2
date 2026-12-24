import { Injectable } from '@nestjs/common';
import { DataSource, QueryFailedError } from 'typeorm';
import { CodigoActivacion } from '../../../../codigos-activacion/domain/aggregates/codigo-activacion';
import { EstadoCodigo } from '../../../../codigos-activacion/domain/enums/estado-codigo';
import { CodigoActivacionEntity } from '../../../../codigos-activacion/infrastructure/out/persistence/codigo-activacion.entity';
import { RegistroCuenta } from '../../../application/ports/registro-cuenta.port';
import { Cliente } from '../../../domain/aggregates/cliente';
import {
  CodigoActivacionInvalidoError,
  EmailYaRegistradoError,
} from '../../../domain/errors/cliente.errors';
import { ClienteEntity, UQ_CLIENTES_GESTOR_EMAIL } from './cliente.entity';
import { ClienteMapper } from './cliente.mapper';

/** Código de PostgreSQL para la violación de una restricción única. */
const VIOLACION_UNICIDAD = '23505';

/**
 * Canjea el código y crea el cliente en la misma transacción. Si algo falla,
 * PostgreSQL deshace los dos cambios.
 */
@Injectable()
export class TypeOrmRegistroCuenta extends RegistroCuenta {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  async registrar(cliente: Cliente, codigo: CodigoActivacion): Promise<void> {
    try {
      await this.dataSource.transaction(async (manager) => {
        /** Solo canjea si sigue EMITIDO: si otro registro lo usó a la vez, no afecta a ninguna fila. */
        const resultado = await manager.update(
          CodigoActivacionEntity,
          { id: codigo.id, estado: EstadoCodigo.EMITIDO },
          { estado: codigo.estado, usadoPor: codigo.usadoPor ?? null },
        );
        if (resultado.affected !== 1) {
          throw new CodigoActivacionInvalidoError();
        }
        await manager.insert(ClienteEntity, ClienteMapper.aEntidad(cliente));
      });
    } catch (error) {
      if (esEmailDuplicado(error)) {
        throw new EmailYaRegistradoError(cliente.email.valor);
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
  return code === VIOLACION_UNICIDAD && constraint === UQ_CLIENTES_GESTOR_EMAIL;
};
