import { Alquiler } from '../../domain/aggregates/alquiler';
import { EstadoAlquiler } from '../../domain/enums/estado-alquiler';
import { AlquilerNoEncontradoError } from '../../domain/errors/alquiler.errors';
import { ObtenerAlquilerUseCase } from './obtener-alquiler.use-case';

describe('ObtenerAlquilerUseCase', () => {
  const alquiler = Alquiler.reconstruir({
    id: 'alquiler-1',
    usuarioId: 'usuario-1',
    gestorId: 'gestor-1',
    bicicletaId: 'bicicleta-1',
    estado: EstadoAlquiler.SOLICITADO,
  });
  const buscarPorId = jest.fn();
  const casoDeUso = new ObtenerAlquilerUseCase({
    buscarPorId,
    crear: jest.fn(),
    buscarRecientes: jest.fn(),
    actualizar: jest.fn(),
  });

  beforeEach(() => {
    buscarPorId.mockReset().mockResolvedValue(alquiler);
  });

  it('devuelve el alquiler a su usuario', async () => {
    const resultado = await casoDeUso.ejecutar('alquiler-1', 'usuario-1');

    expect(resultado.value).toBe(alquiler);
    expect(buscarPorId).toHaveBeenCalledWith('alquiler-1');
  });

  it('devuelve AlquilerNoEncontradoError si el alquiler es de otro usuario', async () => {
    const resultado = await casoDeUso.ejecutar('alquiler-1', 'usuario-2');

    expect(resultado.value).toBeInstanceOf(AlquilerNoEncontradoError);
  });

  it('devuelve AlquilerNoEncontradoError si el alquiler no existe', async () => {
    buscarPorId.mockResolvedValue(null);

    const resultado = await casoDeUso.ejecutar('alquiler-1', 'usuario-1');

    expect(resultado.value).toBeInstanceOf(AlquilerNoEncontradoError);
  });
});
