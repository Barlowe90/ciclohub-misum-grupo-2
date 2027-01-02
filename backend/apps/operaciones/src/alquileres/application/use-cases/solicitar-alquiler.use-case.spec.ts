import { Periodo } from '@app/shared-kernel';
import { Alquiler } from '../../domain/aggregates/alquiler';
import { EstadoAlquiler } from '../../domain/enums/estado-alquiler';
import { MotivoRechazo } from '../../domain/enums/motivo-rechazo';
import {
  AlquilerActivoError,
  LimiteUsoSuperadoError,
  LimitesUsoNoConfiguradosError,
  UsuarioBloqueadoError,
} from '../../domain/errors/alquiler.errors';
import { AlquilerSolicitado } from '../../domain/events/alquiler.events';
import { SolicitarAlquilerUseCase } from './solicitar-alquiler.use-case';

const AHORA = new Date('2026-12-29T10:00:00.000Z');
const COMMAND = { usuarioId: 'usuario-1', gestorId: 'gestor-1', bicicletaId: 'bicicleta-1' };

/** AHORA es martes: el día empieza a las 23:00 UTC del 28 y la semana a las 23:00 UTC del 27. */
const alquilerTerminado = (inicio: string, fin: string): Alquiler =>
  Alquiler.reconstruir({
    id: 'alquiler-1',
    usuarioId: 'usuario-1',
    gestorId: 'gestor-1',
    bicicletaId: 'bicicleta-2',
    estado: EstadoAlquiler.FINALIZADO,
    periodo: Periodo.cerrado(new Date(inicio), new Date(fin)),
  });

describe('SolicitarAlquilerUseCase', () => {
  const crear = jest.fn();
  const actualizar = jest.fn();
  const buscarRecientes = jest.fn();
  const estaBloqueado = jest.fn();
  const buscarPorGestor = jest.fn();
  const publicar = jest.fn();
  let casoDeUso: SolicitarAlquilerUseCase;

  beforeEach(() => {
    jest.resetAllMocks();
    buscarRecientes.mockResolvedValue([]);
    estaBloqueado.mockResolvedValue(false);
    buscarPorGestor.mockResolvedValue({ limiteDiarioMin: 60, limiteSemanalMin: 180 });

    casoDeUso = new SolicitarAlquilerUseCase(
      { crear, actualizar, buscarRecientes, buscarPorId: jest.fn() },
      { estaBloqueado },
      { buscarPorGestor, guardar: jest.fn() },
      { publicar },
      { ahora: () => AHORA },
    );
  });

  it('guarda la solicitud y publica el evento para flota', async () => {
    const resultado = await casoDeUso.ejecutar(COMMAND);

    const alquiler = resultado.value as Alquiler;
    expect(alquiler.estado).toBe(EstadoAlquiler.SOLICITADO);
    expect(crear).toHaveBeenCalledWith(alquiler);
    expect(publicar).toHaveBeenCalledWith([
      new AlquilerSolicitado(alquiler.id, AHORA, 'gestor-1', 'bicicleta-1'),
    ]);
  });

  it('busca los límites del gestor y los alquileres del usuario de esta semana', async () => {
    await casoDeUso.ejecutar(COMMAND);

    expect(buscarPorGestor).toHaveBeenCalledWith('gestor-1');
    expect(estaBloqueado).toHaveBeenCalledWith('usuario-1');
    expect(buscarRecientes).toHaveBeenCalledWith('usuario-1', new Date('2026-12-27T23:00:00.000Z'));
  });

  it('no guarda ni publica nada si el usuario no puede alquilar', async () => {
    estaBloqueado.mockResolvedValue(true);

    const resultado = await casoDeUso.ejecutar(COMMAND);

    expect(resultado.value).toBeInstanceOf(UsuarioBloqueadoError);
    expect(crear).not.toHaveBeenCalled();
    expect(publicar).not.toHaveBeenCalled();
  });

  it('rechaza si el usuario tiene un alquiler en curso', async () => {
    buscarRecientes.mockResolvedValue([
      Alquiler.solicitar({ id: 'alquiler-1', ...COMMAND }, AHORA),
    ]);

    const resultado = await casoDeUso.ejecutar(COMMAND);

    expect(resultado.value).toBeInstanceOf(AlquilerActivoError);
  });

  it('suma los minutos de todos los alquileres de hoy', async () => {
    buscarRecientes.mockResolvedValue([
      alquilerTerminado('2026-12-29T07:00:00Z', '2026-12-29T07:30:00Z'),
      alquilerTerminado('2026-12-29T08:00:00Z', '2026-12-29T08:30:00Z'),
    ]);

    const resultado = await casoDeUso.ejecutar(COMMAND);

    expect(resultado.value).toEqual(new LimiteUsoSuperadoError('diario'));
  });

  it('los minutos de ayer cuentan para el límite semanal y no para el diario', async () => {
    buscarRecientes.mockResolvedValue([
      alquilerTerminado('2026-12-28T08:00:00Z', '2026-12-28T11:00:00Z'),
    ]);

    const resultado = await casoDeUso.ejecutar(COMMAND);

    expect(resultado.value).toEqual(new LimiteUsoSuperadoError('semanal'));
  });

  it('no guarda la solicitud si el gestor no tiene límites configurados', async () => {
    buscarPorGestor.mockResolvedValue(null);

    const resultado = await casoDeUso.ejecutar(COMMAND);

    expect(resultado.value).toBeInstanceOf(LimitesUsoNoConfiguradosError);
    expect(crear).not.toHaveBeenCalled();
  });

  it('rechaza el alquiler y propaga el fallo si no se puede publicar el evento', async () => {
    const caida = new Error('Kafka caído');
    publicar.mockRejectedValue(caida);

    await expect(casoDeUso.ejecutar(COMMAND)).rejects.toBe(caida);

    expect(actualizar).toHaveBeenCalledWith(
      expect.objectContaining({ motivoRechazo: MotivoRechazo.SOLICITUD_NO_ENVIADA }),
    );
  });

  it('propaga un fallo de la base de datos sin publicar el evento', async () => {
    const caida = new Error('base de datos caída');
    crear.mockRejectedValue(caida);

    await expect(casoDeUso.ejecutar(COMMAND)).rejects.toBe(caida);
    expect(publicar).not.toHaveBeenCalled();
  });
});
