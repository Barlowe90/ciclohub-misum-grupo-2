import { DatoObligatorioError } from '@app/shared-kernel/domain/validation-errors';
import { EstadoSuscripcion } from '../enums/estado-suscripcion';
import { PlanSuscripcion } from '../enums/plan-suscripcion';
import { PlanInvalidoError } from '../errors/gestor.errors';
import { Suscripcion } from './suscripcion';
import { PeriodoInvalidoError } from '@app/shared-kernel/domain/periodo.errors';
import { Periodo } from '@app/shared-kernel';

describe('Suscripcion', () => {
  const ahora = new Date();

  it.each([PlanSuscripcion.BASICO, PlanSuscripcion.PREMIUM])(
    'iniciar una suscripción activa con el plan %s',
    (plan) => {
      const resultado = Suscripcion.iniciar('sus-001', plan, ahora);

      expect(resultado.isRight()).toBe(true);
      expect(resultado.value).toMatchObject({
        id: 'sus-001',
        plan,
        estado: EstadoSuscripcion.ACTIVA,
        vigencia: {
          inicio: ahora,
        },
      });
    },
  );

  it('rechazar plan que no existe', () => {
    const resultado = Suscripcion.iniciar('sus-001', 'GOLD' as PlanSuscripcion, ahora);
    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(PlanInvalidoError);
  });

  it('rechaza un identificador vacío', () => {
    const resultado = Suscripcion.iniciar('', PlanSuscripcion.BASICO, ahora);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(DatoObligatorioError);
  });

  it('rechaza una fecha inválida', () => {
    const resultado = Suscripcion.iniciar('sus-1', PlanSuscripcion.BASICO, new Date(NaN));

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(PeriodoInvalidoError);
  });

  it('una suscripción cancelada no está activa', () => {
    const suscripcion = Suscripcion.reconstruir({
      id: 'sus-1',
      plan: PlanSuscripcion.BASICO,
      vigencia: Periodo.abierto(ahora),
      estado: EstadoSuscripcion.CANCELADA,
    });

    expect(suscripcion.estaActiva()).toBe(false);
  });
});
