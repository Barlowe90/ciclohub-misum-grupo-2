import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { GestorNoEncontradoError } from '../../../gestores/domain/errors/gestor.errors';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { PasswordHasher } from '../../../shared/application/ports/password-hasher.port';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { ErrorDarDeAltaOperario, Operario } from '../../domain/aggregates/operario';
import {
  GestorNoActivoError,
  OperarioYaRegistradoError,
} from '../../domain/errors/operario.errors';
import { OperarioRepository } from '../../domain/repositories/operario.repository';
import { AltaOperarioCommand } from '../commands/alta-operario.command';

export type ErrorAltaOperario =
  | GestorNoEncontradoError
  | GestorNoActivoError
  | ErrorDarDeAltaOperario
  | OperarioYaRegistradoError;

/** Confirmación del alta. No incluye la contraseña. */
export interface OperarioCreado {
  id: string;
  gestorId: string;
  nombre: string;
  email: string;
  rol: string;
  estado: EstadoUsuario;
  fechaAlta: Date;
}

@Injectable()
export class AltaOperarioUseCase {
  constructor(
    private readonly gestores: GestorRepository,
    private readonly operarios: OperarioRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(command: AltaOperarioCommand): Promise<Either<ErrorAltaOperario, OperarioCreado>> {
    const gestor = await this.gestores.buscarPorId(command.gestorId);
    if (!gestor) {
      return left(new GestorNoEncontradoError(command.gestorId));
    }
    if (!gestor.estaActivo()) {
      return left(new GestorNoActivoError(gestor.id));
    }

    const alta = Operario.darDeAlta(
      {
        id: randomUUID(),
        gestorId: gestor.id,
        nombre: command.nombre,
        email: command.email,
        passwordHash: await this.passwordHasher.hashear(command.password),
      },
      this.reloj.ahora(),
    );
    if (alta.isLeft()) {
      return left(alta.value);
    }

    const operario = alta.value;
    const guardado = await this.operarios.guardarNuevo(operario);
    if (guardado.isLeft()) {
      return left(guardado.value);
    }

    return right({
      id: operario.id,
      gestorId: operario.gestorId,
      nombre: operario.nombre,
      email: operario.email.valor,
      rol: operario.rol,
      estado: operario.estado,
      fechaAlta: operario.fechaAlta,
    });
  }
}
