import { Injectable } from '@nestjs/common';
import { ClienteRepository } from '../../domain/repositories/cliente.repository';
import { Email } from 'apps/usuarios/src/shared/domain/value-objects/email';
import { BajaClienteCommand } from '../commands/baja-cliente.command';
import { Reloj } from '../../../shared/application/ports/reloj.port';
import { ClienteNoEncontrado } from '../../domain/errors/cliente.errors';

export interface BajaClienteRespuesta {
  clienteEmail: string;
  mensaje: string;
}

@Injectable()
export class BajaClienteUseCase {
  constructor(
    private readonly clientes: ClienteRepository,
    private readonly reloj: Reloj,
  ) {}
  async ejecutar(command: BajaClienteCommand, gestorId: string): Promise<BajaClienteRespuesta> {
    const clienteEmail = command.clienteEmail;
    const ahora = this.reloj.ahora();

    const cliente = await this.clientes.buscarPorEmailYGestor(Email.crear(clienteEmail), gestorId);

    if (cliente === null) {
      throw new ClienteNoEncontrado(clienteEmail);
    }

    cliente.darDeBaja(ahora);

    await this.clientes.actualizarBaja(cliente);

    return { clienteEmail, mensaje: 'cliente dado de baja' };
  }
}
