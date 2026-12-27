import { left } from '@app/shared-kernel';
import { GestorFlota } from '../../../gestores/domain/entities/gestor-flota';
import { PlanSuscripcion } from '../../../gestores/domain/enums/plan-suscripcion';
import {
  GestorNoEncontradoError,
  LimiteEstacionesSuperadoError,
} from '../../../gestores/domain/errors/gestor-flota.errors';
import { Estacion } from '../../domain/aggregates/estacion';
import { EstadoEstacion } from '../../domain/enums/estado-estacion';
import {
  CapacidadInvalidaError,
  CoordenadasInvalidasError,
} from '../../domain/errors/estacion.errors';
import { CrearEstacion } from '../ports/registro-estacion.port';
import { RegistrarEstacionUseCase } from './registrar-estacion.use-case';

const AHORA = new Date('2026-12-27T10:00:00Z');
const COMMAND = {
  gestorId: 'gestor-1',
  direccion: 'Gran Vía 1, Murcia',
  lat: 37.9834,
  lon: -1.1299,
  capacidad: 10,
};

describe('RegistrarEstacionUseCase', () => {
  let plan: PlanSuscripcion;
  let estacionesActuales: number;
  let registrar: jest.Mock;
  let casoDeUso: RegistrarEstacionUseCase;

  beforeEach(() => {
    plan = PlanSuscripcion.BASICO;
    estacionesActuales = 0;
    // Hace lo mismo que el adaptador, pero sin base de datos.
    registrar = jest.fn((id: string, crear: CrearEstacion<Error>) =>
      Promise.resolve(
        crear(GestorFlota.reconstruir({ id, plan, activo: true }), estacionesActuales),
      ),
    );
    casoDeUso = new RegistrarEstacionUseCase({ registrar }, { ahora: () => AHORA });
  });

  it('registra la estación para el gestor que la pide y devuelve sus datos', async () => {
    const resultado = await casoDeUso.ejecutar(COMMAND);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      ...COMMAND,
      id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
      estado: EstadoEstacion.OPERATIVA,
    });
    expect(registrar).toHaveBeenCalledWith('gestor-1', expect.any(Function));
  });

  it('da un id distinto a cada punto de anclaje y usa la hora del reloj', async () => {
    await casoDeUso.ejecutar(COMMAND);

    const { value } = (await registrar.mock.results[0].value) as { value: Estacion };
    expect(new Set(value.puntosAnclaje.map((punto) => punto.id)).size).toBe(10);
    expect(value.extraerEventos()[0].ocurridoEn).toBe(AHORA);
  });

  it('rechaza unas coordenadas no válidas sin llegar al registro', async () => {
    const resultado = await casoDeUso.ejecutar({ ...COMMAND, lat: 91 });

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(CoordenadasInvalidasError);
    expect(registrar).not.toHaveBeenCalled();
  });

  it('aplica los límites del plan con las estaciones que ya tiene el gestor', async () => {
    estacionesActuales = 10;

    const resultado = await casoDeUso.ejecutar(COMMAND);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(LimiteEstacionesSuperadoError);
  });

  it('rechaza una capacidad no válida aunque el plan no tenga límites', async () => {
    plan = PlanSuscripcion.PREMIUM;

    const resultado = await casoDeUso.ejecutar({ ...COMMAND, capacidad: 0 });

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(CapacidadInvalidaError);
  });

  it('devuelve el error si el gestor no existe', async () => {
    const error = new GestorNoEncontradoError('gestor-1');
    registrar.mockResolvedValue(left(error));

    const resultado = await casoDeUso.ejecutar(COMMAND);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBe(error);
  });
});
