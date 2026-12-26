import { Either, left } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { DataSource, Not } from 'typeorm';
import { GestorNoEncontradoError } from '../../../../gestores/domain/errors/gestor-flota.errors';
import { GestorFlotaEntity } from '../../../../gestores/infrastructure/out/persistence/gestor-flota.entity';
import { GestorFlotaMapper } from '../../../../gestores/infrastructure/out/persistence/gestor-flota.mapper';
import { CrearEstacion, RegistroEstacion } from '../../../application/ports/registro-estacion.port';
import { Estacion } from '../../../domain/aggregates/estacion';
import { EstadoEstacion } from '../../../domain/enums/estado-estacion';
import { EstacionEntity } from './estacion.entity';
import { EstacionMapper } from './estacion.mapper';
import { PuntoAnclajeEntity } from './punto-anclaje.entity';

@Injectable()
export class TypeOrmRegistroEstacion extends RegistroEstacion {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  registrar<E>(
    gestorId: string,
    crear: CrearEstacion<E>,
  ): Promise<Either<E | GestorNoEncontradoError, Estacion>> {
    return this.dataSource.transaction(async (manager) => {
      /** Bloquea la fila del gestor: otra alta suya espera aquí hasta que termine esta. */
      const gestor = await manager.findOne(GestorFlotaEntity, {
        where: { id: gestorId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!gestor) {
        return left(new GestorNoEncontradoError(gestorId));
      }

      const estacionesActuales = await manager.countBy(EstacionEntity, {
        gestorId,
        estado: Not(EstadoEstacion.BAJA),
      });
      const estacion = crear(GestorFlotaMapper.aDominio(gestor), estacionesActuales);
      if (estacion.isRight()) {
        await manager.insert(EstacionEntity, EstacionMapper.aEntidad(estacion.value));
        await manager.insert(PuntoAnclajeEntity, EstacionMapper.aPuntosAnclaje(estacion.value));
      }
      return estacion;
    });
  }
}
