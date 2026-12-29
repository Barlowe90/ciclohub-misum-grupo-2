import { TransicionInvalidaError } from '@app/shared-kernel';
import { Alquiler } from '../../domain/aggregates/alquiler';
import { EstadoAlquiler } from '../../domain/enums/estado-alquiler';
import { MotivoRechazo } from '../../domain/enums/motivo-rechazo';
import { AlquilerNoEncontradoError } from '../../domain/errors/alquiler.errors';
import { RechazarAlquilerUseCase } from './rechazar-alquiler.use-case';

const MOTIVO = MotivoRechazo.BICICLETA_NO_DISPONIBLE;

const alquilerEn = (estado: EstadoAlquiler): Alquiler =>
  Alquiler.reconstruir({
    id: 'alquiler-1',
    usuarioId: 'usuario-1',
    gestorId: 'gestor-1',
    bicicletaId: 'bicicleta-1',
    estado,
  });

describe('RechazarAlquilerUseCase', () => {
  const buscarPorId = jest.fn();
  const actualizar = jest.fn();
  const casoDeUso = new RechazarAlquilerUseCase({
    buscarPorId,
    actualizar,
    crear: jest.fn(),
    buscarRecientes: jest.fn(),
  });

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('rechaza el alquiler con su motivo y lo guarda', async () => {
    const alquiler = alquilerEn(EstadoAlquiler.SOLICITADO);
    buscarPorId.mockResolvedValue(alquiler);

    const resultado = await casoDeUso.ejecutar('alquiler-1', MOTIVO);

    expect(resultado.isRight()).toBe(true);
    expect(buscarPorId).toHaveBeenCalledWith('alquiler-1');
    expect(alquiler.estado).toBe(EstadoAlquiler.RECHAZADO);
    expect(alquiler.motivoRechazo).toBe(MOTIVO);
    expect(actualizar).toHaveBeenCalledWith(alquiler);
  });

  it('no guarda nada si el alquiler no está solicitado', async () => {
    buscarPorId.mockResolvedValue(alquilerEn(EstadoAlquiler.ACTIVO));

    const resultado = await casoDeUso.ejecutar('alquiler-1', MOTIVO);

    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(actualizar).not.toHaveBeenCalled();
  });

  it('devuelve AlquilerNoEncontradoError si el alquiler no existe', async () => {
    buscarPorId.mockResolvedValue(null);

    const resultado = await casoDeUso.ejecutar('alquiler-1', MOTIVO);

    expect(resultado.value).toBeInstanceOf(AlquilerNoEncontradoError);
  });
});
