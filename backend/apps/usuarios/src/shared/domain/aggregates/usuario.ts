import { AggregateRoot, TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoUsuario } from '../enums/estado-usuario';
import { Email } from '../value-objects/email';
import { UsuarioDadoDeBaja } from '../events/usuario-events';

/** Datos comunes a todos los usuarios de un gestor. */
export interface UsuarioProps {
  id: string;
  gestorId: string;
  email: Email;
  nombre: string;
  estado: EstadoUsuario;
  fechaAlta: Date;
  fechaBaja?: Date;
}

/**
 * Persona que usa CicloHub en nombre de un gestor. Es abstracta: los usuarios
 * concretos son `Cliente` y, más adelante, `Operario`.
 * `identityId` se añadirá con la historia de inicio de sesión.
 */
export abstract class Usuario<P extends UsuarioProps = UsuarioProps> extends AggregateRoot {
  protected constructor(protected props: P) {
    super();
  }

  /** El gestor da de baja al usuario. */
  darDeBaja(ahora: Date = new Date()): void {
    this.exigirEstado([EstadoUsuario.ACTIVO], 'dar de baja');
    this.props.estado = EstadoUsuario.BAJA;
    this.props.fechaBaja = new Date(ahora);
    this.registrar(new UsuarioDadoDeBaja(this.id, ahora, this.gestorId));
  }

  protected exigirEstado(permitidos: EstadoUsuario[], operacion: string): void {
    if (!permitidos.includes(this.props.estado)) {
      throw new TransicionInvalidaError(this.constructor.name, this.props.estado, operacion);
    }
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

  get estado(): EstadoUsuario {
    return this.props.estado;
  }

  estaActivo(): boolean {
    return this.props.estado === EstadoUsuario.ACTIVO;
  }

  get fechaAlta(): Date {
    return new Date(this.props.fechaAlta);
  }

  get fechaBaja(): Date | undefined {
    return this.props.fechaBaja ? new Date(this.props.fechaBaja) : undefined;
  }
}
