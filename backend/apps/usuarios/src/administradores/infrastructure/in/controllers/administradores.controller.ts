import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  IniciarSesionAdministradorUseCase,
  SesionAdministrador,
} from '../../../application/use-cases/iniciar-sesion-administrador.use-case';
import { CredencialesInvalidasError } from '../../../../shared/domain/errors/credenciales-invalidas.error';

interface IniciarSesionRequest {
  email?: unknown;
  password?: unknown;
}

@Controller('administradores')
export class AdministradoresController {
  constructor(private readonly iniciarSesion: IniciarSesionAdministradorUseCase) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: IniciarSesionRequest | undefined): Promise<SesionAdministrador> {
    const { email, password } = body ?? {};
    if (!esTextoNoVacio(email) || !esTextoNoVacio(password)) {
      throw new BadRequestException('El email y la contraseña son obligatorios');
    }

    try {
      return await this.iniciarSesion.ejecutar({ email, password });
    } catch (error) {
      if (error instanceof CredencialesInvalidasError) {
        throw new UnauthorizedException(error.message);
      }
      throw error;
    }
  }
}

const esTextoNoVacio = (valor: unknown): valor is string =>
  typeof valor === 'string' && valor.trim().length > 0;
