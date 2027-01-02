import { LimitesUso } from '../value-objects/limites-uso';

export abstract class LimitesUsoRepository {
  abstract buscarPorGestor(gestorId: string): Promise<LimitesUso | null>;
  abstract guardar(gestorId: string, limites: LimitesUso): Promise<void>;
}
