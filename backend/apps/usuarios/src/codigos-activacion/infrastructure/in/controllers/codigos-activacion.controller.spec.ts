import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  BadGatewayException,
} from '@nestjs/common';
import { Rol } from '../../../../shared/infrastructure/auth/usuario-autenticado';
import { GenerarCodigoActivacionUseCase } from '../../../application/use-cases/generar-codigo-activacion.use-case';
import {
  GestorNoActivoError,
  GestorNoEncontradoError,
  EnvioCodigoFallidoError,
} from '../../../domain/errors/codigo-activacion.errors';
import { CodigosActivacionController } from './codigos-activacion.controller';
import { EmailInvalidoError } from '../../../../shared/domain/errors/email-invalido.error';
import { left, right } from '@app/shared-kernel';
import { ListarCodigosPendientesUseCase } from '../../../application/use-cases/listar-codigos-pendientes.use-case';

const GESTOR = { sub: 'usuario-1', rol: Rol.GESTOR, gestorId: 'gestor-1' };
const BODY = { email: 'ana@ejemplo.com' };

describe('CodigosActivacionController', () => {
  let ejecutar: jest.Mock;
  let controller: CodigosActivacionController;
  let listar: jest.Mock;

  beforeEach(() => {
    ejecutar = jest.fn().mockResolvedValue(
      right({
        id: 'codigo-1',
        codigo: '7K2M-QX9D-4HRT',
        validoHasta: new Date('2026-12-24T10:00:00Z'),
      }),
    );
    listar = jest.fn().mockResolvedValue(right([]));
    controller = new CodigosActivacionController(
      { ejecutar } as unknown as GenerarCodigoActivacionUseCase,
      { ejecutar: listar } as unknown as ListarCodigosPendientesUseCase,
    );
  });

  it('genera el código para el gestor del token y devuelve la fecha', async () => {
    await expect(controller.generar(GESTOR, BODY)).resolves.toEqual({
      id: 'codigo-1',
      codigo: '7K2M-QX9D-4HRT',
      validoHasta: '2026-12-24T10:00:00.000Z',
    });
    expect(ejecutar).toHaveBeenCalledWith({ gestorId: 'gestor-1', email: 'ana@ejemplo.com' });
  });

  it('rechaza con 403 un token sin gestorId', async () => {
    await expect(controller.generar({ sub: 'usuario-1', rol: Rol.GESTOR }, BODY)).rejects.toThrow(
      ForbiddenException,
    );
    expect(ejecutar).not.toHaveBeenCalled();
  });

  it.each([
    ['un email no válido', 400, new EmailInvalidoError('ana@'), BadRequestException],
    ['un gestor inexistente', 404, new GestorNoEncontradoError('gestor-1'), NotFoundException],
    ['un gestor inactivo', 409, new GestorNoActivoError('gestor-1'), ConflictException],
    ['un fallo en el envío', 502, new EnvioCodigoFallidoError(), BadGatewayException],
  ])('traduce %s a %i', async (_caso, _estado, error, excepcion) => {
    ejecutar.mockResolvedValue(left(error));

    await expect(controller.generar(GESTOR, BODY)).rejects.toThrow(excepcion);
  });

  it('lista los códigos pendientes del gestor del token', async () => {
    const pendiente = { id: 'codigo-1', email: 'ana@ejemplo.com' };
    listar.mockResolvedValue(
      right([{ ...pendiente, validoHasta: new Date('2026-12-24T10:00:00Z') }]),
    );

    await expect(controller.listar(GESTOR)).resolves.toEqual([
      { ...pendiente, validoHasta: '2026-12-24T10:00:00.000Z' },
    ]);
    expect(listar).toHaveBeenCalledWith('gestor-1');
  });

  it('no lista los códigos si el gestor está inactivo', async () => {
    listar.mockResolvedValue(left(new GestorNoActivoError('gestor-1')));

    await expect(controller.listar(GESTOR)).rejects.toThrow(ConflictException);
  });

  it('deja pasar cualquier otro error', async () => {
    ejecutar.mockRejectedValue(new Error('fallo inesperado'));
    await expect(controller.generar(GESTOR, BODY)).rejects.toThrow('fallo inesperado');
  });
});
