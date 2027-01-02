import { Either, EventBus, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { Alquiler } from '../../domain/aggregates/alquiler';
import { CuentaUsuario } from '../../domain/entities/cuenta-usuario';
import { MotivoRechazo } from '../../domain/enums/motivo-rechazo';
import {
  ErrorAlquilerNoPermitido,
  LimitesUsoNoConfiguradosError,
} from '../../domain/errors/alquiler.errors';
import { AlquilerRepository } from '../../domain/repositories/alquiler.repository';
import { CuentaUsuarioRepository } from '../../domain/repositories/cuenta-usuario.repository';
import { LimitesUsoRepository } from '../../domain/repositories/limites-uso.repository';
import { inicioDeLaSemana, inicioDelDia } from '../../domain/services/calendario';
import { SolicitarAlquilerCommand } from '../commands/solicitar-alquiler.command';

export type ErrorSolicitarAlquiler = ErrorAlquilerNoPermitido | LimitesUsoNoConfiguradosError;

/** Guarda la solicitud y pide la bicicleta a flota */
@Injectable()
export class SolicitarAlquilerUseCase {
  constructor(
    private readonly alquileres: AlquilerRepository,
    private readonly cuentas: CuentaUsuarioRepository,
    private readonly limitesUso: LimitesUsoRepository,
    private readonly bus: EventBus,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(
    command: SolicitarAlquilerCommand,
  ): Promise<Either<ErrorSolicitarAlquiler, Alquiler>> {
    const ahora = this.reloj.ahora();

    const limites = await this.limitesUso.buscarPorGestor(command.gestorId);
    if (!limites) {
      return left(new LimitesUsoNoConfiguradosError());
    }

    const cuenta = await this.obtenerCuenta(command.usuarioId, ahora);
    const permitido = cuenta.comprobarNuevoAlquiler(limites);
    if (permitido.isLeft()) {
      return left(permitido.value);
    }

    const alquiler = Alquiler.solicitar({ id: randomUUID(), ...command }, ahora);
    await this.alquileres.crear(alquiler);

    try {
      await this.bus.publicar(alquiler.extraerEventos());
    } catch (error) {
      // Se rechaza si no funcionan los eventos
      alquiler.rechazar(MotivoRechazo.SOLICITUD_NO_ENVIADA);
      await this.alquileres.actualizar(alquiler);
      throw error;
    }

    return right(alquiler);
  }

  /** Junta bloqueo, alquiler en curso y usos diarios y semanales. */
  private async obtenerCuenta(usuarioId: string, ahora: Date): Promise<CuentaUsuario> {
    const semana = inicioDeLaSemana(ahora);
    const recientes = await this.alquileres.buscarRecientes(usuarioId, semana);

    return CuentaUsuario.reconstruir({
      usuarioId,
      bloqueado: await this.cuentas.estaBloqueado(usuarioId),
      alquilerActivoId: recientes.find((alquiler) => alquiler.enCurso)?.id,
      usoDiarioMin: sumarMinutos(recientes, inicioDelDia(ahora)),
      usoSemanalMin: sumarMinutos(recientes, semana),
    });
  }
}

const sumarMinutos = (alquileres: Alquiler[], desde: Date): number =>
  alquileres.reduce((total, alquiler) => total + alquiler.minutosDesde(desde), 0);
