import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { esUsuarioAutenticado, RequestAutenticada } from './usuario-autenticado';

/** Exige un token `Authorization: Bearer <jwt>` válido y deja su contenido en `request.usuario`. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestAutenticada>();
    const token = extraerToken(request.headers.authorization);
    if (!token) {
      throw new UnauthorizedException('Falta el token de acceso');
    }

    let payload: unknown;
    try {
      payload = await this.jwtService.verifyAsync<object>(token, { algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedException('Token de acceso no válido');
    }
    if (!esUsuarioAutenticado(payload) || !payload.sub.trim()) {
      throw new UnauthorizedException('Token de acceso no válido');
    }

    if (!('exp' in payload) || typeof payload.exp !== 'number') {
      throw new UnauthorizedException('Token de acceso no válido');
    }
    request.usuario = payload;
    return true;
  }
}

const extraerToken = (cabecera: string | string[] | undefined): string | undefined => {
  if (typeof cabecera !== 'string') {
    return undefined;
  }
  return cabecera.match(/^Bearer\s+(\S+)$/i)?.[1];
};
