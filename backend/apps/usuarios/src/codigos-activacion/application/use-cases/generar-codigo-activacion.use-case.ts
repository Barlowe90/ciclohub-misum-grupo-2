import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { CodigoActivacion } from '../../domain/aggregates/codigo-activacion';
import {
  CodigoNoUnicoError,
  GestorNoActivoError,
  GestorNoEncontradoError,
} from '../../domain/errors/codigo-activacion.errors';
import { CodigoActivacionRepository } from '../../domain/repositories/codigo-activacion.repository';
import { GenerarCodigoActivacionCommand } from '../commands/generar-codigo-activacion.command';
import { GeneradorCodigo } from '../ports/generador-codigo.port';
import { HashCodigo } from '../ports/hash-codigo.port';
import { Email } from '../../../shared/domain/value-objects/email';

export const DIAS_VALIDEZ_CODIGO = 7;
export const MAX_INTENTOS_CODIGO_UNICO = 3;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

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
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(command: GenerarCodigoActivacionCommand): Promise<CodigoActivacionGenerado> {
    const gestor = await this.gestores.buscarPorId(command.gestorId);
    if (!gestor) {
      throw new GestorNoEncontradoError(command.gestorId);
    }
    if (!gestor.estaActivo()) {
      throw new GestorNoActivoError(gestor.id);
    }

    const email = Email.crear(command.email);
    const { codigo, codigoHash } = await this.generarCodigoUnico();
    const ahora = this.reloj.ahora();
    const validoHasta = new Date(ahora.getTime() + DIAS_VALIDEZ_CODIGO * MS_POR_DIA);
    const codigoActivacion = CodigoActivacion.emitir(
      { id: randomUUID(), gestorId: gestor.id, email, codigoHash, validoHasta },
      ahora,
    );

    await this.codigos.guardar(codigoActivacion);
    return { id: codigoActivacion.id, codigo, validoHasta };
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
