import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import {
  GestorNoActivoError,
  GestorNoEncontradoError,
} from '../../domain/errors/codigo-activacion.errors';
import { CodigoActivacionRepository } from '../../domain/repositories/codigo-activacion.repository';

export type ErrorListarCodigos = GestorNoEncontradoError | GestorNoActivoError;

/** No incluye el código, solo se guarda su hash. */
export interface CodigoPendiente {
  id: string;
  email: string;
  validoHasta: Date;
}

@Injectable()
export class ListarCodigosPendientesUseCase {
  constructor(
    private readonly gestores: GestorRepository,
    private readonly codigos: CodigoActivacionRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(gestorId: string): Promise<Either<ErrorListarCodigos, CodigoPendiente[]>> {
    const gestor = await this.gestores.buscarPorId(gestorId);
    if (!gestor) {
      return left(new GestorNoEncontradoError(gestorId));
    }
    if (!gestor.estaActivo()) {
      return left(new GestorNoActivoError(gestor.id));
    }

    const pendientes = await this.codigos.buscarPendientes(gestor.id, this.reloj.ahora());
    return right(
      pendientes.map((codigo) => ({
        id: codigo.id,
        email: codigo.email.valor,
        validoHasta: codigo.validez.fin as Date,
      })),
    );
  }
}
