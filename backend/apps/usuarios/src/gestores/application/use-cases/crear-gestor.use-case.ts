import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { Gestor } from '../../domain/aggregates/gestor';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { PoliticaUso } from '../../domain/value-objects/politica-uso';
import { CrearGestorCommand } from '../commands/crear-gestor.command';

export interface GestorCreado {
  id: string;
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  estado: EstadoGestor;
}

@Injectable()
export class CrearGestorUseCase {
  constructor(
    private readonly gestores: GestorRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(command: CrearGestorCommand): Promise<GestorCreado> {
    const gestor = Gestor.registrar(
      {
        ...command,
        id: randomUUID(),
        politicaUso: PoliticaUso.crear(command.politicaUso),
      },
      this.reloj.ahora(),
    );

    await this.gestores.guardar(gestor);

    return {
      id: gestor.id,
      nombre: gestor.nombre,
      cif: gestor.cif,
      tipo: gestor.tipo,
      estado: gestor.estado,
    };
  }
}
