import { Either, left, right } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { ConsultaClientes, InformacionCliente } from '../ports/consulta-clientes.port';
import { ListarClientesQuery } from '../queries/listar-clientes.query';
import { comprobarGestor, ErrorGestor } from './comprobar-gestor';

@Injectable()
export class ListarClientesUseCase {
  constructor(
    private readonly gestores: GestorRepository,
    private readonly clientes: ConsultaClientes,
  ) {}

  async ejecutar(query: ListarClientesQuery): Promise<Either<ErrorGestor, InformacionCliente[]>> {
    const gestor = await comprobarGestor(this.gestores, query.gestorId);
    if (gestor.isLeft()) {
      return left(gestor.value);
    }

    /** Una búsqueda vacía equivale a listar todos. */
    const busqueda = query.busqueda?.trim() || undefined;
    return right(await this.clientes.listar(query.gestorId, busqueda));
  }
}
