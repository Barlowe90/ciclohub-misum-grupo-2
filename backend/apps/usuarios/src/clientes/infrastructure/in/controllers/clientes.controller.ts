import { DomainError, TransicionInvalidaError } from '@app/shared-kernel';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
  UsePipes,
  ValidationPipe,
  Patch,
  UseGuards,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CredencialesInvalidasError } from '../../../../shared/domain/errors/credenciales-invalidas.error';
import {
  IniciarSesionClienteUseCase,
  SesionCliente,
} from '../../../application/use-cases/iniciar-sesion-cliente.use-case';
import {
  ClienteRegistradoRespuesta,
  RegistrarClienteUseCase,
} from '../../../application/use-cases/registrar-cliente.use-case';
import { ClienteNoEncontrado, EmailYaRegistradoError } from '../../../domain/errors/cliente.errors';
import { IniciarSesionClienteDto } from '../dto/iniciar-sesion-cliente.dto';
import { RegistrarClienteDto } from '../dto/registrar-cliente.dto';
import {
  BajaClienteUseCase,
  BajaClienteRespuesta,
} from '../../../application/use-cases/baja-cliente.use-case';
import { BajaClienteDto } from '../dto/baja-cliente.dto';
import { JwtAuthGuard, Rol, Roles, RolesGuard, UsuarioActual, UsuarioAutenticado } from '@app/auth';
import { isUUID } from 'class-validator';

@Controller('clientes')
export class ClientesController {
  constructor(
    private readonly registrarCliente: RegistrarClienteUseCase,
    private readonly iniciarSesion: IniciarSesionClienteUseCase,
    private readonly bajaCliente: BajaClienteUseCase,
  ) {}

  /** Público: el usuario aún no tiene cuenta, se identifica con el código de activación. */
  @Post('registro')
  @HttpCode(HttpStatus.CREATED)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async registrar(@Body() dto: RegistrarClienteDto): Promise<ClienteRegistradoRespuesta> {
    try {
      return await this.registrarCliente.ejecutar({
        ...dto,
        fechaNacimiento: new Date(dto.fechaNacimiento),
      });
    } catch (error) {
      if (error instanceof EmailYaRegistradoError) {
        throw new ConflictException(error.message);
      }
      /** Código inválido y datos que no cumplen las reglas del dominio. */
      if (error instanceof DomainError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async login(@Body() dto: IniciarSesionClienteDto): Promise<SesionCliente> {
    try {
      return await this.iniciarSesion.ejecutar(dto);
    } catch (error) {
      if (error instanceof CredencialesInvalidasError) {
        throw new UnauthorizedException(error.message);
      }
      if (error instanceof DomainError) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  @Patch('baja')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Rol.GESTOR)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async baja(
    @UsuarioActual() usuario: UsuarioAutenticado | undefined,
    @Body() dto: BajaClienteDto,
  ): Promise<BajaClienteRespuesta> {
    const gestorId = usuario?.gestorId;

    if (!gestorId || !isUUID(gestorId)) {
      throw new ForbiddenException('El token no está asociado a ningún gestor');
    }

    try {
      return await this.bajaCliente.ejecutar(dto, gestorId);
    } catch (error) {
      if (error instanceof ClienteNoEncontrado) {
        throw new NotFoundException();
      }
      if (error instanceof TransicionInvalidaError) {
        throw new ConflictException(error.message);
      }
      throw error;
    }
  }
}
