import { DatoObligatorioError, TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoGestor } from '../enums/estado-gestor';
import { EstadoSuscripcion } from '../enums/estado-suscripcion';
import { PlanSuscripcion } from '../enums/plan-suscripcion';
import { TipoGestor } from '../enums/tipo-gestor';
import {
  CifInvalidoError,
  MismoPlanError,
  SuscripcionActivaExistenteError,
} from '../errors/gestor.errors';
import { PoliticaUso, PoliticaUsoInvalidaError } from '../value-objects/politica-uso';
import { Gestor, RegistrarGestorDatos } from './gestor';

const t = (dia: number): Date => new Date(Date.UTC(2026, 11, dia, 10));
const politica = PoliticaUso.crear({
  limiteDiarioMin: 60,
  limiteSemanalMin: 180,
  maxReservaMin: 30,
});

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
  gestor.activar(PlanSuscripcion.BASICO, 'sus-1', t(1));
  gestor.extraerEventos();
  return gestor;
};

describe('Gestor', () => {
  it('se registra pendiente y se activa conservando el CIF normalizado', () => {
    const gestor = Gestor.registrar(datos(), t(1));

    expect(gestor.estado).toBe(EstadoGestor.PENDIENTE);
    expect(gestor.suscripcion).toBeNull();
    expect(gestor.estaActivo()).toBe(false);
    gestor.activar(PlanSuscripcion.BASICO, 'sus-1', t(1));
    expect(gestor.estado).toBe(EstadoGestor.ACTIVO);
    expect(gestor.cif).toBe('P3003000A');
    expect(gestor.suscripcion?.estaActiva()).toBe(true);
    expect(gestor.suscripcion?.vigencia.inicio).toEqual(t(1));
    expect(gestor.extraerEventos().map((e) => e.nombre)).toEqual([
      'usuarios.gestor.registrado',
      'usuarios.gestor.activado',
    ]);
  });

  it.each(['1234', 'P30030001234', 'P-3003000A'])('rechaza el CIF %s', (cif) => {
    expect(() => Gestor.registrar(datos({ cif }))).toThrow(CifInvalidoError);
  });

  it.each([EstadoGestor.ACTIVO, EstadoGestor.SUSPENDIDO, EstadoGestor.BAJA])(
    'no admite una primera activación en estado %s',
    (estado) => {
      const gestor = nuevo();
      if (estado === EstadoGestor.SUSPENDIDO) {
        gestor.suspender(t(2));
      }
      if (estado === EstadoGestor.BAJA) {
        gestor.darDeBaja(t(2));
      }
      const anterior = gestor.suscripcion;
      expect(() => gestor.activar(PlanSuscripcion.PREMIUM, 'sus-2', t(3))).toThrow(
        TransicionInvalidaError,
      );
      expect(gestor.estado).toBe(estado);
      expect(gestor.suscripcion).toBe(anterior);
    },
  );

  it('solo está activo mientras su estado es ACTIVO', () => {
    const gestor = nuevo();
    expect(gestor.estaActivo()).toBe(true);
    gestor.suspender(t(2));
    expect(gestor.estaActivo()).toBe(false);
    gestor.reactivar(t(3));
    expect(gestor.estaActivo()).toBe(true);
    gestor.darDeBaja(t(4));
    expect(gestor.estaActivo()).toBe(false);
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

  it('al cambiar a Premium cierra la suscripción anterior y deja de tener límites', () => {
    const gestor = nuevo();
    const anterior = gestor.suscripcion;

    gestor.cambiarPlan(PlanSuscripcion.PREMIUM, 'sus-2', t(5));

    expect(anterior?.estado).toBe(EstadoSuscripcion.CANCELADA);
    expect(anterior?.vigencia.fin).toEqual(t(5));
    expect(gestor.suscripcion?.plan).toBe(PlanSuscripcion.PREMIUM);
    expect(gestor.limites()).toBeNull();
    expect(gestor.extraerEventos().map((e) => e.nombre)).toEqual([
      'usuarios.gestor.plan-contratado',
    ]);
  });

  it('no cambia al mismo plan que ya tiene', () => {
    expect(() => nuevo().cambiarPlan(PlanSuscripcion.BASICO, 'sus-2', t(5))).toThrow(
      MismoPlanError,
    );
  });

  it('solo contrata un plan si no tiene una suscripción activa', () => {
    const gestor = nuevo();
    expect(() => gestor.contratarPlan(PlanSuscripcion.PREMIUM, 'sus-2', t(5))).toThrow(
      SuscripcionActivaExistenteError,
    );

    gestor.suscripcion?.expirar(t(30));
    gestor.contratarPlan(PlanSuscripcion.PREMIUM, 'sus-2', t(31));
    expect(gestor.suscripcion?.estaActiva()).toBe(true);
  });

  it('actualiza la política de uso y emite el evento para alquileres', () => {
    const gestor = nuevo();
    const nueva = PoliticaUso.crear({
      limiteDiarioMin: 90,
      limiteSemanalMin: 300,
      maxReservaMin: 20,
    });

    gestor.actualizarPolitica(nueva, t(2));

    expect(gestor.politicaUso.equals(nueva)).toBe(true);
    expect(gestor.extraerEventos().map((e) => e.nombre)).toEqual([
      'usuarios.gestor.politica-uso-actualizada',
    ]);
  });

  it('se suspende, se reactiva y se da de baja cancelando la suscripción', () => {
    const gestor = nuevo();
    gestor.suspender(t(2));
    expect(() => gestor.cambiarPlan(PlanSuscripcion.PREMIUM, 'sus-2', t(3))).toThrow(
      TransicionInvalidaError,
    );

    gestor.reactivar(t(3));
    gestor.darDeBaja(t(4));

    expect(gestor.estado).toBe(EstadoGestor.BAJA);
    expect(gestor.suscripcion?.estado).toBe(EstadoSuscripcion.CANCELADA);
    expect(() => gestor.suspender(t(5))).toThrow(TransicionInvalidaError);
  });

  it('una suscripción finalizada no se puede cancelar de nuevo', () => {
    const gestor = nuevo();
    gestor.suscripcion?.cancelar(t(2));
    expect(() => gestor.suscripcion?.expirar(t(3))).toThrow(TransicionInvalidaError);
  });

  it('activar un gestor con plan Premium sin límites', () => {
    const gestor = Gestor.registrar(datos(), t(1));
    gestor.activar(PlanSuscripcion.PREMIUM, 'sus-1', t(2));

    expect(gestor.estado).toBe(EstadoGestor.ACTIVO);
    expect(gestor.suscripcion?.plan).toBe(PlanSuscripcion.PREMIUM);
    expect(gestor.suscripcion?.estaActiva()).toBe(true);
  });
});

describe('PoliticaUso (usuarios)', () => {
  it('valida que los límites sean positivos y el semanal no menor que el diario', () => {
    expect(() =>
      PoliticaUso.crear({ limiteDiarioMin: 60, limiteSemanalMin: 30, maxReservaMin: 30 }),
    ).toThrow(PoliticaUsoInvalidaError);
    expect(() =>
      PoliticaUso.crear({ limiteDiarioMin: 0, limiteSemanalMin: 30, maxReservaMin: 30 }),
    ).toThrow(PoliticaUsoInvalidaError);
  });
});
