import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { Gestor } from '../../domain/aggregates/gestor';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { PlanSuscripcion } from '../../domain/enums/plan-suscripcion';
import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { GestorNoEncontradoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { PoliticaUso } from '../../domain/value-objects/politica-uso';

/** Plan es null mientras el gestor no se haya activado. */
export interface GestorConsultado {
  id: string;
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  estado: EstadoGestor;
  plan: PlanSuscripcion | null;
  politicaUso: PoliticaUso;
}

export const aGestorConsultado = (gestor: Gestor): GestorConsultado => ({
  id: gestor.id,
  nombre: gestor.nombre,
  cif: gestor.cif,
  tipo: gestor.tipo,
  estado: gestor.estado,
  plan: gestor.suscripcion?.plan ?? null,
  politicaUso: gestor.politicaUso,
});

@Injectable()
export class ConsultarGestorUseCase {
  constructor(private readonly gestores: GestorRepository) {}

  async ejecutar(id: string): Promise<Either<GestorNoEncontradoError, GestorConsultado>> {
    const gestor = await this.gestores.buscarPorId(id);

    return gestor ? right(aGestorConsultado(gestor)) : left(new GestorNoEncontradoError(id));
  }
}
