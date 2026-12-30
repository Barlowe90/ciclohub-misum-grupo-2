import { TransicionInvalidaError } from '@app/shared-kernel';
import { Gestor } from '../../domain/aggregates/gestor';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { GestorNoEncontradoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { PoliticaUso } from '../../domain/value-objects/politica-uso';
import { BajaGestorUseCase } from './baja-gestor.use-case';

const AHORA = new Date('2026-12-30T10:00:00Z');

const crearGestor = () =>
  Gestor.registrar({
    id: 'gestor-1',
    nombre: 'Ayuntamiento de Murcia',
    cif: 'P3003000A',
    tipo: TipoGestor.AYUNTAMIENTO,
    politicaUso: PoliticaUso.crear({
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
    }),
  });

describe('BajaGestorUseCase', () => {
  const buscarPorId = jest.fn();
  const guardar = jest.fn();
  const gestores = { buscarPorId, guardar } as unknown as GestorRepository;
  const casoDeUso = new BajaGestorUseCase(gestores, { ahora: () => AHORA });

  beforeEach(() => jest.clearAllMocks());

  it('da de baja al gestor, lo guarda y devuelve el resultado', async () => {
    const gestor = crearGestor();
    buscarPorId.mockResolvedValue(gestor);

    const resultado = await casoDeUso.ejecutar('gestor-1');

    expect(buscarPorId).toHaveBeenCalledWith('gestor-1');
    expect(guardar).toHaveBeenCalledWith(gestor);
    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      id: 'gestor-1',
      nombre: 'Ayuntamiento de Murcia',
      estado: EstadoGestor.BAJA,
      fechaBaja: AHORA,
    });
  });

  it('devuelve un error y no guarda nada si el gestor no existe', async () => {
    buscarPorId.mockResolvedValue(null);

    const resultado = await casoDeUso.ejecutar('no-existe');

    expect(resultado.value).toBeInstanceOf(GestorNoEncontradoError);
    expect(guardar).not.toHaveBeenCalled();
  });

  it('devuelve un error y no guarda nada si ya estaba de baja', async () => {
    const gestor = crearGestor();
    gestor.darDeBaja(AHORA);
    buscarPorId.mockResolvedValue(gestor);

    const resultado = await casoDeUso.ejecutar('gestor-1');

    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(guardar).not.toHaveBeenCalled();
  });
});
