import { Either, left, right, TransicionInvalidaError } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { GestorNoEncontradoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';

export type ErrorBajaGestor = GestorNoEncontradoError | TransicionInvalidaError;

export interface BajaGestorRespuesta {
  id: string;
  nombre: string;
  estado: EstadoGestor;
  fechaBaja: Date;
}

@Injectable()
export class BajaGestorUseCase {
  constructor(
    private readonly gestores: GestorRepository,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(gestorId: string): Promise<Either<ErrorBajaGestor, BajaGestorRespuesta>> {
    const gestor = await this.gestores.buscarPorId(gestorId);
    if (!gestor) {
      return left(new GestorNoEncontradoError(gestorId));
    }

    const fechaBaja = this.reloj.ahora();
    const baja = gestor.darDeBaja(fechaBaja);
    if (baja.isLeft()) {
      return left(baja.value);
    }

    await this.gestores.guardar(gestor);

    return right({ id: gestor.id, nombre: gestor.nombre, estado: gestor.estado, fechaBaja });
  }
}
