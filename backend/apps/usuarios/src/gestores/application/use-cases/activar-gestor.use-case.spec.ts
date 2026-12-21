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
  let casoDeUso: ActivarGestorUseCase;

  beforeEach(() => {
    buscarPorId = jest.fn().mockResolvedValue(pendiente());
    guardarActivacion = jest.fn().mockResolvedValue(undefined);

    casoDeUso = new ActivarGestorUseCase(
      {
        buscarPorCif: jest.fn(),
        guardar: jest.fn(),
        buscarPorId,
        guardarActivacion,
      },
      { ahora: () => new Date('2026-12-18T10:00:00Z') },
    );
  });

  it('activa un gestor con el plan Básico', async () => {
    const resultado = await casoDeUso.ejecutar(solicitud);

    expect(resultado.estado).toBe(EstadoGestor.ACTIVO);
    expect(resultado.plan).toBe(PlanSuscripcion.BASICO);

    expect(resultado.limites).toEqual({
      maxEstaciones: 10,
      maxBicicletas: 100,
      anclajesPorEstacion: 10,
    });

    expect(guardarActivacion).toHaveBeenCalledTimes(1);
  });

  it('activa un gestor con el plan Premium', async () => {
    const resultado = await casoDeUso.ejecutar({
      ...solicitud,
      plan: PlanSuscripcion.PREMIUM,
    });

    expect(resultado.estado).toBe(EstadoGestor.ACTIVO);
    expect(resultado.plan).toBe(PlanSuscripcion.PREMIUM);
    expect(resultado.limites).toBeNull();
    expect(guardarActivacion).toHaveBeenCalledTimes(1);
  });

  it('conserva la identidad del gestor existente', async () => {
    const gestor = pendiente();
    buscarPorId.mockResolvedValue(gestor);
    const resultado = await casoDeUso.ejecutar(solicitud);
    expect(buscarPorId).toHaveBeenCalledWith(solicitud.gestorId);
    expect(guardarActivacion.mock.calls[0][0]).toBe(gestor);
    expect(resultado.id).toBe(gestor.id);
  });

  it('no crea gestores inexistentes', async () => {
    buscarPorId.mockResolvedValue(null);
    await expect(casoDeUso.ejecutar(solicitud)).rejects.toThrow(GestorNoEncontradoError);
    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('rechaza un plan inválido sin guardarActivacion el gestor', async () => {
    await expect(
      casoDeUso.ejecutar({
        ...solicitud,
        plan: 'GOLD' as PlanSuscripcion,
      }),
    ).rejects.toThrow(PlanInvalidoError);

    expect(guardarActivacion).not.toHaveBeenCalled();
  });
});
