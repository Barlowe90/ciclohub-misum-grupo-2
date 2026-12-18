import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ROL_ADMINISTRADOR } from '../../../application/ports/token-emisor.port';

@Injectable()
export class AdministradorGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
    }>();

    const authorization = request.headers.authorization;
    const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];

    if (!token) {
      throw new UnauthorizedException('Token de acceso obligatorio');
    }

    let payload: Record<string, unknown>;

    try {
      payload = await this.jwtService.verifyAsync<Record<string, unknown>>(token, {
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException('Token inválido o caducado');
    }

    if (
      typeof payload.sub !== 'string' ||
      payload.sub.trim() === '' ||
      typeof payload.exp !== 'number'
    ) {
      throw new UnauthorizedException('Token inválido');
    }

    if (payload.rol !== ROL_ADMINISTRADOR) {
      throw new ForbiddenException('Se requieren permisos de administrador');
    }

    return true;
  }
}
