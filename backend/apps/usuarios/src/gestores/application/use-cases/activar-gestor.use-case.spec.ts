import { left, right, TransicionInvalidaError } from '@app/shared-kernel';
import { Gestor } from '../../domain/aggregates/gestor';
import { PoliticaUso } from '../../domain/value-objects/politica-uso';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { PlanSuscripcion } from '../../domain/enums/plan-suscripcion';
import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { GestorNoEncontradoError, PlanInvalidoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { ActivarGestorUseCase } from './activar-gestor.use-case';

const solicitud = {
  gestorId: '550e8400-e29b-41d4-a716-446655440000',
  plan: PlanSuscripcion.BASICO,
};

const pendiente = () =>
  Gestor.registrar({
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

describe('ActivarGestorUseCase', () => {
  let buscarPorId: jest.MockedFunction<GestorRepository['buscarPorId']>;
  let guardarActivacion: jest.MockedFunction<GestorRepository['guardarActivacion']>;
  let publicar: jest.Mock;
  let casoDeUso: ActivarGestorUseCase;

  beforeEach(() => {
    buscarPorId = jest.fn().mockResolvedValue(pendiente());
    guardarActivacion = jest.fn().mockResolvedValue(right(undefined));
    publicar = jest.fn();

    casoDeUso = new ActivarGestorUseCase(
      {
        buscarPorCif: jest.fn(),
        listar: jest.fn(),
        guardar: jest.fn(),
        buscarPorId,
        guardarActivacion,
      },
      { publicar },
      { ahora: () => new Date('2026-12-18T10:00:00Z') },
    );
  });

  it('activa un gestor con el plan Básico', async () => {
    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({
      estado: EstadoGestor.ACTIVO,
      plan: PlanSuscripcion.BASICO,
      limites: {
        maxEstaciones: 10,
        maxBicicletas: 100,
        anclajesPorEstacion: 10,
      },
    });

    expect(guardarActivacion).toHaveBeenCalledTimes(1);
  });

  it('activa un gestor con el plan Premium', async () => {
    const resultado = await casoDeUso.ejecutar({
      ...solicitud,
      plan: PlanSuscripcion.PREMIUM,
    });

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({
      estado: EstadoGestor.ACTIVO,
      plan: PlanSuscripcion.PREMIUM,
      limites: null,
    });
    expect(guardarActivacion).toHaveBeenCalledTimes(1);
  });

  it('publica la activación con los límites de uso del gestor', async () => {
    const gestor = pendiente();
    gestor.extraerEventos();
    buscarPorId.mockResolvedValue(gestor);

    await casoDeUso.ejecutar(solicitud);

    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({
        nombre: 'usuarios.gestor.activado',
        agregadoId: solicitud.gestorId,
        politicaUso: gestor.politicaUso,
      }),
    ]);
  });

  it('conserva la identidad del gestor existente', async () => {
    const gestor = pendiente();
    buscarPorId.mockResolvedValue(gestor);
    const resultado = await casoDeUso.ejecutar(solicitud);
    expect(buscarPorId).toHaveBeenCalledWith(solicitud.gestorId);
    expect(guardarActivacion.mock.calls[0][0]).toBe(gestor);
    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({ id: gestor.id });
  });

  it('no crea gestores inexistentes', async () => {
    buscarPorId.mockResolvedValue(null);
    const resultado = await casoDeUso.ejecutar(solicitud);
    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(GestorNoEncontradoError);
    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('rechaza un plan inválido sin guardar el gestor', async () => {
    const resultado = await casoDeUso.ejecutar({ ...solicitud, plan: 'GOLD' as PlanSuscripcion });
    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(PlanInvalidoError);
    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('devuelve el error de transición y no guarda un gestor ya activo', async () => {
    const gestor = pendiente();
    expect(gestor.activar(PlanSuscripcion.BASICO, 'sus-1', new Date()).isRight()).toBe(true);
    buscarPorId.mockResolvedValue(gestor);

    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('propaga el conflicto de activación concurrente devuelto por el repositorio', async () => {
    const error = new TransicionInvalidaError('Gestor', 'no pendiente', 'activar');
    guardarActivacion.mockResolvedValue(left(error));

    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBe(error);
    expect(publicar).not.toHaveBeenCalled();
  });

  it('propaga los errores técnicos inesperados', async () => {
    const error = new Error('Conexión a PostgreSQL interrumpida');
    guardarActivacion.mockRejectedValue(error);

    await expect(casoDeUso.ejecutar(solicitud)).rejects.toBe(error);
  });
});
