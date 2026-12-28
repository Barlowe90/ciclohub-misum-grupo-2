import { PlanSuscripcion } from '../enums/plan-suscripcion';
import {
  CapacidadNoPermitidaError,
  GestorNoActivoError,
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
});
