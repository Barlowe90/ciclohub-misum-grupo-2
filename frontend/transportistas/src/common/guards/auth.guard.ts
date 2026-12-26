import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { wantsJson } from '../utils/request';

/** Protege las rutas privadas: exige una sesión de transportista activa. */
@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    if (request.session?.transportistaId) {
      return true;
    }
    if (wantsJson(request)) {
      throw new UnauthorizedException('Tu sesión ha caducado. Vuelve a entrar.');
    }
    http.getResponse<Response>().redirect('/auth/login');
    return false;
  }
}
