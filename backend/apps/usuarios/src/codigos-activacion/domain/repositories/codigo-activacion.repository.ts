import { CodigoActivacion } from '../aggregates/codigo-activacion';

/** Puerto de persistencia, implementación en infrastructure/out/persistence. */
export abstract class CodigoActivacionRepository {
  abstract buscarPorId(id: string): Promise<CodigoActivacion | null>;
  abstract buscarPorHash(codigoHash: string): Promise<CodigoActivacion | null>;
  abstract guardar(codigo: CodigoActivacion): Promise<void>;
  abstract anularAnteriores(nuevo: CodigoActivacion): Promise<void>;
  abstract buscarPendientes(gestorId: string, ahora: Date): Promise<CodigoActivacion[]>;
}
