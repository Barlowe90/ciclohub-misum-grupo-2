import { Injectable, Logger } from '@nestjs/common';
import { CicloHubService } from '../ciclohub/ciclohub.service';
import { Bicycle, BICYCLE_STATES } from '../ciclohub/ciclohub.types';
import { Either, left, right } from '../common/either';
import { DataService } from '../data/data.service';
import { BiciEnTransito } from '../data/models';
import { TransfersError } from './transfers.errors';

@Injectable()
export class TransfersService {
  private readonly logger = new Logger(TransfersService.name);

  constructor(
    private readonly cicloHub: CicloHubService,
    private readonly data: DataService,
  ) {}

  /** Retira una bicicleta de la estación: pasa a EN_TRANSITO en CicloHub y a la lista propia. */
  async collect(
    transportistaId: string,
    stationId: string,
    bicycleId: string,
  ): Promise<Either<TransfersError, BiciEnTransito>> {
    const permitida = await this.comprobarRecogida(transportistaId, stationId, bicycleId);

    if (permitida.isLeft()) {
      return left(permitida.value);
    }

    const actualizada = await this.cicloHub.updateBicycle(bicycleId, {
      estado: BICYCLE_STATES.inTransit,
      stationId: null,
    });

    if (actualizada.isLeft()) {
      return left(actualizada.value);
    }

    const guardada = await this.data.crearBiciEnTransito({ transportistaId, bicycleId });

    if (guardada.isLeft()) {
      await this.devolverAEstacion(bicycleId, stationId);
    }

    return guardada;
  }

  private async comprobarRecogida(
    transportistaId: string,
    stationId: string,
    bicycleId: string,
  ): Promise<Either<TransfersError, Bicycle>> {
    const inscripciones = await this.data.inscripciones(transportistaId);

    if (inscripciones.isLeft()) {
      return left(inscripciones.value);
    }

    if (!inscripciones.value.some((item) => item.stationId === stationId)) {
      return left({
        tipo: 'ESTACION_SIN_INSCRIPCION',
        mensaje: 'Solo puedes recoger bicicletas en estaciones en las que estás inscrito.',
      });
    }

    const estacion = await this.cicloHub.getStation(stationId);

    if (estacion.isLeft()) {
      return left(estacion.value);
    }

    if (!estacion.value.operativa) {
      return left({ tipo: 'ESTACION_NO_OPERATIVA', mensaje: 'La estación no está operativa.' });
    }

    const bicycles = await this.cicloHub.getStationBicycles(stationId);

    if (bicycles.isLeft()) {
      return left(bicycles.value);
    }

    const bicycle = bicycles.value.find((item) => item.id === bicycleId);

    if (!bicycle) {
      return left({
        tipo: 'BICICLETA_NO_ENCONTRADA',
        mensaje: 'La bicicleta no está en esta estación.',
      });
    }

    if (bicycle.estado !== BICYCLE_STATES.available) {
      return left({
        tipo: 'BICICLETA_NO_DISPONIBLE',
        mensaje: `La bicicleta no está disponible (estado ${bicycle.estado}).`,
      });
    }

    return right(bicycle);
  }

  /** Compensación: si no se pudo guardar en la lista, la bicicleta vuelve a su estación. */
  private async devolverAEstacion(bicycleId: string, stationId: string): Promise<void> {
    const devuelta = await this.cicloHub.updateBicycle(bicycleId, {
      estado: BICYCLE_STATES.available,
      stationId,
    });

    if (devuelta.isLeft()) {
      this.logger.error(
        `La bicicleta ${bicycleId} no ha podido volver a la estación ${stationId}: ${devuelta.value.mensaje}`,
      );
    }
  }
}
