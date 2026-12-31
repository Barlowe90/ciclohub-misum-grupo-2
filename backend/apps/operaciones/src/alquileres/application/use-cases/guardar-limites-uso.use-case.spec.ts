import { GuardarLimitesUsoUseCase } from './guardar-limites-uso.use-case';

describe('GuardarLimitesUsoUseCase', () => {
  it('guarda los límites del gestor', async () => {
    const guardar = jest.fn();
    const casoDeUso = new GuardarLimitesUsoUseCase({ buscarPorGestor: jest.fn(), guardar });
    const limites = { limiteDiarioMin: 60, limiteSemanalMin: 180 };

    await casoDeUso.ejecutar('gestor-1', limites);

    expect(guardar).toHaveBeenCalledWith('gestor-1', limites);
  });
});
