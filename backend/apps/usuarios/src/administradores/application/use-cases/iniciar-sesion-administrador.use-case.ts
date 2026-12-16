import { Injectable } from '@nestjs/common';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';
import { Email } from '../../../shared/domain/value-objects/email';
import { Administrador } from '../../domain/aggregates/administrador';
import { CredencialesInvalidasError } from '../../domain/errors/administrador.errors';
import { AdministradorRepository } from '../../domain/repositories/administrador.repository';
import { IniciarSesionAdministradorCommand } from '../commands/iniciar-sesion-administrador.command';
import { PasswordHasher } from '../ports/password-hasher.port';
import { ROL_ADMINISTRADOR, TokenEmisor } from '../ports/token-emisor.port';

export interface SesionAdministrador {
  accessToken: string;
}

@Injectable()
export class IniciarSesionAdministradorUseCase {
  constructor(
    private readonly administradores: AdministradorRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenEmisor: TokenEmisor,
  ) {}

  async ejecutar(command: IniciarSesionAdministradorCommand): Promise<SesionAdministrador> {
    const administrador = await this.buscarActivo(command.email);
    const credencialesValidas =
      administrador !== null &&
      (await this.passwordHasher.verificar(command.password, administrador.passwordHash));

    if (!administrador || !credencialesValidas) {
      throw new CredencialesInvalidasError();
    }

    const accessToken = await this.tokenEmisor.emitir({
      sub: administrador.id,
      rol: ROL_ADMINISTRADOR,
    });
    return { accessToken };
  }

  private async buscarActivo(email: string): Promise<Administrador | null> {
    let emailValido: Email;
    try {
      emailValido = Email.crear(email);
    } catch (error) {
      if (error instanceof EmailInvalidoError) {
        return null;
      }
      throw error;
    }

    const administrador = await this.administradores.buscarPorEmail(emailValido);
    return administrador?.estaActivo() ? administrador : null;
  }
}
