import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { Rol, UsuarioAutenticado } from './usuario-autenticado';

const guardQuePide = (roles?: Rol[]) =>
  new RolesGuard({ getAllAndOverride: () => roles } as unknown as Reflector);

const contextoDe = (usuario: UsuarioAutenticado) =>
  ({
    switchToHttp: () => ({ getRequest: () => ({ headers: {}, usuario }) }),
    getHandler: () => undefined,
    getClass: () => undefined,
  }) as unknown as ExecutionContext;

const gestor: UsuarioAutenticado = { sub: 'u-1', rol: Rol.GESTOR, gestorId: 'g-1' };
const admin: UsuarioAutenticado = { sub: 'a-1', rol: Rol.ADMIN };

describe('RolesGuard', () => {
  it('deja pasar a cualquiera si la ruta no pide roles', () => {
    expect(guardQuePide().canActivate(contextoDe(admin))).toBe(true);
  });

  it('deja pasar a un gestor en una ruta de gestores', () => {
    expect(guardQuePide([Rol.GESTOR]).canActivate(contextoDe(gestor))).toBe(true);
  });

  it('rechaza a un administrador en una ruta de gestores', () => {
    expect(() => guardQuePide([Rol.GESTOR]).canActivate(contextoDe(admin))).toThrow(
      ForbiddenException,
    );
  });
});
