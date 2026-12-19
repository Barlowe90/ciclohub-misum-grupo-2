import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { Gestor } from '../../domain/aggregates/gestor';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { LimitesPlan, PlanSuscripcion } from '../../domain/enums/plan-suscripcion';
import { GestorYaRegistradoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { PoliticaUso } from '../../domain/value-objects/politica-uso';
import { ActivarGestorCommand } from '../commands/activar-gestor.command';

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
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(command: ActivarGestorCommand): Promise<GestorActivado> {
    const gestor = this.crearGestor(command);

    const existente = await this.gestores.buscarPorCif(gestor.cif);

    if (existente) {
      throw new GestorYaRegistradoError(gestor.cif);
    }

    await this.gestores.guardar(gestor);

    return {
      id: gestor.id,
      nombre: gestor.nombre,
      cif: gestor.cif,
      estado: gestor.estado,
      plan: gestor.suscripcion.plan,
      limites: gestor.limites(),
    };
  }

  private crearGestor(command: ActivarGestorCommand) {
    return Gestor.registrar(
      {
        id: randomUUID(),
        nombre: command.nombre,
        cif: command.cif,
        tipo: command.tipo,
        plan: command.plan,
        suscripcionId: randomUUID(),
        politicaUso: PoliticaUso.crear(command.politicaUso),
      },
      this.reloj.ahora(),
    );
  }
}
