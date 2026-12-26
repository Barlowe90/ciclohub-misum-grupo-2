import { BadGatewayException, Injectable } from '@nestjs/common';

type RutaUsuarios =
  | '/administradores/login'
  | '/clientes/registro'
  | '/clientes/login'
  | '/gestores'
  | '/gestores/activar';

export interface RespuestaUsuarios {
  status: number;
  body: unknown;
}

@Injectable()
export class UsuariosClient {
  private readonly baseUrl = process.env.USUARIOS_BASE_URL ?? 'http://localhost:3001';

  async post(
    ruta: RutaUsuarios,
    body: unknown,
    authorization?: string,
  ): Promise<RespuestaUsuarios> {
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
      throw new BadGatewayException('No se pudo comunicar con el microservicio de usuarios');
    }
  }
}
