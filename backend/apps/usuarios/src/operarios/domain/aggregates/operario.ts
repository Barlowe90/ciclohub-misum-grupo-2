import { DatoObligatorioError, Either, left, right } from '@app/shared-kernel';
import { Usuario, UsuarioProps } from '../../../shared/domain/aggregates/usuario';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';
import { Email } from '../../../shared/domain/value-objects/email';
import { NombreDemasiadoLargoError } from '../errors/operario.errors';
import { OperarioDadoDeAlta } from '../events/operario.events';

export const LONGITUD_MAXIMA_NOMBRE = 150;

/** Rol con el que los guards autorizan a los operarios. */
export const ROL_OPERARIO = 'OPERARIO';

export type ErrorDarDeAltaOperario =
  DatoObligatorioError | NombreDemasiadoLargoError | EmailInvalidoError;

export interface OperarioProps extends UsuarioProps {
  passwordHash: string;
}

export interface DarDeAltaOperarioDatos {
  id: string;
  gestorId: string;
  nombre: string;
  email: string;
  passwordHash: string;
}

/** Trabajador que se encarga del mantenimiento. Lo da de alta su gestor. */
export class Operario extends Usuario<OperarioProps> {
  private constructor(props: OperarioProps) {
    super(props);
  }

  /** Crea el operario en estado ACTIVO dentro del gestor indicado. */
  static darDeAlta(
    datos: DarDeAltaOperarioDatos,
    ahora: Date,
  ): Either<ErrorDarDeAltaOperario, Operario> {
    for (const campo of ['id', 'gestorId', 'nombre', 'email', 'passwordHash'] as const) {
      if (typeof datos[campo] !== 'string' || datos[campo].trim() === '') {
        return left(new DatoObligatorioError(campo));
      }
    }

    const nombre = datos.nombre.trim();
    if (nombre.length > LONGITUD_MAXIMA_NOMBRE) {
      return left(new NombreDemasiadoLargoError(LONGITUD_MAXIMA_NOMBRE));
    }

    const email = crearEmail(datos.email);
    if (email.isLeft()) {
      return left(email.value);
    }

    const operario = new Operario({
      id: datos.id,
      gestorId: datos.gestorId,
      nombre,
      email: email.value,
      passwordHash: datos.passwordHash,
      estado: EstadoUsuario.ACTIVO,
      fechaAlta: new Date(ahora),
    });
    operario.registrar(new OperarioDadoDeAlta(operario.id, ahora, operario.gestorId));
    return right(operario);
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  /** Todos los operarios tienen el mismo rol: no se guarda ni se puede elegir. */
  get rol(): typeof ROL_OPERARIO {
    return ROL_OPERARIO;
  }
}

/** `Email.crear` lanza el error y se convierte en un resultado. */
const crearEmail = (valor: string): Either<EmailInvalidoError, Email> => {
  try {
    return right(Email.crear(valor));
  } catch (error) {
    if (error instanceof EmailInvalidoError) {
      return left(error);
    }
    throw error;
  }
};
