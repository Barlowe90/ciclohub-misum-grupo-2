import { BadGatewayException, Injectable } from '@nestjs/common';

type RutaOperaciones = '/alquileres' | `/alquileres/${string}`;

export interface RespuestaOperaciones {
  status: number;
  body: unknown;
}

@Injectable()
export class OperacionesClient {
  private readonly baseUrl = process.env.OPERACIONES_BASE_URL ?? 'http://localhost:3003';

  get(ruta: RutaOperaciones, authorization?: string): Promise<RespuestaOperaciones> {
    return this.enviar('GET', ruta, undefined, authorization);
  }

  post(
    ruta: RutaOperaciones,
    body: unknown,
    authorization?: string,
  ): Promise<RespuestaOperaciones> {
    return this.enviar('POST', ruta, JSON.stringify(body ?? {}), authorization);
  }

  private async enviar(
    method: 'GET' | 'POST',
    ruta: RutaOperaciones,
    body: string | undefined,
    authorization?: string,
  ): Promise<RespuestaOperaciones> {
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
      throw new BadGatewayException('No se pudo comunicar con el microservicio de operaciones');
    }
  }
}
