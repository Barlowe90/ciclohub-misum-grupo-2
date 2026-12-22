import { ConflictException } from '@nestjs/common';
import type { Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

const FORMULARIO = {
  nombre: 'Ana López',
  email: 'ana@ejemplo.com',
  password: 'secreta123',
  passwordConfirm: 'secreta123',
};

describe('AuthController', () => {
  let register: jest.Mock;
  let redirect: jest.Mock;
  let status: jest.Mock;
  let render: jest.Mock;
  let res: Response;
  let controller: AuthController;

  beforeEach(() => {
    register = jest.fn().mockResolvedValue({ id: 't-1' });
    redirect = jest.fn();
    status = jest.fn().mockReturnThis();
    render = jest.fn();
    res = { redirect, status, render } as unknown as Response;
    controller = new AuthController({ register } as unknown as AuthService);
  });

  it('muestra el formulario sin el aviso de cuenta creada', () => {
    expect(controller.showRegister()).toEqual({ title: 'Registro', registered: false });
  });

  it('muestra el aviso de cuenta creada tras el registro', () => {
    expect(controller.showRegister('1')).toEqual({ title: 'Registro', registered: true });
  });

  it('redirige a la confirmación cuando el registro es correcto', async () => {
    await controller.register(FORMULARIO, res);

    expect(register).toHaveBeenCalledWith(FORMULARIO);
    expect(redirect).toHaveBeenCalledWith('/auth/registro?registrado=1');
  });

  it('vuelve al formulario con el error y sin devolver la contraseña', async () => {
    register.mockRejectedValue(new ConflictException('Email repetido'));

    await controller.register(FORMULARIO, res);

    expect(status).toHaveBeenCalledWith(400);
    expect(render).toHaveBeenCalledWith('auth/register', {
      title: 'Registro',
      errors: ['Email repetido'],
      values: { nombre: 'Ana López', email: 'ana@ejemplo.com' },
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it('deja pasar los errores inesperados al filtro global', async () => {
    register.mockRejectedValue(new Error('fallo inesperado'));

    await expect(controller.register(FORMULARIO, res)).rejects.toThrow('fallo inesperado');
  });
});
