import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { PlanSuscripcion } from '../../domain/enums/plan-suscripcion';
import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { GestorYaRegistradoError, PlanInvalidoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { ActivarGestorCommand } from '../commands/activar-gestor.command';
import { ActivarGestorUseCase } from './activar-gestor.use-case';

const command: ActivarGestorCommand = {
  nombre: 'Ayuntamiento de Murcia',
  cif: 'p3003000a',
  tipo: TipoGestor.AYUNTAMIENTO,
  plan: PlanSuscripcion.BASICO,
  politicaUso: {
    limiteDiarioMin: 60,
    limiteSemanalMin: 180,
    maxReservaMin: 30,
  },
};

describe('ActivarGestorUseCase', () => {
  let buscarPorCif: jest.MockedFunction<GestorRepository['buscarPorCif']>;
  let guardar: jest.MockedFunction<GestorRepository['guardar']>;
  let casoDeUso: ActivarGestorUseCase;

  beforeEach(() => {
    buscarPorCif = jest.fn().mockResolvedValue(null);
    guardar = jest.fn().mockResolvedValue(undefined);

    casoDeUso = new ActivarGestorUseCase(
      {
        buscarPorId: jest.fn().mockResolvedValue(null),
        buscarPorCif,
        guardar,
      },
      { ahora: () => new Date('2026-12-18T10:00:00Z') },
    );
  });

  it('activa un gestor con el plan Básico', async () => {
    const resultado = await casoDeUso.ejecutar(command);

    expect(resultado.estado).toBe(EstadoGestor.ACTIVO);
    expect(resultado.plan).toBe(PlanSuscripcion.BASICO);

    expect(resultado.limites).toEqual({
      maxEstaciones: 10,
      maxBicicletas: 100,
      anclajesPorEstacion: 10,
    });

    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it('activa un gestor con el plan Premium', async () => {
    const resultado = await casoDeUso.ejecutar({
      ...command,
      plan: PlanSuscripcion.PREMIUM,
    });

    expect(resultado.estado).toBe(EstadoGestor.ACTIVO);
    expect(resultado.plan).toBe(PlanSuscripcion.PREMIUM);
    expect(resultado.limites).toBeNull();
    expect(guardar).toHaveBeenCalledTimes(1);
  });

  it('rechaza un gestor con un CIF ya registrado', async () => {
    await casoDeUso.ejecutar(command);

    const gestor = guardar.mock.calls[0][0];

    guardar.mockClear();
    buscarPorCif.mockResolvedValue(gestor);

    await expect(casoDeUso.ejecutar(command)).rejects.toThrow(GestorYaRegistradoError);

    expect(guardar).not.toHaveBeenCalled();
  });

  it('busca el CIF normalizado', async () => {
    await casoDeUso.ejecutar(command);

    expect(buscarPorCif).toHaveBeenCalledWith('P3003000A');
  });

  it('rechaza un plan inválido sin guardar el gestor', async () => {
    await expect(
      casoDeUso.ejecutar({
        ...command,
        plan: 'GOLD' as PlanSuscripcion,
      }),
    ).rejects.toThrow(PlanInvalidoError);

    expect(guardar).not.toHaveBeenCalled();
  });
});
