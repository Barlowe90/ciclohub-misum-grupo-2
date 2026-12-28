import { Injectable } from '@nestjs/common';
import { GestorFlota } from '../../domain/entities/gestor-flota';
import { GestorFlotaRepository } from '../../domain/repositories/gestor-flota.repository';
import { SincronizarGestorCommand } from '../commands/sincronizar-gestor.command';

/** Actualiza la copia local. Lo llamará el consumidor de eventos de usuarios. */
@Injectable()
export class SincronizarGestorUseCase {
  constructor(private readonly gestores: GestorFlotaRepository) {}

  async ejecutar({ gestorId, plan, activo }: SincronizarGestorCommand): Promise<void> {
    await this.gestores.guardar(GestorFlota.reconstruir({ id: gestorId, plan, activo }));
  }
}
