import { Injectable } from '@nestjs/common';
import { LimitesUsoRepository } from '../../domain/repositories/limites-uso.repository';
import { LimitesUso } from '../../domain/value-objects/limites-uso';

/** Guarda los límites que fija cada gestor en usuarios. */
@Injectable()
export class GuardarLimitesUsoUseCase {
  constructor(private readonly limitesUso: LimitesUsoRepository) {}

  async ejecutar(gestorId: string, limites: LimitesUso): Promise<void> {
    await this.limitesUso.guardar(gestorId, limites);
  }
}
