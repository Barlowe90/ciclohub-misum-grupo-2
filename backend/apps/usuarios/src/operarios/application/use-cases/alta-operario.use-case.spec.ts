import { left, right } from '@app/shared-kernel';
import { Gestor } from '../../../gestores/domain/aggregates/gestor';
import { PlanSuscripcion } from '../../../gestores/domain/enums/plan-suscripcion';
import { TipoGestor } from '../../../gestores/domain/enums/tipo-gestor';
import { GestorNoEncontradoError } from '../../../gestores/domain/errors/gestor.errors';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { PoliticaUso } from '../../../gestores/domain/value-objects/politica-uso';
import { PasswordHasher } from '../../../shared/application/ports/password-hasher.port';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import {
  GestorNoActivoError,
  OperarioYaRegistradoError,
} from '../../domain/errors/operario.errors';
import { OperarioRepository } from '../../domain/repositories/operario.repository';
import { AltaOperarioUseCase } from './alta-operario.use-case';

describe('AltaOperarioUseCase', () => {
  const ahora = new Date('2026-12-30T10:00:00Z');
  const solicitud = {
    gestorId: '550e8400-e29b-41d4-a716-446655440000',
    nombre: 'Luis Pérez Gil',
    email: 'luis@example.com',
    password: 'contrasena-inicial',
  };
  const hash = 'hash-de-prueba';

  const crearGestor = (activo = true) => {
    const gestor = Gestor.registrar({
      id: solicitud.gestorId,
      nombre: 'Ayuntamiento de Murcia',
      cif: 'P3003000A',
      tipo: TipoGestor.AYUNTAMIENTO,
      politicaUso: PoliticaUso.crear({
        limiteDiarioMin: 60,
        limiteSemanalMin: 180,
        maxReservaMin: 30,
      }),
    });

    if (activo) {
      expect(gestor.activar(PlanSuscripcion.BASICO, 'suscripcion-1', ahora).isRight()).toBe(true);
    }

    return gestor;
  };

  let buscarPorId: jest.MockedFunction<GestorRepository['buscarPorId']>;
  let guardarNuevo: jest.MockedFunction<OperarioRepository['guardarNuevo']>;
  let hashear: jest.MockedFunction<PasswordHasher['hashear']>;
  let casoDeUso: AltaOperarioUseCase;

  beforeEach(() => {
    buscarPorId = jest.fn().mockResolvedValue(crearGestor());
    guardarNuevo = jest.fn().mockResolvedValue(right(undefined));
    hashear = jest.fn().mockResolvedValue(hash);

    casoDeUso = new AltaOperarioUseCase(
      {
        buscarPorId,
        buscarPorCif: jest.fn(),
        listar: jest.fn(),
        guardarActivacion: jest.fn(),
        guardar: jest.fn(),
      },
      { guardarNuevo },
      { hashear, verificar: jest.fn() },
      { ahora: () => ahora },
    );
  });

  it('registra un operario asociado al gestor existente y activo', async () => {
    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({
      gestorId: solicitud.gestorId,
      nombre: solicitud.nombre,
      email: solicitud.email,
      estado: EstadoUsuario.ACTIVO,
      rol: 'OPERARIO',
      fechaAlta: ahora,
    });
    expect(buscarPorId).toHaveBeenCalledWith(solicitud.gestorId);
    expect(guardarNuevo).toHaveBeenCalledTimes(1);
    expect(resultado.value).toMatchObject({ id: guardarNuevo.mock.calls[0][0].id });
    expect(guardarNuevo).toHaveBeenCalledWith(
      expect.objectContaining({
        gestorId: solicitud.gestorId,
        nombre: solicitud.nombre,
        email: { valor: solicitud.email },
      }),
    );
  });

  it('rechaza el alta si el gestor no existe y no persiste un operario', async () => {
    buscarPorId.mockResolvedValue(null);

    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(GestorNoEncontradoError);
    expect(guardarNuevo).not.toHaveBeenCalled();
  });

  it('rechaza el alta si el gestor no está activo y no persiste un operario', async () => {
    buscarPorId.mockResolvedValue(crearGestor(false));

    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(GestorNoActivoError);
    expect(guardarNuevo).not.toHaveBeenCalled();
  });

  it('rechaza el alta cuando el email ya está registrado', async () => {
    const error = new OperarioYaRegistradoError(solicitud.email);
    guardarNuevo.mockResolvedValue(left(error));

    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(OperarioYaRegistradoError);
  });

  it('persiste el hash de la contraseña y no lo expone en la confirmación', async () => {
    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.isRight()).toBe(true);
    expect(hashear).toHaveBeenCalledWith(solicitud.password);
    expect(guardarNuevo).toHaveBeenCalledTimes(1);
    const operario = guardarNuevo.mock.calls[0][0];
    expect(operario.passwordHash).toBe(hash);
    expect(operario.passwordHash).not.toBe(solicitud.password);
    expect(resultado.value).not.toHaveProperty('password');
    expect(resultado.value).not.toHaveProperty('passwordHash');
  });
});
