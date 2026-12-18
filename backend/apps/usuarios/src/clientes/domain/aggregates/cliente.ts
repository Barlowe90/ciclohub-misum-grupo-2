import { AggregateRoot, textoObligatorio } from '@app/shared-kernel';
import { Email } from '../../../shared/domain/value-objects/email';
import { EstadoUsuario } from '../enums/estado-usuario';
import { Idioma } from '../enums/idioma';
import { TextoDemasiadoLargoError } from '../errors/cliente.errors';
import { ClienteRegistrado } from '../events/cliente.events';
import { FechaNacimiento } from '../value-objects/fecha-nacimiento';
import { Telefono } from '../value-objects/telefono';

export const LONGITUD_MAXIMA_NOMBRE = 100;
export const LONGITUD_MAXIMA_APELLIDOS = 150;

export interface ClienteProps {
  id: string;
  gestorId: string;
  email: Email;
  nombre: string;
  apellidos: string;
  telefono: Telefono;
  fechaNacimiento: FechaNacimiento;
  idioma: Idioma;
  estado: EstadoUsuario;
  fechaAlta: Date;
}

export interface RegistrarClienteDatos {
  id: string;
  gestorId: string;
  email: string;
  nombre: string;
  apellidos: string;
  telefono: string;
  fechaNacimiento: Date;
  idioma?: Idioma;
}

/**
 * Usuario final que alquila y reserva bicicletas. Se da de alta él mismo con
 * el código de activación que le facilita su gestor.
 */
export class Cliente extends AggregateRoot {
  private constructor(private props: ClienteProps) {
    super();
  }

  /** Crea el cliente en estado ACTIVO y registra el evento. */
  static registrar(datos: RegistrarClienteDatos, ahora: Date = new Date()): Cliente {
    const cliente = new Cliente({
      id: textoObligatorio(datos.id, 'id'),
      gestorId: textoObligatorio(datos.gestorId, 'gestorId'),
      email: Email.crear(textoObligatorio(datos.email, 'email')),
      nombre: textoConLimite(datos.nombre, 'nombre', LONGITUD_MAXIMA_NOMBRE),
      apellidos: textoConLimite(datos.apellidos, 'apellidos', LONGITUD_MAXIMA_APELLIDOS),
      telefono: Telefono.crear(textoObligatorio(datos.telefono, 'telefono')),
      fechaNacimiento: FechaNacimiento.crear(datos.fechaNacimiento, ahora),
      idioma: datos.idioma ?? Idioma.ES,
      estado: EstadoUsuario.ACTIVO,
      fechaAlta: new Date(ahora),
    });
    cliente.registrar(
      new ClienteRegistrado(cliente.id, ahora, cliente.gestorId, cliente.email.valor),
    );
    return cliente;
  }

  static reconstruir(props: ClienteProps): Cliente {
    return new Cliente({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get gestorId(): string {
    return this.props.gestorId;
  }

  get email(): Email {
    return this.props.email;
  }

  get nombre(): string {
    return this.props.nombre;
  }

  get apellidos(): string {
    return this.props.apellidos;
  }

  get telefono(): Telefono {
    return this.props.telefono;
  }

  get fechaNacimiento(): FechaNacimiento {
    return this.props.fechaNacimiento;
  }

  get idioma(): Idioma {
    return this.props.idioma;
  }

  get estado(): EstadoUsuario {
    return this.props.estado;
  }

  get fechaAlta(): Date {
    return new Date(this.props.fechaAlta);
  }
}

const textoConLimite = (valor: string, campo: string, longitudMaxima: number): string => {
  const limpio = textoObligatorio(valor, campo);
  if (limpio.length > longitudMaxima) {
    throw new TextoDemasiadoLargoError(campo, longitudMaxima);
  }
  return limpio;
};
