import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { HashCodigo } from '../../../codigos-activacion/application/ports/hash-codigo.port';
import { CodigoActivacionRepository } from '../../../codigos-activacion/domain/repositories/codigo-activacion.repository';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { Cliente } from '../../domain/aggregates/cliente';
import {
  CodigoActivacionInvalidoError,
  EmailYaRegistradoError,
} from '../../domain/errors/cliente.errors';
import { ClienteRepository } from '../../domain/repositories/cliente.repository';
import { RegistrarClienteCommand } from '../commands/registrar-cliente.command';
import { RegistroCuenta } from '../ports/registro-cuenta.port';

/** Respuesta del caso de uso. */
export interface ClienteRegistradoRespuesta {
  id: string;
  gestorId: string;
  email: string;
}

@Injectable()
export class RegistrarClienteUseCase {
  constructor(
    private readonly codigos: CodigoActivacionRepository,
    private readonly hash: HashCodigo,
    private readonly clientes: ClienteRepository,
    private readonly registro: RegistroCuenta,
    private readonly reloj: Reloj,
  ) {}

  async ejecutar(command: RegistrarClienteCommand): Promise<ClienteRegistradoRespuesta> {
    const ahora = this.reloj.ahora();

    /** Inexistente: mismo error que usado, revocado o caducado para no dar pistas. */
    const codigo = await this.codigos.buscarPorHash(this.hash.calcular(command.codigo));
    if (!codigo) {
      throw new CodigoActivacionInvalidoError();
    }

    /**
     * Valida los datos, asocia el cliente al gestor del código y lo canjea en
     * memoria. Nada se guarda hasta `registro.registrar`.
     */
    const cliente = Cliente.activarConCodigo(
      codigo,
      {
        id: randomUUID(),
        email: command.email,
        nombre: command.nombre,
        apellidos: command.apellidos,
        telefono: command.telefono,
        fechaNacimiento: command.fechaNacimiento,
        idioma: command.idioma,
      },
      ahora,
    );

    if (await this.clientes.existeEmailEnGestor(cliente.gestorId, cliente.email)) {
      throw new EmailYaRegistradoError(cliente.email.valor);
    }

    await this.registro.registrar(cliente, codigo);

    return { id: cliente.id, gestorId: cliente.gestorId, email: cliente.email.valor };
  }
}
