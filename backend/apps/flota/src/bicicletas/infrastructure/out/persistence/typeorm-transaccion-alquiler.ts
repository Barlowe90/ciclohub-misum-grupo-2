import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, IsNull } from 'typeorm';
import { Estacion } from '../../../../estaciones/domain/aggregates/estacion';
import { EstacionEntity } from '../../../../estaciones/infrastructure/out/persistence/estacion.entity';
import { EstacionMapper } from '../../../../estaciones/infrastructure/out/persistence/estacion.mapper';
import { PuntoAnclajeEntity } from '../../../../estaciones/infrastructure/out/persistence/punto-anclaje.entity';
import {
  Alquilar,
  TransaccionAlquiler,
} from '../../../application/ports/transaccion-alquiler.port';
import { Bicicleta } from '../../../domain/aggregates/bicicleta';
import {
  BicicletaNoDisponibleError,
  BicicletaNoEncontradaError,
} from '../../../domain/errors/bicicleta.errors';
import { BicicletaEntity } from './bicicleta.entity';
import { BicicletaMapper } from './bicicleta.mapper';
import { EstanciaBicicletaEntity } from './estancia-bicicleta.entity';

@Injectable()
export class TypeOrmTransaccionAlquiler extends TransaccionAlquiler {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  ejecutar(
    bicicletaId: string,
    gestorId: string,
    alquilar: Alquilar,
  ): Promise<Either<BicicletaNoEncontradaError | BicicletaNoDisponibleError, Bicicleta>> {
    return this.dataSource.transaction(async (manager) => {
      const fila = await manager.findOne(BicicletaEntity, {
        where: { id: bicicletaId, gestorId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!fila) {
        return left(new BicicletaNoEncontradaError());
      }

      const estancias = await manager.find(EstanciaBicicletaEntity, {
        where: { bicicletaId },
        order: { fechaInicio: 'ASC' },
      });
      const bicicleta = BicicletaMapper.aDominio(fila, estancias);
      const estacion = await this.buscarEstacion(manager, bicicleta.estacionActualId);

      const resultado = alquilar(bicicleta, estacion);
      if (resultado.isLeft()) {
        return left(resultado.value);
      }

      await this.guardar(manager, bicicleta, estacion);
      return right(bicicleta);
    });
  }

  private async buscarEstacion(
    manager: EntityManager,
    estacionId?: string,
  ): Promise<Estacion | undefined> {
    if (!estacionId) {
      return undefined;
    }
    const fila = await manager.findOneOrFail(EstacionEntity, {
      where: { id: estacionId },
      lock: { mode: 'pessimistic_write' },
    });
    const puntos = await manager.findBy(PuntoAnclajeEntity, { estacionId });
    return EstacionMapper.aDominio(fila, puntos);
  }

  private async guardar(
    manager: EntityManager,
    bicicleta: Bicicleta,
    estacion?: Estacion,
  ): Promise<void> {
    await manager.save(BicicletaEntity, BicicletaMapper.aEntidad(bicicleta));
    await manager.update(
      EstanciaBicicletaEntity,
      { bicicletaId: bicicleta.id, fechaFin: IsNull() },
      { fechaFin: bicicleta.estancias.at(-1)?.periodo.fin },
    );
    if (estacion) {
      await manager.save(PuntoAnclajeEntity, EstacionMapper.aPuntosAnclaje(estacion));
    }
  }
}
