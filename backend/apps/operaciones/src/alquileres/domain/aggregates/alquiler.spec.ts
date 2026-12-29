import { DatoObligatorioError, TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoAlquiler } from '../enums/estado-alquiler';
import { AlquilerIniciado } from '../events/alquiler.events';
import { Alquiler } from './alquiler';

describe('Alquiler', () => {
  const ahora = new Date('2026-12-29T10:00:00.000Z');
  const datos = {
    id: 'alquiler-1',
    usuarioId: 'usuario-1',
    gestorId: 'gestor-1',
    bicicletaId: 'bicicleta-1',
  };
  let alquiler: Alquiler;

  beforeEach(() => {
    alquiler = Alquiler.solicitar(datos);
  });

  it('solicitud correcta con sus datos y sin fecha de inicio', () => {
    expect(alquiler.id).toBe('alquiler-1');
    expect(alquiler.usuarioId).toBe('usuario-1');
    expect(alquiler.gestorId).toBe('gestor-1');
    expect(alquiler.bicicletaId).toBe('bicicleta-1');
    expect(alquiler.estado).toBe(EstadoAlquiler.SOLICITADO);
    expect(alquiler.periodo).toBeUndefined();
  });

  it.each(['id', 'usuarioId', 'gestorId', 'bicicletaId'])(
    'lanza DatoObligatorioError si falta %s',
    (campo) => {
      expect(() => Alquiler.solicitar({ ...datos, [campo]: '' })).toThrow(
        new DatoObligatorioError(campo),
      );
    },
  );

  it('al iniciarse queda en estado ACTIVO y registra la fecha de inicio', () => {
    const resultado = alquiler.iniciar(ahora);

    expect(resultado.isRight()).toBe(true);
    expect(alquiler.estado).toBe(EstadoAlquiler.ACTIVO);
    expect(alquiler.periodo?.inicio).toEqual(ahora);
    expect(alquiler.periodo?.estaAbierto()).toBe(true);
  });

  it('al iniciarse genera el evento AlquilerIniciado', () => {
    alquiler.iniciar(ahora);

    expect(alquiler.extraerEventos()).toEqual([
      new AlquilerIniciado('alquiler-1', ahora, 'usuario-1', 'bicicleta-1'),
    ]);
  });

  it('al rechazarse no registra fecha de inicio', () => {
    const resultado = alquiler.rechazar();

    expect(resultado.isRight()).toBe(true);
    expect(alquiler.estado).toBe(EstadoAlquiler.RECHAZADO);
    expect(alquiler.periodo).toBeUndefined();
  });

  it('no se puede iniciar un alquiler rechazado', () => {
    alquiler.rechazar();

    const resultado = alquiler.iniciar(ahora);

    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(alquiler.estado).toBe(EstadoAlquiler.RECHAZADO);
  });

  it('no se puede rechazar un alquiler activo', () => {
    alquiler.iniciar(ahora);

    const resultado = alquiler.rechazar();

    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(alquiler.estado).toBe(EstadoAlquiler.ACTIVO);
  });
});
