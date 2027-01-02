import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { config } from '../config';
import { Either, left, right } from '../common/either';
import { CicloHubError } from './ciclohub.errors';
import { toStation } from './ciclohub.mapper';
import { Bicycle, Station } from './ciclohub.types';

const BICICLETAS_FALLIDA: CicloHubError = {
  tipo: 'CONSULTA_BICICLETAS_FALLIDA',
  mensaje: 'No se han podido consultar las bicicletas.',
};

@Injectable()
export class CicloHubService {
  private readonly http: AxiosInstance = axios.create({
    baseURL: config.cicloHubUrl,
    timeout: 4000,
    headers: config.cicloHubToken ? { Authorization: `Bearer ${config.cicloHubToken}` } : {},
  });

  async getStations(): Promise<Either<CicloHubError, Station[]>> {
    try {
      const { data } = await this.http.get<unknown>('/stations');

      if (!Array.isArray(data)) {
        return left({
          tipo: 'RESPUESTA_CICLOHUB_INVALIDA',
          mensaje: 'La respuesta de estaciones no es válida.',
        });
      }

      const stations: Station[] = [];

      for (const raw of data) {
        const result = toStation(raw);

        if (result.isLeft()) {
          return left(result.value);
        }

        stations.push(result.value);
      }

      return right(stations);
    } catch (error: unknown) {
      return left(
        this.errorDeConsulta(error, {
          tipo: 'CONSULTA_ESTACIONES_FALLIDA',
          mensaje: 'No se han podido consultar las estaciones.',
        }),
      );
    }
  }

  async getStation(id: string): Promise<Either<CicloHubError, Station>> {
    try {
      const { data } = await this.http.get<unknown>(`/stations/${encodeURIComponent(id)}`);
      return toStation(data);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return left({ tipo: 'ESTACION_NO_ENCONTRADA', mensaje: 'La estación no existe.' });
      }
      return left(
        this.errorDeConsulta(error, {
          tipo: 'CONSULTA_ESTACIONES_FALLIDA',
          mensaje: 'No se ha podido consultar la estación.',
        }),
      );
    }
  }

  async getStationBicycles(stationId: string): Promise<Either<CicloHubError, Bicycle[]>> {
    try {
      const { data } = await this.http.get<Bicycle[]>(
        `/stations/${encodeURIComponent(stationId)}/bicycles`,
      );
      return right(data);
    } catch (error: unknown) {
      return left(this.errorDeConsulta(error, BICICLETAS_FALLIDA));
    }
  }

  async getBicycles(ids: string[]): Promise<Either<CicloHubError, Bicycle[]>> {
    try {
      const respuestas = await Promise.all(
        ids.map((id) => this.http.get<Bicycle>(`/bicycles/${id}`)),
      );
      return right(respuestas.map((respuesta) => respuesta.data));
    } catch (error: unknown) {
      return left(this.errorDeConsulta(error, BICICLETAS_FALLIDA));
    }
  }

  async updateBicycle(
    id: string,
    changes: { estado: string; stationId: string | null },
  ): Promise<Either<CicloHubError, Bicycle>> {
    try {
      const { data } = await this.http.patch<Bicycle>(
        `/bicycles/${encodeURIComponent(id)}`,
        changes,
      );
      return right(data);
    } catch (error: unknown) {
      const motivo = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      return left(
        this.errorDeConsulta(error, {
          tipo: 'ACTUALIZACION_BICICLETA_FALLIDA',
          mensaje: motivo
            ? `CicloHub ha rechazado la operación: ${motivo}.`
            : 'CicloHub ha rechazado la operación.',
        }),
      );
    }
  }

  /** Distingue si CicloHub no responde o si responde con un error. */
  private errorDeConsulta(error: unknown, fallo: CicloHubError): CicloHubError {
    if (axios.isAxiosError(error) && !error.response) {
      return { tipo: 'CICLOHUB_NO_DISPONIBLE', mensaje: 'No se puede conectar con CicloHub.' };
    }
    return fallo;
  }
}
