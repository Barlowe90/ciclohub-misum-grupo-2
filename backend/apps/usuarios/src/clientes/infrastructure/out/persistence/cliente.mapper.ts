import { Email } from '../../../../shared/domain/value-objects/email';
import { Cliente } from '../../../domain/aggregates/cliente';
import { EstadoUsuario } from '../../../domain/enums/estado-usuario';
import { Idioma } from '../../../domain/enums/idioma';
import { FechaNacimiento } from '../../../domain/value-objects/fecha-nacimiento';
import { Telefono } from '../../../domain/value-objects/telefono';
import { ClienteEntity } from './cliente.entity';

export const ClienteMapper = {
  aDominio(fila: ClienteEntity): Cliente {
    return Cliente.reconstruir({
      id: fila.id,
      gestorId: fila.gestorId,
      email: Email.crear(fila.email),
      nombre: fila.nombre,
      apellidos: fila.apellidos,
      telefono: Telefono.crear(fila.telefono),
      fechaNacimiento: FechaNacimiento.crear(new Date(`${fila.fechaNacimiento}T00:00:00Z`)),
      idioma: fila.idioma as Idioma,
      estado: fila.estado as EstadoUsuario,
      fechaAlta: fila.fechaAlta,
    });
  },

  aEntidad(cliente: Cliente): ClienteEntity {
    const fila = new ClienteEntity();
    fila.id = cliente.id;
    fila.gestorId = cliente.gestorId;
    fila.email = cliente.email.valor;
    fila.nombre = cliente.nombre;
    fila.apellidos = cliente.apellidos;
    fila.telefono = cliente.telefono.valor;
    fila.fechaNacimiento = cliente.fechaNacimiento.valor.toISOString().slice(0, 10);
    fila.idioma = cliente.idioma;
    fila.estado = cliente.estado;
    fila.fechaAlta = cliente.fechaAlta;
    return fila;
  },
};
