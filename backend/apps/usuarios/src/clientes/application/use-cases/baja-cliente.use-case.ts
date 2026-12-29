import { Injectable } from '@nestjs/common';
import { ClienteRepository } from '../../domain/repositories/cliente.repository';

export interface BajaClienteRespuesta {
  clienteId: string;
  gestorId: string;
  mensaje: string;
}

@Injectable()
export class BajaClienteUseCase {
  constructor(private readonly clientes: ClienteRepository) {}
  async ejecutar(command: BajaClienteCommand): Promise<BajaClienteRespuesta> {
    const clienteId = command.clienteId;
    const gestorId = command.gestorId;
    // comprobar que como gestor tengo a este cliente recuperandolo de la db
    if (!(await this.clientes.buscarPorId(clienteId))) {
      // lanzar error de cliente no encontrado
    }
    // si es mi cliente llamo a dar de baja y termino
    // donde compruebo que ese cliente es de ese gestor?
  }
}
