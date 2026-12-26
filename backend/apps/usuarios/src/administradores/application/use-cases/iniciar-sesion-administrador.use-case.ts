import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '../../../shared/application/ports/password-hasher.port';
import { TokenEmisor } from '../../../shared/application/ports/token-emisor.port';
import { CredencialesInvalidasError } from '../../../shared/domain/errors/credenciales-invalidas.error';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';
import { Email } from '../../../shared/domain/value-objects/email';
import { Administrador } from '../../domain/aggregates/administrador';
import { AdministradorRepository } from '../../domain/repositories/administrador.repository';
import { IniciarSesionAdministradorCommand } from '../commands/iniciar-sesion-administrador.command';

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
    const administrador = await this.buscarPorEmail(command.email);
    if (
      !administrador ||
      !(await this.passwordHasher.verificar(command.password, administrador.passwordHash))
    ) {
      throw new CredencialesInvalidasError();
    }

    return {
      accessToken: await this.tokenEmisor.emitir({ sub: administrador.id, rol: 'ADMIN' }),
    };
  }

  private buscarPorEmail(email: string): Promise<Administrador | null> {
    try {
      return this.administradores.buscarPorEmail(Email.crear(email));
    } catch (error) {
      if (error instanceof EmailInvalidoError) {
        return Promise.resolve(null);
      }
      throw error;
    }
  }
}
