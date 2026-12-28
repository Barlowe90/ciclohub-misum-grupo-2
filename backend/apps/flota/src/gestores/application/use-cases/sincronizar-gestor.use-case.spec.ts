import { GestorFlota } from '../../domain/entities/gestor-flota';
import { PlanSuscripcion } from '../../domain/enums/plan-suscripcion';
import { SincronizarGestorUseCase } from './sincronizar-gestor.use-case';

describe('SincronizarGestorUseCase', () => {
  it('guarda la copia del gestor con su plan y su estado', async () => {
    const guardar = jest.fn().mockResolvedValue(undefined);

    await new SincronizarGestorUseCase({ guardar }).ejecutar({
      gestorId: 'gestor-1',
      plan: PlanSuscripcion.PREMIUM,
      activo: false,
    });

    expect(guardar).toHaveBeenCalledTimes(1);
    expect(guardar).toHaveBeenCalledWith(
      GestorFlota.reconstruir({ id: 'gestor-1', plan: PlanSuscripcion.PREMIUM, activo: false }),
    );
  });
});
