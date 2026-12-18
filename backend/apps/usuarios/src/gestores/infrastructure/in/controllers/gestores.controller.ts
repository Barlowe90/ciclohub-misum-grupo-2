import { DomainError } from '@app/shared-kernel';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { AdministradorGuard } from '../../../../administradores/infrastructure/in/guards/administrador.guard';
import {
  ActivarGestorUseCase,
  GestorActivado,
} from '../../../application/use-cases/activar-gestor.use-case';
import { GestorYaRegistradoError } from '../../../domain/errors/gestor.errors';
import { ActivarGestorDto } from '../dto/activar-gestor.dto';

@Controller('gestores')
@UseGuards(AdministradorGuard)
export class GestoresController {
  constructor(private readonly activarGestor: ActivarGestorUseCase) {}

  @Post('activar')
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  async activar(@Body() dto: ActivarGestorDto): Promise<GestorActivado> {
    try {
      return await this.activarGestor.ejecutar(dto);
    } catch (error) {
      if (error instanceof GestorYaRegistradoError) {
        throw new ConflictException(error.message);
      }

      if (error instanceof DomainError) {
        throw new BadRequestException(error.message);
      }

      throw error;
    }
  }
}
