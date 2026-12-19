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
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { Roles } from '../../../../shared/infrastructure/auth/roles.decorator';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { Rol } from '../../../../shared/infrastructure/auth/usuario-autenticado';
import {
  ActivarGestorUseCase,
  GestorActivado,
} from '../../../application/use-cases/activar-gestor.use-case';
import { GestorYaRegistradoError } from '../../../domain/errors/gestor.errors';
import { ActivarGestorDto } from '../dto/activar-gestor.dto';

@Controller('gestores')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMIN)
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
