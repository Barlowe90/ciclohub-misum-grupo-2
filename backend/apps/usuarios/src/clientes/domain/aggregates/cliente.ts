import { textoObligatorio } from '@app/shared-kernel';
import { CodigoActivacion } from '../../../codigos-activacion/domain/aggregates/codigo-activacion';
import { Usuario, UsuarioProps } from '../../../shared/domain/aggregates/usuario';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { Email } from '../../../shared/domain/value-objects/email';
import { Idioma } from '../enums/idioma';
import {
  CodigoActivacionInvalidoError,
  FechaNacimientoInvalidaError,
  TextoDemasiadoLargoError,
} from '../errors/cliente.errors';
import { ClienteRegistrado } from '../events/cliente.events';
import { Telefono } from '../value-objects/telefono';

export const LONGITUD_MAXIMA_NOMBRE = 100;
export const LONGITUD_MAXIMA_APELLIDOS = 150;

export interface ClienteProps extends UsuarioProps {
  passwordHash: string;
  apellidos: string;
  fechaNacimiento: Date;
  telefono: Telefono;
  idioma: Idioma;
}

/** Datos que introduce el usuario al activar su cuenta. */
export interface ActivarClienteDatos {
  id: string;
  email: string;
  passwordHash: string;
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
export class Cliente extends Usuario<ClienteProps> {
  private constructor(props: ClienteProps) {
    super(props);
  }

  /**
   * Crea el cliente en estado ACTIVO dentro del gestor que emitió el código y
   * canjea el código. El código es personal: solo sirve para el email al que se
   * envió. Si algún dato no es válido, el código no se toca.
   */
  static activarConCodigo(
    codigo: CodigoActivacion,
    datos: ActivarClienteDatos,
    ahora: Date = new Date(),
  ): Cliente {
    if (!codigo.puedeCanjearse(ahora)) {
      throw new CodigoActivacionInvalidoError();
    }

    const cliente = new Cliente({
      id: textoObligatorio(datos.id, 'id'),
      gestorId: codigo.gestorId,
      email: Email.crear(textoObligatorio(datos.email, 'email')),
      passwordHash: textoObligatorio(datos.passwordHash, 'passwordHash'),
      nombre: textoConLimite(datos.nombre, 'nombre', LONGITUD_MAXIMA_NOMBRE),
      apellidos: textoConLimite(datos.apellidos, 'apellidos', LONGITUD_MAXIMA_APELLIDOS),
      telefono: Telefono.crear(textoObligatorio(datos.telefono, 'telefono')),
      fechaNacimiento: fechaNacimientoValida(datos.fechaNacimiento, ahora),
      idioma: datos.idioma ?? Idioma.ES,
      estado: EstadoUsuario.ACTIVO,
      fechaAlta: new Date(ahora),
    });

    if (!cliente.email.equals(codigo.email)) {
      throw new CodigoActivacionInvalidoError();
    }

    codigo.canjear(cliente.id, ahora);
    cliente.registrar(
      new ClienteRegistrado(cliente.id, ahora, cliente.gestorId, cliente.email.valor),
    );
    return cliente;
  }

  static reconstruir(props: ClienteProps): Cliente {
    return new Cliente({ ...props });
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  get apellidos(): string {
    return this.props.apellidos;
  }

  get fechaNacimiento(): Date {
    return new Date(this.props.fechaNacimiento);
  }

  get telefono(): Telefono {
    return this.props.telefono;
  }

  get idioma(): Idioma {
    return this.props.idioma;
  }
}

const textoConLimite = (valor: string, campo: string, longitudMaxima: number): string => {
  const limpio = textoObligatorio(valor, campo);
  if (limpio.length > longitudMaxima) {
    throw new TextoDemasiadoLargoError(campo, longitudMaxima);
  }
  return limpio;
};

/** Fecha válida y no posterior a `ahora`. */
const fechaNacimientoValida = (fecha: Date, ahora: Date): Date => {
  if (!(fecha instanceof Date) || Number.isNaN(fecha.getTime()) || fecha > ahora) {
    throw new FechaNacimientoInvalidaError();
  }
  return new Date(fecha);
};
