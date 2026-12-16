import { Email } from '../../../shared/domain/value-objects/email';
import { EstadoAdministrador } from '../enums/estado-administrador';

export interface AdministradorProps {
  id: string;
  email: Email;
  nombre: string;
  passwordHash: string;
  estado: EstadoAdministrador;
  fechaAlta: Date;
  fechaBaja?: Date;
}

/**
 * Miembro del equipo de CicloHub. No pertenece a ningún gestor.
 * Los administradores los crea el equipo mediante un script, no la aplicación.
 */
export class Administrador {
  private constructor(private readonly props: AdministradorProps) {}

  static reconstruir(props: AdministradorProps): Administrador {
    return new Administrador({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }

  estaActivo(): boolean {
    return this.props.estado === EstadoAdministrador.ACTIVO;
  }
}
