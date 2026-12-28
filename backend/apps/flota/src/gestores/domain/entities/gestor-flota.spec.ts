import { PlanSuscripcion } from '../enums/plan-suscripcion';
import {
  CapacidadNoPermitidaError,
  GestorNoActivoError,
  LimiteBicicletasSuperadoError,
  LimiteEstacionesSuperadoError,
} from '../errors/gestor-flota.errors';
import { GestorFlota } from './gestor-flota';

const gestorCon = (plan: PlanSuscripcion, activo = true): GestorFlota =>
  GestorFlota.reconstruir({ id: 'gestor-1', plan, activo });

describe('GestorFlota', () => {
  describe('plan Básico', () => {
    const basico = gestorCon(PlanSuscripcion.BASICO);

    it.each([0, 9])('permite otra estación de diez puntos si ya tiene %d', (actuales) => {
      expect(basico.comprobarAltaEstacion(10, actuales).isRight()).toBe(true);
    });

    it.each([10, 11])('rechaza otra estación si ya tiene %d', (actuales) => {
      const resultado = basico.comprobarAltaEstacion(10, actuales);

      expect(resultado.value).toEqual(new LimiteEstacionesSuperadoError(10));
    });

    it.each([9, 11])('rechaza una estación de %d puntos de anclaje', (capacidad) => {
      const resultado = basico.comprobarAltaEstacion(capacidad, 0);

      expect(resultado.value).toEqual(new CapacidadNoPermitidaError(10));
    });
  });

  it.each([
    [25, 0],
    [1, 10],
    [10, 50],
  ])('plan Premium: permite %d puntos de anclaje con %d estaciones', (capacidad, actuales) => {
    const premium = gestorCon(PlanSuscripcion.PREMIUM);

    expect(premium.comprobarAltaEstacion(capacidad, actuales).isRight()).toBe(true);
  });

  it.each([PlanSuscripcion.BASICO, PlanSuscripcion.PREMIUM])(
    'rechaza a un gestor %s que no está activo',
    (plan) => {
      const resultado = gestorCon(plan, false).comprobarAltaEstacion(10, 0);

      expect(resultado.value).toEqual(new GestorNoActivoError('gestor-1'));
    },
  );

  describe('comprobarAltaBicicleta', () => {
    describe('plan Básico', () => {
      it.each([0, 98, 99])('permite el alta si tiene %d bicicletas', (actuales) => {
        const gestor = gestorCon(PlanSuscripcion.BASICO);

        const resultado = gestor.comprobarAltaBicicleta(actuales);

        expect(resultado.isRight()).toBe(true);
      });

      it.each([100, 101])('rechaza el alta si tiene %d bicicletas', (actuales) => {
        const gestor = gestorCon(PlanSuscripcion.BASICO);

        const resultado = gestor.comprobarAltaBicicleta(actuales);

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(LimiteBicicletasSuperadoError);
      });
    });

    describe('plan Premium', () => {
      it.each([99, 100, 101, 1000])('permite el alta si tiene %d bicicletas', (actuales) => {
        const gestor = gestorCon(PlanSuscripcion.PREMIUM);

        const resultado = gestor.comprobarAltaBicicleta(actuales);

        expect(resultado.isRight()).toBe(true);
      });
    });

    describe('gestor inactivo', () => {
      it.each([PlanSuscripcion.BASICO, PlanSuscripcion.PREMIUM])(
        'rechaza el alta de un gestor inactivo con plan %s',
        (plan) => {
          const gestor = gestorCon(plan, false);

          const resultado = gestor.comprobarAltaBicicleta(0);

          expect(resultado.isLeft()).toBe(true);
          expect(resultado.value).toBeInstanceOf(GestorNoActivoError);
        },
      );
    });
  });
});
