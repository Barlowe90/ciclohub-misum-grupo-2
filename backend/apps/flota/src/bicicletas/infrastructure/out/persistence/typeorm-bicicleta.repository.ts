import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';

import { Bicicleta } from '../../../domain/aggregates/bicicleta';
import { EstadoBicicleta } from '../../../domain/enums/estado-bicicleta';
import { BicicletaRepository } from '../../../domain/repositories/bicicleta.repository';

import { EstadoEstacion } from '../../../../estaciones/domain/enums/estado-estacion';
import { EstacionEntity } from '../../../../estaciones/infrastructure/out/persistence/estacion.entity';
import { PuntoAnclajeEntity } from '../../../../estaciones/infrastructure/out/persistence/punto-anclaje.entity';

import { BicicletaEntity } from './bicicleta.entity';
import { BicicletaMapper } from './bicicleta.mapper';
import { EstanciaBicicletaEntity } from './estancia-bicicleta.entity';

@Injectable()
export class TypeOrmBicicletaRepository extends BicicletaRepository {
  constructor(
    @InjectRepository(BicicletaEntity)
    private readonly repositorio: Repository<BicicletaEntity>,
  ) {
    super();
  }

  async buscarPorIdYGestor(id: string, gestorId: string): Promise<Bicicleta | null> {
    const entidad = await this.repositorio.findOne({
      where: { id, gestorId },
    });

    if (!entidad) {
      return null;
    }

    const estancias = await this.repositorio.manager.find(EstanciaBicicletaEntity, {
      where: { bicicletaId: id },
      order: { fechaInicio: 'ASC' },
    });

    return BicicletaMapper.aDominio(entidad, estancias);
  }

  async guardar(bicicleta: Bicicleta): Promise<void> {
    await this.repositorio.manager.transaction(async (manager) => {
      await manager.insert(BicicletaEntity, BicicletaMapper.aEntidad(bicicleta));

      const estancias = BicicletaMapper.aEstancias(bicicleta);

      if (estancias.length > 0) {
        await manager.insert(EstanciaBicicletaEntity, estancias);
      }
    });
  }

  async actualizarBaja(
    bicicleta: Bicicleta,
    estadoAnterior: EstadoBicicleta,
    estacionId?: string,
  ): Promise<void> {
    const fechaBaja = bicicleta.fechaBaja;
    const motivoBaja = bicicleta.motivoBaja;

    if (
      bicicleta.estado !== EstadoBicicleta.BAJA ||
      fechaBaja === undefined ||
      motivoBaja === undefined
    ) {
      throw new Error('No se puede persistir una baja incompleta');
    }

    await this.repositorio.manager.transaction(async (manager) => {
      if (estacionId !== undefined) {
        const estacion = await manager.findOne(EstacionEntity, {
          where: {
            id: estacionId,
            gestorId: bicicleta.gestorId,
          },
          lock: { mode: 'pessimistic_write' },
        });

        if (!estacion || estacion.estado === EstadoEstacion.BAJA) {
          throw new Error('La estación no permite completar la baja');
        }
      }

      const actualizacion = await manager.update(
        BicicletaEntity,
        {
          id: bicicleta.id,
          gestorId: bicicleta.gestorId,
          estado: estadoAnterior,
        },
        {
          estado: bicicleta.estado,
          fechaBaja,
          motivoBaja,
        },
      );

      if (actualizacion.affected !== 1) {
        throw new Error('La bicicleta ha cambiado durante la operación');
      }

      if (estacionId !== undefined) {
        const ultima = bicicleta.estancias.at(-1);

        if (!ultima || ultima.estacionId !== estacionId) {
          throw new Error('La estancia de la bicicleta no es válida');
        }

        const cierre = await manager.update(
          EstanciaBicicletaEntity,
          {
            bicicletaId: bicicleta.id,
            estacionId,
            fechaInicio: ultima.periodo.inicio,
            fechaFin: IsNull(),
          },
          {
            fechaFin: fechaBaja,
          },
        );

        if (cierre.affected !== 1) {
          throw new Error('No se ha podido cerrar la estancia');
        }

        const desanclaje = await manager.update(
          PuntoAnclajeEntity,
          {
            estacionId,
            bicicletaId: bicicleta.id,
          },
          {
            bicicletaId: null,
          },
        );

        if (desanclaje.affected !== 1) {
          throw new Error('No se ha podido liberar el punto de anclaje');
        }
      } else {
        const estanciasAbiertas = await manager.countBy(EstanciaBicicletaEntity, {
          bicicletaId: bicicleta.id,
          fechaFin: IsNull(),
        });

        const anclajes = await manager.countBy(PuntoAnclajeEntity, {
          bicicletaId: bicicleta.id,
        });

        if (estanciasAbiertas !== 0 || anclajes !== 0) {
          throw new Error('La ubicación de la bicicleta ha cambiado');
        }
      }
    });
  }
}
