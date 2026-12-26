import { DomainError } from '@app/shared-kernel';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ClienteRegistradoRespuesta,
  RegistrarClienteUseCase,
} from '../../../application/use-cases/registrar-cliente.use-case';
import { EmailYaRegistradoError } from '../../../domain/errors/cliente.errors';
import { RegistrarClienteDto } from '../dto/registrar-cliente.dto';

@Controller('clientes')
export class ClientesController {
  constructor(private readonly registrarCliente: RegistrarClienteUseCase) {}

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
}
