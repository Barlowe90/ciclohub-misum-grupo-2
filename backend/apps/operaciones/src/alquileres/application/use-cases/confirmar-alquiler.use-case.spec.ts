import { TransicionInvalidaError } from '@app/shared-kernel';
import { Alquiler } from '../../domain/aggregates/alquiler';
import { EstadoAlquiler } from '../../domain/enums/estado-alquiler';
import { AlquilerNoEncontradoError } from '../../domain/errors/alquiler.errors';
import { AlquilerIniciado } from '../../domain/events/alquiler.events';
import { ConfirmarAlquilerUseCase } from './confirmar-alquiler.use-case';

const INICIO = new Date('2026-12-29T10:00:00.000Z');

const alquilerEn = (estado: EstadoAlquiler): Alquiler =>
  Alquiler.reconstruir({
    id: 'alquiler-1',
    usuarioId: 'usuario-1',
    gestorId: 'gestor-1',
    bicicletaId: 'bicicleta-1',
    estado,
  });

describe('ConfirmarAlquilerUseCase', () => {
  const buscarPorId = jest.fn();
  const actualizar = jest.fn();
  const publicar = jest.fn();
  const casoDeUso = new ConfirmarAlquilerUseCase(
    { buscarPorId, actualizar, crear: jest.fn(), buscarRecientes: jest.fn() },
    { publicar },
  );

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('inicia el alquiler, lo guarda y publica AlquilerIniciado', async () => {
    const alquiler = alquilerEn(EstadoAlquiler.SOLICITADO);
    buscarPorId.mockResolvedValue(alquiler);

    const resultado = await casoDeUso.ejecutar('alquiler-1', INICIO);

    expect(resultado.isRight()).toBe(true);
    expect(buscarPorId).toHaveBeenCalledWith('alquiler-1');
    expect(alquiler.estado).toBe(EstadoAlquiler.ACTIVO);
    expect(actualizar).toHaveBeenCalledWith(alquiler);
    expect(publicar).toHaveBeenCalledWith([
      new AlquilerIniciado('alquiler-1', INICIO, 'usuario-1', 'bicicleta-1'),
    ]);
  });

  it('no guarda ni publica nada si el alquiler no está solicitado', async () => {
    buscarPorId.mockResolvedValue(alquilerEn(EstadoAlquiler.RECHAZADO));

    const resultado = await casoDeUso.ejecutar('alquiler-1', INICIO);

    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(actualizar).not.toHaveBeenCalled();
    expect(publicar).not.toHaveBeenCalled();
  });

  it('propaga un fallo de la base de datos sin publicar el evento', async () => {
    const caida = new Error('base de datos caída');
    buscarPorId.mockResolvedValue(alquilerEn(EstadoAlquiler.SOLICITADO));
    actualizar.mockRejectedValue(caida);

    await expect(casoDeUso.ejecutar('alquiler-1', INICIO)).rejects.toBe(caida);
    expect(publicar).not.toHaveBeenCalled();
  });

  it('devuelve AlquilerNoEncontradoError si el alquiler no existe', async () => {
    buscarPorId.mockResolvedValue(null);

    const resultado = await casoDeUso.ejecutar('alquiler-1', INICIO);

    expect(resultado.value).toBeInstanceOf(AlquilerNoEncontradoError);
  });
});
