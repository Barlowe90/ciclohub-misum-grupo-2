import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsSelect, Repository } from 'typeorm';
import { EstadoUsuario } from '../../../../shared/domain/enums/estado-usuario';
import {
  ConsultaClientes,
  InformacionCliente,
} from '../../../application/ports/consulta-clientes.port';
import { Idioma } from '../../../domain/enums/idioma';
import { ClienteEntity } from './cliente.entity';

/** Columnas que se leen: el hash de la contraseña no sale de la base de datos. */
const COLUMNAS = {
  id: true,
  nombre: true,
  apellidos: true,
  email: true,
  telefono: true,
  fechaNacimiento: true,
  idioma: true,
  estado: true,
  fechaAlta: true,
  fechaBaja: true,
} satisfies FindOptionsSelect<ClienteEntity>;

@Injectable()
export class TypeOrmConsultaClientes extends ConsultaClientes {
  constructor(
    @InjectRepository(ClienteEntity)
    private readonly repositorio: Repository<ClienteEntity>,
  ) {
    super();
  }

  async listar(gestorId: string, busqueda?: string): Promise<InformacionCliente[]> {
    const consulta = this.repositorio
      .createQueryBuilder('cliente')
      .select(Object.keys(COLUMNAS).map((columna) => `cliente.${columna}`))
      .where('cliente.gestorId = :gestorId', { gestorId });

    if (busqueda) {
      consulta.andWhere(
        `(cliente.nombre || ' ' || cliente.apellidos ILIKE :patron
          OR cliente.email ILIKE :patron
          OR cliente.telefono ILIKE :patron)`,
        { patron: `%${escaparPatron(busqueda)}%` },
      );
    }

    const filas = await consulta
      .orderBy('cliente.apellidos', 'ASC')
      .addOrderBy('cliente.nombre', 'ASC')
      .addOrderBy('cliente.id', 'ASC')
      .getMany();
    return filas.map(aInformacion);
  }

  async buscarPorId(gestorId: string, clienteId: string): Promise<InformacionCliente | null> {
    const fila = await this.repositorio.findOne({
      select: COLUMNAS,
      where: { id: clienteId, gestorId },
    });
    return fila ? aInformacion(fila) : null;
  }
}

/** `%` y `_` son comodines en ILIKE: se escapan para buscarlos como texto. */
const escaparPatron = (texto: string): string => texto.replace(/[\\%_]/g, '\\$&');

const aInformacion = (fila: ClienteEntity): InformacionCliente => ({
  id: fila.id,
  nombre: fila.nombre,
  apellidos: fila.apellidos,
  email: fila.email,
  telefono: fila.telefono,
  fechaNacimiento: fila.fechaNacimiento,
  idioma: fila.idioma as Idioma,
  estado: fila.estado as EstadoUsuario,
  fechaAlta: fila.fechaAlta,
  fechaBaja: fila.fechaBaja,
});
