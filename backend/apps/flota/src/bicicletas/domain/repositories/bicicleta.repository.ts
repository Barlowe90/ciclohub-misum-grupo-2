import { Bicicleta } from '../aggregates/bicicleta';
import { EstadoBicicleta } from '../enums/estado-bicicleta';

/** Puerto de persistencia; la implementación vive en infrastructure/out/persistence. */
export abstract class BicicletaRepository {
  abstract buscarPorIdYGestor(id: string, gestorId: string): Promise<Bicicleta | null>;

  abstract guardar(bicicleta: Bicicleta): Promise<void>;

  abstract actualizarBaja(
    bicicleta: Bicicleta,
    estadoAnterior: EstadoBicicleta,
    estacionId?: string,
  ): Promise<void>;
}
