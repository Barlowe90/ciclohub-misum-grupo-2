import { BadGatewayException, Injectable } from '@nestjs/common';

type RutaFlota = '/estaciones' | '/bicicletas';

export interface RespuestaFlota {
  status: number;
  body: unknown;
}

@Injectable()
export class FlotaClient {
  private readonly baseUrl = process.env.FLOTA_BASE_URL ?? 'http://localhost:3002';

  async post(ruta: RutaFlota, body: unknown, authorization?: string): Promise<RespuestaFlota> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (authorization) {
      headers.Authorization = authorization;
    }

    try {
      const respuesta = await fetch(`${this.baseUrl}${ruta}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body ?? {}),
        signal: AbortSignal.timeout(5000),
        redirect: 'error',
      });

      const datos: unknown = await respuesta.json();

      return {
        status: respuesta.status,
        body: datos,
      };
    } catch {
      throw new BadGatewayException('No se pudo comunicar con el microservicio de flota');
    }
  }
}
