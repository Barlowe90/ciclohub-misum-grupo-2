import { Either, EventBus, left, right } from '@app/shared-kernel';
import { ErrorActivacionGestor } from '../../domain/aggregates/gestor';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { LimitesPlan, PlanSuscripcion } from '../../domain/enums/plan-suscripcion';
import { GestorNoEncontradoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { ActivarGestorCommand } from '../commands/activar-gestor.command';

export type ErrorActivarGestor = GestorNoEncontradoError | ErrorActivacionGestor;

export interface GestorActivado {
  id: string;
  nombre: string;
  cif: string;
  estado: EstadoGestor;
  plan: PlanSuscripcion;
  limites: LimitesPlan | null;
}

@Injectable()
export class ActivarGestorUseCase {
  constructor(
    private readonly gestores: GestorRepository,
    private readonly bus: EventBus,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(
    command: ActivarGestorCommand,
  ): Promise<Either<ErrorActivarGestor, GestorActivado>> {
    const gestor = await this.gestores.buscarPorId(command.gestorId);
    if (!gestor) {
      return left(new GestorNoEncontradoError(command.gestorId));
    }

    const activacion = gestor.activar(command.plan, randomUUID(), this.reloj.ahora());
    if (activacion.isLeft()) {
      return left(activacion.value);
    }

    const guardado = await this.gestores.guardarActivacion(gestor);
    if (guardado.isLeft()) {
      return left(guardado.value);
    }

    await this.bus.publicar(gestor.extraerEventos());

    return right({
      id: gestor.id,
      nombre: gestor.nombre,
      cif: gestor.cif,
      estado: gestor.estado,
      plan: command.plan,
      limites: gestor.limites(),
    });
  }
}
