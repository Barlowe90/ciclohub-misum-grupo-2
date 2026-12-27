import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';
import { config } from '../config';
import { Collection, Transportista, Inscripcion } from './models';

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

  private find<T>(collection: Collection, filter: Filter = {}): Promise<T[]> {
    const where = Object.fromEntries(
      Object.entries(filter).map(([key, value]) => [key, { eq: value }]),
    );
    return this.request(() =>
      this.http.get<T[]>(`/${collection}`, {
        params: Object.keys(where).length ? { _where: JSON.stringify(where) } : {},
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

  inscripciones(transportistaId: string): Promise<Inscripcion[]> {
    return this.find<Inscripcion>('inscripciones', {
      transportistaId,
    });
  }
}
