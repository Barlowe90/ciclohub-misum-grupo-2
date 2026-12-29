import { DatoObligatorioError, Periodo, TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoAlquiler } from '../enums/estado-alquiler';
import { MotivoRechazo } from '../enums/motivo-rechazo';
import { AlquilerIniciado, AlquilerSolicitado } from '../events/alquiler.events';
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
    alquiler = Alquiler.solicitar(datos, ahora);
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
      expect(() => Alquiler.solicitar({ ...datos, [campo]: '' }, ahora)).toThrow(
        new DatoObligatorioError(campo),
      );
    },
  );

  it('al solicitarse genera el evento AlquilerSolicitado', () => {
    expect(alquiler.extraerEventos()).toEqual([
      new AlquilerSolicitado('alquiler-1', ahora, 'gestor-1', 'bicicleta-1'),
    ]);
  });

  it('al iniciarse queda en estado ACTIVO y registra la fecha de inicio', () => {
    const resultado = alquiler.iniciar(ahora);

    expect(resultado.isRight()).toBe(true);
    expect(alquiler.estado).toBe(EstadoAlquiler.ACTIVO);
    expect(alquiler.periodo?.inicio).toEqual(ahora);
    expect(alquiler.periodo?.estaAbierto()).toBe(true);
  });

  it('al iniciarse genera el evento AlquilerIniciado', () => {
    alquiler.extraerEventos();
    alquiler.iniciar(ahora);

    expect(alquiler.extraerEventos()).toEqual([
      new AlquilerIniciado('alquiler-1', ahora, 'usuario-1', 'bicicleta-1'),
    ]);
  });

  it('al rechazarse guarda el motivo y no registra fecha de inicio', () => {
    const resultado = alquiler.rechazar(MotivoRechazo.BICICLETA_NO_DISPONIBLE);

    expect(resultado.isRight()).toBe(true);
    expect(alquiler.estado).toBe(EstadoAlquiler.RECHAZADO);
    expect(alquiler.motivoRechazo).toBe(MotivoRechazo.BICICLETA_NO_DISPONIBLE);
    expect(alquiler.periodo).toBeUndefined();
  });

  it('no se puede iniciar un alquiler rechazado', () => {
    alquiler.rechazar(MotivoRechazo.BICICLETA_NO_DISPONIBLE);

    const resultado = alquiler.iniciar(ahora);

    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(alquiler.estado).toBe(EstadoAlquiler.RECHAZADO);
  });

  it('no se puede rechazar un alquiler activo', () => {
    alquiler.iniciar(ahora);

    const resultado = alquiler.rechazar(MotivoRechazo.BICICLETA_NO_DISPONIBLE);

    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(alquiler.estado).toBe(EstadoAlquiler.ACTIVO);
  });

  it.each([
    [EstadoAlquiler.SOLICITADO, true],
    [EstadoAlquiler.ACTIVO, true],
    [EstadoAlquiler.FINALIZADO, false],
    [EstadoAlquiler.RECHAZADO, false],
  ])('en estado %s, en curso es %s', (estado, enCurso) => {
    expect(Alquiler.reconstruir({ ...datos, estado }).enCurso).toBe(enCurso);
  });

  describe('minutosDesde', () => {
    const desde = new Date('2026-12-28T23:00:00Z');

    it.each([
      ['cuenta entero el posterior', '2026-12-29T08:00:00Z', '2026-12-29T08:45:00Z', 45],
      ['cuenta solo la parte posterior', '2026-12-28T22:00:00Z', '2026-12-28T23:20:00Z', 20],
      ['no cuenta el anterior', '2026-12-28T08:00:00Z', '2026-12-28T09:00:00Z', 0],
    ])('%s', (_caso, inicio, fin, minutos) => {
      const terminado = Alquiler.reconstruir({
        ...datos,
        estado: EstadoAlquiler.FINALIZADO,
        periodo: Periodo.cerrado(new Date(inicio), new Date(fin)),
      });

      expect(terminado.minutosDesde(desde)).toBe(minutos);
    });

    it('no cuenta el que no ha terminado', () => {
      alquiler.iniciar(ahora);

      expect(alquiler.minutosDesde(desde)).toBe(0);
    });
  });
});
