import { Injectable } from '@nestjs/common';
import { CicloHubService } from '../ciclohub/ciclohub.service';
import { DataService } from '../data/data.service';
import { Either, left, right } from '../common/either';
import { StationsError } from './stations.errors';
import { StationsList } from './stations.types';

@Injectable()
export class StationsService {
  constructor(
    private readonly cicloHub: CicloHubService,
    private readonly data: DataService,
  ) {}

  async list(transportistaId: string): Promise<Either<StationsError, StationsList>> {
    const inscripciones = await this.data.inscripciones(transportistaId);

    if (inscripciones.isLeft()) {
      return left(inscripciones.value);
    }

    const estaciones = await this.cicloHub.getStations();

    if (estaciones.isLeft()) {
      return left(estaciones.value);
    }

    const subscribed = new Set(inscripciones.value.map((item) => item.stationId));

    const stations = estaciones.value
      .map((station) => ({
        ...station,
        subscribed: subscribed.has(station.id),
      }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

    return right({
      stations,
      subscribedCount: stations.filter((station) => station.subscribed).length,
    });
  }
}
