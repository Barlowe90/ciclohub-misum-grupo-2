import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

import { ErrorAltaBicicletaNoPermitida } from '../../../gestores/domain/entities/gestor-flota';
import { ErrorAnclarBicicleta } from '../../../estaciones/domain/aggregates/estacion';
import { Reloj } from '../../../shared/application/ports/reloj.port';

import { Bicicleta, ErrorDarDeAltaBicicleta } from '../../domain/aggregates/bicicleta';

import { EstadoBicicleta } from '../../domain/enums/estado-bicicleta';
import { RegistrarBicicletaCommand } from '../commands/registrar-bicicleta.command';

import { ErrorRegistroBicicleta, RegistroBicicleta } from '../ports/registro-bicicleta.port';

type ErrorCrearBicicleta =
  ErrorAltaBicicletaNoPermitida | ErrorDarDeAltaBicicleta | ErrorAnclarBicicleta;

export type ErrorAltaBicicleta = ErrorCrearBicicleta | ErrorRegistroBicicleta;

export interface BicicletaCreada {
  id: string;
  gestorId: string;
  estacionId: string;
  codigo: string;
  modelo: string;
  estado: EstadoBicicleta;
  fechaAlta: Date;
}

@Injectable()
export class RegistrarBicicletaUseCase {
  constructor(
    private readonly registro: RegistroBicicleta,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(
    command: RegistrarBicicletaCommand,
  ): Promise<Either<ErrorAltaBicicleta, BicicletaCreada>> {
    const resultado = await this.registro.registrar<ErrorCrearBicicleta>(
      command.gestorId,
      command.estacionId,
      command.codigo,
      (gestor, estacion, bicicletasActuales) => {
        const permitida = gestor.comprobarAltaBicicleta(bicicletasActuales);

        if (permitida.isLeft()) {
          return left(permitida.value);
        }

        const ahora = this.reloj.ahora();

        const bicicleta = Bicicleta.darDeAlta(
          {
            id: randomUUID(),
            gestorId: gestor.id,
            codigo: command.codigo,
            modelo: command.modelo,
            estacionId: estacion.id,
          },
          ahora,
        );

        if (bicicleta.isLeft()) {
          return left(bicicleta.value);
        }

        const anclaje = estacion.anclar(bicicleta.value.id, ahora);

        if (anclaje.isLeft()) {
          return left(anclaje.value);
        }

        return right(bicicleta.value);
      },
    );

    if (resultado.isLeft()) {
      return left(resultado.value);
    }

    const bicicleta = resultado.value;

    return right({
      id: bicicleta.id,
      gestorId: bicicleta.gestorId,
      estacionId: command.estacionId,
      codigo: bicicleta.codigo,
      modelo: bicicleta.modelo,
      estado: bicicleta.estado,
      fechaAlta: bicicleta.fechaAlta,
    });
  }
}
