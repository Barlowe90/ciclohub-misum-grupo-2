import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { CodigoActivacion } from '../../domain/aggregates/codigo-activacion';
import {
  CodigoNoUnicoError,
  GestorNoActivoError,
  GestorNoEncontradoError,
  EnvioCodigoFallidoError,
} from '../../domain/errors/codigo-activacion.errors';
import { CodigoActivacionRepository } from '../../domain/repositories/codigo-activacion.repository';
import { GenerarCodigoActivacionCommand } from '../commands/generar-codigo-activacion.command';
import { GeneradorCodigo } from '../ports/generador-codigo.port';
import { HashCodigo } from '../ports/hash-codigo.port';
import { Email } from '../../../shared/domain/value-objects/email';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';
import { Either, left, right } from '@app/shared-kernel';
import { NotificadorCodigo } from '../ports/notificador-codigo.port';

export type ErrorGenerarCodigo =
  GestorNoEncontradoError | GestorNoActivoError | EmailInvalidoError | EnvioCodigoFallidoError;

export const DIAS_VALIDEZ_CODIGO = 7;
export const MAX_INTENTOS_CODIGO_UNICO = 3;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** `Email.crear` lanza el error y se convierte en un resultado. */
const crearEmail = (valor: string): Either<EmailInvalidoError, Email> => {
  try {
    return right(Email.crear(valor));
  } catch (error) {
    if (error instanceof EmailInvalidoError) {
      return left(error);
    }
    throw error;
  }
};

/** Respuesta del caso de uso.. */
export interface CodigoActivacionGenerado {
  id: string;
  codigo: string;
  validoHasta: Date;
}

@Injectable()
export class GenerarCodigoActivacionUseCase {
  constructor(
    private readonly gestores: GestorRepository,
    private readonly codigos: CodigoActivacionRepository,
    private readonly generador: GeneradorCodigo,
    private readonly hash: HashCodigo,
    private readonly notificador: NotificadorCodigo,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(
    command: GenerarCodigoActivacionCommand,
  ): Promise<Either<ErrorGenerarCodigo, CodigoActivacionGenerado>> {
    const gestor = await this.gestores.buscarPorId(command.gestorId);
    if (!gestor) {
      return left(new GestorNoEncontradoError(command.gestorId));
    }
    if (!gestor.estaActivo()) {
      return left(new GestorNoActivoError(gestor.id));
    }

    const email = crearEmail(command.email);
    if (email.isLeft()) {
      return left(email.value);
    }

    const { codigo, codigoHash } = await this.generarCodigoUnico();
    const ahora = this.reloj.ahora();
    const validoHasta = new Date(ahora.getTime() + DIAS_VALIDEZ_CODIGO * MS_POR_DIA);
    const codigoActivacion = CodigoActivacion.emitir(
      { id: randomUUID(), gestorId: gestor.id, email: email.value, codigoHash, validoHasta },
      ahora,
    );

    await this.codigos.guardar(codigoActivacion);
    const envio = await this.notificador.enviar({ email: email.value, codigo, validoHasta });
    if (envio.isLeft()) {
      codigoActivacion.revocar(ahora);
      await this.codigos.guardar(codigoActivacion);
      return left(envio.value);
    }

    // Si falla, el anterior código sigue sirviendo.
    await this.codigos.anularAnteriores(codigoActivacion);
    return right({ id: codigoActivacion.id, codigo, validoHasta });
  }

  /** Se repite en el caso de que el hash ya exista. */
  private async generarCodigoUnico(): Promise<{ codigo: string; codigoHash: string }> {
    for (let intento = 0; intento < MAX_INTENTOS_CODIGO_UNICO; intento += 1) {
      const codigo = this.generador.generar();
      const codigoHash = this.hash.calcular(codigo);
      /** Cuando no se obtiene resultado aseguramos que el código generado está libre. */
      if (!(await this.codigos.buscarPorHash(codigoHash))) {
        return { codigo, codigoHash };
      }
    }
    throw new CodigoNoUnicoError();
  }
}
