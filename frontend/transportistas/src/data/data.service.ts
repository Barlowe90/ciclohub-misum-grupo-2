import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { config } from '../config';
import { BiciEnTransito, Collection, Transportista, Inscripcion } from './models';
import { Either, left, right } from '../common/either';
import { DataError } from './data.errors';

type Filter = Record<string, string>;

/**
 * Acceso a los datos propios de la aplicación almacenados en json-server.
 *
 * Los filtros se envían con `_where` (JSON) en lugar de `?campo=valor` porque
 * json-server 1.x convierte los valores de la query string a número
 * ("1" -> 1) y la comparación estricta fallaría con los ids guardados como texto.
 */
@Injectable()
export class DataService {
  private readonly http: AxiosInstance = axios.create({
    baseURL: config.jsonServerUrl,
    timeout: 4000,
  });

  /** Lanza una excepción si falla. Solo para registro y login, que aún no usan Either. */
  private async request<T>(fn: () => Promise<{ data: T }>): Promise<T> {
    try {
      const { data } = await fn();
      return data;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response) {
        throw error;
      }
      throw new ServiceUnavailableException(
        'No se puede conectar con el servidor de datos (json-server). Ejecuta `npm run db`.',
      );
    }
  }

  private buildParams(filter: Filter = {}): { _where?: string } {
    const where = Object.fromEntries(
      Object.entries(filter).map(([key, value]) => [key, { eq: value }]),
    );

    return Object.keys(where).length ? { _where: JSON.stringify(where) } : {};
  }

  private find<T>(collection: Collection, filter: Filter = {}): Promise<T[]> {
    return this.request(() =>
      this.http.get<T[]>(`/${collection}`, {
        params: this.buildParams(filter),
      }),
    );
  }

  private create<T>(collection: Collection, body: Omit<T, 'id'>): Promise<T> {
    return this.request(() => this.http.post<T>(`/${collection}`, body));
  }

  // --- Transportistas -------------------------------------------------------
  async findTransportistaByEmail(email: string): Promise<Transportista | null> {
    const [found] = await this.find<Transportista>('transportistas', { email });
    return found ?? null;
  }

  createTransportista(data: Omit<Transportista, 'id'>): Promise<Transportista> {
    return this.create<Transportista>('transportistas', data);
  }

  // --- Inscripciones --------------------------------------------------------

  /** Devuelve los datos, o `fallo` si json-server responde con un error. */
  private async intentar<T>(
    fn: () => Promise<{ data: T }>,
    fallo: DataError,
  ): Promise<Either<DataError, T>> {
    try {
      const { data } = await fn();
      return right(data);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && !error.response) {
        return left({
          tipo: 'SERVIDOR_DATOS_NO_DISPONIBLE',
          mensaje: 'No se puede conectar con el servidor de datos.',
        });
      }
      return left(fallo);
    }
  }

  inscripciones(transportistaId: string): Promise<Either<DataError, Inscripcion[]>> {
    return this.intentar(
      () =>
        this.http.get<Inscripcion[]>('/inscripciones', {
          params: this.buildParams({ transportistaId }),
        }),
      {
        tipo: 'CONSULTA_INSCRIPCIONES_FALLIDA',
        mensaje: 'No se han podido consultar las inscripciones.',
      },
    );
  }

  crearInscripcion(data: Omit<Inscripcion, 'id'>): Promise<Either<DataError, Inscripcion>> {
    return this.intentar(() => this.http.post<Inscripcion>('/inscripciones', data), {
      tipo: 'GUARDADO_INSCRIPCION_FALLIDO',
      mensaje: 'No se ha podido guardar la inscripción.',
    });
  }

  borrarInscripcion(id: string): Promise<Either<DataError, unknown>> {
    return this.intentar(() => this.http.delete<unknown>(`/inscripciones/${id}`), {
      tipo: 'BORRADO_INSCRIPCION_FALLIDO',
      mensaje: 'No se ha podido guardar la desinscripción.',
    });
  }

  // --- Bicicletas en tránsito -----------------------------------------------

  bicisEnTransito(transportistaId: string): Promise<Either<DataError, BiciEnTransito[]>> {
    return this.intentar(
      () =>
        this.http.get<BiciEnTransito[]>('/bicisEnTransito', {
          params: this.buildParams({ transportistaId }),
        }),
      {
        tipo: 'CONSULTA_TRANSITO_FALLIDA',
        mensaje: 'No se han podido consultar tus bicicletas en tránsito.',
      },
    );
  }

  crearBiciEnTransito(
    data: Omit<BiciEnTransito, 'id'>,
  ): Promise<Either<DataError, BiciEnTransito>> {
    return this.intentar(() => this.http.post<BiciEnTransito>('/bicisEnTransito', data), {
      tipo: 'GUARDADO_TRANSITO_FALLIDO',
      mensaje: 'No se ha podido guardar la bicicleta en tu lista.',
    });
  }
}
