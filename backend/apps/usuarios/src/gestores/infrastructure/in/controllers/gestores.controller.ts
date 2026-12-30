import { TransicionInvalidaError } from '@app/shared-kernel';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
  Patch,
} from '@nestjs/common';
import { JwtAuthGuard, Rol, Roles, RolesGuard } from '@app/auth';
import {
  ActivarGestorUseCase,
  GestorActivado,
} from '../../../application/use-cases/activar-gestor.use-case';
import {
  BajaGestorRespuesta,
  BajaGestorUseCase,
} from '../../../application/use-cases/baja-gestor.use-case';
import { GestorNoEncontradoError } from '../../../domain/errors/gestor.errors';
import { ActivarGestorDto } from '../dto/activar-gestor.dto';
import { BajaGestorDto } from '../dto/baja-gestor.dto';

@Controller('gestores')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
export class GestoresController {
  constructor(
    private readonly activarGestor: ActivarGestorUseCase,
    private readonly bajaGestor: BajaGestorUseCase,
  ) {}

  @Post('activar')
  @HttpCode(HttpStatus.OK)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async activar(@Body() dto: ActivarGestorDto): Promise<GestorActivado> {
    const resultado = await this.activarGestor.ejecutar(dto);
    if (resultado.isRight()) {
      return resultado.value;
    }

    const error = resultado.value;
    if (error instanceof GestorNoEncontradoError) {
      throw new NotFoundException(error.message);
    }
    if (error instanceof TransicionInvalidaError) {
      throw new ConflictException(error.message);
    }

    throw new BadRequestException(error.message);
  }

  @Patch('baja')
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async baja(@Body() dto: BajaGestorDto): Promise<BajaGestorRespuesta> {
    const resultado = await this.bajaGestor.ejecutar(dto.gestorId);
    if (resultado.isRight()) {
      return resultado.value;
    }

    const error = resultado.value;
    if (error instanceof GestorNoEncontradoError) {
      throw new NotFoundException(error.message);
    }
    throw new ConflictException(error.message);
  }
}
