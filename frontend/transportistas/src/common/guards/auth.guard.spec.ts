import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from './auth.guard';

describe('AuthGuard', () => {
  const guard = new AuthGuard();

  function crearContexto(session?: { transportistaId?: string }, accept = 'text/html') {
    const redirect = jest.fn();

    const context = {
      switchToHttp: () => ({
        getRequest: () => ({
          session,
          headers: { accept },
          xhr: false,
        }),
        getResponse: () => ({
          redirect,
        }),
      }),
    } as unknown as ExecutionContext;

    return { context, redirect };
  }

  it('permite el acceso si existe una sesión autenticada', () => {
    const { context, redirect } = crearContexto({
      transportistaId: 't-1',
    });

    expect(guard.canActivate(context)).toBe(true);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('impide el acceso si no existe una sesión', () => {
    const { context, redirect } = crearContexto();

    expect(guard.canActivate(context)).toBe(false);

    expect(redirect).toHaveBeenCalledWith('/auth/login');
  });

  it('impide el acceso si la sesión no identifica al transportista', () => {
    const { context, redirect } = crearContexto({});

    expect(guard.canActivate(context)).toBe(false);

    expect(redirect).toHaveBeenCalledWith('/auth/login');
  });

  it('devuelve un error de autenticación para peticiones JSON sin sesión', () => {
    const { context, redirect } = crearContexto(undefined, 'application/json');

    expect(() => guard.canActivate(context)).toThrow(UnauthorizedException);

    expect(redirect).not.toHaveBeenCalled();
  });
});
