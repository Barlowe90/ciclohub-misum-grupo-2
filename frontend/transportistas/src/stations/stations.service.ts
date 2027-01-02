import { Injectable } from '@nestjs/common';
import { CicloHubService } from '../ciclohub/ciclohub.service';
import { DataService } from '../data/data.service';
import { Either, left, right } from '../common/either';
import { StationsError } from './stations.errors';
import { StationDetail, StationsList, StationWithSubscription } from './stations.types';
import { Inscripcion } from '../data/models';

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

  async detail(
    transportistaId: string,
    stationId: string,
  ): Promise<Either<StationsError, StationDetail>> {
    const [inscripciones, estacion, bicycles, transito] = await Promise.all([
      this.data.inscripciones(transportistaId),
      this.cicloHub.getStation(stationId),
      this.cicloHub.getStationBicycles(stationId),
      this.data.bicisEnTransito(transportistaId),
    ]);
    if (inscripciones.isLeft()) {
      return left(inscripciones.value);
    }
    if (estacion.isLeft()) {
      return left(estacion.value);
    }
    if (bicycles.isLeft()) {
      return left(bicycles.value);
    }
    if (transito.isLeft()) {
      return left(transito.value);
    }

    const enTransito = await this.cicloHub.getBicycles(
      transito.value.map((item) => item.bicycleId),
    );
    if (enTransito.isLeft()) {
      return left(enTransito.value);
    }

    const station = {
      ...estacion.value,
      subscribed: inscripciones.value.some((item) => item.stationId === stationId),
    };

    return right({
      station,
      bicycles: bicycles.value,
      enTransito: enTransito.value,
      motivoNoRecoger: motivoNoRecoger(station),
      motivoNoDepositar: motivoNoDepositar(station, enTransito.value.length),
    });
  }

  async subscribe(
    transportistaId: string,
    stationId: string,
  ): Promise<Either<StationsError, Inscripcion>> {
    const result = await this.list(transportistaId);

    if (result.isLeft()) {
      return left(result.value);
    }

    const station = result.value.stations.find((item) => item.id === stationId);

    if (!station) {
      return left({ tipo: 'ESTACION_NO_ENCONTRADA', mensaje: 'La estación no existe.' });
    }

    if (station.subscribed) {
      return left({ tipo: 'YA_INSCRITO', mensaje: `Ya estás inscrito en ${station.nombre}.` });
    }

    return this.data.crearInscripcion({
      transportistaId,
      stationId,
      createdAt: new Date().toISOString(),
    });
  }

  async unsubscribe(
    transportistaId: string,
    stationId: string,
  ): Promise<Either<StationsError, unknown>> {
    const inscripciones = await this.data.inscripciones(transportistaId);

    if (inscripciones.isLeft()) {
      return left(inscripciones.value);
    }

    const inscripcion = inscripciones.value.find((item) => item.stationId === stationId);

    if (!inscripcion) {
      return left({ tipo: 'NO_INSCRITO', mensaje: 'No estás inscrito en esta estación.' });
    }

    return this.data.borrarInscripcion(inscripcion.id);
  }
}

function motivoNoRecoger(station: StationWithSubscription): string | null {
  if (!station.subscribed) {
    return 'No estás inscrito en esta estación.';
  }
  if (!station.operativa) {
    return 'La estación no está operativa.';
  }
  if (station.bicisDisponibles === 0) {
    return 'No hay bicicletas disponibles.';
  }
  return null;
}

function motivoNoDepositar(station: StationWithSubscription, enTransito: number): string | null {
  if (!station.subscribed) {
    return 'No estás inscrito en esta estación.';
  }
  if (!station.operativa) {
    return 'La estación no está operativa.';
  }
  if (station.huecosLibres === 0) {
    return 'No hay huecos libres.';
  }
  if (enTransito === 0) {
    return 'No tienes bicicletas en tránsito.';
  }
  return null;
}
