import { BadGatewayException, Injectable } from '@nestjs/common';

type RutaFlota = '/estaciones' | '/bicicletas' | `/bicicletas/${string}/baja`;

export interface RespuestaFlota {
  status: number;
  body: unknown;
}

@Injectable()
export class FlotaClient {
  private readonly baseUrl = process.env.FLOTA_BASE_URL ?? 'http://localhost:3002';

  post(ruta: RutaFlota, body: unknown, authorization?: string): Promise<RespuestaFlota> {
    return this.enviar('POST', ruta, JSON.stringify(body ?? {}), authorization);
  }

  patch(ruta: RutaFlota, body: unknown, authorization?: string): Promise<RespuestaFlota> {
    return this.enviar('PATCH', ruta, JSON.stringify(body ?? {}), authorization);
  }

  private async enviar(
    method: 'POST' | 'PATCH',
    ruta: RutaFlota,
    body: string,
    authorization?: string,
  ): Promise<RespuestaFlota> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (authorization) {
      headers.Authorization = authorization;
    }

    try {
      const respuesta = await fetch(`${this.baseUrl}${ruta}`, {
        method,
        headers,
        body,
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
