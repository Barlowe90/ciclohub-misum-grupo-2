import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';

import { Reloj } from '../../../shared/application/ports/reloj.port';

import { ErrorDesanclarBicicleta } from '../../../estaciones/domain/aggregates/estacion';
import { EstacionNoEncontradaError } from '../../../estaciones/domain/errors/estacion.errors';
import { EstacionRepository } from '../../../estaciones/domain/repositories/estacion.repository';

import { ErrorDarDeBajaBicicleta } from '../../domain/aggregates/bicicleta';
import { BicicletaNoEncontradaError } from '../../domain/errors/bicicleta.errors';
import { EstadoBicicleta } from '../../domain/enums/estado-bicicleta';
import { BicicletaRepository } from '../../domain/repositories/bicicleta.repository';

import { BajaBicicletaCommand } from '../commands/baja-bicicleta.command';

export type ErrorBajaBicicleta =
  | ErrorDarDeBajaBicicleta
  | ErrorDesanclarBicicleta
  | BicicletaNoEncontradaError
  | EstacionNoEncontradaError;

export interface BajaBicicletaResultado {
  id: string;
  estado: EstadoBicicleta;
  fechaBaja: Date;
  motivoBaja: string;
}

@Injectable()
export class BajaBicicletaUseCase {
  constructor(
    private readonly bicicletas: BicicletaRepository,
    private readonly estaciones: EstacionRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(
    command: BajaBicicletaCommand,
  ): Promise<Either<ErrorBajaBicicleta, BajaBicicletaResultado>> {
    const bicicleta = await this.bicicletas.buscarPorIdYGestor(
      command.bicicletaId,
      command.gestorId,
    );

    if (!bicicleta) {
      return left(new BicicletaNoEncontradaError());
    }

    const estadoAnterior = bicicleta.estado;
    const estacionId = bicicleta.estacionActualId;

    const estacion =
      estacionId !== undefined
        ? await this.estaciones.buscarPorIdYGestor(estacionId, command.gestorId)
        : null;

    if (estacionId !== undefined && estacion === null) {
      return left(new EstacionNoEncontradaError());
    }

    const ahora = this.reloj.ahora();

    const baja = bicicleta.darDeBaja(command.motivo, ahora);

    if (baja.isLeft()) {
      return left(baja.value);
    }

    if (estacion) {
      const desanclaje = estacion.desanclar(bicicleta.id, ahora);

      if (desanclaje.isLeft()) {
        return left(desanclaje.value);
      }
    }

    const fechaBaja = bicicleta.fechaBaja;
    const motivoBaja = bicicleta.motivoBaja;

    if (fechaBaja === undefined || motivoBaja === undefined) {
      throw new Error('La bicicleta dada de baja no tiene fecha o motivo');
    }

    await this.bicicletas.actualizarBaja(bicicleta, estadoAnterior, estacionId);

    return right({
      id: bicicleta.id,
      estado: bicicleta.estado,
      fechaBaja,
      motivoBaja,
    });
  }
}
