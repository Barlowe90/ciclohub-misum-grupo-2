import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';

import { ErrorDesanclarBicicleta, Estacion } from '../../../estaciones/domain/aggregates/estacion';
import { Reloj } from '../../../shared/application/ports/reloj.port';

import { ErrorDarDeBajaBicicleta } from '../../domain/aggregates/bicicleta';

import { EstadoBicicleta } from '../../domain/enums/estado-bicicleta';

import { BajaBicicletaCommand } from '../commands/baja-bicicleta.command';
import { BicicletaNoEncontradaError } from '../../domain/errors/bicicleta.errors';
import { EstacionNoEncontradaError } from 'apps/flota/src/estaciones/domain/errors/estacion.errors';
import { TransaccionBajaBicicleta } from '../ports/transaccion-baja-bicicleta.port';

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
    private readonly transacion: TransaccionBajaBicicleta,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(
    command: BajaBicicletaCommand,
  ): Promise<Either<ErrorBajaBicicleta, BajaBicicletaResultado>> {
    return this.transacion.ejecutar<Either<ErrorBajaBicicleta, BajaBicicletaResultado>>(
      async (bicicletas, estaciones) => {
        const bicicleta = await bicicletas.buscarPorIdYGestor(command.bicicleta, command.gestorId);

        if (!bicicleta) {
          return left(new BicicletaNoEncontradaError());
        }

        const estacionId = bicicleta.estacionActualId;
        let estacion: Estacion | null = null;

        if (estacionId !== undefined) {
          estacion = await estaciones.buscarPorIdYGestor(estacionId, command.gestorId);

          if (!estacion) {
            return left(new EstacionNoEncontradaError());
          }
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

        await bicicletas.guardar(bicicleta);

        if (estacion) {
          await estaciones.guardar(estacion);
        }

        return right({
          id: bicicleta.id,
          estado: bicicleta.estado,
          fechaBaja,
          motivoBaja,
        });
      },
    );
  }
}
