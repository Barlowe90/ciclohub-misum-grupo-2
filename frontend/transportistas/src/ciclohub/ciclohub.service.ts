import { Injectable } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { config } from '../config';
import { Either, left, right } from '../common/either';
import { CicloHubError } from './ciclohub.errors';
import { toStation } from './ciclohub.mapper';
import { Station } from './ciclohub.types';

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
      if (axios.isAxiosError(error) && !error.response) {
        return left({
          tipo: 'CICLOHUB_NO_DISPONIBLE',
          mensaje: 'No se puede conectar con CicloHub.',
        });
      }

      return left({
        tipo: 'CONSULTA_ESTACIONES_FALLIDA',
        mensaje: 'No se han podido consultar las estaciones.',
      });
    }
  }
}
