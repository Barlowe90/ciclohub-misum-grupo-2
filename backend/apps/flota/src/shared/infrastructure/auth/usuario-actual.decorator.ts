import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestAutenticada, UsuarioAutenticado } from './usuario-autenticado';

/** Inyecta en el controlador el usuario que dejó `JwtAuthGuard` en la petición. */
export const UsuarioActual = createParamDecorator(
  (_dato: unknown, context: ExecutionContext): UsuarioAutenticado | undefined =>
    context.switchToHttp().getRequest<RequestAutenticada>().usuario,
);
