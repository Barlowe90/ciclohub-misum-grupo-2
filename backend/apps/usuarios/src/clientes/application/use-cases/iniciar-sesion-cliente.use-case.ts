import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '../../../shared/application/ports/password-hasher.port';
import { TokenEmisor } from '../../../shared/application/ports/token-emisor.port';
import { CredencialesInvalidasError } from '../../../shared/domain/errors/credenciales-invalidas.error';
import { Email } from '../../../shared/domain/value-objects/email';
import { ClienteRepository } from '../../domain/repositories/cliente.repository';
import { IniciarSesionClienteCommand } from '../commands/iniciar-sesion-cliente.command';

export interface SesionCliente {
  accessToken: string;
}

@Injectable()
export class IniciarSesionClienteUseCase {
  constructor(
    private readonly clientes: ClienteRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenEmisor: TokenEmisor,
  ) {}

  async ejecutar(command: IniciarSesionClienteCommand): Promise<SesionCliente> {
    const cliente = await this.clientes.buscarPorEmail(Email.crear(command.email));
    if (!cliente) {
      throw new CredencialesInvalidasError();
    }

    const passwordCorrecta = await this.passwordHasher.verificar(
      command.password,
      cliente.passwordHash,
    );
    if (!passwordCorrecta || !cliente.estaActivo()) {
      throw new CredencialesInvalidasError();
    }

    const accessToken = await this.tokenEmisor.emitir({
      sub: cliente.id,
      rol: 'CLIENTE',
      gestorId: cliente.gestorId,
    });
    return { accessToken };
  }
}
