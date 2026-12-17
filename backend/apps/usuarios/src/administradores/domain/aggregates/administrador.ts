import { Email } from '../../../shared/domain/value-objects/email';

export interface AdministradorProps {
  id: string;
  email: Email;
  nombre: string;
  passwordHash: string;
}

/**
 * Administrador
 */
export class Administrador {
  constructor(private readonly props: AdministradorProps) {}

  get id(): string {
    return this.props.id;
  }

  get passwordHash(): string {
    return this.props.passwordHash;
  }
}
