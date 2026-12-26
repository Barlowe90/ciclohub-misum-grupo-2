import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request, Response } from 'express';

/** Rutas solo para invitados (login/registro): si ya hay sesión, al panel. */
@Injectable()
export class GuestGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const http = context.switchToHttp();
    if (!http.getRequest<Request>().session?.transportistaId) {
      return true;
    }
    http.getResponse<Response>().redirect('/panel');
    return false;
  }
}
