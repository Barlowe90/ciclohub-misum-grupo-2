import {
  DatoObligatorioError,
  Periodo,
  PeriodoInvalidoError,
  TransicionInvalidaError,
} from '@app/shared-kernel';
import { EstadoGestor } from '../enums/estado-gestor';
import { EstadoSuscripcion } from '../enums/estado-suscripcion';
import { PlanSuscripcion } from '../enums/plan-suscripcion';
import { TipoGestor } from '../enums/tipo-gestor';
import { CifInvalidoError, PlanInvalidoError } from '../errors/gestor.errors';
import { Suscripcion } from '../entities/suscripcion';
import { GestorActivado } from '../events/gestor.events';
import { PoliticaUso } from '../value-objects/politica-uso';
import { Gestor, RegistrarGestorDatos } from './gestor';

const t = (dia: number): Date => new Date(Date.UTC(2026, 11, dia, 10));
let politica: PoliticaUso;

const datos = (cambios: Partial<RegistrarGestorDatos> = {}): RegistrarGestorDatos => ({
  id: 'gestor-1',
  nombre: 'Ayuntamiento de Murcia',
  cif: 'p3003000a',
  tipo: TipoGestor.AYUNTAMIENTO,
  politicaUso: politica,
  ...cambios,
});

const nuevo = (): Gestor => {
  const gestor = Gestor.registrar(datos(), t(1));
  expect(gestor.activar(PlanSuscripcion.BASICO, 'sus-1', t(1)).isRight()).toBe(true);
  gestor.extraerEventos();
  return gestor;
};

const gestorConEstado = (estado: EstadoGestor): Gestor => {
  const suscripcion =
    estado === EstadoGestor.PENDIENTE
      ? null
      : Suscripcion.reconstruir({
          id: 'sus-1',
          plan: PlanSuscripcion.BASICO,
          vigencia:
            estado === EstadoGestor.BAJA ? Periodo.cerrado(t(1), t(2)) : Periodo.abierto(t(1)),
          estado:
            estado === EstadoGestor.BAJA ? EstadoSuscripcion.CANCELADA : EstadoSuscripcion.ACTIVA,
        });

  return Gestor.reconstruir({
    ...datos(),
    cif: 'P3003000A',
    estado,
    suscripcion,
  });
};

describe('Gestor', () => {
  beforeEach(() => {
    politica = PoliticaUso.crear({
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
    });
  });

  it('se registra pendiente y se activa conservando el CIF normalizado', () => {
    const gestor = Gestor.registrar(datos(), t(1));

    expect(gestor.id).toBe('gestor-1');
    expect(gestor.nombre).toBe('Ayuntamiento de Murcia');
    expect(gestor.tipo).toBe(TipoGestor.AYUNTAMIENTO);

    expect(gestor.estado).toBe(EstadoGestor.PENDIENTE);
    expect(gestor.suscripcion).toBeNull();
    expect(gestor.estaActivo()).toBe(false);
    expect(gestor.activar(PlanSuscripcion.BASICO, 'sus-1', t(1)).isRight()).toBe(true);
    expect(gestor.estado).toBe(EstadoGestor.ACTIVO);
    expect(gestor.cif).toBe('P3003000A');
    expect(gestor.suscripcion?.estaActiva()).toBe(true);
    expect(gestor.suscripcion?.vigencia.inicio).toEqual(t(1));
    expect(gestor.extraerEventos().map((e) => e.nombre)).toEqual([
      'usuarios.gestor.registrado',
      'usuarios.gestor.activado',
    ]);
  });

  it.each(['P300300A', 'P30030000A', 'P-3003000A', 'XP3003000A'])('rechaza el CIF %s', (cif) => {
    expect(() => Gestor.registrar(datos({ cif }))).toThrow(CifInvalidoError);
  });

  it.each([EstadoGestor.ACTIVO, EstadoGestor.SUSPENDIDO, EstadoGestor.BAJA])(
    'no admite una primera activación en estado %s',
    (estado) => {
      const gestor = gestorConEstado(estado);
      const anterior = gestor.suscripcion;
      const resultado = gestor.activar(PlanSuscripcion.PREMIUM, 'sus-2', t(3));
      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
      expect(gestor.estado).toBe(estado);
      expect(gestor.suscripcion).toBe(anterior);
      expect(gestor.extraerEventos()).toEqual([]);
    },
  );

  it.each([EstadoGestor.PENDIENTE, EstadoGestor.SUSPENDIDO, EstadoGestor.BAJA])(
    'no está activo en estado %s',
    (estado) => {
      expect(gestorConEstado(estado).estaActivo()).toBe(false);
    },
  );

  it('está activo tras la activación', () => {
    expect(nuevo().estaActivo()).toBe(true);
  });

  it('no tiene límites consultables mientras está pendiente', () => {
    expect(() => gestorConEstado(EstadoGestor.PENDIENTE).limites()).toThrow(
      TransicionInvalidaError,
    );
  });

  it('un plan inválido mantiene al gestor pendiente y sin suscripción', () => {
    const gestor = gestorConEstado(EstadoGestor.PENDIENTE);

    const resultado = gestor.activar('GOLD' as PlanSuscripcion, 'sus-1', t(2));
    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(PlanInvalidoError);
    expect(gestor.estado).toBe(EstadoGestor.PENDIENTE);
    expect(gestor.suscripcion).toBeNull();
    expect(gestor.extraerEventos()).toEqual([]);
  });

  it.each([
    { id: ' ', ahora: t(2), error: DatoObligatorioError },
    { id: 'sus-1', ahora: new Date(NaN), error: PeriodoInvalidoError },
  ])('conserva el estado si la suscripción no es válida (%j)', ({ id, ahora, error }) => {
    const gestor = gestorConEstado(EstadoGestor.PENDIENTE);
    const resultado = gestor.activar(PlanSuscripcion.BASICO, id, ahora);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(error);
    expect(gestor.estado).toBe(EstadoGestor.PENDIENTE);
    expect(gestor.suscripcion).toBeNull();
    expect(gestor.extraerEventos()).toEqual([]);
  });

  it('emite el evento de activación con el plan seleccionado', () => {
    const gestor = gestorConEstado(EstadoGestor.PENDIENTE);
    expect(gestor.activar(PlanSuscripcion.PREMIUM, 'sus-1', t(2)).isRight()).toBe(true);
    expect(gestor.extraerEventos()).toEqual([
      new GestorActivado('gestor-1', t(2), PlanSuscripcion.PREMIUM, politica),
    ]);
  });

  it('exige el nombre', () => {
    expect(() => Gestor.registrar(datos({ nombre: ' ' }))).toThrow(DatoObligatorioError);
  });

  it('el plan Básico limita a 10 estaciones, 100 bicicletas y 10 anclajes por estación', () => {
    expect(nuevo().limites()).toEqual({
      maxEstaciones: 10,
      maxBicicletas: 100,
      anclajesPorEstacion: 10,
    });
  });

  it('activa un gestor con plan Premium sin límites', () => {
    const gestor = Gestor.registrar(datos(), t(1));
    expect(gestor.activar(PlanSuscripcion.PREMIUM, 'sus-1', t(2)).isRight()).toBe(true);

    expect(gestor.estado).toBe(EstadoGestor.ACTIVO);
    expect(gestor.suscripcion?.plan).toBe(PlanSuscripcion.PREMIUM);
    expect(gestor.limites()).toBeNull();
    expect(gestor.suscripcion?.estaActiva()).toBe(true);
  });

  it.each([EstadoGestor.PENDIENTE, EstadoGestor.ACTIVO, EstadoGestor.SUSPENDIDO])(
    'se da de baja en estado %s',
    (estado) => {
      const gestor = gestorConEstado(estado);

      expect(gestor.darDeBaja(t(3)).isRight()).toBe(true);

      expect(gestor.estado).toBe(EstadoGestor.BAJA);
      expect(gestor.fechaBaja).toEqual(t(3));
      expect(gestor.extraerEventos()).toEqual([
        { nombre: 'usuarios.gestor.dado-de-baja', agregadoId: 'gestor-1', ocurridoEn: t(3) },
      ]);
    },
  );

  it('al darse de baja cancela la suscripción y cierra su vigencia', () => {
    const gestor = gestorConEstado(EstadoGestor.ACTIVO);

    gestor.darDeBaja(t(3));

    expect(gestor.suscripcion?.estado).toBe(EstadoSuscripcion.CANCELADA);
    expect(gestor.suscripcion?.vigencia.fin).toEqual(t(3));
  });

  it('no se puede dar de baja dos veces', () => {
    const gestor = gestorConEstado(EstadoGestor.BAJA);

    const resultado = gestor.darDeBaja(t(3));

    expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
    expect(gestor.extraerEventos()).toEqual([]);
  });
});
