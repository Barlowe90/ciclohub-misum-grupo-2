import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Rol } from '../../../../shared/infrastructure/auth/usuario-autenticado';
import { GenerarCodigoActivacionUseCase } from '../../../application/use-cases/generar-codigo-activacion.use-case';
import {
  GestorNoActivoError,
  GestorNoEncontradoError,
} from '../../../domain/errors/codigo-activacion.errors';
import { CodigosActivacionController } from './codigos-activacion.controller';
import { EmailInvalidoError } from '../../../../shared/domain/errors/email-invalido.error';

const GESTOR = { sub: 'usuario-1', rol: Rol.GESTOR, gestorId: 'gestor-1' };
const BODY = { email: 'ana@ejemplo.com' };

describe('CodigosActivacionController', () => {
  let ejecutar: jest.Mock;
  let controller: CodigosActivacionController;

  beforeEach(() => {
    ejecutar = jest.fn().mockResolvedValue({
      id: 'codigo-1',
      codigo: '7K2M-QX9D-4HRT',
      validoHasta: new Date('2026-12-24T10:00:00Z'),
    });
    controller = new CodigosActivacionController({
      ejecutar,
    } as unknown as GenerarCodigoActivacionUseCase);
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

  it('traduce un gestor inactivo a 409', async () => {
    ejecutar.mockRejectedValue(new GestorNoActivoError('gestor-1'));
    await expect(controller.generar(GESTOR, BODY)).rejects.toThrow(ConflictException);
  });

  it('traduce un gestor inexistente a 404', async () => {
    ejecutar.mockRejectedValue(new GestorNoEncontradoError('gestor-1'));
    await expect(controller.generar(GESTOR, BODY)).rejects.toThrow(NotFoundException);
  });

  it('deja pasar cualquier otro error', async () => {
    ejecutar.mockRejectedValue(new Error('fallo inesperado'));
    await expect(controller.generar(GESTOR, BODY)).rejects.toThrow('fallo inesperado');
  });

  it('traduce un email no válido a 400', async () => {
    ejecutar.mockRejectedValue(new EmailInvalidoError('ana@'));
    await expect(controller.generar(GESTOR, BODY)).rejects.toThrow(BadRequestException);
  });
});
