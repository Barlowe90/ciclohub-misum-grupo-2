import { left, right } from '@app/shared-kernel';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import {
  CapacidadNoPermitidaError,
  GestorNoActivoError,
  GestorNoEncontradoError,
  LimiteEstacionesSuperadoError,
} from '../../../../gestores/domain/errors/gestor-flota.errors';
import { Rol } from '../../../../shared/infrastructure/auth/usuario-autenticado';
import { RegistrarEstacionUseCase } from '../../../application/use-cases/registrar-estacion.use-case';
import {
  CapacidadInvalidaError,
  CoordenadasInvalidasError,
} from '../../../domain/errors/estacion.errors';
import { EstacionesController } from './estaciones.controller';

const GESTOR_ID = '550e8400-e29b-41d4-a716-446655440000';
const GESTOR = { sub: 'usuario-1', rol: Rol.GESTOR, gestorId: GESTOR_ID };
const BODY = { direccion: 'Gran Vía 1, Murcia', lat: 37.9834, lon: -1.1299, capacidad: 10 };
const CREADA = { ...BODY, id: 'estacion-1', gestorId: GESTOR_ID, estado: 'OPERATIVA' };

describe('EstacionesController', () => {
  let ejecutar: jest.Mock;
  let controller: EstacionesController;

  beforeEach(() => {
    ejecutar = jest.fn().mockResolvedValue(right(CREADA));
    controller = new EstacionesController({ ejecutar } as unknown as RegistrarEstacionUseCase);
  });

  it('registra la estación para el gestor del token y la devuelve', async () => {
    await expect(controller.registrar(GESTOR, BODY)).resolves.toEqual(CREADA);
    expect(ejecutar).toHaveBeenCalledWith({ ...BODY, gestorId: GESTOR_ID });
  });

  it.each([
    ['sin usuario', undefined],
    ['sin gestorId', { sub: 'usuario-1', rol: Rol.GESTOR }],
    ['con un gestorId que no es un UUID', { ...GESTOR, gestorId: 'gestor-1' }],
  ])('rechaza con 403 una petición %s', async (_caso, usuario) => {
    await expect(controller.registrar(usuario, BODY)).rejects.toThrow(ForbiddenException);
    expect(ejecutar).not.toHaveBeenCalled();
  });

  it.each([
    ['unas coordenadas no válidas', 400, new CoordenadasInvalidasError(), BadRequestException],
    ['una capacidad no válida', 400, new CapacidadInvalidaError(), BadRequestException],
    ['una capacidad fuera del plan', 400, new CapacidadNoPermitidaError(10), BadRequestException],
    ['un gestor inexistente', 404, new GestorNoEncontradoError(GESTOR_ID), NotFoundException],
    ['un gestor inactivo', 409, new GestorNoActivoError(GESTOR_ID), ConflictException],
    ['el límite de estaciones', 409, new LimiteEstacionesSuperadoError(10), ConflictException],
  ])('traduce %s a %i', async (_caso, _estado, error, excepcion) => {
    ejecutar.mockResolvedValue(left(error));

    await expect(controller.registrar(GESTOR, BODY)).rejects.toThrow(excepcion);
  });

  it('deja pasar cualquier otro error', async () => {
    ejecutar.mockRejectedValue(new Error('fallo inesperado'));

    await expect(controller.registrar(GESTOR, BODY)).rejects.toThrow('fallo inesperado');
  });
});
