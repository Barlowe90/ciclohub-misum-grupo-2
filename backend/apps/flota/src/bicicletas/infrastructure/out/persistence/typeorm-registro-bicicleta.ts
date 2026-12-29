import { Either, left } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { DataSource, IsNull, Not, QueryFailedError } from 'typeorm';

import { GestorNoEncontradoError } from '../../../../gestores/domain/errors/gestor-flota.errors';
import { GestorFlotaEntity } from '../../../../gestores/infrastructure/out/persistence/gestor-flota.entity';
import { GestorFlotaMapper } from '../../../../gestores/infrastructure/out/persistence/gestor-flota.mapper';

import { EstacionNoEncontradaError } from '../../../../estaciones/domain/errors/estacion.errors';
import { EstadoAnclaje } from '../../../../estaciones/domain/enums/estado-anclaje';
import { EstacionEntity } from '../../../../estaciones/infrastructure/out/persistence/estacion.entity';
import { EstacionMapper } from '../../../../estaciones/infrastructure/out/persistence/estacion.mapper';
import { PuntoAnclajeEntity } from '../../../../estaciones/infrastructure/out/persistence/punto-anclaje.entity';

import {
  CrearBicicleta,
  ErrorRegistroBicicleta,
  RegistroBicicleta,
} from '../../../application/ports/registro-bicicleta.port';

import { Bicicleta } from '../../../domain/aggregates/bicicleta';
import { CodigoBicicletaDuplicadoError } from '../../../domain/errors/bicicleta.errors';
import { EstadoBicicleta } from '../../../domain/enums/estado-bicicleta';

import { BicicletaEntity } from './bicicleta.entity';
import { BicicletaMapper } from './bicicleta.mapper';
import { EstanciaBicicletaEntity } from './estancia-bicicleta.entity';

@Injectable()
export class TypeOrmRegistroBicicleta extends RegistroBicicleta {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  async registrar<E>(
    gestorId: string,
    estacionId: string,
    codigo: string,
    crear: CrearBicicleta<E>,
  ): Promise<Either<E | ErrorRegistroBicicleta, Bicicleta>> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const gestor = await manager.findOne(GestorFlotaEntity, {
          where: { id: gestorId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!gestor) {
          return left(new GestorNoEncontradoError(gestorId));
        }

        const estacionEntity = await manager.findOne(EstacionEntity, {
          where: { id: estacionId, gestorId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!estacionEntity) {
          return left(new EstacionNoEncontradaError());
        }

        const puntos = await manager.find(PuntoAnclajeEntity, {
          where: { estacionId },
        });

        const estacion = EstacionMapper.aDominio(estacionEntity, puntos);

        const bicicletasActuales = await manager.countBy(BicicletaEntity, {
          gestorId,
          estado: Not(EstadoBicicleta.BAJA),
        });

        const resultado = crear(GestorFlotaMapper.aDominio(gestor), estacion, bicicletasActuales);

        if (resultado.isLeft()) {
          return left(resultado.value);
        }

        const duplicadas = await manager.countBy(BicicletaEntity, { codigo: codigo.trim() });

        if (duplicadas > 0) {
          return left(new CodigoBicicletaDuplicadoError());
        }

        const bicicleta = resultado.value;

        const punto = estacion.puntosAnclaje.find(
          (anclaje) => anclaje.bicicletaId === bicicleta.id,
        );

        if (!punto) {
          throw new Error('No se ha asignado un anclaje a la bicicleta');
        }

        await manager.insert(BicicletaEntity, BicicletaMapper.aEntidad(bicicleta));

        await manager.insert(EstanciaBicicletaEntity, BicicletaMapper.aEstancias(bicicleta));

        const actualizacion = await manager.update(
          PuntoAnclajeEntity,
          {
            id: punto.id,
            estacionId,
            bicicletaId: IsNull(),
            estado: EstadoAnclaje.HABILITADO,
          },
          {
            bicicletaId: bicicleta.id,
          },
        );

        if (actualizacion.affected !== 1) {
          throw new Error('No se ha podido actualizar el punto de anclaje');
        }

        return resultado;
      });
    } catch (error) {
      if (esCodigoDuplicado(error)) {
        return left(new CodigoBicicletaDuplicadoError());
      }

      throw error;
    }
  }
}

function esCodigoDuplicado(error: unknown): boolean {
  if (!(error instanceof QueryFailedError)) {
    return false;
  }

  const detalle = error.driverError as {
    code?: string;
    constraint?: string;
  };

  return detalle.code === '23505' && detalle.constraint === 'UQ_bicicletas_codigo';
}
