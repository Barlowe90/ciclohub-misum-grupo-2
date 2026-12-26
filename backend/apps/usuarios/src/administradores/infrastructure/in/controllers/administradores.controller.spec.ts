import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { IniciarSesionAdministradorUseCase } from '../../../application/use-cases/iniciar-sesion-administrador.use-case';
import { CredencialesInvalidasError } from '../../../../shared/domain/errors/credenciales-invalidas.error';
import { AdministradoresController } from './administradores.controller';

describe('AdministradoresController', () => {
  let ejecutar: jest.Mock;
  let controller: AdministradoresController;

  beforeEach(() => {
    ejecutar = jest.fn().mockResolvedValue({ accessToken: 'token' });
    controller = new AdministradoresController({
      ejecutar,
    } as unknown as IniciarSesionAdministradorUseCase);
  });

  it('devuelve el token del caso de uso', async () => {
    const sesion = await controller.login({ email: 'dev@ciclohub.es', password: 'secreta' });

    expect(sesion).toEqual({ accessToken: 'token' });
  });

  it.each([
    ['falta el email', { password: 'secreta' }],
    ['falta la contraseña', { email: 'dev@ciclohub.es' }],
    ['el email está vacío', { email: '', password: 'secreta' }],
  ])('lanza BadRequestException si %s', async (_caso, body) => {
    await expect(controller.login(body)).rejects.toThrow(BadRequestException);
  });

  it('lanza UnauthorizedException si las credenciales son inválidas', async () => {
    ejecutar.mockRejectedValue(new CredencialesInvalidasError());

    await expect(controller.login({ email: 'dev@ciclohub.es', password: 'mala' })).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
