import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ErrorAltaNoPermitida } from '../../../gestores/domain/entities/gestor-flota';
import { GestorNoEncontradoError } from '../../../gestores/domain/errors/gestor-flota.errors';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { ErrorRegistrarEstacion, Estacion } from '../../domain/aggregates/estacion';
import { EstadoEstacion } from '../../domain/enums/estado-estacion';
import { CoordenadasInvalidasError } from '../../domain/errors/estacion.errors';
import { Coordenadas } from '../../domain/value-objects/coordenadas';
import { RegistrarEstacionCommand } from '../commands/registrar-estacion.command';
import { RegistroEstacion } from '../ports/registro-estacion.port';

export type ErrorAltaEstacion =
  | CoordenadasInvalidasError
  | GestorNoEncontradoError
  | ErrorAltaNoPermitida
  | ErrorRegistrarEstacion;

/** Respuesta del caso de uso. */
export interface EstacionCreada {
  id: string;
  gestorId: string;
  direccion: string;
  lat: number;
  lon: number;
  capacidad: number;
  estado: EstadoEstacion;
}

@Injectable()
export class RegistrarEstacionUseCase {
  constructor(
    private readonly registro: RegistroEstacion,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(
    command: RegistrarEstacionCommand,
  ): Promise<Either<ErrorAltaEstacion, EstacionCreada>> {
    const ubicacion = Coordenadas.crear(command.lat, command.lon);
    if (ubicacion.isLeft()) {
      return left(ubicacion.value);
    }

    const resultado = await this.registro.registrar<ErrorAltaNoPermitida | ErrorRegistrarEstacion>(
      command.gestorId,
      (gestor, estacionesActuales) => {
        const permitida = gestor.comprobarAltaEstacion(command.capacidad, estacionesActuales);
        if (permitida.isLeft()) {
          return left(permitida.value);
        }
        return Estacion.registrar(
          {
            id: randomUUID(),
            gestorId: gestor.id,
            ubicacion: ubicacion.value,
            direccion: command.direccion,
            capacidad: command.capacidad,
          },
          randomUUID,
          this.reloj.ahora(),
        );
      },
    );
    if (resultado.isLeft()) {
      return left(resultado.value);
    }

    const estacion = resultado.value;
    return right({
      id: estacion.id,
      gestorId: estacion.gestorId,
      direccion: estacion.direccion,
      lat: estacion.ubicacion.lat,
      lon: estacion.ubicacion.lon,
      capacidad: estacion.capacidad,
      estado: estacion.estado,
    });
  }
}
