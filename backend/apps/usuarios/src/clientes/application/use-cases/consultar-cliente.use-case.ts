import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { ClienteNoEncontradoError } from '../../domain/errors/cliente.errors';
import { ConsultaClientes, InformacionCliente } from '../ports/consulta-clientes.port';
import { ConsultarClienteQuery } from '../queries/consultar-cliente.query';
import { comprobarGestor, ErrorGestor } from './comprobar-gestor';

export type ErrorConsultarCliente = ErrorGestor | ClienteNoEncontradoError;

@Injectable()
export class ConsultarClienteUseCase {
  constructor(
    private readonly gestores: GestorRepository,
    private readonly clientes: ConsultaClientes,
  ) {}

  async ejecutar(
    query: ConsultarClienteQuery,
  ): Promise<Either<ErrorConsultarCliente, InformacionCliente>> {
    const gestor = await comprobarGestor(this.gestores, query.gestorId);
    if (gestor.isLeft()) {
      return left(gestor.value);
    }

    const cliente = await this.clientes.buscarPorId(query.gestorId, query.clienteId);
    return cliente ? right(cliente) : left(new ClienteNoEncontradoError(query.clienteId));
  }
}
