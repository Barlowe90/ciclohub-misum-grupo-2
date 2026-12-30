import { Gestor } from '../../../gestores/domain/aggregates/gestor';
import { Email } from '../../../shared/domain/value-objects/email';
import { CodigoActivacion } from '../../domain/aggregates/codigo-activacion';
import {
  GestorNoActivoError,
  GestorNoEncontradoError,
} from '../../domain/errors/codigo-activacion.errors';
import { ListarCodigosPendientesUseCase } from './listar-codigos-pendientes.use-case';

const AHORA = new Date('2026-12-26T10:00:00Z');
const CADUCA = new Date('2027-01-02T10:00:00Z');

const gestorCon = (activo: boolean): Gestor =>
  ({ id: 'gestor-1', estaActivo: () => activo }) as unknown as Gestor;

describe('ListarCodigosPendientesUseCase', () => {
  let buscarPorId: jest.Mock;
  let buscarPendientes: jest.Mock;
  let casoDeUso: ListarCodigosPendientesUseCase;

  beforeEach(() => {
    buscarPorId = jest.fn().mockResolvedValue(gestorCon(true));
    buscarPendientes = jest.fn().mockResolvedValue([]);
    casoDeUso = new ListarCodigosPendientesUseCase(
      {
        buscarPorId,
        buscarPorCif: jest.fn(),
        listar: jest.fn(),
        guardarActivacion: jest.fn(),
        guardar: jest.fn(),
      },
      {
        buscarPorId: jest.fn(),
        buscarPorHash: jest.fn(),
        buscarPendientes,
        guardar: jest.fn(),
        anularAnteriores: jest.fn(),
      },
      { ahora: () => AHORA },
    );
  });

  it('devuelve el email y la caducidad de cada código', async () => {
    buscarPendientes.mockResolvedValue([
      CodigoActivacion.emitir(
        {
          id: 'codigo-1',
          gestorId: 'gestor-1',
          email: Email.crear('ana@ejemplo.com'),
          codigoHash: 'hash-1',
          validoHasta: CADUCA,
        },
        AHORA,
      ),
    ]);

    const resultado = await casoDeUso.ejecutar('gestor-1');

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual([
      { id: 'codigo-1', email: 'ana@ejemplo.com', validoHasta: CADUCA },
    ]);
    expect(buscarPendientes).toHaveBeenCalledWith('gestor-1', AHORA);
  });

  it('devuelve una lista vacía si no hay códigos pendientes', async () => {
    const resultado = await casoDeUso.ejecutar('gestor-1');

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual([]);
  });

  it('rechaza a un gestor inactivo sin consultar los códigos', async () => {
    buscarPorId.mockResolvedValue(gestorCon(false));

    const resultado = await casoDeUso.ejecutar('gestor-1');

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(GestorNoActivoError);
    expect(buscarPendientes).not.toHaveBeenCalled();
  });

  it('rechaza a un gestor que no existe', async () => {
    buscarPorId.mockResolvedValue(null);

    const resultado = await casoDeUso.ejecutar('no-existe');

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(GestorNoEncontradoError);
  });
});
