import { Bicicleta } from './bicicleta';

/** Puerto de persistencia; la implementación vive en infrastructure/out/persistence. */
export abstract class BicicletaRepository {
  abstract buscarPorId(id: string): Promise<Bicicleta | null>;
  abstract buscarPorCodigo(gestorId: string, codigo: string): Promise<Bicicleta | null>;
  abstract guardar(bicicleta: Bicicleta): Promise<void>;
}
