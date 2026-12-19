import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RequestAutenticada, Rol } from './usuario-autenticado';

const jwtService = new JwtService({
  secret: 'secreto-de-prueba',
  signOptions: { expiresIn: 3600 },
});
const guard = new JwtAuthGuard(jwtService);

const contextoDe = (request: RequestAutenticada) =>
  ({ switchToHttp: () => ({ getRequest: () => request }) }) as unknown as ExecutionContext;

describe('JwtAuthGuard', () => {
  it('acepta un token válido y deja el usuario en la petición', async () => {
    const token = await jwtService.signAsync({ sub: 'u-1', rol: Rol.GESTOR, gestorId: 'g-1' });
    const request: RequestAutenticada = { headers: { authorization: `Bearer ${token}` } };

    await expect(guard.canActivate(contextoDe(request))).resolves.toBe(true);
    expect(request.usuario?.gestorId).toBe('g-1');
  });

  it('rechaza un token sin caducidad', async () => {
    const token = await new JwtService({ secret: 'secreto-de-prueba' }).signAsync({
      sub: 'u-1',
      rol: Rol.ADMIN,
    });
    const request: RequestAutenticada = { headers: { authorization: `Bearer ${token}` } };

    await expect(guard.canActivate(contextoDe(request))).rejects.toThrow(UnauthorizedException);
  });

  it('rechaza un token con sujeto vacío', async () => {
    const token = await jwtService.signAsync({ sub: ' ', rol: Rol.ADMIN });
    const request: RequestAutenticada = { headers: { authorization: `Bearer ${token}` } };

    await expect(guard.canActivate(contextoDe(request))).rejects.toThrow(UnauthorizedException);
  });

  it('rechaza una petición sin token', async () => {
    const request: RequestAutenticada = { headers: {} };

    await expect(guard.canActivate(contextoDe(request))).rejects.toThrow(UnauthorizedException);
  });

  it('rechaza un token con otro secreto', async () => {
    const otroServicio = new JwtService({
      secret: 'otro-secreto',
      signOptions: { expiresIn: 3600 },
    });
    const token = await otroServicio.signAsync({ sub: 'u-1', rol: Rol.GESTOR });
    const request: RequestAutenticada = { headers: { authorization: `Bearer ${token}` } };

    await expect(guard.canActivate(contextoDe(request))).rejects.toThrow(UnauthorizedException);
  });
});
